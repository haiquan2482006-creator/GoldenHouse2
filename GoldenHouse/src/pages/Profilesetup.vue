<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios'; 
import Swal from 'sweetalert2'; 
import { checkUserLockAndNotify } from '../utils/userLock'; 

const router = useRouter();

// Dữ liệu thật của tài khoản
const currentUser = ref({
  _id: '',
  name: '',
  email: '',
  username: '',
  avatarUrl: '',
  phone_number: '',
  address: '',
  created_at: ''
});

// Định dạng ngày tạo tài khoản (VD: 15/08/2026)
const formattedCreatedAt = computed(() => {
  if (!currentUser.value.created_at) return 'Chưa xác định';
  const d = new Date(currentUser.value.created_at);
  if (isNaN(d.getTime())) return currentUser.value.created_at;
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
});

// Trạng thái bật/tắt chỉnh sửa từng trường
const isEditing = ref({
  name: false,
  username: false,
  email: false,
  phone_number: false,
  dob: false,
  gender: false,
  address: false
});

const fileInput = ref(null);
const activeTab = ref('profile');
const isLoading = ref(true);

// Đường dẫn Avatar hiển thị (Tự động fallback sang UI Avatar nếu không có ảnh)
const computedAvatarUrl = computed(() => {
  if (!currentUser.value.avatarUrl) {
    const displayName = currentUser.value.name || currentUser.value.username || 'User';
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=1a73e8&color=fff&size=128`;
  }
  if (currentUser.value.avatarUrl.startsWith('http') || currentUser.value.avatarUrl.startsWith('data:') || currentUser.value.avatarUrl.startsWith('blob:')) {
    return currentUser.value.avatarUrl;
  }
  return `http://localhost:5000/${currentUser.value.avatarUrl}`;
});

// Hàm lấy thông tin thật của tài khoản từ LocalStorage & Backend Database
const fetchUserData = async () => {
  const storedUserStr = localStorage.getItem('user');
  if (!storedUserStr) {
    Swal.fire({
      icon: 'warning',
      title: 'Chưa đăng nhập',
      text: 'Vui lòng đăng nhập để xem thông tin cá nhân.',
      confirmButtonText: 'Đăng nhập'
    }).then(() => {
      router.push('/login');
    });
    return;
  }

  try {
    const localUser = JSON.parse(storedUserStr);
    currentUser.value = {
      ...currentUser.value,
      ...localUser,
      name: localUser.name || localUser.full_name || ''
    };

    // Gọi API lấy dữ liệu mới nhất từ MongoDB Database
    if (localUser._id) {
      const response = await axios.get(`http://localhost:5000/api/users/${localUser._id}`);
      if (response.data.success && response.data.user) {
        const uData = response.data.user;
        currentUser.value = {
          _id: uData._id || localUser._id,
          name: uData.name || uData.full_name || localUser.name || '',
          email: uData.email || '',
          username: uData.username || '',
          phone_number: uData.phone_number || '',
          avatarUrl: uData.avatarUrl || '',
          dob: uData.dob || '',
          gender: uData.gender || '',
          address: uData.address || '',
          created_at: uData.created_at || uData.createdAt || localUser.created_at || ''
        };
        // Cập nhật lại LocalStorage
        localStorage.setItem('user', JSON.stringify(currentUser.value));
        window.dispatchEvent(new CustomEvent('user-updated'));
      }
    }
  } catch (error) {
    console.error("Lỗi lấy thông tin tài khoản:", error);
  } finally {
    isLoading.value = false;
  }
};

onMounted(() => {
  fetchUserData();
});

// Bấm nút Đổi ảnh -> kích hoạt file input ẩn
const triggerFileInput = () => {
  if (fileInput.value) {
    fileInput.value.click();
  }
};

// Xử lý khi chọn ảnh đại diện mới
const handleAvatarUpload = async (event) => {
  const file = event.target.files[0];
  if (!file) return;

  if (!currentUser.value._id) {
    Swal.fire('Lỗi', 'Không tìm thấy ID tài khoản để cập nhật ảnh', 'error');
    return;
  }

  const formData = new FormData();
  formData.append('avatar', file);

  try {
    isLoading.value = true;
    const response = await axios.post(`http://localhost:5000/api/users/${currentUser.value._id}/avatar`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });

    if (response.data.success) {
      currentUser.value.avatarUrl = response.data.avatarUrl;
      
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      storedUser.avatarUrl = response.data.avatarUrl;
      localStorage.setItem('user', JSON.stringify({ ...storedUser, ...currentUser.value }));
      window.dispatchEvent(new CustomEvent('user-updated'));

      Swal.fire({
        icon: 'success',
        title: 'Thành công',
        text: 'Đã thay đổi ảnh đại diện!',
        timer: 1500,
        showConfirmButton: false
      });
    }
  } catch (error) {
    console.error("Lỗi tải ảnh đại diện:", error);
    Swal.fire('Lỗi', error.response?.data?.message || 'Không thể tải ảnh đại diện', 'error');
  } finally {
    isLoading.value = false;
  }
};

// Bật/tắt chế độ chỉnh sửa từng dòng
const toggleEdit = (field) => {
  isEditing.value[field] = !isEditing.value[field];
};

// Lưu thay đổi toàn bộ thông tin lên Server
const handleSave = async () => {
  if (checkUserLockAndNotify(currentUser.value, 'cập nhật thông tin hồ sơ')) {
    return;
  }

  if (!currentUser.value._id) {
    Swal.fire('Lỗi', 'Không tìm thấy thông tin tài khoản', 'error');
    return;
  }

  try {
    const response = await axios.put(`http://localhost:5000/api/users/${currentUser.value._id}`, {
      name: currentUser.value.name,
      username: currentUser.value.username,
      email: currentUser.value.email,
      phone_number: currentUser.value.phone_number,
      dob: currentUser.value.dob,
      gender: currentUser.value.gender,
      address: currentUser.value.address
    });

    if (response.data.success) {
      const updatedUser = response.data.user;
      currentUser.value = {
        ...currentUser.value,
        ...updatedUser
      };
      
      localStorage.setItem('user', JSON.stringify(currentUser.value));
      window.dispatchEvent(new CustomEvent('user-updated'));

      // Tắt tất cả ô chỉnh sửa
      Object.keys(isEditing.value).forEach(k => isEditing.value[k] = false);

      Swal.fire({
        icon: 'success',
        title: 'Thành công!',
        text: 'Cập nhật thông tin tài khoản thành công.',
        timer: 2000,
        showConfirmButton: false
      });
    }
  } catch (error) {
    console.error("Lỗi cập nhật người dùng:", error);
    Swal.fire({
      icon: 'error',
      title: 'Lỗi!',
      text: error.response?.data?.message || 'Cập nhật thông tin thất bại'
    });
  }
};

const handleCancel = () => {
  Object.keys(isEditing.value).forEach(k => isEditing.value[k] = false);
  fetchUserData();
};

const goToHome = () => {
  router.push('/');
};

const goToChangePassword = () => {
  router.push('/changepassword');
};

// Hàm lọc số điện thoại: Chỉ cho phép nhập số và giới hạn 10 ký tự
const filterPhoneNumber = () => {
  if (currentUser.value.phone_number) {
    currentUser.value.phone_number = currentUser.value.phone_number
      .replace(/[^0-9]/g, '') // Xóa toàn bộ ký tự không phải là số (0-9)
      .slice(0, 10);          // Cắt lấy đúng 10 số đầu tiên
  }
};
</script>

<template>
  <!-- Input File Ẩn cho Avatar -->
  <input 
    type="file" 
    ref="fileInput" 
    @change="handleAvatarUpload" 
    accept="image/*" 
    style="display: none;" 
  />

  <div class="page-wrapper" v-if="!isLoading">
    
    <!-- ================= SIDEBAR NẰM DỌC BÊN TRÁI ================= -->
    <aside class="sidebar-header">
      
      <!-- Logo -->
      <div class="brand-logo" @click="goToHome" style="cursor: pointer;" title="Quay lại trang chủ">
        <div class="logo-icon">G</div>
        <span class="logo-text">GOLDENHOUSE</span>
      </div>

      <!-- Thông tin User nhanh -->
      <div class="user-profile-summary">
        <img :src="computedAvatarUrl" alt="Avatar" class="summary-avatar" />
        <div class="summary-meta">
          <h2 class="user-full-name">{{ currentUser.name || currentUser.username }}</h2>
          <p class="user-email-text">{{ currentUser.email }}</p>
        </div>
      </div>

      <div class="sidebar-divider"></div>
      
      <!-- Navigation Menu -->
      <nav class="sidebar-menu">
        <button class="menu-item" :class="{ active: activeTab === 'profile' }" @click="activeTab = 'profile'">
          <i class="fa-solid fa-user"></i>
          <span>Hồ sơ cá nhân</span>
        </button>
        
        <button class="menu-item" :class="{ active: activeTab === 'security' }" @click="goToChangePassword">
          <i class="fa-solid fa-lock"></i>
          <span>Đổi mật khẩu</span>
        </button>
        
        <button class="menu-item" :class="{ active: activeTab === 'notifications' }" @click="activeTab = 'notifications'">
          <i class="fa-solid fa-bell"></i>
          <span>Cài đặt thông báo</span>
        </button>

        <button class="menu-item" :class="{ active: activeTab === 'billing' }" @click="activeTab = 'billing'">
          <i class="fa-solid fa-credit-card"></i>
          <span>Thanh toán & Gói</span>
        </button>

        <button class="menu-item" :class="{ active: activeTab === 'support' }" @click="activeTab = 'support'">
          <i class="fa-solid fa-circle-question"></i>
          <span>Hỗ trợ</span>
        </button>

        <button class="menu-item btn-back-home" @click="goToHome">
          <i class="fa-solid fa-house"></i>
          <span>Quay lại trang chủ</span>
        </button>
      </nav>
    </aside>

    <!-- ================= NỘI DUNG CHÍNH BÊN PHẢI ================= -->
    <main class="main-content">
      <div class="content-container">
        
        <div class="top-nav-bar">
          <button class="btn-back" @click="goToHome">
            <i class="fa-solid fa-arrow-left"></i> Trang chủ
          </button>
          <h1 class="page-title">Cài đặt tài khoản</h1>
        </div>

        <!-- ================= TAB HỒ SƠ CÁ NHÂN ================= -->
        <div v-if="activeTab === 'profile'" class="tab-content-wrapper">
          
          <div class="section-header">
            <i class="fa-solid fa-user-gear"></i>
            <h3>Hồ sơ cá nhân</h3>
          </div>

          <!-- THẺ 1: AVATAR, TÊN, EMAIL -->
          <div class="info-card avatar-name-card">
            <div class="avatar-section">
              <label class="block-label">Avatar</label>
              <div class="avatar-controls">
                <img :src="computedAvatarUrl" alt="Avatar lớn" class="large-avatar" />
                <button class="btn-outline" @click="triggerFileInput">
                  <i class="fa-solid fa-camera"></i> Đổi ảnh
                </button>
              </div>
            </div>

            <div class="text-info-section">
              <div class="info-group">
                <label>Tên tài khoản / Họ tên</label>
                <p class="display-value">{{ currentUser.name || 'Chưa cập nhật' }}</p>
              </div>
              <div class="info-group">
                <label>Email</label>
                <p class="display-value">{{ currentUser.email }}</p>
              </div>
              <div class="info-group">
                <label>Ngày tạo tài khoản</label>
                <p class="display-value">{{ formattedCreatedAt }}</p>
              </div>
            </div>
          </div>

          <!-- THẺ 2: CHI TIẾT THÔNG TIN -->
          <div class="info-card details-list-card">
            
            <!-- Item: Họ và tên -->
            <div class="detail-item">
              <div class="item-left">
                <i class="fa-solid fa-user-tag icon-fw"></i>
                <span class="item-label">Họ và tên</span>
              </div>
              <div class="item-value-container">
                <input 
                  v-if="isEditing.name" 
                  v-model="currentUser.name" 
                  type="text" 
                  class="edit-input" 
                  placeholder="Nhập họ và tên"
                />
                <span v-else class="item-value">{{ currentUser.name || 'Chưa cập nhật' }}</span>
              </div>
              <button class="btn-text-edit" @click="toggleEdit('name')">
                {{ isEditing.name ? 'Xong' : 'Chỉnh sửa' }}
              </button>
            </div>

            <!-- Item: Tên đăng nhập (Không cho phép chỉnh sửa) -->
            <div class="detail-item">
              <div class="item-left">
                <i class="fa-solid fa-at icon-fw"></i>
                <span class="item-label">Tên đăng nhập</span>
              </div>
              <div class="item-value-container">
                <span class="item-value item-disabled">{{ currentUser.username }}</span>
              </div>
              <span class="lock-hint"><i class="fa-solid fa-lock"></i> Cố định</span>
            </div>

            <!-- Item: Số điện thoại -->
            <div class="detail-item">
              <div class="item-left">
                <i class="fa-solid fa-phone icon-fw"></i>
                <span class="item-label">Số điện thoại</span>
              </div>
              <div class="item-value-container">
                <input 
                  v-if="isEditing.phone_number" 
                  v-model="currentUser.phone_number" 
                  type="text" 
                  class="edit-input" 
                  placeholder="Nhập số điện thoại"
                  maxlength="10" 
                  @input="filterPhoneNumber"
                />
                <span v-else class="item-value">{{ currentUser.phone_number || 'Chưa cập nhật' }}</span>
              </div>
              <button class="btn-text-edit" @click="toggleEdit('phone_number')">
                {{ isEditing.phone_number ? 'Xong' : 'Chỉnh sửa' }}
              </button>
            </div>

            <!-- Item: Địa chỉ -->
            <div class="detail-item address-item">
              <div class="item-left">
                <i class="fa-solid fa-location-dot icon-fw"></i>
                <span class="item-label">Địa chỉ</span>
              </div>
              <div class="item-value-container">
                <input 
                  v-if="isEditing.address" 
                  v-model="currentUser.address" 
                  type="text" 
                  class="edit-input" 
                  placeholder="Nhập địa chỉ của bạn"
                />
                <span v-else class="item-value">{{ currentUser.address || 'Chưa cập nhật' }}</span>
              </div>
              <button class="btn-text-edit" @click="toggleEdit('address')">
                {{ isEditing.address ? 'Xong' : 'Chỉnh sửa' }}
              </button>
            </div>

          </div>

          <!-- Nút hành động dưới cùng -->
          <div class="page-actions">
            <button class="btn-secondary" @click="handleCancel">Huỷ thay đổi</button>
            <button class="btn-primary" @click="handleSave">Lưu thay đổi</button>
          </div>
        </div>

        <!-- Các Tab khác -->
        <div v-else class="other-tab-placeholder">
          <h3>Nội dung tab {{ activeTab }}</h3>
          <p>Đang phát triển...</p>
        </div>

      </div>
    </main>
  </div>

  <!-- Loading State -->
  <div class="global-loading" v-else>
    <div class="spinner"></div>
  </div>
</template>

<style scoped>
/* Nhúng Font từ CDN */
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
@import url('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css');

:host {
  font-family: 'Inter', sans-serif;
}

/* TỔNG THỂ LAYOUT */
.page-wrapper {
  background-color: #f9fafb;
  min-height: 100vh;
  display: flex;
  color: #1f2937;
}

/* ================= STYLE SIDEBAR (TRÁI) ================= */
.sidebar-header {
  width: 260px;
  background-color:#EDF2F7;
  border-right: 1px solid #e5e7eb;
  padding: 24px 0;
  display: flex;
  flex-direction: column;
  position: sticky;
  top: 0;
  height: 100vh;
  box-sizing: border-box;
}

.brand-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 24px;
  margin-bottom: 30px;
}

.logo-icon {
  width: 32px;
  height: 32px;
  background-color: #ef4444;
  color: white;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 18px;
}

.logo-text {
  font-size: 17px;
  font-weight: 800;
  color: #111827;
  letter-spacing: -0.5px;
}

/* User Summary */
.user-profile-summary {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 24px;
}

.summary-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  object-fit: cover;
  border: 1px solid #e5e7eb;
}

.summary-meta {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.user-full-name {
  font-size: 15px;
  font-weight: 600;
  margin: 0;
  color: #111827;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}

.user-email-text {
  font-size: 13px;
  color: #6b7280;
  margin: 2px 0 0 0;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}

.sidebar-divider {
  height: 1px;
  background-color: #e5e7eb;
  margin: 20px 24px;
}

/* Menu items */
.sidebar-menu {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 0 12px;
  flex: 1;
}

.menu-item {
  background: none;
  border: none;
  padding: 10px 16px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 12px;
  color: #4b5563;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  transition: all 0.2s;
  position: relative;
}

.menu-item i {
  font-size: 16px;
  width: 20px;
  text-align: center;
  color: #9ca3af;
}

.menu-item:hover {
  background-color: #f3f4f6;
  color: #111827;
}

.menu-item.active {
  background-color: #eff6ff;
  color: #1a73e8;
  font-weight: 600;
}

.menu-item.active i {
  color: #1a73e8;
}

.menu-item.active::after {
  content: '';
  position: absolute;
  right: -12px;
  top: 10px;
  bottom: 10px;
  width: 3px;
  background-color: #1a73e8;
  border-radius: 4px 0 0 4px;
}

.btn-back-home {
  margin-top: auto;
  border-top: 1px solid #f3f4f6;
  color: #ef4444;
}

.btn-back-home i {
  color: #ef4444;
}

/* ================= STYLE MAIN CONTENT (PHẢI) ================= */
.main-content {
  flex: 1;
  padding: 32px;
  overflow-y: auto;
}

.content-container {
  max-width: 1000px;
  margin: 0 auto;
}

.top-nav-bar {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
}

.btn-back {
  background: #ffffff;
  border: 1px solid #d1d5db;
  color: #374151;
  padding: 8px 14px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s;
}

.btn-back:hover {
  background: #f3f4f6;
  border-color: #9ca3af;
}

.page-title {
  font-size: 24px;
  font-weight: 700;
  color: #111827;
  margin: 0;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  color: #111827;
}

.section-header i {
  font-size: 18px;
  color: #1a73e8;
}

.section-header h3 {
  font-size: 18px;
  font-weight: 600;
  margin: 0;
}

/* COMMON CARD STYLE */
.info-card {
  background-color: #ffffff;
  border-radius: 12px;
  border: 1px solid #e5e7eb;
  padding: 24px;
  margin-bottom: 16px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

/* 1. Avatar & Name Card */
.avatar-name-card {
  display: flex;
  gap: 40px;
  align-items: flex-start;
}

.avatar-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.block-label {
  font-size: 13px;
  font-weight: 500;
  color: #6b7280;
}

.avatar-controls {
  display: flex;
  align-items: center;
  gap: 16px;
}

.large-avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  object-fit: cover;
  border: 1px solid #e5e7eb;
}

.text-info-section {
  flex: 1;
  display: flex;
  gap: 24px;
}

.info-group {
  flex: 1;
}

.info-group label {
  display: block;
  font-size: 13px;
  font-weight: 500;
  color: #6b7280;
  margin-bottom: 6px;
}

.display-value {
  font-size: 15px;
  font-weight: 500;
  color: #111827;
  margin: 0;
  padding: 8px 0;
}

/* 2. Details List Card */
.details-list-card {
  padding: 8px 24px;
}

.detail-item {
  display: flex;
  align-items: center;
  padding: 16px 0;
  border-bottom: 1px solid #f3f4f6;
  font-size: 14px;
}

.detail-item:last-child {
  border-bottom: none;
}

.item-left {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 200px;
  color: #6b7280;
}

.icon-fw {
  width: 18px;
  text-align: center;
  font-size: 15px;
}

.item-label {
  font-weight: 500;
}

.item-value-container {
  flex: 1;
  padding-right: 16px;
}

.item-value {
  color: #111827;
  font-weight: 400;
}

.item-value.item-disabled {
  color: #9ca3af;
  font-weight: 500;
  cursor: not-allowed;
  user-select: none;
}

.lock-hint {
  font-size: 12px;
  color: #9ca3af;
  background-color: #f3f4f6;
  padding: 4px 8px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  gap: 4px;
  font-weight: 500;
}

.edit-input {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #1a73e8;
  border-radius: 6px;
  font-size: 14px;
  outline: none;
  background-color: #ffffff;
  box-sizing: border-box;
}

.edit-input:focus {
  border-color: #1557b0;
  box-shadow: 0 0 0 3px rgba(26, 115, 232, 0.15);
}

.address-item {
  align-items: flex-start;
}

.address-item .item-left {
  margin-top: 8px;
}

/* BUTTON STYLES */
.btn-outline {
  background-color: #ffffff;
  border: 1px solid #d1d5db;
  color: #374151;
  padding: 8px 14px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-outline:hover {
  background-color: #f9fafb;
  border-color: #c1c5cb;
}

.btn-text-edit {
  background: none;
  border: none;
  color: #1a73e8;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
  white-space: nowrap;
}

.btn-text-edit:hover {
  background-color: #eff6ff;
}

/* Page Actions */
.page-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
  padding-top: 16px;
}

.btn-primary {
  background-color: #1a73e8;
  color: #ffffff;
  border: none;
  padding: 10px 20px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 1px 2px rgba(26, 115, 232, 0.2);
}

.btn-primary:hover {
  background-color: #1557b0;
}

.btn-secondary {
  background-color: #ffffff;
  border: 1px solid #d1d5db;
  color: #374151;
  padding: 10px 20px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.btn-secondary:hover {
  background-color: #f9fafb;
}

.other-tab-placeholder {
  background: white;
  padding: 40px;
  border-radius: 12px;
  border: 1px solid #e5e7eb;
}

/* RESPONSIVE */
@media (max-width: 1024px) {
  .avatar-name-card {
    flex-direction: column;
    gap: 20px;
  }
  .text-info-section {
    width: 100%;
    flex-direction: column;
    gap: 12px;
  }
  .item-left {
    width: 140px;
  }
}

/* Global Loading */
.global-loading {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  width: 100vw;
  background-color: #f9fafb;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #e5e7eb;
  border-top-color: #1a73e8;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>