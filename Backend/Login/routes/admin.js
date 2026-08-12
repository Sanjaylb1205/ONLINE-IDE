const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Project = require('../models/Project');
const { verifyAdmin } = require('../middlewares/adminAuth');

router.use(verifyAdmin);

router.get('/users', async (req, res) => {
    try {
        const users = await User.find({}, '-password').sort({ createdDate: -1 });
        res.json(users);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
});

router.delete('/users/:id', async (req, res) => {
    try {
        await User.findByIdAndDelete(req.params.id);
        await Project.deleteMany({ userId: req.params.id });
        res.json({ msg: 'User and their projects deleted' });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
});

module.exports = router;
