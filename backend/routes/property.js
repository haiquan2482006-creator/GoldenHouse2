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

        // Kiểm tra tài khoản người dùng có bị khóa không
        const User = require('../models/user');
        const postingUser = await User.findById(user_id);
        if (postingUser && postingUser.isLocked && postingUser.lockUntil && new Date(postingUser.lockUntil) > new Date()) {
            const timeStr = new Date(postingUser.lockUntil).toLocaleString('vi-VN');
            return res.status(403).json({
                success: false,
                message: `Tài khoản của bạn đang bị khóa tạm thời. Lý do: ${postingUser.lockReason || 'Vi phạm điều khoản'}. Mở khóa lúc: ${timeStr}`
            });
        }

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

        // Tạo thông báo cho CHÍNH người sở hữu bài đăng khi bài được Admin duyệt
        try {
            const Notification = require('../models/notification');
            
            // 1. Xóa tất cả các thông báo không phải của chủ bài đăng này (nếu từng tạo broadcast nhầm trước đó)
            await Notification.deleteMany({
                property_id: property._id,
                user_id: { $ne: property.user_id }
            });

            // 2. Tạo duy nhất 1 thông báo cho CHÍNH CHỦ BÀI ĐĂNG (property.user_id)
            const existingNotif = await Notification.findOne({
                user_id: property.user_id,
                property_id: property._id,
                title: 'Bài đăng đã được phê duyệt thành công'
            });

            if (!existingNotif) {
                const newNotif = new Notification({
                    user_id: property.user_id,
                    property_id: property._id,
                    title: 'Bài đăng đã được phê duyệt thành công',
                    message: `Bài đăng "${property.title}" của bạn đã được Admin phê duyệt thành công và đang hiển thị!`
                });
                await newNotif.save();
            }
        } catch (notifErr) {
            console.error("Lỗi tạo thông báo khi duyệt bài:", notifErr);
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
                property_id: property._id,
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

        // Tạo thông báo cho CHÍNH người sở hữu bài đăng khi cập nhật/khôi phục trạng thái
        try {
            const Notification = require('../models/notification');
            const isRestored = status === 'Đang Mở Bán';
            const newNotif = new Notification({
                user_id: property.user_id,
                property_id: property._id,
                title: isRestored ? 'Bài đăng đã được khôi phục' : 'Trạng thái bài đăng đã thay đổi',
                message: isRestored
                    ? `Bài đăng "${property.title}" của bạn đã được Admin khôi phục và tiếp tục hiển thị!`
                    : `Bài đăng "${property.title}" của bạn vừa được cập nhật trạng thái thành "${status}".`
            });
            await newNotif.save();
        } catch (notifErr) {
            console.error("Lỗi tạo thông báo khi cập nhật trạng thái:", notifErr);
        }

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

// 9. API Lấy chi tiết 1 bài đăng
router.get('/:id', async (req, res) => {
    try {
        const property = await Property.findById(req.params.id).populate('propertyImages').populate('user_id');
        if (!property) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bài đăng' });
        }
        res.json(property);
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// 10. API Cập nhật bài đăng bất động sản (Giá tiền, thông tin chi tiết, mô tả, vị trí, ảnh...)
router.put('/:id', upload.array('images', 10), async (req, res) => {
    try {
        const { title, description, transaction_type, property_type, price, area, bedrooms, bathrooms, location, features } = req.body;

        const property = await Property.findById(req.params.id);
        if (!property) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bài đăng' });
        }

        if (title !== undefined) property.title = title;
        if (description !== undefined) property.description = description;
        if (transaction_type !== undefined) property.transaction_type = transaction_type;
        if (property_type !== undefined) property.property_type = property_type;
        if (price !== undefined) property.price = Number(price);
        if (area !== undefined) property.area = Number(area);
        if (bedrooms !== undefined) property.bedrooms = Number(bedrooms);
        if (bathrooms !== undefined) property.bathrooms = Number(bathrooms);

        if (location) {
            property.location = typeof location === 'string' ? JSON.parse(location) : location;
        }

        if (features) {
            property.features = typeof features === 'string' ? JSON.parse(features) : features;
        }

        await property.save();

        // Tạo thông báo cho CHÍNH người sở hữu bài đăng khi bài đăng được cập nhật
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

        // Xóa các ảnh cũ người dùng yêu cầu gỡ
        if (req.body.deletedImageIds) {
            try {
                const idsToDelete = typeof req.body.deletedImageIds === 'string' 
                    ? JSON.parse(req.body.deletedImageIds) 
                    : req.body.deletedImageIds;
                if (Array.isArray(idsToDelete) && idsToDelete.length > 0) {
                    await PropertyImage.deleteMany({ _id: { $in: idsToDelete } });
                }
            } catch (err) {
                console.error("Lỗi xóa ảnh cũ:", err);
            }
        }

        // Lưu ảnh mới nếu có
        if (req.files && req.files.length > 0) {
            const imageDocs = req.files.map((file, index) => ({
                property_id: property._id,
                image_url: `uploads/${file.filename}`,
                is_thumbnail: index === 0
            }));
            await PropertyImage.insertMany(imageDocs);
        }

        res.json({ success: true, message: 'Cập nhật bài đăng thành công!', data: property });
    } catch (error) {
        console.error("Lỗi Cập nhật bài đăng:", error);
        res.status(500).json({ success: false, message: 'Lỗi hệ thống khi cập nhật bài đăng' });
    }
});

module.exports = router;