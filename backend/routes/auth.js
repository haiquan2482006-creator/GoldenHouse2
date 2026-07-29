const express = require('express');
const router = express.Router(); // ĐÂY LÀ DÒNG BẠN BỊ THIẾU GÂY RA LỖI
const bcrypt = require('bcrypt');
const User = require('../models/user');

// ==========================================
// API ĐĂNG NHẬP
// ==========================================
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    
    try {
        // 1. Chỉ tìm user bằng username
        const user = await User.findOne({ username: username }); 
        
        if (!user) {
            return res.status(401).json({ success: false, message: "Sai tài khoản hoặc mật khẩu" });
        }

        // 2. Dùng bcrypt so sánh mật khẩu
        const validPassword = await bcrypt.compare(password, user.password_hash);
        
        if (!validPassword) {
            return res.status(401).json({ success: false, message: "Sai tài khoản hoặc mật khẩu" });
        }

        // 3. Kiểm tra khóa tài khoản
        if (user.isLocked) {
            if (user.lockUntil && user.lockUntil > Date.now()) {
                const timeStr = new Date(user.lockUntil).toLocaleString('vi-VN');
                return res.status(403).json({
                    success: false,
                    message: `Tài khoản của bạn đã bị khóa. Lý do: ${user.lockReason || 'Không có'}. Mở khóa lúc: ${timeStr}`
                });
            } else {
                // Quá hạn khóa -> Tự động mở khóa
                user.isLocked = false;
                user.lockReason = undefined;
                user.lockUntil = undefined;
                await user.save();
            }
        }

        // 4. Đăng nhập thành công
        res.status(200).json({ 
            success: true, 
            message: "Đăng nhập thành công", 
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
                created_at: user.created_at || user.createdAt || ''
            } 
        });
        
    } catch (error) {
        console.error("Lỗi đăng nhập:", error);
        res.status(500).json({ success: false, message: "Lỗi hệ thống" });
    }
});


// ==========================================
// API ĐĂNG KÝ
// ==========================================
router.post('/register', async (req, res) => {
    const { email, username, name, password, phonenumber } = req.body;
    
    try {
        const existingUsername = await User.findOne({ username: username });
        if (existingUsername) {
            return res.status(400).json({ success: false, message: "Tên đăng nhập này đã tồn tại!" });
        }

        const existingEmail = await User.findOne({ email: email });
        if (existingEmail) {
            return res.status(400).json({ success: false, message: "Email này đã được sử dụng!" });
        }

        // Tạo user mới (Gán thẳng password, file models/user.js sẽ tự động mã hóa)
        const newUser = new User({
            email: email,
            username: username,
            full_name: name,               
            password_hash: password, 
            phone_number: phonenumber      
        });
        
        await newUser.save(); 

        res.status(201).json({ success: true, message: "Đăng ký thành công!" });
    } catch (error) {
        console.error("Lỗi đăng ký:", error);
        res.status(500).json({ success: false, message: "Lỗi hệ thống khi đăng ký" });
    }
});

// Xuất router ra để file server.js có thể gọi được
module.exports = router;