const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const Parser = require('rss-parser'); 
const path = require('path');
require('dotenv').config();

const app = express();

// Gọi các file xử lý API
const propertyRoutes = require('./routes/property'); 
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const notificationRoutes = require('./routes/notifications');
const contactRoutes = require('./routes/contactRoutes');

// ==========================================
// 1. MỞ CỬA BẢO MẬT (MIDDLEWARE) - PHẢI Ở TRÊN CÙNG
// ==========================================
app.use(cors()); // Mở cửa cho Frontend (cổng 5173) gửi dữ liệu vào
app.use(express.json()); // Cho phép hệ thống đọc được dữ liệu chữ (JSON)

// ==========================================
// 2. CẤU HÌNH THƯ MỤC TĨNH (XEM ẢNH)
// ==========================================
// Cho phép trình duyệt truy cập thư mục 'uploads' để lấy link ảnh hiện lên web
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ==========================================
// 3. KẾT NỐI DATABASE MONGODB
// ==========================================
// Hàm tự động tạo tài khoản Admin nếu chưa có
const seedAdmin = async () => {
    try {
        const User = require('./models/user');
        // Tìm kiếm theo vai trò hoặc tên đăng nhập để tránh trùng lặp
        const adminUser = await User.findOne({ $or: [{ role: 'admin' }, { username: 'admin' }] });
        if (!adminUser) {
            const newAdmin = new User({
                username: 'admin',
                full_name: 'Quản trị viên',
                email: 'admin@goldenhouse.com',
                password_hash: 'admin123', // Model sẽ tự động hash mật khẩu nhờ pre-save hook
                phone_number: '0123456789',
                role: 'admin'
            });
            await newAdmin.save();
            console.log('✅ Default Admin account created: admin / admin123');
        } else if (adminUser.role !== 'admin') {
            adminUser.role = 'admin';
            await adminUser.save();
            console.log('✅ Updated existing "admin" user to have "admin" role');
        } else {
            console.log('✅ Admin account already exists and is configured correctly');
        }
    } catch (err) {
        console.error('❌ Error seeding Admin:', err);
    }
};

mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log('✅ Connected to MongoDB Atlas');
        seedAdmin();
    })
    .catch(err => console.error('❌ Database error:', err));

// ==========================================
// 4. KÍCH HOẠT CÁC ĐƯỜNG DẪN API (ROUTES)
// ==========================================
app.use('/api/properties', propertyRoutes); // API liên quan đến Bài đăng
app.use('/api', authRoutes);                // API liên quan đến Đăng ký/Đăng nhập
app.use('/api/users', userRoutes);          // API liên quan đến Quản lý người dùng
app.use('/api/notifications', notificationRoutes); // API liên quan đến Thông báo
app.use('/api/contacts', contactRoutes);    // API liên quan đến Liên hệ/Quan tâm

// ==============================================================
// 5. LẤY TIN TỨC BẤT ĐỘNG SẢN TỪ BÁO VNEXPRESS
// ==============================================================
const parser = new Parser({
    customFields: {
        item: ['description'] 
    }
});

app.get('/api/news', async (req, res) => {
    try {
        const feed = await parser.parseURL('https://vnexpress.net/rss/bat-dong-san.rss');
        
        // Cắt lấy 6 tin mới nhất
        const topNews = feed.items.slice(0, 6).map(item => ({
            title: item.title,
            link: item.link,
            pubDate: item.pubDate,
            description: item.description 
        }));

        res.json({ success: true, data: topNews });
    } catch (error) {
        console.error("Lỗi lấy RSS:", error);
        res.status(500).json({ success: false, message: "Không thể lấy tin tức" });
    }
});

// ==========================================
// 6. KHỞI ĐỘNG SERVER
// ==========================================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));