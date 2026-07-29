<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';
import Swal from 'sweetalert2';

const router = useRouter();

const currentUser = ref({
  _id: '',
  name: '',
  email: '',
  username: '',
  avatarUrl: ''
});

const activeTab = ref('security');
const isLoading = ref(true);

// Các biến lưu mật khẩu
const currentPassword = ref('');
const newPassword = ref('');
const confirmPassword = ref('');

// Trạng thái ẩn/hiện mật khẩu
const showCurrentPass = ref(false);
const showNewPass = ref(false);
const showConfirmPass = ref(false);

// Cấu hình bảo mật bổ sung
const enable2FA = ref(false);
const loginAlerts = ref(true);
const isChangingPass = ref(false);

// Tính đường dẫn Avatar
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

// Lấy thông tin user
const fetchUserData = async () => {
  const storedUserStr = localStorage.getItem('user');
  if (!storedUserStr) {
    Swal.fire({
      icon: 'warning',
      title: 'Chưa đăng nhập',
      text: 'Vui lòng đăng nhập để xem cài đặt bảo mật.',
      confirmButtonText: 'Đăng nhập'
    }).then(() => {
      router.push('/login');
    });
    return;
  }

  try {
    const localUser = JSON.parse(storedUserStr);
    currentUser.value = { ...currentUser.value, ...localUser };

    if (localUser._id) {
      const response = await axios.get(`http://localhost:5000/api/users/${localUser._id}`);
      if (response.data.success && response.data.user) {
        const uData = response.data.user;
        currentUser.value = {
          _id: uData._id || localUser._id,
          name: uData.name || uData.full_name || localUser.name || '',
          email: uData.email || '',
          username: uData.username || '',
          avatarUrl: uData.avatarUrl || ''
        };
        localStorage.setItem('user', JSON.stringify({ ...localUser, ...currentUser.value }));
      }
    }
  } catch (error) {
    console.error("Lỗi lấy thông tin người dùng:", error);
  } finally {
    isLoading.value = false;
  }
};

onMounted(() => {
  fetchUserData();
});

// Xử lý đổi mật khẩu
const handleChangePassword = async () => {
  if (!currentPassword.value) {
    Swal.fire('Chú ý', 'Vui lòng nhập mật khẩu hiện tại', 'warning');
    return;
  }
  if (!newPassword.value) {
    Swal.fire('Chú ý', 'Vui lòng nhập mật khẩu mới', 'warning');
    return;
  }
  if (newPassword.value.length < 6) {
    Swal.fire('Chú ý', 'Mật khẩu mới phải có ít nhất 6 ký tự', 'warning');
    return;
  }
  if (newPassword.value !== confirmPassword.value) {
    Swal.fire('Chú ý', 'Mật khẩu xác nhận không trùng khớp', 'warning');
    return;
  }

  try {
    isChangingPass.value = true;
    const response = await axios.put(`http://localhost:5000/api/users/${currentUser.value._id}/change-password`, {
      currentPassword: currentPassword.value,
      newPassword: newPassword.value
    });

    if (response.data.success) {
      Swal.fire({
        icon: 'success',
        title: 'Thành công!',
        text: 'Đổi mật khẩu thành công.',
        timer: 2000,
        showConfirmButton: false
      });
      // Reset form
      currentPassword.value = '';
      newPassword.value = '';
      confirmPassword.value = '';
    }
  } catch (error) {
    console.error("Lỗi đổi mật khẩu:", error);
    Swal.fire({
      icon: 'error',
      title: 'Lỗi!',
      text: error.response?.data?.message || 'Đổi mật khẩu thất bại'
    });
  } finally {
    isChangingPass.value = false;
  }
};

const goToProfile = () => {
  router.push('/profilesetup');
};

const goToHome = () => {
  router.push('/');
};

</script>

<template>
  <div class="page-wrapper" v-if="!isLoading">
    
    <!-- ================= SIDEBAR TRÁI ================= -->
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
        <button class="menu-item" @click="goToProfile">
          <i class="fa-solid fa-user"></i>
          <span>Hồ sơ cá nhân</span>
        </button>
        
        <button class="menu-item active" @click="router.push('/changepassword')">
          <i class="fa-solid fa-lock"></i>
          <span>Đổi mật khẩu</span>
        </button>
        
        <button class="menu-item" @click="goToProfile">
          <i class="fa-solid fa-bell"></i>
          <span>Cài đặt thông báo</span>
        </button>

        <button class="menu-item" @click="goToProfile">
          <i class="fa-solid fa-credit-card"></i>
          <span>Thanh toán & Gói</span>
        </button>

        <button class="menu-item" @click="goToProfile">
          <i class="fa-solid fa-circle-question"></i>
          <span>Hỗ trợ</span>
        </button>

        <button class="menu-item btn-back-home" @click="goToHome">
          <i class="fa-solid fa-house"></i>
          <span>Quay lại trang chủ</span>
        </button>
      </nav>
    </aside>

    <!-- ================= NỘI DUNG CHÍNH (PHẢI) ================= -->
    <main class="main-content">
      <div class="content-container">
        
        <div class="top-nav-bar">
          <button class="btn-back" @click="goToHome">
            <i class="fa-solid fa-arrow-left"></i> Trang chủ
          </button>
          <h1 class="page-title">Đổi mật khẩu</h1>
        </div>

        <div class="tab-content-wrapper">
          
          <div class="section-header">
            <i class="fa-solid fa-key"></i>
            <h3>Cài đặt đổi mật khẩu</h3>
          </div>

          <!-- THẺ 1: ĐỔI MẬT KHẨU -->
          <div class="info-card password-card">
            <h4 class="card-subtitle"><i class="fa-solid fa-key"></i> Đổi mật khẩu</h4>
            <p class="card-desc">Nên sử dụng mật khẩu mạnh bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt.</p>
            
            <form @submit.prevent="handleChangePassword" class="password-form">
              
              <!-- Mật khẩu hiện tại -->
              <div class="form-group">
                <label>Mật khẩu hiện tại</label>
                <div class="password-input-wrapper">
                  <input 
                    :type="showCurrentPass ? 'text' : 'password'" 
                    v-model="currentPassword" 
                    placeholder="Nhập mật khẩu hiện tại" 
                    class="form-input"
                    autocomplete="current-password"
                  />
                  <i 
                    class="fa-solid eye-icon" 
                    :class="showCurrentPass ? 'fa-eye-slash' : 'fa-eye'" 
                    @click="showCurrentPass = !showCurrentPass"
                  ></i>
                </div>
              </div>

              <!-- Mật khẩu mới -->
              <div class="form-group">
                <label>Mật khẩu mới</label>
                <div class="password-input-wrapper">
                  <input 
                    :type="showNewPass ? 'text' : 'password'" 
                    v-model="newPassword" 
                    placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)" 
                    class="form-input"
                    autocomplete="new-password"
                  />
                  <i 
                    class="fa-solid eye-icon" 
                    :class="showNewPass ? 'fa-eye-slash' : 'fa-eye'" 
                    @click="showNewPass = !showNewPass"
                  ></i>
                </div>
              </div>

              <!-- Xác nhận mật khẩu mới -->
              <div class="form-group">
                <label>Xác nhận mật khẩu mới</label>
                <div class="password-input-wrapper">
                  <input 
                    :type="showConfirmPass ? 'text' : 'password'" 
                    v-model="confirmPassword" 
                    placeholder="Nhập lại mật khẩu mới" 
                    class="form-input"
                    autocomplete="new-password"
                  />
                  <i 
                    class="fa-solid eye-icon" 
                    :class="showConfirmPass ? 'fa-eye-slash' : 'fa-eye'" 
                    @click="showConfirmPass = !showConfirmPass"
                  ></i>
                </div>
              </div>

              <div class="form-actions">
                <button type="submit" class="btn-primary" :disabled="isChangingPass">
                  <i class="fa-solid fa-floppy-disk"></i> {{ isChangingPass ? 'Đang cập nhật...' : 'Cập nhật mật khẩu' }}
                </button>
              </div>
            </form>
          </div>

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

/* SIDEBAR (TRÁI) */
.sidebar-header {
  width: 260px;
  background-color: #EDF2F7;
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
  background-color: #e2e8f0;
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
  border-top: 1px solid #cbd5e1;
  color: #ef4444;
}

.btn-back-home i {
  color: #ef4444;
}

/* MAIN CONTENT (PHẢI) */
.main-content {
  flex: 1;
  padding: 32px;
  overflow-y: auto;
}

.content-container {
  max-width: 900px;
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

/* CARD STYLES */
.info-card {
  background-color: #ffffff;
  border-radius: 12px;
  border: 1px solid #e5e7eb;
  padding: 24px;
  margin-bottom: 20px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.card-subtitle {
  font-size: 16px;
  font-weight: 600;
  color: #111827;
  margin: 0 0 4px 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.card-subtitle i {
  color: #1a73e8;
}

.card-desc {
  font-size: 13px;
  color: #6b7280;
  margin: 0 0 20px 0;
}

/* FORM ĐỔI MẬT KHẨU */
.password-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-width: 550px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label {
  font-size: 13px;
  font-weight: 600;
  color: #374151;
}

.password-input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.form-input {
  width: 100%;
  padding: 10px 40px 10px 14px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 14px;
  outline: none;
  transition: all 0.2s;
}

.form-input:focus {
  border-color: #1a73e8;
  box-shadow: 0 0 0 3px rgba(26, 115, 232, 0.15);
}

.eye-icon {
  position: absolute;
  right: 12px;
  cursor: pointer;
  color: #9ca3af;
  font-size: 15px;
  transition: color 0.2s;
}

.eye-icon:hover {
  color: #374151;
}

.form-actions {
  margin-top: 6px;
}

.btn-primary {
  background-color: #1a73e8;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  transition: background-color 0.2s;
}

.btn-primary:hover {
  background-color: #1557b0;
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* OPTION ITEMS (2FA) */
.option-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 0;
  border-bottom: 1px solid #f3f4f6;
}

.option-item:last-child {
  border-bottom: none;
}

.option-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.option-title {
  font-size: 14px;
  font-weight: 600;
  color: #111827;
}

.option-desc {
  font-size: 12px;
  color: #6b7280;
}

/* TOGGLE SWITCH */
.switch {
  position: relative;
  display: inline-block;
  width: 44px;
  height: 24px;
  flex-shrink: 0;
}

.switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.slider {
  position: absolute;
  cursor: pointer;
  top: 0; left: 0; right: 0; bottom: 0;
  background-color: #ccc;
  transition: .3s;
}

.slider:before {
  position: absolute;
  content: "";
  height: 18px;
  width: 18px;
  left: 3px;
  bottom: 3px;
  background-color: white;
  transition: .3s;
}

input:checked + .slider {
  background-color: #1a73e8;
}

input:checked + .slider:before {
  transform: translateX(20px);
}

.slider.round {
  border-radius: 24px;
}

.slider.round:before {
  border-radius: 50%;
}

/* DEVICE LIST */
.devices-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.btn-outline-danger {
  background: white;
  border: 1px solid #fca5a5;
  color: #ef4444;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s;
}

.btn-outline-danger:hover {
  background: #fef2f2;
}

.device-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.device-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px;
  background-color: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

.device-icon {
  font-size: 22px;
  color: #1a73e8;
}

.device-details {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.device-name {
  font-size: 14px;
  font-weight: 600;
  color: #111827;
  display: flex;
  align-items: center;
  gap: 8px;
}

.current-badge {
  font-size: 10px;
  background-color: #dcfce7;
  color: #15803d;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 700;
}

.device-meta {
  font-size: 12px;
  color: #6b7280;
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