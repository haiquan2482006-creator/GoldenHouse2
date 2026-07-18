<script setup>
import { ref, onMounted } from 'vue';

// Biến lưu thông tin user đang đăng nhập
const currentUser = ref(null);
// Biến trạng thái bật/tắt menu hồ sơ cá nhân
const isDropdownOpen = ref(false);

// Kiểm tra khi web vừa load xem có tài khoản trong bộ nhớ không
onMounted(() => {
  const storedUser = localStorage.getItem('user');
  if (storedUser) {
    currentUser.value = JSON.parse(storedUser);
  }
});

// Hàm bật/tắt menu avatar
const toggleDropdown = () => {
  isDropdownOpen.value = !isDropdownOpen.value;
};

// Hàm đăng xuất
const handleLogout = () => {
  localStorage.removeItem('user'); // Xóa bộ nhớ
  window.location.href = '/'; // Chuyển về trang đăng nhập và tải lại web
};
</script>

<template>
    <header>
      <div class="header-main">
        <router-link to="/"><img src="../assets/img/Screenshot 2026-02-02 143636.png" alt=""></router-link>
        
        <ul class="menu">
          <li><router-link to="/">Trang chủ <i class="ti-angle-double-down"></i> </router-link>
            <ul class="sub-menu">
              <li><router-link to="">Vì sao nên chọn chúng tôi</router-link></li>
              <li><router-link to="">Một số hình ảnh dự án </router-link></li>
            </ul>
          </li>
          <li><router-link to="">Giới thiệu</router-link></li>
          <li><router-link to="/for-rent">Cho thuê</router-link></li>
          <li><router-link to="/post-property">Đăng Bán</router-link></li>
        </ul>

        <div class="header-action">
          
          <!-- TRƯỜNG HỢP 1: ĐÃ ĐĂNG NHẬP -->
          <div v-if="currentUser" class="profile-container">
            <!-- Avatar tròn -->
            <div class="avatar-trigger" @click="toggleDropdown">
              <span>{{ currentUser.name.charAt(0).toUpperCase() }}</span>
            </div>
            
            <!-- Menu thả xuống của Avatar -->
            <div v-if="isDropdownOpen" class="profile-dropdown">
              <div class="user-info">
                <span>Xin chào, <b>{{ currentUser.name }}</b></span>
              </div>
              <ul class="profile-menu-list">
                <li>
                  <router-link :to="currentUser.role === 'admin' ? '/AdminDashboard' : '/UserDashboard'">
                    Quản lý tin đăng
                  </router-link>
                </li>
                <li><router-link to="">Cài đặt tài khoản</router-link></li>
                <!-- Nút Đăng xuất -->
                <li class="logout-item" @click="handleLogout">Đăng xuất</li>
              </ul>
            </div>
          </div>

          <!-- TRƯỜNG HỢP 2: CHƯA ĐĂNG NHẬP -->
          <div v-else class="auth-buttons">
            <button class="btn-contact"><router-link to="/login">Đăng nhập</router-link></button>
            <button class="btn-contact"><router-link to="/register">Đăng ký</router-link></button>
          </div>

        </div>
      </div>
    </header>
</template>

<style scoped>

  header {
    width: 100%;
    height: 80px;
    background-color: #2F2F2F;
    position: fixed; 
    top: 0;          
    left: 0;
    z-index: 100; /* Nâng z-index lên để không bị che bởi nội dung dưới */
  }

  .header-main {
    max-width: 1200px;
    margin: 0 auto;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 20px;
  }

  .header-main img {
    height: 80px;
    padding-left: 40px;
  }

  .menu {
    display: flex;
    list-style: none;
    gap: 30px;
    margin: 0;
    padding: 0;
  }

  .menu > li {
    position: relative;
    padding: 10px 0; 
  }

  .menu li a {
    text-decoration: none;
    color: white;
    font-weight: 500;
    transition: color 0.3s;
    padding: 10px 20px;
    border-radius: 5px;
    display: block; 
  }

  .menu li a:hover {
    color: #000000;
    background-color: #fbbf24;
    transition: 0.4s;
  }

  /* --- PHẦN MENU CON (SUB-MENU) --- */
  .sub-menu {
    display: none;       
    position: absolute;  
    top: 100%;           
    left: 0;
    width: 250px;        
    background-color: #8f8d8d;
    list-style: none;
    padding: 0;          
    border-radius: 5px;
    box-shadow: 0 4px 6px rgba(0,0,0,0.3); 
    z-index: 1000;       
    margin-top: 0;       
  }

  .menu li:hover .sub-menu {
    display: block;
  }

  .sub-menu li a {
    color: white;
    padding: 12px 20px; 
    display: block;
    border-bottom: 1px solid rgba(255,255,255,0.1); 
  }

  .sub-menu li a:hover {
    background-color: #666; 
    color: #fbbf24;
  }

  .btn-contact {
    background-color: #ffcc00;
    border: none;
    padding: 10px 20px;
    border-radius: 5px;
    font-weight: bold;
    cursor: pointer;
    margin-right: 10px;
  }

  .btn-contact a { 
    text-decoration: none; 
    color: black;
  }

  .btn-contact:hover { 
    background-color: #72fd0f; 
    transition: 0.3s; 
  }

  /* Nhóm nút Đăng nhập / Đăng ký */
  .auth-buttons {
    display: flex;
  }

/* phần avata */
  .profile-container {
    position: relative;
  }

  .avatar-trigger {
    width: 45px;
    height: 45px;
    background-color: #ffcc00;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-size: 20px;
    font-weight: bold;
    color: black;
    border: 2px solid white;
    transition: 0.3s;
  }

  .avatar-trigger:hover {
    background-color: #72fd0f;
    transform: scale(1.05);
  }

  .profile-dropdown {
    position: absolute;
    top: 60px; /* Cách avatar một chút */
    right: 0;
    width: 220px;
    background-color: #ffffff;
    border-radius: 5px;
    box-shadow: 0 4px 10px rgba(0,0,0,0.5);
    overflow: hidden;
    z-index: 1000;
  }

  .user-info {
    padding: 15px;
    background-color: #f5f5f5;
    color: #333;
    text-align: center;
    border-bottom: 1px solid #ddd;
  }

  .profile-menu-list {
    list-style: none;
    padding: 0;
    margin: 0;
  }

  .profile-menu-list li {
    padding: 12px 15px;
    cursor: pointer;
    color: #333;
    font-weight: 500;
    border-bottom: 1px solid #f0f0f0;
    transition: 0.3s;
  }

  .profile-menu-list li a {
    text-decoration: none;
    color: #333;
    display: block;
  }

  .profile-menu-list li:hover {
    background-color: #f9f9f9;
    padding-left: 20px; /* Hiệu ứng đẩy chữ thụt vào khi hover */
    color: #72fd0f;
  }

  .profile-menu-list li a:hover {
    color: #000;
  }

  .logout-item {
    color: red !important;
    font-weight: bold;
  }

  .logout-item:hover {
    background-color: #ffe6e6 !important; /* Đỏ nhạt khi hover nút Đăng xuất */
    color: red !important;
  }
</style>