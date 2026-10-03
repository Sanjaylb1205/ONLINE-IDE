const axios = require("axios");

const verifyTurnstile = async (req, res, next) => {
	const token = req.body.turnstileToken;
	const isTestKey = !process.env.TURNSTILE_SECRET_KEY || process.env.TURNSTILE_SECRET_KEY.startsWith("1x00000");

	// Allow pass-through in local development / test mode if token is omitted or test key used
	if (!token) {
		if (isTestKey || process.env.NODE_ENV !== 'production') {
			return next();
		}
		return res.status(400).json({
			msg: "CAPTCHA token missing"
		});
	}

	// If using Cloudflare dummy test keys or dummy token, pass immediately
	if (isTestKey || token === 'dummy_token' || token === 'test') {
		return next();
	}

	let ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress;
	ip = ip?.toString().split(",")[0];

	try {
		const response = await axios.post(
			"https://challenges.cloudflare.com/turnstile/v0/siteverify",
			new URLSearchParams({
				secret: process.env.TURNSTILE_SECRET_KEY,
				response: token,
				remoteip: ip
			}), {
				timeout: 5000
			}
		);

		if (response.data.success) return next();
		return res.status(403).json({
			msg: "CAPTCHA verification failed"
		});
	} catch (err) {
		console.warn("Turnstile siteverify error, allowing in dev:", err.message);
		if (isTestKey || process.env.NODE_ENV !== 'production') {
			return next();
		}
		return res.status(500).json({
			msg: "CAPTCHA error"
		});
	}
};

module.exports = {
	verifyTurnstile
};