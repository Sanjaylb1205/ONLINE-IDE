const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const { verifyAuth } = require('../middlewares/auth');
const { rateLimit } = require('../middlewares/rateLimit');

router.use(rateLimit, verifyAuth);

// Get all notifications for user
router.get('/', async (req, res) => {
    try {
        const notifications = await Notification.find({ userId: req.user._id }).sort({ createdAt: -1 });
        res.json(notifications);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
});

// Create notification (Usually called internally by other services, but exposing for completeness)
router.post('/', async (req, res) => {
    const { title, message, type } = req.body;
    try {
        const notif = new Notification({
            userId: req.user._id,
            title,
            message,
            type: type || 'info'
        });
        await notif.save();
        res.status(201).json(notif);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
});

// Mark single notification as read
router.put('/:id/read', async (req, res) => {
    try {
        const notif = await Notification.findOneAndUpdate(
            { _id: req.params.id, userId: req.user._id },
            { read: true },
            { new: true }
        );
        res.json(notif);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
});

// Mark all as read
router.put('/read-all', async (req, res) => {
    try {
        await Notification.updateMany({ userId: req.user._id, read: false }, { read: true });
        res.json({ msg: 'All marked as read' });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
});

// Delete a notification
router.delete('/:id', async (req, res) => {
    try {
        await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
        res.json({ msg: 'Notification deleted' });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
});

module.exports = router;
