const mongoose = require('mongoose');

const memorySchema = new mongoose.Schema({
  fileUrl: {
    type: String,
    required: [true, 'File URL is required']
  },
  type: {
    type: String,
    enum: ['photo', 'video'],
    default: 'photo'
  },
  caption: {
    type: String,
    default: ''
  },
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Memory', memorySchema);
