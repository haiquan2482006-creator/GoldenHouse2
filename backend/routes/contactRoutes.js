const express = require('express');
const router = express.Router();
const Contact = require('../models/Contact');

// API Gửi thông tin liên hệ cho một bất động sản
router.post('/', async (req, res) => {
    try {
        const { property_id, sender_name, sender_phone, sender_email, message } = req.body;
        
        if (!property_id || !sender_name || !sender_phone) {
            return res.status(400).json({ success: false, message: "Thiếu thông tin bắt buộc (property_id, name, phone)" });
        }

        const newContact = new Contact({
            property_id,
            sender_name,
            sender_phone,
            sender_email,
            message,
            status: 'pending'
        });

        await newContact.save();
        res.status(201).json({ success: true, message: "Gửi liên hệ thành công!", data: newContact });
    } catch (error) {
        console.error("Lỗi gửi contact:", error);
        res.status(500).json({ success: false, message: "Lỗi hệ thống" });
    }
});

// API Lấy danh sách liên hệ (Cho Admin hoặc chủ nhà - sau này có thể thêm middleware auth)
router.get('/property/:propertyId', async (req, res) => {
    try {
        const contacts = await Contact.find({ property_id: req.params.propertyId }).sort({ created_at: -1 });
        res.json(contacts);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;