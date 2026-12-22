const mongoose = require('mongoose');

const opts = {
	serverSelectionTimeoutMS: 5000,
	socketTimeoutMS: 45000,
	connectTimeoutMS: 10000,
	maxPoolSize: 10,
	minPoolSize: 1,
	maxIdleTimeMS: 60000,
	retryWrites: true,
};

let connectionPromise = null;

const checkAndConnectDB = async () => {
	// 1: connected
	if (mongoose.connection.readyState === 1) {
		return mongoose.connection;
	}

	// 2: connecting — wait for connection
	if (mongoose.connection.readyState === 2) {
		if (connectionPromise) {
			try {
				await connectionPromise;
				if (mongoose.connection.readyState === 1) return mongoose.connection;
			} catch (_) {}
		}
		// Await open event or brief timeout
		await new Promise((resolve) => {
			const onOpen = () => { cleanup(); resolve(); };
			const onErr = () => { cleanup(); resolve(); };
			const timer = setTimeout(() => { cleanup(); resolve(); }, 3000);
			function cleanup() {
				mongoose.connection.off('open', onOpen);
				mongoose.connection.off('error', onErr);
				clearTimeout(timer);
			}
			mongoose.connection.once('open', onOpen);
			mongoose.connection.once('error', onErr);
		});
		if (mongoose.connection.readyState === 1) return mongoose.connection;
	}

	// Reconnect if disconnected (0) or disconnecting (3)
	const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/online-ide';
	connectionPromise = mongoose.connect(mongoUri, opts);
	try {
		await connectionPromise;
		return mongoose.connection;
	} catch (err) {
		connectionPromise = null;
		console.error('MongoDB connection attempt failed:', err.message);
		throw err;
	}
};

mongoose.connection.on('connected', () => {
	console.log('MongoDB connection active (pool ready).');
});

mongoose.connection.on('disconnected', () => {
	console.warn('MongoDB connection lost. Auto-reconnecting...');
});

mongoose.connection.on('error', (err) => {
	console.error('MongoDB driver error:', err.message);
});

module.exports = {
	checkAndConnectDB
};