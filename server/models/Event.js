const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Event title is required'],
    trim: true,
    maxlength: 100
  },
  type: {
    type: String,
    required: true,
    enum: ['wedding', 'birthday', 'gruhapravesha', 'festival', 'workshop', 'corporate', 'engagement', 'baby-shower', 'anniversary', 'other']
  },
  description: {
    type: String,
    default: ''
  },
  date: {
    type: Date,
    required: [true, 'Event date is required']
  },
  endDate: {
    type: Date,
    validate: {
      validator: function(v) {
        if (!v) return true;
        return v >= this.date;
      },
      message: 'End date must be after or on the start date'
    }
  },
  location: {
    venue: { type: String, default: '' },
    address: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' }
  },
  budget: {
    type: Number,
    default: 0
  },
  guestCount: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['planning', 'confirmed', 'in-progress', 'completed', 'cancelled'],
    default: 'planning'
  },
  coverImage: {
    type: String,
    default: ''
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Event', eventSchema);
