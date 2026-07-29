<script setup>
import { ref } from 'vue';
import { toast } from 'vue3-toastify';
import 'vue3-toastify/dist/index.css';

const props = defineProps({
  property: { type: Object, required: true },
  propertyId: { type: String, required: true },
  contacts: { type: Array, default: () => [] }
});

defineEmits(['goBack']);

const activeImageIndex = ref(0);

const formatPrice = (price) => {
  if (!price) return 'Liên hệ';
  if (price >= 1000000000) {
    return (price / 1000000000).toFixed(1) + ' Tỷ';
  } else if (price >= 1000000) {
    return (price / 1000000).toFixed(0) + ' Triệu';
  }
  return price.toLocaleString('vi-VN') + ' VNĐ';
};

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('vi-VN');
};

const formatTime = (timeStr) => {
  if (!timeStr) return '';
  return new Date(timeStr).toLocaleString('vi-VN');
};

const isCopied = ref(false);

// Hàm xử lý sao chép liên kết
const copyLink = async () => {
  try {
    // Lấy đường link hiện tại của trang web
    const currentUrl = window.location.href; 
    
    // Yêu cầu trình duyệt lưu link vào bộ nhớ tạm (Clipboard)
    await navigator.clipboard.writeText(currentUrl);

    // Bắn thông báo thành công màu xanh lá cực đẹp
    toast.success("Đã sao chép liên kết!", {
      autoClose: 2000,
      position: 'top-right',
      theme: 'colored'
    });

    // Đổi icon + chữ tạm thời
    isCopied.value = true;
    setTimeout(() => {
      isCopied.value = false;
    }, 2000);

  } catch (err) {
    // Phòng hờ trường hợp trình duyệt cũ không hỗ trợ
    toast.error("Không thể sao chép liên kết. Vui lòng thử lại!", {
      autoClose: 3000,
      position: 'top-right',
      theme: 'colored'
    });
  }
};
</script>


<template>
  <div class="property-detail-page">
    <header class="detail-header">
      <div class="header-left">
        <button @click="$emit('goBack')" class="btn-back">
          <i class="fa-solid fa-arrow-left"></i> Quay lại
        </button>
        <span class="property-code">Mã tin: #{{ propertyId.substring(propertyId.length - 6).toUpperCase() }}</span>
      </div>
      <div class="header-right">
        <button class="btn-share" @click="copyLink" title="Chia sẻ dự án này">
          <i :class="isCopied ? 'fa-solid fa-check' : 'fa-solid fa-link'"></i>
        </button>

        <span class="status-badge" :class="property?.status === 'Chờ phê duyệt' ? 'warning' : 'success'">
          {{ property?.status || 'Chờ phê duyệt' }}
        </span>
      </div>
    </header>

    <div class="detail-container">
      <!-- Main Content Left (Details) -->
      <div class="detail-main">
        
        <!-- Image Slider / Gallery -->
        <div class="image-gallery" v-if="property.images && property.images.length > 0">
          <div class="main-image-container">
            <img :src="`http://localhost:5000/${property.images[activeImageIndex]}`" alt="Property Image" class="main-image">
          </div>
          <div class="thumbnail-row" v-if="property.images.length > 1">
            <div 
              v-for="(img, idx) in property.images" 
              :key="idx" 
              class="thumb-wrapper"
              :class="{ active: idx === activeImageIndex }"
              @click="activeImageIndex = idx"
            >
              <img :src="`http://localhost:5000/${img}`" alt="Thumb">
            </div>
          </div>
        </div>

        <!-- Property Title and Pricing -->
        <div class="property-title-section">
          <h1 class="property-title">{{ property.title }}</h1>
          <p class="property-address"><i class="fa-solid fa-location-dot"></i> {{ property.location?.address }}</p>
          
          <div class="price-area-grid">
            <div class="price-box">
              <span class="label">Mức giá</span>
              <span class="value">{{ formatPrice(property.price) }}</span>
            </div>
            <div class="area-box">
              <span class="label">Diện tích</span>
              <span class="value">{{ property.area }} m²</span>
            </div>
            <div class="type-box">
              <span class="label">Loại tin</span>
              <span class="value">{{ property.transaction_type === 'sale' ? 'Bán nhà đất' : 'Cho thuê' }}</span>
            </div>
          </div>
        </div>

        <!-- Detail Attributes -->
        <div class="property-info-section">
          <h3 class="section-title">Thông tin chi tiết</h3>
          <div class="info-grid">
            <div class="info-item">
              <i class="fa-solid fa-bed"></i>
              <span class="info-label">Số phòng ngủ:</span>
              <span class="info-val">{{ property.bedrooms || 0 }} phòng</span>
            </div>
            <div class="info-item">
              <i class="fa-solid fa-bath"></i>
              <span class="info-label">Số phòng tắm:</span>
              <span class="info-val">{{ property.bathrooms || 0 }} phòng</span>
            </div>
            <div class="info-item">
              <i class="fa-solid fa-house"></i>
              <span class="info-label">Phân loại:</span>
              <span class="info-val">{{ property.property_type }}</span>
            </div>
            <div class="info-item">
              <i class="fa-solid fa-calendar-day"></i>
              <span class="info-label">Ngày đăng:</span>
              <span class="info-val">{{ formatDate(property.createdAt) }}</span>
            </div>
          </div>
        </div>

        <!-- Features list -->
        <div class="property-features-section" v-if="property.features && property.features.length > 0">
          <h3 class="section-title">Tiện ích nổi bật</h3>
          <div class="features-list">
            <span v-for="feat in property.features" :key="feat" class="feature-tag">
              <i class="fa-solid fa-circle-check"></i> {{ feat }}
            </span>
          </div>
        </div>

        <!-- Description -->
        <div class="property-description-section">
          <h3 class="section-title">Mô tả thông tin</h3>
          <div class="description-content">
            {{ property.description || 'Không có mô tả chi tiết cho bất động sản này.' }}
          </div>
        </div>

      </div>

      <!-- Right Column: Interested Contacts / Customers (Owner View) -->
      <div class="detail-sidebar">
        <div class="sidebar-box contacts-box">
          <h3 class="box-title"><i class="fa-solid fa-users"></i> Khách hàng Quan tâm</h3>
          
          <div class="contacts-list" v-if="contacts.length > 0">
            <div v-for="c in contacts" :key="c._id" class="contact-card">
              <div class="contact-user-info">
                <strong class="contact-name">{{ c.sender_name }}</strong>
                <span class="contact-time">{{ formatTime(c.created_at) }}</span>
              </div>
              <div class="contact-details">
                <p><i class="fa-solid fa-phone"></i> Số ĐT: <strong>{{ c.sender_phone }}</strong></p>
                <p v-if="c.sender_email"><i class="fa-solid fa-envelope"></i> Email: {{ c.sender_email }}</p>
                <p class="contact-msg" v-if="c.message">💬 Lời nhắn: <em>{{ c.message }}</em></p>
              </div>
            </div>
          </div>

          <div v-else class="no-contacts">
            <i class="fa-solid fa-user-clock no-contacts-icon"></i>
            <p>Chưa có khách hàng nào gửi thông tin quan tâm.</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>



<style scoped>
.btn-share{
  border: none;              /* Xóa viền đen bao quanh */
  background: transparent;   /* Xóa màu nền xám mặc định, làm cho nút trong suốt */
  outline: none;             /* Xóa cái viền màu xanh/đen mờ hiện ra khi bạn click chuột vào */
  cursor: pointer;           /* Biến con trỏ chuột thành hình bàn tay khi di chuột qua */
  padding-right: 10px;
}

.property-detail-page {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  background-color: #f8fafc;
  min-height: 100vh;
  color: #1e293b;
}

.detail-header {
  background-color: white;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 30px;
  height: 65px;
  position: sticky;
  top: 0;
  z-index: 100;
  box-shadow: 0 2px 5px rgba(0,0,0,0.02);
}

.btn-back {
  background: none;
  border: 1px solid #cbd5e1;
  padding: 8px 16px;
  border-radius: 6px;
  font-weight: 600;
  color: #475569;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s;
}
.btn-back:hover {
  background-color: #f1f5f9;
  color: #ef4444;
  border-color: #ef4444;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 20px;
}

.property-code {
  font-weight: 700;
  color: #64748b;
  font-size: 14px;
}

.status-badge {
  padding: 5px 12px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 600;
}
.status-badge.warning {
  background-color: #fef3c7;
  color: #d97706;
}
.status-badge.success {
  background-color: #d1fae5;
  color: #059669;
}

.detail-container {
  max-width: 1200px;
  margin: 30px auto;
  padding: 0 20px;
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: 30px;
}

.detail-main {
  background-color: white;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 30px;
  box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02);
}

.image-gallery {
  margin-bottom: 30px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.main-image-container {
  width: 100%;
  height: 400px;
  border-radius: 10px;
  overflow: hidden;
  background-color: #f1f5f9;
}

.main-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.thumbnail-row {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding-bottom: 5px;
}

.thumb-wrapper {
  width: 90px;
  height: 60px;
  border-radius: 6px;
  overflow: hidden;
  cursor: pointer;
  border: 2px solid transparent;
  flex-shrink: 0;
  transition: border-color 0.2s;
}
.thumb-wrapper img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.thumb-wrapper.active {
  border-color: #ef4444;
}

.property-title-section {
  border-bottom: 1px solid #f1f5f9;
  padding-bottom: 24px;
  margin-bottom: 24px;
}

.property-title {
  font-size: 24px;
  font-weight: 700;
  color: #1e293b;
  margin: 0 0 10px 0;
  line-height: 1.4;
}

.property-address {
  color: #64748b;
  font-size: 15px;
  margin: 0 0 20px 0;
}
.property-address i {
  color: #ef4444;
}

.price-area-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;
}

.price-box, .area-box, .type-box {
  background-color: #f8fafc;
  padding: 16px;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  border: 1px solid #f1f5f9;
}

.price-box .label, .area-box .label, .type-box .label {
  font-size: 13px;
  color: #94a3b8;
  font-weight: 500;
}
.price-box .value {
  color: #ef4444;
  font-size: 20px;
  font-weight: 700;
}
.area-box .value, .type-box .value {
  color: #334155;
  font-size: 18px;
  font-weight: 700;
}

.section-title {
  font-size: 18px;
  font-weight: 700;
  color: #1e293b;
  border-left: 4px solid #ef4444;
  padding-left: 12px;
  margin: 0 0 20px 0;
}

.property-info-section, .property-features-section, .property-description-section {
  border-bottom: 1px solid #f1f5f9;
  padding-bottom: 24px;
  margin-bottom: 24px;
}
.property-description-section {
  border-bottom: none;
  padding-bottom: 0;
  margin-bottom: 0;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 15px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 15px;
}
.info-item i {
  color: #64748b;
  font-size: 16px;
  width: 20px;
  text-align: center;
}
.info-label {
  color: #64748b;
}
.info-val {
  font-weight: 600;
  color: #1e293b;
}

.features-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.feature-tag {
  background-color: #f1f5f9;
  color: #475569;
  padding: 8px 16px;
  border-radius: 30px;
  font-size: 14px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}
.feature-tag i {
  color: #059669;
}

.description-content {
  line-height: 1.6;
  color: #475569;
  font-size: 15px;
  white-space: pre-line;
}

.detail-sidebar {
  display: flex;
  flex-direction: column;
  gap: 30px;
}

.sidebar-box {
  background-color: white;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02);
}

.box-title {
  font-size: 16px;
  font-weight: 700;
  margin: 0 0 16px 0;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #1e293b;
}
.box-title i {
  color: #ef4444;
}

.contacts-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
  max-height: 350px;
  overflow-y: auto;
  padding-right: 5px;
}

.contact-card {
  border-bottom: 1px solid #f1f5f9;
  padding-bottom: 12px;
}
.contact-card:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.contact-user-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}
.contact-name {
  font-size: 14px;
  color: #1e293b;
}
.contact-time {
  font-size: 11px;
  color: #94a3b8;
}

.contact-details p {
  margin: 3px 0;
  font-size: 13px;
  color: #64748b;
}
.contact-msg {
  background-color: #f8fafc;
  padding: 6px 10px;
  border-radius: 4px;
  margin-top: 5px !important;
}

.no-contacts {
  text-align: center;
  padding: 30px 10px;
  color: #94a3b8;
}
.no-contacts-icon {
  font-size: 36px;
  color: #cbd5e1;
  margin-bottom: 10px;
}
</style>
