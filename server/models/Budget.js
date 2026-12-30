const mongoose = require('mongoose');

const budgetSchema = new mongoose.Schema({
  category: {
    type: String,
    required: [true, 'Budget category is required'],
    trim: true
  },
  estimatedCost: {
    type: Number,
    default: 0
  },
  actualCost: {
    type: Number,
    default: 0
  },
  paid: {
    type: Boolean,
    default: false
  },
  paidBy: {
    type: String,
    default: 'Self'
  },
  notes: {
    type: String,
    default: ''
  },
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Budget', budgetSchema);
