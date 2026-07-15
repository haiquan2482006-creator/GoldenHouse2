const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
    property_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    sender_name: { type: String, required: true },
    sender_phone: { type: String, required: true },
    sender_email: { type: String },
    message: { type: String },
    status: { type: String, default: 'pending' },
    created_at: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Contact', contactSchema, 'contacts');