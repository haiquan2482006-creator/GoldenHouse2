const express = require('express');
const router = express.Router();
const Notification = require('../models/notification');

// Lấy thông báo theo user_id
router.get('/', async (req, res) => {
    const { user_id } = req.query;
    try {
        if (!user_id) {
            return res.status(400).json({ success: false, message: 'Thiếu user_id' });
        }
        const notifications = await Notification.find({ user_id })
            .populate({ path: 'property_id', select: 'title user_id status' })
            .sort({ created_at: -1 });
        res.json({ success: true, data: notifications });
    } catch (error) {
        console.error("Lỗi lấy thông báo:", error);
        res.status(500).json({ success: false, message: 'Lỗi hệ thống khi lấy thông báo' });
    }
});

// Đánh dấu tất cả thông báo là đã đọc
router.put('/read-all', async (req, res) => {
    const { user_id } = req.body;
    try {
        if (!user_id) {
            return res.status(400).json({ success: false, message: 'Thiếu user_id' });
        }
        await Notification.updateMany({ user_id, isRead: false }, { isRead: true });
        res.json({ success: true, message: 'Đã đọc tất cả thông báo' });
    } catch (error) {
        console.error("Lỗi cập nhật thông báo:", error);
        res.status(500).json({ success: false, message: 'Lỗi hệ thống' });
    }
});

// Đánh dấu một thông báo là đã đọc
router.put('/:id/read', async (req, res) => {
    try {
        const notif = await Notification.findByIdAndUpdate(req.params.id, { isRead: true }, { new: true });
        if (!notif) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy thông báo' });
        }
        res.json({ success: true, message: 'Đã đọc thông báo' });
    } catch (error) {
        console.error("Lỗi đọc thông báo:", error);
        res.status(500).json({ success: false, message: 'Lỗi hệ thống' });
    }
});

// Xóa một thông báo
router.delete('/:id', async (req, res) => {
    try {
        await Notification.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: 'Đã xóa thông báo' });
    } catch (error) {
        console.error("Lỗi xóa thông báo:", error);
        res.status(500).json({ success: false, message: 'Lỗi hệ thống' });
    }
});

module.exports = router;
