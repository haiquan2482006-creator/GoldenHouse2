const mongoose = require('mongoose');
const bcrypt = require('bcrypt'); // Thêm thư viện mã hóa vào Model

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    full_name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password_hash: { type: String, required: true },
    phone_number: { type: String, default: '' },
    avatarUrl: { type: String, default: '' },
    dob: { type: String, default: '' },
    gender: { type: String, default: '' },
    address: { type: String, default: '' },
    role: { type: String, default: 'user' },
    isLocked: { type: Boolean, default: false },
    lockReason: { type: String },
    lockUntil: { type: Date },
    lockHistory: [{
        lockedAt: { type: Date, default: Date.now },
        durationMinutes: { type: Number },
        reason: { type: String },
        unlockAt: { type: Date }
    }],
    created_at: { type: Date, default: Date.now }
}, {
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    timestamps: true
});

// ==========================================
// VIRTUALS: Cầu nối tương thích với Frontend cũ
// ==========================================
userSchema.virtual('name')
    .get(function () { return this.full_name; })
    .set(function (v) { this.full_name = v; });

userSchema.virtual('password')
    .get(function () { return this.password_hash; })
    .set(function (v) { this.password_hash = v; });

userSchema.virtual('Phonenumber')
    .get(function () { return this.phone_number; })
    .set(function (v) { this.phone_number = v; });

// ==========================================
// MIDDLEWARE: Tự động mã hóa mật khẩu trước khi lưu
// ==========================================
userSchema.pre('save', async function (next) {
    // Nếu mật khẩu không bị thay đổi (VD: user chỉ cập nhật tên, sđt) thì bỏ qua, không mã hóa lại
    if (!this.isModified('password_hash')) {
        return next();
    }

    try {
        // Tạo "muối" và mã hóa mật khẩu
        const salt = await bcrypt.genSalt(10);
        this.password_hash = await bcrypt.hash(this.password_hash, salt);
        next(); // Mã hóa xong, cho phép lưu vào Database
    } catch (error) {
        next(error); // Nếu có lỗi thì báo ra
    }
});

module.exports = mongoose.model('User', userSchema, 'users');