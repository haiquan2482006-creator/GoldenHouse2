<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import axios from 'axios';
import { toast } from 'vue3-toastify';
import 'vue3-toastify/dist/index.css';
import { checkUserLockAndNotify } from '../utils/userLock';

const props = defineProps({
  property: { type: Object, required: true },
  propertyId: { type: String, required: true }
});

defineEmits(['goBack']);

const activeImageIndex = ref(0);

// Lấy user đăng nhập để prefill nếu có
const storedUser = localStorage.getItem('user');
const loggedInUser = storedUser ? JSON.parse(storedUser) : null;

// Favorite handling
const favorites = ref([]);

const getFavKey = () => {
  const storedUser = localStorage.getItem('user');
  if (storedUser) {
    try {
      const u = JSON.parse(storedUser);
      if (u && (u._id || u.username)) return `favorites_${u._id || u.username}`;
    } catch (e) {}
  }
  return 'favorites_guest';
};

const loadFavorites = () => {
  const key = getFavKey();
  const saved = localStorage.getItem(key);
  favorites.value = saved ? JSON.parse(saved) : [];
};

const isPropertyFavorited = (id) => {
  return favorites.value.some(fav => fav._id === id);
};

const toggleFavoriteProperty = (item) => {
  const storedUser = localStorage.getItem('user');
  if (!storedUser) {
    alert("Vui lòng đăng nhập để sử dụng chức năng yêu thích!");
    window.location.href = '/login';
    return;
  }

  // Kiểm tra tài khoản có bị khóa tạm thời hay không
  try {
    const userObj = JSON.parse(storedUser);
    if (checkUserLockAndNotify(userObj, 'thực hiện yêu thích dự án')) {
      return; // Bị khóa -> Chặn hành động
    }
  } catch (e) {}
  const key = getFavKey();
  const isFav = isPropertyFavorited(item._id);
  if (isFav) {
    favorites.value = favorites.value.filter(fav => fav._id !== item._id);
  } else {
    const favItem = typeof item === 'object' ? { ...item, favoritedAt: new Date().toISOString() } : item;
    favorites.value.push(favItem);
  }
  localStorage.setItem(key, JSON.stringify(favorites.value));
  window.dispatchEvent(new CustomEvent('favorites-updated', { detail: { id: item._id, isFavorited: !isFav } }));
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

onMounted(() => {
  loadFavorites();
  window.addEventListener('favorites-updated', loadFavorites);
});

onUnmounted(() => {
  window.removeEventListener('favorites-updated', loadFavorites);
});

const interestForm = ref({
  name: loggedInUser?.name || '',
  phone: loggedInUser?.phone_number || '',
  email: loggedInUser?.email || '',
  message: ''
});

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

const submitInterest = async () => {
  if (!loggedInUser) {
    alert("Bạn cần đăng nhập để gửi thông tin liên hệ!");
    window.location.href = '/login';
    return;
  }
  try {
    const payload = {
      property_id: props.propertyId,
      sender_name: interestForm.value.name,
      sender_phone: interestForm.value.phone,
      sender_email: interestForm.value.email,
      message: interestForm.value.message
    };
    const response = await axios.post('http://localhost:5000/api/contacts', payload);
    if (response.data.success) {
      alert("Bạn đã gửi thông tin quan tâm thành công đến người bán!");
      interestForm.value.message = '';
    }
  } catch (error) {
    console.error("Lỗi gửi liên hệ:", error);
    alert(error.response?.data?.message || "Lỗi gửi thông tin quan tâm");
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
      <div class="header-right" style="display: flex; align-items: center; gap: 15px;">
        <button class="btn-share" @click="copyLink" title="Chia sẻ dự án này">
          <i :class="isCopied ? 'fa-solid fa-check' : 'fa-solid fa-link'"></i>
          <span>{{ isCopied ? 'Đã sao chép' : 'Sao chép liên kết' }}</span>
        </button>

        <button class="btn-favorite-detail" :class="{ favorited: isPropertyFavorited(property._id) }" @click="toggleFavoriteProperty(property)">
          <i class="fa-solid fa-heart"></i>
          <span>{{ isPropertyFavorited(property._id) ? 'Đã yêu thích' : 'Lưu yêu thích' }}</span>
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

      <!-- Right Column: Seller Info and Contact Form (Visitor View) -->
      <div class="detail-sidebar">
        <!-- Section: Seller Profile Info -->
        <div class="sidebar-box seller-box">
          <h3 class="box-title"><i class="fa-solid fa-user-tie"></i> Thông tin Người đăng</h3>

          <div class="seller-profile-info">
            <img :src="`https://ui-avatars.com/api/?name=${property.user_id?.full_name || property.user_id?.username || 'Seller'}&background=3b82f6&color=fff`" alt="Seller Avatar" class="seller-avatar">
            <div class="seller-text-info">
              <strong class="seller-name">{{ property.user_id?.full_name || property.user_id?.username || 'Chủ nhà' }}</strong>
              <span class="seller-role">Người bán / Người đăng tin</span>
            </div>
          </div>

          <div class="seller-contact-details">
            <p class="seller-phone">
              <i class="fa-solid fa-phone-volume"></i> 
              <span>Điện thoại: </span>
              <strong>{{ property.user_id?.phone_number || 'Chưa cập nhật' }}</strong>
            </p>
            <p class="seller-email">
              <i class="fa-solid fa-envelope"></i> 
              <span>Email: </span>
              <span>{{ property.user_id?.email || 'Chưa cập nhật' }}</span>
            </p>
          </div>

          <div class="social-network">
            <a 
              v-if="property.user_id?.phone_number"
              :href="`https://zalo.me/${property.user_id.phone_number.replace(/\\s/g, '')}`" 
              target="_blank" 
              class="btn-zalo"
            >
              <img src="https://upload.wikimedia.org/wikipedia/commons/9/91/Icon_of_Zalo.svg" alt="Zalo" class="zalo-icon">
              Chat Zalo ngay
            </a>
            
            <button v-else class="btn-zalo disabled" disabled>
              Chưa có số Zalo
            </button>
          </div>
        </div>

        <!-- Section: Contact Form -->
        <div class="sidebar-box form-box">
          <h3 class="box-title"><i class="fa-solid fa-file-pen"></i> Đăng ký nhận thông tin</h3>
          <p class="form-intro">Điền thông tin dưới đây để gửi liên hệ quan tâm đến người đăng bài.</p>
          
          <form @submit.prevent="submitInterest">
            <div class="form-group">
              <label>Họ và tên <span class="required">*</span></label>
              <input type="text" v-model="interestForm.name" placeholder="Nhập họ tên của bạn..." required class="form-control">
            </div>

            <div class="form-group">
              <label>Số điện thoại <span class="required">*</span></label>
              <input type="text" v-model="interestForm.phone" placeholder="Nhập số điện thoại..." required class="form-control">
            </div>

            <div class="form-group">
              <label>Email liên hệ</label>
              <input type="email" v-model="interestForm.email" placeholder="Nhập địa chỉ email..." class="form-control">
            </div>

            <div class="form-group">
              <label>Lời nhắn / Yêu cầu thêm</label>
              <textarea v-model="interestForm.message" rows="3" placeholder="Tôi muốn nhận thông tin chi tiết..." class="form-control"></textarea>
            </div>

            <button type="submit" class="btn-submit-interest">Gửi thông tin Quan tâm</button>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>



<style scoped>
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

.social-network .btn-zalo {
  text-decoration: none;
}

.zalo-icon {
  height: 30px;
  width: 30px;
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

/* Seller box styling */
.seller-box {
  background-color: white;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 24px;
}

.seller-profile-info {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  border-bottom: 1px solid #f1f5f9;
  padding-bottom: 16px;
}

.seller-avatar {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  object-fit: cover;
}

.seller-text-info {
  display: flex;
  flex-direction: column;
}

.seller-name {
  font-size: 16px;
  font-weight: 700;
  color: #1e293b;
}

.seller-role {
  font-size: 12px;
  color: #94a3b8;
}

.seller-contact-details p {
  margin: 10px 0;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #475569;
}

.seller-phone i {
  color: #059669;
  font-size: 16px;
}

.seller-email i {
  color: #3b82f6;
  font-size: 16px;
}

/* Form box styling */
.form-intro {
  font-size: 13px;
  color: #64748b;
  margin: 0 0 16px 0;
}

.form-group {
  margin-bottom: 12px;
}

.form-group label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 5px;
  color: #475569;
}

.required {
  color: #ef4444;
}

.form-control {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font-size: 14px;
  box-sizing: border-box;
}

.form-control:focus {
  outline: none;
  border-color: #ef4444;
}

.btn-submit-interest {
  width: 100%;
  background-color: #ef4444;
  color: white;
  border: none;
  padding: 10px;
  border-radius: 6px;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.2s;
  margin-top: 10px;
}
.btn-submit-interest:hover {
  background-color: #dc2626;
}

.btn-share {
  display: flex;
  align-items: center;
  gap: 8px;
  border-radius: 6px;
  padding: 8px 16px;
  background-color: #f1f5f9;
  border: 1px solid #cbd5e1;
  color: #475569;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-share i {
  padding-right: 0; /* xóa padding-right: 30px cũ */
}

.btn-share:hover {
  background-color: #e2e8f0;
}

.btn-share.copied {
  background-color: #d1fae5;
  border-color: #6ee7b7;
  color: #059669;
}

.btn-favorite-detail {
  display: flex;
  align-items: center;
  gap: 8px;
  background-color: #f1f5f9;
  border: 1px solid #cbd5e1;
  color: #64748b;
  padding: 8px 16px;
  border-radius: 6px;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-favorite-detail:hover {
  background-color: #e2e8f0;
  color: #334155;
  border-color: #94a3b8;
}

.btn-favorite-detail.favorited {
  background-color: #fff1f2;
  border-color: #fca5a5;
  color: #ef4444;
}

.btn-favorite-detail.favorited:hover {
  background-color: #ffe4e6;
  color: #dc2626;
}
</style>
