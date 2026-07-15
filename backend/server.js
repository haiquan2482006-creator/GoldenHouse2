const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const Parser = require('rss-parser'); 
const path = require('path');
require('dotenv').config();

const app = express();

// Gọi các file xử lý API
const propertyRoutes = require('./routes/propertyRoutes'); 
const authRoutes = require('./routes/auth');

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
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ Connected to MongoDB Atlas'))
    .catch(err => console.error('❌ Database error:', err));

// ==========================================
// 4. KÍCH HOẠT CÁC ĐƯỜNG DẪN API (ROUTES)
// ==========================================
app.use('/api/properties', propertyRoutes); // API liên quan đến Bài đăng
app.use('/api', authRoutes);                // API liên quan đến Đăng ký/Đăng nhập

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