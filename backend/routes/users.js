const express = require('express');
const router = express.Router();
const User = require('../models/user');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Cấu hình Multer cho upload Avatar
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/');
    },
    filename: function (req, file, cb) {
        cb(null, 'avatar-' + Date.now() + '-' + file.originalname.replace(/\s/g, ''));
    }
});
const upload = multer({ storage: storage });

// API tìm kiếm người dùng 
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

// API lấy thông tin người dùng theo ID
router.get('/:id', async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select('-password_hash');
        if (!user) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
        }

        // Tự động mở khóa nếu quá hạn thời gian khóa
        if (user.isLocked && user.lockUntil && new Date(user.lockUntil) <= new Date()) {
            user.isLocked = false;
            user.lockReason = undefined;
            user.lockUntil = undefined;
            await user.save();
        }

        res.json({
            success: true,
            user: {
                _id: user._id,
                name: user.name || user.full_name,
                full_name: user.full_name,
                role: user.role,
                email: user.email,
                username: user.username,
                phone_number: user.phone_number || user.Phonenumber || '',
                avatarUrl: user.avatarUrl || '',
                dob: user.dob || '',
                gender: user.gender || '',
                address: user.address || '',
                created_at: user.createdAt || user.created_at || '',
                isLocked: user.isLocked || false,
                lockReason: user.lockReason || '',
                lockUntil: user.lockUntil || null
            }
        });
    } catch (error) {
        console.error("Lỗi lấy thông tin người dùng:", error);
        res.status(500).json({ success: false, message: 'Lỗi hệ thống khi lấy thông tin người dùng' });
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

        // Tạo thông báo gửi duy nhất cho CHÍNH tài khoản bị khóa
        try {
            const Notification = require('../models/notification');
            const timeStr = lockUntil.toLocaleString('vi-VN');
            const newNotif = new Notification({
                user_id: user._id,
                title: 'Tài khoản đã bị khóa tạm thời',
                message: `Tài khoản của bạn đã bị Admin khóa tạm thời trong ${minutes} phút (đến ${timeStr}). Lý do: ${user.lockReason}`
            });
            await newNotif.save();
        } catch (notifErr) {
            console.error("Lỗi tạo thông báo khóa tài khoản:", notifErr);
        }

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

// API Upload Avatar
router.post('/:id/avatar', upload.single('avatar'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Vui lòng chọn ảnh avatar' });
        }
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
        }

        const avatarUrl = `uploads/${req.file.filename}`;
        user.avatarUrl = avatarUrl;
        await user.save();

        res.json({
            success: true,
            message: 'Tải ảnh đại diện thành công',
            avatarUrl: avatarUrl,
            user: {
                _id: user._id,
                name: user.name || user.full_name,
                full_name: user.full_name,
                role: user.role,
                email: user.email,
                username: user.username,
                phone_number: user.phone_number || '',
                avatarUrl: user.avatarUrl,
                dob: user.dob || '',
                gender: user.gender || '',
                address: user.address || ''
            }
        });
    } catch (error) {
        console.error("Lỗi upload avatar:", error);
        res.status(500).json({ success: false, message: 'Lỗi hệ thống khi tải ảnh đại diện' });
    }
});

// API cập nhật thông tin người dùng
router.put('/:id', async (req, res) => {
    const { name, username, email, phone_number, avatarUrl, dob, gender, address, password } = req.body;
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
        }

        // Cập nhật các trường
        if (name) user.full_name = name;
        if (username) {
            const existingUsername = await User.findOne({ username, _id: { $ne: req.params.id } });
            if (existingUsername) {
                return res.status(400).json({ success: false, message: 'Tên đăng nhập đã được sử dụng bởi tài khoản khác' });
            }
            user.username = username;
        }
        if (email) {
            const existingEmail = await User.findOne({ email, _id: { $ne: req.params.id } });
            if (existingEmail) {
                return res.status(400).json({ success: false, message: 'Email đã được sử dụng bởi tài khoản khác' });
            }
            user.email = email;
        }
        if (phone_number !== undefined) user.phone_number = phone_number;
        if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;
        if (dob !== undefined) user.dob = dob;
        if (gender !== undefined) user.gender = gender;
        if (address !== undefined) user.address = address;

        // Cập nhật mật khẩu nếu có
        if (password) {
            user.password_hash = password; // Sẽ tự hash nhờ pre-save hook
        }

        await user.save();

        // Trả về thông tin user mới cập nhật (không chứa password_hash)
        res.json({
            success: true,
            message: 'Cập nhật thông tin tài khoản thành công',
            user: {
                _id: user._id,
                name: user.name || user.full_name,
                full_name: user.full_name,
                role: user.role,
                email: user.email,
                username: user.username,
                phone_number: user.phone_number || '',
                avatarUrl: user.avatarUrl || '',
                dob: user.dob || '',
                gender: user.gender || '',
                address: user.address || '',
                created_at: user.created_at || user.createdAt || ''
            }
        });
    } catch (error) {
        console.error("Lỗi cập nhật người dùng:", error);
        res.status(500).json({ success: false, message: 'Lỗi hệ thống khi cập nhật thông tin' });
    }
});

// API Đổi mật khẩu có kiểm tra mật khẩu cũ
router.put('/:id/change-password', async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    try {
        const bcrypt = require('bcrypt');
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
        }

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới' });
        }

        // So sánh mật khẩu cũ bằng bcrypt
        const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
        if (!isMatch) {
            return res.status(400).json({ success: false, message: 'Mật khẩu hiện tại không chính xác' });
        }

        // Cập nhật mật khẩu mới (Pre-save hook trong user model sẽ tự mã hóa)
        user.password_hash = newPassword;
        await user.save();

        res.json({ success: true, message: 'Đổi mật khẩu thành công!' });
    } catch (error) {
        console.error("Lỗi đổi mật khẩu:", error);
        res.status(500).json({ success: false, message: 'Lỗi hệ thống khi đổi mật khẩu' });
    }
});

module.exports = router;



