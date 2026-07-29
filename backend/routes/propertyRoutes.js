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
        const properties = await Property.find().populate('propertyImages').sort({ createdAt: -1 }); // Hiện tin mới nhất lên đầu
        res.json(properties);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 5. API Cập nhật bài đăng (PUT)
router.put('/:id', upload.array('images', 10), async (req, res) => {
    try {
        const propertyId = req.params.id;
        const { title, description, price, deletedImageIds } = req.body;

        // BƯỚC A: Cập nhật thông tin chữ (Text)
        const property = await Property.findById(propertyId);
        if (!property) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bài đăng' });
        }

        if (title) property.title = title;
        if (description) property.description = description;
        if (price) property.price = Number(price);

        await property.save();

        // BƯỚC B: Tạo thông báo cho CHÍNH người sở hữu bài đăng khi bài viết được cập nhật
        try {
            const Notification = require('../models/notification');
            const newNotif = new Notification({
                user_id: property.user_id,
                property_id: property._id,
                title: 'Bài đăng đã được cập nhật',
                message: `Bài đăng "${property.title}" của bạn đã được cập nhật thông tin thành công.`
            });
            await newNotif.save();
        } catch (notifErr) {
            console.error("Lỗi tạo thông báo cập nhật:", notifErr);
        }

        // BƯỚC B: Xử lý xóa ảnh cũ (nếu người dùng có bấm nút thùng rác)
        if (deletedImageIds) {
            // Frontend gửi lên dạng chuỗi JSON String, phải parse nó ra thành Mảng
            const parsedDeletedIds = JSON.parse(deletedImageIds);

            if (parsedDeletedIds.length > 0) {
                for (const imgId of parsedDeletedIds) {
                    const imgDoc = await PropertyImage.findById(imgId);
                    if (imgDoc) {
                        // 1. Xóa file ảnh vật lý trong thư mục uploads/
                        const filePath = path.join(__dirname, '../', imgDoc.image_url);
                        if (fs.existsSync(filePath)) {
                            fs.unlinkSync(filePath);
                        }
                        // 2. Xóa bản ghi trong Database
                        await PropertyImage.findByIdAndDelete(imgId);
                    }
                }
            }
        }

        // BƯỚC C: Lưu thêm ảnh mới (nếu người dùng có upload thêm)
        if (req.files && req.files.length > 0) {
            const imageDocs = req.files.map((file) => ({
                property_id: propertyId,
                image_url: `uploads/${file.filename}`,
                is_thumbnail: false // Ảnh mới up lên mặc định không phải ảnh bìa
            }));
            await PropertyImage.insertMany(imageDocs);
        }

        res.json({ success: true, message: 'Cập nhật bài đăng thành công!' });
    } catch (error) {
        console.error("Lỗi cập nhật bài đăng:", error);
        res.status(500).json({ success: false, message: 'Lỗi hệ thống khi cập nhật bài đăng' });
    }
});

module.exports = router;