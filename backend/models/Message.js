const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  sender: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  sourceLang: {
    type: String,
    required: true,
    default: 'en'
  }
}, { timestamps: true });

module.exports = mongoose.model('Message', messageSchema);
