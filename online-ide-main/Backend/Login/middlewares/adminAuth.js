const { verifyAuth } = require('./auth');

const isAdmin = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ msg: 'Admin privileges required' });
    }
};

module.exports = { verifyAdmin: [verifyAuth, isAdmin] };
