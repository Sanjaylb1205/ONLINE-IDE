const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const router = express.Router();
router.use(express.json({ limit: '5mb' }));

const SharedCode = require('../models/SharedCode');
const User = require('../models/User');
const { checkAndConnectDB } = require('../config/db');
const { rateLimit } = require('../middlewares/rateLimit');
const languagesConfig = require('../config/languagesConfig.json');

const PRODUCTION_PUBLIC_URL = 'https://online-ide-gilt-tau.vercel.app';
const MAX_CODE_BYTES = 5 * 1024 * 1024;
const SHARE_ID_RE = /^[a-zA-Z0-9._-]{4,128}$/;

// Build lookup map for all 43 registered languages + aliases
const LANGUAGE_MAP = new Map();
languagesConfig.forEach((lang) => {
	LANGUAGE_MAP.set(lang.id.toLowerCase(), lang);
	LANGUAGE_MAP.set(lang.name.toLowerCase(), lang);
	if (lang.generationLanguage) {
		LANGUAGE_MAP.set(lang.generationLanguage.toLowerCase(), lang);
	}
	if (Array.isArray(lang.aliases)) {
		lang.aliases.forEach((alias) => {
			LANGUAGE_MAP.set(String(alias).toLowerCase(), lang);
		});
	}
});

function resolveLanguage(input) {
	if (!input || typeof input !== 'string') return null;
	return LANGUAGE_MAP.get(input.trim().toLowerCase()) || null;
}

function isLocalOrPrivateUrl(rawUrl) {
	if (!rawUrl || typeof rawUrl !== 'string') return true;
	const lower = rawUrl.trim().toLowerCase();
	if (
		!lower ||
		lower.includes('your-production-domain.com') ||
		lower.includes('yourproductiondomain.com') ||
		lower.includes('example.com') ||
		lower.includes('placeholder')
	) {
		return true;
	}
	try {
		const parsed = new URL(lower.startsWith('http') ? lower : `https://${lower}`);
		const host = parsed.hostname;
		if (
			host === 'localhost' ||
			host === '127.0.0.1' ||
			host === '0.0.0.0' ||
			host === '::1' ||
			host === '[::1]' ||
			parsed.port === '5173' ||
			parsed.port === '5174'
		) {
			return true;
		}
		// Reject RFC1918 private LAN IPv4 ranges (10.x, 172.16-31.x, 192.168.x)
		if (/^10\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) {
			return true;
		}
		return false;
	} catch (_) {
		return true;
	}
}

function getPublicBaseUrl() {
	const configured = (process.env.PUBLIC_APP_URL || process.env.FRONTEND_URL || '').trim().replace(/\/+$/, '');
	if (configured && !isLocalOrPrivateUrl(configured) && configured.startsWith('https://')) {
		return configured;
	}
	return PRODUCTION_PUBLIC_URL;
}

function sanitizeFilename(input, fallbackName) {
	if (!input || typeof input !== 'string') return fallbackName;
	const cleaned = input.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').slice(0, 120);
	return cleaned || fallbackName;
}

function sanitizeTitle(input, fallbackTitle) {
	if (!input || typeof input !== 'string') return fallbackTitle;
	const cleaned = input.trim().slice(0, 200);
	return cleaned || fallbackTitle;
}

// POST /api/share — Create a public code share stored in MongoDB
router.post('/', rateLimit, async (req, res) => {
	const { code, language, filename, title, expiryTime } = req.body || {};

	if (typeof code !== 'string' || code.trim().length === 0) {
		return res.status(400).json({
			success: false,
			error: 'Source code is required and cannot be empty.',
		});
	}

	if (Buffer.byteLength(code, 'utf8') > MAX_CODE_BYTES) {
		return res.status(413).json({
			success: false,
			error: 'Source code exceeds the maximum allowed size of 5 MB.',
		});
	}

	const langConfig = resolveLanguage(language);
	if (!langConfig) {
		return res.status(400).json({
			success: false,
			error: `Unsupported language '${language || ''}'. Please select one of the 43 supported languages.`,
		});
	}

	const canonicalLang = langConfig.id.toLowerCase();
	const safeFilename = sanitizeFilename(filename, langConfig.defaultFileName || `main${langConfig.extension || '.txt'}`);
	const defaultTitle = `${langConfig.name} - ${safeFilename}`;
	const safeTitle = sanitizeTitle(title, defaultTitle);

	// Optional expiry (in minutes); defaults to null (permanent storage)
	let expiresAt = null;
	if (expiryTime !== undefined && expiryTime !== null && expiryTime !== '') {
		const mins = parseInt(expiryTime, 10);
		if (Number.isFinite(mins) && mins > 0) {
			expiresAt = new Date(Date.now() + mins * 60 * 1000);
		}
	}

	// Optional: associate with logged-in user if valid Bearer token is sent
	let userDoc = null;
	try {
		const authHeader = req.headers.authorization;
		if (authHeader && authHeader.startsWith('Bearer ') && process.env.JWT_SECRET) {
			const token = authHeader.split(' ')[1];
			const decoded = jwt.verify(token, process.env.JWT_SECRET);
			await checkAndConnectDB();
			const u = await User.findById(decoded.userId);
			if (u && decoded.v === u.tokenVersion) {
				userDoc = u;
			}
		}
	} catch (_) {
		// Ignore invalid optional token; allow sharing without failing
	}

	try {
		await checkAndConnectDB();

		const uniqueId = crypto.randomUUID();
		const shareId = `${canonicalLang}-${uniqueId}`;

		const doc = await SharedCode.create({
			shareId,
			code,
			language: canonicalLang,
			languageName: langConfig.name,
			filename: safeFilename,
			title: safeTitle,
			createdBy: userDoc ? userDoc._id : null,
			expiresAt,
		});

		// Record inside user's sharedLinks list (non-blocking if limit reached)
		if (userDoc) {
			try {
				if (Array.isArray(userDoc.sharedLinks) && userDoc.sharedLinks.length < 100) {
					await User.updateOne(
						{ _id: userDoc._id },
						{
							$push: {
								sharedLinks: {
									shareId: doc.shareId,
									title: doc.title,
									expiryTime: expiresAt,
								},
							},
						}
					);
				}
			} catch (linkErr) {
				console.warn('[share] Could not append to user.sharedLinks:', linkErr.message);
			}
		}

		const shareUrl = `${getPublicBaseUrl()}/share/${doc.shareId}`;

		return res.status(201).json({
			success: true,
			shareId: doc.shareId,
			shareUrl,
			fileUrl: shareUrl,
			language: doc.language,
			languageName: doc.languageName,
			filename: doc.filename,
			title: doc.title,
			createdAt: doc.createdAt,
			expiresAt: doc.expiresAt,
			permanent: !doc.expiresAt,
		});
	} catch (err) {
		console.error('[share] Failed to save shared code to MongoDB:', err.message);
		return res.status(500).json({
			success: false,
			error: 'Failed to save shared code. Please try again.',
		});
	}
});

// GET /api/share/:shareId — Public read-only access (no login required)
router.get('/:shareId', rateLimit, async (req, res) => {
	const rawId = String(req.params.shareId || '').trim();

	if (!SHARE_ID_RE.test(rawId)) {
		return res.status(400).json({
			success: false,
			error: 'Invalid share link format.',
		});
	}

	try {
		await checkAndConnectDB();

		const doc = await SharedCode.findOne({ shareId: rawId }).lean();
		if (!doc) {
			return res.status(404).json({
				success: false,
				error: 'Shared code not found. The link may be invalid or deleted.',
			});
		}

		if (doc.expiresAt && new Date(doc.expiresAt) <= new Date()) {
			return res.status(404).json({
				success: false,
				error: 'This shared code link has expired.',
			});
		}

		const langConfig = resolveLanguage(doc.language);

		return res.status(200).json({
			success: true,
			shareId: doc.shareId,
			code: doc.code,
			language: langConfig ? langConfig.id : doc.language,
			languageName: doc.languageName || (langConfig ? langConfig.name : doc.language),
			filename: doc.filename || (langConfig ? langConfig.defaultFileName : `main.${doc.language}`),
			title: doc.title,
			createdAt: doc.createdAt,
			updatedAt: doc.updatedAt,
			permanent: !doc.expiresAt,
		});
	} catch (err) {
		console.error('[share] Error retrieving shared code:', err.message);
		return res.status(500).json({
			success: false,
			error: 'Failed to load shared code. Please try again.',
		});
	}
});

// DELETE /api/share/:shareId — Owner-only deletion of shared code
router.delete('/:shareId', rateLimit, async (req, res) => {
	const authHeader = req.headers.authorization;
	if (!authHeader || !authHeader.startsWith('Bearer ')) {
		return res.status(401).json({ success: false, error: 'Authentication required.' });
	}

	const rawId = String(req.params.shareId || '').trim();
	if (!SHARE_ID_RE.test(rawId)) {
		return res.status(400).json({ success: false, error: 'Invalid share ID.' });
	}

	try {
		await checkAndConnectDB();
		const token = authHeader.split(' ')[1];
		const decoded = jwt.verify(token, process.env.JWT_SECRET);
		const user = await User.findById(decoded.userId);

		if (!user || decoded.v !== user.tokenVersion) {
			return res.status(403).json({ success: false, error: 'Session expired. Please log in again.' });
		}

		const doc = await SharedCode.findOne({ shareId: rawId });
		const inUserList = user.sharedLinks.some((l) => l.shareId === rawId);

		if (doc && doc.createdBy && String(doc.createdBy) !== String(user._id) && !inUserList) {
			return res.status(403).json({ success: false, error: 'You do not have permission to delete this share link.' });
		}

		if (doc) {
			await SharedCode.deleteOne({ _id: doc._id });
		}

		if (inUserList) {
			await User.updateOne(
				{ _id: user._id },
				{ $pull: { sharedLinks: { shareId: rawId } } }
			);
		}

		if (!doc && !inUserList) {
			return res.status(404).json({ success: false, error: 'Shared link not found.' });
		}

		return res.status(200).json({ success: true, message: 'Shared link deleted successfully.' });
	} catch (err) {
		if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
			return res.status(403).json({ success: false, error: 'Invalid or expired token.' });
		}
		console.error('[share] Delete error:', err.message);
		return res.status(500).json({ success: false, error: 'Server error.' });
	}
});

module.exports = router;
