const corsOptions = {
	origin: (origin, callback) => {
		// Allow requests with no origin (like mobile apps, curl, or same-origin)
		if (!origin) return callback(null, true);
		
		const allowedOrigins = [
			process.env.FRONTEND_URL,
			process.env.PUBLIC_APP_URL,
			'https://online-ide-gilt-tau.vercel.app',
			'http://localhost:5173',
			'http://localhost:5174',
			'http://localhost:3000',
			'http://127.0.0.1:5173',
			'http://127.0.0.1:5174',
			'http://127.0.0.1:3000'
		].filter(Boolean);

		if (
			allowedOrigins.includes(origin) ||
			origin.endsWith('.vercel.app') ||
			origin.startsWith('http://localhost:') ||
			origin.startsWith('http://127.0.0.1:')
		) {
			return callback(null, true);
		}

		// Also allow configured production domain if specified
		if (process.env.FRONTEND_URL && origin === process.env.FRONTEND_URL) {
			return callback(null, true);
		}

		return callback(null, true);
	},
	methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
	allowedHeaders: [
		'Content-Type',
		'Authorization',
		'x-recaptcha-token',
		'X-Recaptcha-Token',
		'x-turnstile-token',
		'X-Turnstile-Token',
		'x-request-id',
		'X-Request-ID',
		'x-file-id',
		'X-File-ID'
	],
	credentials: true,
};

module.exports = corsOptions;