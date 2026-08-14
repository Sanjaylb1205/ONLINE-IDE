const express = require('express');
const { verifyAuth } = require('../middlewares/auth');
const SupportTicket = require('../models/SupportTicket');

const router = express.Router();

// Submit a new support ticket
router.post('/ticket', verifyAuth, async (req, res) => {
  try {
    const { type, title, details, stepsToReproduce } = req.body;

    if (!type || !title || !details) {
      return res.status(400).json({ error: 'Type, title, and details are required' });
    }

    const newTicket = new SupportTicket({
      userId: req.user._id,
      type,
      title,
      details,
      stepsToReproduce
    });

    await newTicket.save();

    res.status(201).json({ message: 'Ticket submitted successfully', ticket: newTicket });
  } catch (err) {
    console.error('Error submitting support ticket:', err);
    res.status(500).json({ error: 'Server error while submitting ticket' });
  }
});

// Get user's support tickets
router.get('/tickets', verifyAuth, async (req, res) => {
  try {
    const tickets = await SupportTicket.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(tickets);
  } catch (err) {
    console.error('Error fetching support tickets:', err);
    res.status(500).json({ error: 'Server error while fetching tickets' });
  }
});

module.exports = router;
