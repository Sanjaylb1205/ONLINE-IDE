const express = require('express');
const router = express.Router();
const { verifyAuth } = require('../middlewares/auth');
const UserSettings = require('../models/UserSettings');
const User = require('../models/User');
const { checkAndConnectDB } = require('../config/db');

// Helper to sanitize and attach user metadata
const formatSettingsResponse = (settings, user) => {
    const obj = settings.toObject ? settings.toObject() : { ...settings };
    obj.email = user.email || obj.email;
    obj.userRole = user.role || 'user';
    obj.createdAt = user.createdDate || obj.createdAt;
    return obj;
};

// @route   GET /api/settings
// @desc    Get user settings
// @access  Private
router.get('/', verifyAuth, async (req, res) => {
    try {
        await checkAndConnectDB();
        let settings = await UserSettings.findOne({ userId: req.user._id });
        let isModified = false;

        if (!settings) {
            // Create default settings initialized with user's actual username
            settings = new UserSettings({
                userId: req.user._id,
                username: req.user.username || 'User',
                displayName: req.user.username || 'User',
            });
            isModified = true;
        } else {
            // If default was "Guest" or empty, synchronize with actual username
            if (!settings.username || settings.username === 'Guest') {
                settings.username = req.user.username || 'User';
                isModified = true;
            }
            if (!settings.displayName) {
                settings.displayName = req.user.username || 'User';
                isModified = true;
            }
        }

        if (isModified) {
            await settings.save();
        }
        
        res.json(formatSettingsResponse(settings, req.user));
    } catch (err) {
        console.error('GET /api/settings error:', err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

// @route   PATCH /api/settings or PUT /api/settings
// @desc    Update single or batch user settings
// @access  Private
const handleUpdateSettings = async (req, res) => {
    try {
        await checkAndConnectDB();
        let settings = await UserSettings.findOne({ userId: req.user._id });
        if (!settings) {
            settings = new UserSettings({
                userId: req.user._id,
                username: req.user.username || 'User',
                displayName: req.user.username || 'User',
            });
        }

        let updates = {};

        // Case 1: Legacy format { key: "fontSize", value: 16 }
        if (req.body.key !== undefined) {
            updates[req.body.key] = req.body.value;
        } 
        // Case 2: Nested settings { settings: { ... } }
        else if (req.body.settings && typeof req.body.settings === 'object') {
            updates = { ...req.body.settings };
        } 
        // Case 3: Direct key-value dictionary { theme: 'Dark', fontSize: 16, ... }
        else if (typeof req.body === 'object') {
            updates = { ...req.body };
        }

        // Delete special/protected keys that shouldn't be overridden arbitrarily
        delete updates._id;
        delete updates.userId;
        delete updates.__v;
        delete updates.createdAt;
        delete updates.updatedAt;

        // If username is being updated, check availability and sync User model
        if (updates.username && updates.username.trim() && updates.username !== req.user.username) {
            const cleanUsername = updates.username.trim();
            if (cleanUsername.length < 3 || cleanUsername.length > 30) {
                return res.status(400).json({ msg: 'Username must be between 3 and 30 characters.' });
            }

            const existingUser = await User.findOne({ 
                username: cleanUsername, 
                _id: { $ne: req.user._id } 
            });
            if (existingUser) {
                return res.status(400).json({ msg: 'Username is already taken by another account.' });
            }

            await User.findByIdAndUpdate(req.user._id, { username: cleanUsername });
            req.user.username = cleanUsername;
            settings.username = cleanUsername;
        }

        // Apply all valid schema keys
        let changedCount = 0;
        for (const [k, v] of Object.entries(updates)) {
            if (settings.schema.paths[k]) {
                settings[k] = v;
                changedCount++;
            }
        }

        await settings.save();
        res.json(formatSettingsResponse(settings, req.user));
    } catch (err) {
        console.error('PATCH /api/settings error:', err.message);
        res.status(500).json({ msg: 'Server Error: ' + err.message });
    }
};

router.patch('/', verifyAuth, handleUpdateSettings);
router.put('/', verifyAuth, handleUpdateSettings);

// @route   POST /api/settings/reset
// @desc    Reset all settings to default
// @access  Private
router.post('/reset', verifyAuth, async (req, res) => {
    try {
        await checkAndConnectDB();
        await UserSettings.findOneAndDelete({ userId: req.user._id });
        const newSettings = new UserSettings({
            userId: req.user._id,
            username: req.user.username || 'User',
            displayName: req.user.username || 'User',
        });
        await newSettings.save();
        res.json(formatSettingsResponse(newSettings, req.user));
    } catch (err) {
        console.error('POST /api/settings/reset error:', err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

module.exports = router;
