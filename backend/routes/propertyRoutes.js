const express = require('express');
const router = express.Router();
const Property = require('../models/Property');
const multer = require('multer');
const path = require('path');

// 1. Cấu hình nơi lưu trữ ảnh (Storage)
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/'); // Ảnh sẽ được lưu vào thư mục uploads/ ở gốc dự án backend
  },
  filename: function (req, file, cb) {
    // Đặt tên file là: thời-gian-hiện-tại-tên-gốc.jpg (để tránh trùng tên)
    cb(null, Date.now() + '-' + file.originalname);
  }
});

// Kiểm tra định dạng file (chỉ cho phép ảnh)
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Chỉ được phép tải lên định dạng hình ảnh!'), false);
  }
};

const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter 
});

// --- CÁC API ---

// 2. API Lấy tất cả danh sách nhà
router.get('/', async (req, res) => {
  try {
    const properties = await Property.find().sort({ createdAt: -1 }); // Hiện tin mới nhất lên đầu
    res.json(properties);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 3. API Đăng tin mới (Kèm tải ảnh trực tiếp)
// 'image' là tên của field mà bạn sẽ gửi từ Frontend (FormData)
router.post('/', upload.single('image'), async (req, res) => {
  try {
    // Lấy thông tin từ body (text)
    const { title, description, address, price, area, category, transaction_type, property_type, district, city } = req.body;
    
    // Xử lý link ảnh: Nếu có file tải lên, ta tạo đường dẫn URL cho nó
    let imagePath = '';
    if (req.file) {
        // Chỉ lưu 'uploads/ten-file', không lưu cả cái http:// localhost...
        imagePath = `uploads/${req.file.filename}`; 
    }

    const newProperty = new Property({
        title,
        description,
        price,
        area,
        // Cấu trúc mới theo ERD
        property_type: property_type || category, // Ưu tiên property_type, fallback sang category
        transaction_type: transaction_type || 'Bán', // Mặc định là Bán nếu không gửi
        location: {
            address: address,
            district: district || '',
            city: city || ''
        },
        status: 'available',
        created_at: Date.now(),

        // Dữ liệu cũ để tương thích ngược
        address,
        category: category || property_type,
        images: imagePath ? [imagePath] : [],
        createdAt: Date.now()
    });

    const savedProperty = await newProperty.save();
    res.status(201).json(savedProperty);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;