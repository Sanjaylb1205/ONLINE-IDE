const nodemailer = require('nodemailer');

/**
 * Creates and configures the Nodemailer transporter using environment variables.
 * Supports SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM,
 * and maintains fallback to OTP_EMAIL_USER / OTP_EMAIL_PASS / OTP_EMAIL_SERVICE.
 */
function createTransporter() {
	const host = process.env.SMTP_HOST;
	const port = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587;
	const secure = process.env.SMTP_SECURE === 'true' || port === 465;
	const user = (process.env.SMTP_USER || process.env.OTP_EMAIL_USER || '').trim();
	const pass = (process.env.SMTP_PASS || process.env.OTP_EMAIL_PASS || '').replace(/\s+/g, '');
	const service = (process.env.SMTP_SERVICE || process.env.OTP_EMAIL_SERVICE || '').trim();

	if (host) {
		return nodemailer.createTransport({
			host,
			port,
			secure,
			auth: user && pass ? { user, pass } : undefined,
			tls: {
				rejectUnauthorized: process.env.NODE_ENV === 'production',
			},
		});
	}

	if (service) {
		return nodemailer.createTransport({
			service,
			auth: user && pass ? { user, pass } : undefined,
		});
	}

	// Default fallback to Gmail SMTP host
	return nodemailer.createTransport({
		host: 'smtp.gmail.com',
		port: 587,
		secure: false,
		auth: user && pass ? { user, pass } : undefined,
	});
}

const transporter = createTransporter();

/**
 * Verifies SMTP connection and authentication.
 * @returns {Promise<{success: boolean, message: string}>}
 */
async function verifySmtp() {
	const user = process.env.SMTP_USER || process.env.OTP_EMAIL_USER;
	const pass = process.env.SMTP_PASS || process.env.OTP_EMAIL_PASS;

	if (!user || !pass) {
		return {
			success: false,
			message: 'Missing SMTP credentials. Please configure SMTP_USER and SMTP_PASS in .env.',
		};
	}

	try {
		await transporter.verify();
		return {
			success: true,
			message: 'SMTP connection verified successfully.',
		};
	} catch (error) {
		return {
			success: false,
			message: error.message || 'SMTP verification failed.',
		};
	}
}

transporter.verifySmtp = verifySmtp;

module.exports = transporter;