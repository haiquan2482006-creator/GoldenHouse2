<script setup>
import { ref } from 'vue';
import axios from 'axios';
import { useRouter } from 'vue-router';
import Swal from 'sweetalert2';

const router = useRouter();

// Biến lưu giá trị nhập vào 
const username = ref('');
const password = ref('');

// Trạng thái ẩn/hiện mật khẩu
const isShowpass = ref(false);

function filterUsername(event) {
  const input = event.target;
  input.value = input.value
    .normalize('NFD') 
    .replace(/[\u0300-\u036f]/g, '')      // Xóa các dấu (sắc, huyền, hỏi...)
    .replace(/[^a-zA-Z0-9]/g, '')         // Xóa ký tự đặc biệt
    .replace(/\s+/g, '');                 // Xóa khoảng trắng

  username.value = input.value;
}

function filterpassword(event) {
  const input = event.target;
  input.value = input.value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '');   

  password.value = input.value;
}

const handleLogin = async () => {
  try {
    const response = await axios.post('http://localhost:5000/api/login', {
      username: username.value,
      password: password.value
    });

    if (response.data.success) {
      Swal.fire({
        icon: 'success', 
        title: 'Thành công!',
        text: 'Chào mừng ' + response.data.user.name + ' quay trở lại.',
        timer: 2000, 
        timerProgressBar: true, 
        showConfirmButton: false 
      });
      
      // Lưu thông tin vào localStorage
      localStorage.setItem('user', JSON.stringify(response.data.user));
      
      // Chuyển hướng theo vai trò
      if (response.data.user.role === 'admin') {
        router.push('/AdminDashboard');
      } else {
        router.push('/');
      }
    }
  } catch (error) {
    Swal.fire({
      icon: 'error',
      title: 'Lỗi!',
      text: error.response?.data?.message || "Đăng nhập thất bại",
      timer: 2000,
      timerProgressBar: true,
      showConfirmButton: false
    });
  }
};
</script>

<template>
  <section class="login-section">
    <!-- Overlay làm tối nhẹ background để form nổi bật hơn -->
    <div class="overlay"></div>

    <div class="login-container">
      <div class="login-header">
        <h1 class="heading">Đăng Nhập</h1>
        <p class="sub-heading">Chào mừng bạn đến với Golden House</p>
      </div>

      <form @submit.prevent="handleLogin" class="login-form">
        
        <div class="input-group">
          <label>Tên đăng nhập</label>
          <div class="input-wrapper">
            <i class="fa-solid fa-user icon-left"></i>
            <input 
              class="form-input" 
              type="text" 
              placeholder="Nhập tên đăng nhập" 
              v-model="username" 
              @input="filterUsername"
              autocomplete="username"
            >
          </div>
        </div>

        <div class="input-group">
          <label>Mật khẩu</label>
          <div class="input-wrapper">
            <i class="fa-solid fa-lock icon-left"></i>
            <input 
              class="form-input" 
              :type="isShowpass ? 'text' : 'password'" 
              placeholder="Nhập mật khẩu" 
              v-model="password" 
              @input="filterpassword"
              autocomplete="current-password"
            >
            <button type="button" class="eye-btn" @click="isShowpass = !isShowpass">
              <i class="fa-solid" :class="isShowpass ? 'fa-eye-slash' : 'fa-eye'"></i>
            </button>
          </div>
        </div>

        <div class="actions">
          <button type="submit" class="btn-submit">
            Đăng nhập <i class="fa-solid fa-arrow-right"></i>
          </button>
        </div>

        <div class="register-prompt">
          <span>Chưa có tài khoản?</span>
          <router-link class="register-link" to="/register">Đăng ký ngay</router-link>
        </div>

      </form>
    </div>
  </section>
</template>

<style scoped>
/* Biến màu sắc toàn cục */
* {
  --primary-gold: #e5c158;
  --hover-gold: #d4af37;
  --dark-text: #2F2F2F;
  --gray-text: #64748b;
  --input-bg: #f8fafc;
  --input-border: #e2e8f0;
}

.login-section {
  position: relative;
  background-image: url('../assets/img/background_login.png');
  background-size: cover;
  background-position: center;
  background-attachment: fixed;
  min-height: 100vh;
  display: flex;
  align-items: center; 
  justify-content: center;
  padding: 20px;
}

.overlay {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(15, 23, 42, 0.4); /* Lớp phủ xanh đen làm nổi bật form */
  z-index: 1;
}

.login-container {
  position: relative;
  z-index: 2;
  max-width: 420px;
  width: 100%;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(15px);
  -webkit-backdrop-filter: blur(15px);
  border-radius: 16px;
  padding: 40px 35px;
  box-shadow: 0 15px 35px rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.5);
  
  /* Hiệu ứng trượt lên mượt mà khi load trang */
  animation: slideUpFade 0.6s cubic-bezier(0.165, 0.84, 0.44, 1);
}

@keyframes slideUpFade {
  0% { opacity: 0; transform: translateY(30px); }
  100% { opacity: 1; transform: translateY(0); }
}

.login-header {
  text-align: center;
  margin-bottom: 30px;
}

.heading {
  font-size: 28px;
  color: var(--dark-text);
  font-weight: 800;
  margin: 0 0 5px 0;
}

.sub-heading {
  color: var(--gray-text);
  font-size: 14px;
  margin: 0;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.input-group label {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: var(--dark-text);
  margin-bottom: 8px;
}

.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%; /* Sửa lỗi co form: Bọc input mở rộng 100% */
}

.icon-left {
  position: absolute;
  left: 15px;
  color: #94a3b8;
  font-size: 16px;
  transition: color 0.3s ease;
  z-index: 2; /* Đảm bảo icon nổi lên trên input */
}

.form-input {
  width: 100%;
  height: 48px;
  background-color: var(--input-bg);
  border: 1px solid var(--input-border);
  border-radius: 8px;
  padding: 0 45px; /* Để chừa khoảng trống cho icon */
  font-size: 15px;
  color: var(--dark-text);
  transition: all 0.3s ease;
  outline: none;
  box-sizing: border-box; /* Sửa lỗi co form: Giữ padding không làm phình chiều rộng */
}

.form-input::placeholder {
  color: #94a3b8;
  font-size: 14px;
}

/* Hiệu ứng khi focus vào ô input */
.form-input:focus {
  background-color: #ffffff;
  border-color: var(--primary-gold);
  box-shadow: 0 0 0 3px rgba(229, 193, 88, 0.2);
}

.form-input:focus + .icon-left,
.input-wrapper:focus-within .icon-left {
  color: var(--primary-gold);
}

.eye-btn {
  position: absolute;
  right: 15px;
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  padding: 5px;
  font-size: 16px;
  transition: color 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.eye-btn:hover {
  color: var(--primary-gold);
}

.actions {
  margin-top: 10px;
}

.btn-submit {
  width: 100%;
  height: 48px;
  background-color: var(--primary-gold);
  color: #ffffff;
  font-size: 16px;
  font-weight: 700;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  transition: all 0.4s cubic-bezier(0.25, 1, 0.5, 1);
  box-shadow: 0 4px 12px rgba(229, 193, 88, 0.3);
  will-change: transform, box-shadow;
}

.btn-submit:hover {
  background-color: var(--hover-gold);
  transform: translateY(-2px);
  box-shadow: 0 8px 18px rgba(229, 193, 88, 0.4);
}

.btn-submit:active {
  transform: translateY(0);
}

.register-prompt {
  text-align: center;
  margin-top: 15px;
  font-size: 14px;
  color: var(--gray-text);
}

.register-link {
  color: #ef4444; 
  font-weight: 700;
  text-decoration: none;
  margin-left: 5px;
  transition: color 0.3s ease;
}

.register-link:hover {
  color: #dc2626;
  text-decoration: underline;
}

/* ================= RESPONSIVE ================= */
@media (max-width: 480px) {
  .login-container {
    padding: 30px 20px;
  }
}
</style>