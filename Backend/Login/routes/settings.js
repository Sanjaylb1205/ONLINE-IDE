const express = require('express');
const router = express.Router();
const { verifyAuth } = require('../middlewares/auth');
const UserSettings = require('../models/UserSettings');

// @route   GET /api/settings
// @desc    Get user settings
// @access  Private
router.get('/', verifyAuth, async (req, res) => {
    try {
        let settings = await UserSettings.findOne({ userId: req.user._id });
        
        if (!settings) {
            // Create default settings if none exist
            settings = new UserSettings({ userId: req.user._id });
            await settings.save();
        }
        
        res.json(settings);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   PATCH /api/settings
// @desc    Update user settings
// @access  Private
router.patch('/', verifyAuth, async (req, res) => {
    try {
        const { key, value } = req.body;
        
        if (!key) {
            return res.status(400).json({ msg: 'Key is required' });
        }

        let settings = await UserSettings.findOne({ userId: req.user._id });
        if (!settings) {
            settings = new UserSettings({ userId: req.user._id });
        }

        // Check if key exists in schema
        if (settings.schema.paths[key]) {
            settings[key] = value;
            await settings.save();
            res.json(settings);
        } else {
            res.status(400).json({ msg: 'Invalid setting key' });
        }
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/settings/reset
// @desc    Reset all settings to default
// @access  Private
router.post('/reset', verifyAuth, async (req, res) => {
    try {
        await UserSettings.findOneAndDelete({ userId: req.user._id });
        const newSettings = new UserSettings({ userId: req.user._id });
        await newSettings.save();
        res.json(newSettings);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
