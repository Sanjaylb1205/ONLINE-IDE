const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { checkAndConnectDB } = require('../config/db');

const verifyAuth = async (req, res, next) => {
    const token = req.headers['authorization']?.split(' ')[1];

    if (!token) {
        return res.status(403).json({ msg: 'No token provided' });
    }

    try {
        await checkAndConnectDB();
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId).select('tokenVersion passwordChangedAt username email role');

        if (!user || decoded.v !== user.tokenVersion) {
            return res.status(403).json({ msg: 'Session expired. Please log in again.' });
        }

        if (user.passwordChangedAt) {
            const changedTimestamp = parseInt(user.passwordChangedAt.getTime() / 1000, 10);
            if (decoded.iat < changedTimestamp) {
                return res.status(403).json({
                    msg: 'Session expired due to a recent password change. Please log in again.',
                });
            }
        }

        req.user = user;
        next();
    } catch (err) {
        console.error('verifyAuth error:', err.message);
        res.status(403).json({ msg: 'Invalid or expired token', error: err.message });
    }
};

module.exports = { verifyAuth };
