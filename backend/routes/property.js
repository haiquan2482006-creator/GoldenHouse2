const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const Property = require('../models/Property');
const PropertyImage = require('../models/PropertyImage');

// 1. Tạo thư mục 'uploads' nếu chưa có để chứa ảnh
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// 2. Cấu hình Multer (Nơi lưu ảnh và tên ảnh)
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/'); 
    },
    filename: function (req, file, cb) {
        // Đổi tên ảnh để không bị trùng (Thêm thời gian hiện tại vào trước tên gốc)
        cb(null, Date.now() + '-' + file.originalname.replace(/\s/g, ''));
    }
});
const upload = multer({ storage: storage });

// 3. API xử lý Đăng tin mới (Nhận tối đa 10 ảnh)
router.post('/', upload.array('images', 10), async (req, res) => {
    try {
        const { user_id, title, description, transaction_type, property_type, price, area, bedrooms, bathrooms, status, location, features } = req.body;

        // Chuyển lại chuỗi JSON thành Object (Do frontend gửi lên bằng formData)
        const parsedLocation = JSON.parse(location);
        const parsedFeatures = JSON.parse(features);

        // BƯỚC A: Lưu thông tin vào bảng properties
        const newProperty = new Property({
            user_id: user_id, 
            title,
            description,
            transaction_type,
            property_type,
            price: Number(price),
            area: Number(area),
            bedrooms: Number(bedrooms),
            bathrooms: Number(bathrooms),
            status,
            location: parsedLocation,
            features: parsedFeatures
        });

        const savedProperty = await newProperty.save();

        // BƯỚC B: Lưu link ảnh vào bảng property_images
        if (req.files && req.files.length > 0) {
            const imageDocs = req.files.map((file, index) => ({
                property_id: savedProperty._id,
                // Tạo đường link trỏ thẳng tới ảnh
                image_url: `uploads/${file.filename}`, 
                is_thumbnail: index === 0 // Ảnh đầu tiên tự động làm ảnh bìa
            }));
            await PropertyImage.insertMany(imageDocs);
        }

        res.status(201).json({ success: true, message: 'Đăng bài thành công!' });
    } catch (error) {
        console.error("Lỗi Đăng tin:", error);
        res.status(500).json({ success: false, message: 'Lỗi hệ thống khi đăng tin' });
    }
});

// 4. API Lấy tất cả danh sách nhà
router.get('/', async (req, res) => {
    try {
        const properties = await Property.find().populate('propertyImages').populate('user_id').sort({ createdAt: -1 }); // Hiện tin mới nhất lên đầu
        res.json(properties);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 5. API phê duyệt bài đăng
router.put('/:id/approve', async (req, res) => {
    try {
        const property = await Property.findByIdAndUpdate(
            req.params.id,
            { status: 'Đang Mở Bán' },
            { new: true }
        );
        if (!property) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bài đăng' });
        }
        res.json({ success: true, message: 'Phê duyệt bài đăng thành công', data: property });
    } catch (error) {
        console.error("Lỗi duyệt bài:", error);
        res.status(500).json({ success: false, message: 'Lỗi hệ thống khi duyệt bài' });
    }
});

// 6. API xóa bài đăng (Soft delete - update status sang 'Đã xóa')
router.delete('/:id', async (req, res) => {
    const { reason } = req.body;
    try {
        const property = await Property.findById(req.params.id);
        if (!property) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bài đăng' });
        }

        // Tạo thông báo nếu có lý do xóa (tức là xóa bởi admin)
        if (reason) {
            const Notification = require('../models/notification');
            const newNotif = new Notification({
                user_id: property.user_id,
                title: 'Bài đăng đã bị xóa bởi Admin',
                message: `Bài đăng "${property.title}" của bạn đã bị xóa. Lý do: ${reason}`
            });
            await newNotif.save();
        }

        // Cập nhật trạng thái thành 'Đã xóa' thay vì dùng findByIdAndDelete
        property.status = 'Đã xóa';
        await property.save();

        res.json({ success: true, message: 'Xóa bài đăng thành công' });
    } catch (error) {
        console.error("Lỗi xóa bài:", error);
        res.status(500).json({ success: false, message: 'Lỗi hệ thống khi xóa bài' });
    }
});

// 7. API cập nhật trạng thái bài đăng (Ví dụ: 'Đã bán')
router.put('/:id/status', async (req, res) => {
    const { status } = req.body;
    try {
        const property = await Property.findById(req.params.id);
        if (!property) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bài đăng' });
        }

        property.status = status;
        await property.save();

        res.json({ success: true, message: 'Cập nhật trạng thái thành công', data: property });
    } catch (error) {
        console.error("Lỗi cập nhật trạng thái:", error);
        res.status(500).json({ success: false, message: 'Lỗi hệ thống khi cập nhật trạng thái' });
    }
});

// 8. API tăng lượt xem bài đăng
router.put('/:id/view', async (req, res) => {
    try {
        const property = await Property.findByIdAndUpdate(
            req.params.id,
            { $inc: { views: 1 } },
            { new: true }
        );
        if (!property) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bài đăng' });
        }
        res.json({ success: true, message: 'Tăng lượt xem thành công', views: property.views });
    } catch (error) {
        console.error("Lỗi tăng lượt xem:", error);
        res.status(500).json({ success: false, message: 'Lỗi hệ thống khi tăng lượt xem' });
    }
});

module.exports = router;