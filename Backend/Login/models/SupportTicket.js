const mongoose = require('mongoose');

const supportTicketSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['issue', 'feature'], required: true },
  title: { type: String, required: true },
  details: { type: String, required: true },
  stepsToReproduce: { type: String, default: '' },
  status: { type: String, enum: ['open', 'in_progress', 'resolved', 'closed'], default: 'open' },
}, { timestamps: true });

module.exports = mongoose.model('SupportTicket', supportTicketSchema);
