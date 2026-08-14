const express = require('express');
const bcrypt = require('bcrypt');
const { verifyAuth } = require('../middlewares/auth');
const User = require('../models/User');

const router = express.Router();

// Change password
router.put('/password', verifyAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ msg: 'Both current and new passwords are required' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ msg: 'New password must be at least 8 characters long' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    if (!user.password) {
      return res.status(400).json({ msg: 'Account uses OAuth, cannot change password directly' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ msg: 'Invalid current password' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    user.password = hashedPassword;
    await user.save();

    res.json({ msg: 'Password updated successfully' });
  } catch (err) {
    console.error('Error changing password:', err);
    res.status(500).json({ msg: 'Server error while changing password' });
  }
});

// Delete account
router.delete('/delete', verifyAuth, async (req, res) => {
  try {
    // Delete the user from the database
    await User.findByIdAndDelete(req.user._id);
    // Optionally delete related models (Settings, Conversations, Projects) but we will keep it simple
    res.json({ msg: 'Account deleted successfully' });
  } catch (err) {
    console.error('Error deleting account:', err);
    res.status(500).json({ msg: 'Server error while deleting account' });
  }
});

module.exports = router;
