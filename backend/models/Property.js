const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({
    // THÊM required: true để bắt buộc bài đăng phải thuộc về 1 user
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    
    title: { type: String, required: true },
    description: { type: String },
    transaction_type: { type: String }, // e.g., "Bán", "Cho thuê"
    property_type: { type: String },    // e.g., "Nhà bán", "Căn hộ chung cư"
    price: { type: Number, required: true },
    area: { type: Number },
    location: {
        address: { type: String },
        district: { type: String },
        city: { type: String }
    },
    features: { type: [String], default: [] },
    bedrooms: { type: Number },
    bathrooms: { type: Number },
    
    // TÙY CHỈNH LẠI: Đồng bộ trạng thái bằng tiếng Việt (nếu Frontend dùng tiếng Việt)
    status: { 
        type: String, 
        default: 'Chờ phê duyệt',
        enum: ['Chờ phê duyệt','Đang Mở Bán','Đã bán', 'Đã cho thuê', 'Tạm ngưng', 'Đã xóa'] // Khóa chặt giá trị
    },
    views: { type: Number, default: 0 },
    created_at: { type: Date, default: Date.now }
}, {
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ==========================================
// VIRTUALS & CẦU NỐI
// ==========================================

// Kết nối với bảng PropertyImage để kéo danh sách ảnh về
propertySchema.virtual('propertyImages', {
    ref: 'PropertyImage',
    localField: '_id',
    foreignField: 'property_id'
});

// Tương thích: Lấy địa chỉ cụ thể
propertySchema.virtual('address')
    .get(function() {
        return this.location ? this.location.address : '';
    })
    .set(function(v) {
        if (!this.location) this.location = {};
        this.location.address = v;
    });

// Tương thích: Đổi tên biến property_type thành category
propertySchema.virtual('category')
    .get(function() {
        return this.property_type;
    })
    .set(function(v) {
        this.property_type = v;
    });

// Tương thích: Trả về một mảng chứa toàn bộ link ảnh để Vue.js dễ render
propertySchema.virtual('images')
    .get(function() {
        if (this.propertyImages) {
            return this.propertyImages.map(img => img.image_url);
        }
        return [];
    });

// Tương thích: createdAt
propertySchema.virtual('createdAt')
    .get(function() {
        return this.created_at;
    })
    .set(function(v) {
        this.created_at = v;
    });

module.exports = mongoose.model('Property', propertySchema, 'properties');