const mongoose = require('mongoose');

const propertyImageSchema = new mongoose.Schema({
    property_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    image_url: { type: String, required: true },
    is_thumbnail: { type: Boolean, default: false }
});

// Ép MongoDB tạo tên bảng chính xác là 'property_images'
module.exports = mongoose.model('PropertyImage', propertyImageSchema, 'property_images');