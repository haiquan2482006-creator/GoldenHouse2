const express = require('express');
const router = express.Router();
const User = require('../models/user');

// API tìm kiếm người dùng (không trả về tài khoản admin khác để bảo mật)
router.get('/search', async (req, res) => {
    const { q } = req.query;
    try {
        let query = { role: { $ne: 'admin' } };
        if (q) {
            query.$or = [
                { username: { $regex: q, $options: 'i' } },
                { full_name: { $regex: q, $options: 'i' } },
                { email: { $regex: q, $options: 'i' } },
                { phone_number: { $regex: q, $options: 'i' } }
            ];
        }
        const users = await User.find(query).select('-password_hash');
        res.json({ success: true, data: users });
    } catch (error) {
        console.error("Lỗi tìm kiếm người dùng:", error);
        res.status(500).json({ success: false, message: "Lỗi hệ thống khi tìm kiếm người dùng" });
    }
});

// API khóa tài khoản người dùng
router.put('/:id/lock', async (req, res) => {
    const { reason, durationMinutes } = req.body;
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
        }
        if (user.role === 'admin') {
            return res.status(403).json({ success: false, message: 'Không thể khóa tài khoản admin' });
        }

        const minutes = Number(durationMinutes) || 0;
        const lockUntil = new Date(Date.now() + minutes * 60 * 1000);
        user.isLocked = true;
        user.lockReason = reason || 'Vi phạm điều khoản';
        user.lockUntil = lockUntil;
        if (!user.lockHistory) {
            user.lockHistory = [];
        }
        user.lockHistory.push({
            lockedAt: new Date(),
            durationMinutes: minutes,
            reason: reason || 'Vi phạm điều khoản',
            unlockAt: lockUntil
        });
        await user.save();

        res.json({ 
            success: true, 
            message: `Đã khóa tài khoản thành công đến ${lockUntil.toLocaleString('vi-VN')}` 
        });
    } catch (error) {
        console.error("Lỗi khóa tài khoản:", error);
        res.status(500).json({ success: false, message: 'Lỗi hệ thống khi khóa tài khoản' });
    }
});

// API xóa tài khoản người dùng
router.delete('/:id', async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
        }
        if (user.role === 'admin') {
            return res.status(403).json({ success: false, message: 'Không thể xóa tài khoản admin' });
        }

        await User.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: 'Xóa tài khoản thành công' });
    } catch (error) {
        console.error("Lỗi xóa tài khoản:", error);
        res.status(500).json({ success: false, message: 'Lỗi hệ thống khi xóa tài khoản' });
    }
});

module.exports = router;
