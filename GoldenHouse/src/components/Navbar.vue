<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
// 1. Phải import thêm hàm toast từ thư viện vào đây
import { toast } from 'vue3-toastify'; 
import 'vue3-toastify/dist/index.css';

const router = useRouter();

// Biến lưu thông tin user đang đăng nhập
const currentUser = ref(null);
// Biến trạng thái bật/tắt menu hồ sơ cá nhân
const isDropdownOpen = ref(false);

// Trạng thái yêu thích
const isFavoritesOpen = ref(false);
const favoriteList = ref([]);
const favoriteCount = ref(0);

const loadFavorites = () => {
  const saved = localStorage.getItem('favorites');
  if (saved) {
    try {
      favoriteList.value = JSON.parse(saved);
      favoriteCount.value = favoriteList.value.length;
    } catch (e) {
      favoriteList.value = [];
      favoriteCount.value = 0;
    }
  } else {
    favoriteList.value = [];
    favoriteCount.value = 0;
  }
};

const toggleFavoritesDropdown = () => {
  isFavoritesOpen.value = !isFavoritesOpen.value;
  if (isFavoritesOpen.value) {
    loadFavorites();
  }
};

const removeFavorite = (id) => {
  favoriteList.value = favoriteList.value.filter(item => item._id !== id);
  localStorage.setItem('favorites', JSON.stringify(favoriteList.value));
  favoriteCount.value = favoriteList.value.length;
  window.dispatchEvent(new CustomEvent('favorites-updated', { detail: { id, isFavorited: false } }));
  
  // 2. Hiện thông báo khi XÓA 1 dự án (Dùng màu cam/info)
  toast.info("Đã bỏ yêu thích dự án", {
    autoClose: 2000,
    position: 'top-right', 
  });
};

const clearAllFavorites = () => {
  favoriteList.value = [];
  localStorage.removeItem('favorites');
  favoriteCount.value = 0;
  window.dispatchEvent(new CustomEvent('favorites-updated', { detail: { all: true } }));
  
  // 3. Hiện thông báo khi XÓA TOÀN BỘ (Dùng màu xanh/success)
  toast.success("Đã làm sạch danh sách yêu thích", {
    autoClose: 2000,
    position: 'top-right',
  });
};

const formatPrice = (value) => {
  if (!value || isNaN(value)) return 'Liên hệ';
  const numValue = Number(value);
  if (numValue >= 1000000000) {
    const ty = numValue / 1000000000;
    return (ty % 1 === 0 ? ty : ty.toFixed(2).replace(/\.?0+$/, "")) + " tỷ";
  } else if (numValue >= 1000000) {
    const trieu = numValue / 1000000;
    return (trieu % 1 === 0 ? trieu : trieu.toFixed(2).replace(/\.?0+$/, "")) + " triệu";
  } else {
    return new Intl.NumberFormat('vi-VN').format(numValue) + " đ";
  }
};

const goToDetail = (id) => {
  isFavoritesOpen.value = false;
  router.push(`/property/${id}`);
};

// 4. Bắt sự kiện khi người dùng bấm THÊM yêu thích từ trang khác (Trang chủ, chi tiết...)
const handleFavoritesUpdated = (event) => {
  loadFavorites();
  
  // Kiểm tra nếu sự kiện này là do bấm "THÊM" (isFavorited = true) từ một trang khác
  if (event && event.detail && event.detail.isFavorited === true) {
    toast.success("Đã thêm vào danh sách yêu thích!", {
      autoClose: 2000,
      position: 'top-right',
    });
  }
};

// Kiểm tra khi web vừa load xem có tài khoản trong bộ nhớ không
onMounted(() => {
  const storedUser = localStorage.getItem('user');
  if (storedUser) {
    currentUser.value = JSON.parse(storedUser);
  }
  loadFavorites();
  window.addEventListener('favorites-updated', handleFavoritesUpdated);
});

onUnmounted(() => {
  window.removeEventListener('favorites-updated', handleFavoritesUpdated);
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

        <div class="header-action" style="display: flex; align-items: center; gap: 20px;">
          <!-- Favorites Widget -->
          <div v-if="currentUser" class="favorites-container">
            <button class="favorites-btn" @click="toggleFavoritesDropdown" title="Danh sách yêu thích">
              <i class="fa-solid fa-heart"></i>
              <span v-if="favoriteCount > 0" class="favorites-badge">{{ favoriteCount }}</span>
            </button>

            <!-- Dropdown Favorites -->
            <div v-if="isFavoritesOpen" class="favorites-dropdown">
              <div class="favorites-header">
                <span>Yêu thích ({{ favoriteCount }})</span>
                <button class="clear-all-btn" @click="clearAllFavorites" v-if="favoriteCount > 0">Xóa hết</button>
              </div>
              <ul class="favorites-list" v-if="favoriteCount > 0">
                <li v-for="item in favoriteList" :key="item._id" class="favorite-item">
                  <img :src="item.images && item.images.length > 0 ? `http://localhost:5000/${item.images[0]}` : 'https://placehold.co/50x50?text=No+Image'" class="fav-item-img">
                  <div class="fav-item-details" @click="goToDetail(item._id)">
                    <span class="fav-item-title">{{ item.title }}</span>
                    <span class="fav-item-price">{{ formatPrice(item.price) }}</span>
                  </div>
                  <button class="fav-remove-btn" @click="removeFavorite(item._id)" title="Bỏ yêu thích">
                    <i class="fa-solid fa-trash-can"></i>
                  </button>
                </li>
              </ul>
              <div class="favorites-empty" v-else>
                <i class="fa-regular fa-heart"></i>
                <p>Chưa có bài đăng yêu thích</p>
              </div>
            </div>
          </div>
          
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

  .header-main > a > img {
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
    background-color: #ffe6e6 !important;
    color: red !important;
  }

  /* FAVORITES STYLES */
  .favorites-container {
    position: relative;
  }

  .favorites-btn {
    background: none;
    border: none;
    color: #fca5a5;
    font-size: 24px;
    cursor: pointer;
    position: relative;
    padding: 6px;
    transition: all 0.3s ease;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .favorites-btn:hover {
    color: #ef4444;
    transform: scale(1.1);
  }

  .favorites-badge {
    position: absolute;
    top: -2px;
    right: -2px;
    background: #ef4444;
    color: #ffffff;
    font-size: 10px;
    font-weight: 700;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 2px solid #2F2F2F;
  }

  .favorites-dropdown {
    position: absolute;
    top: 55px;
    right: -50px;
    width: 320px;
    background: #ffffff;
    border-radius: 12px;
    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.25);
    border: 1px solid #e2e8f0;
    z-index: 1000;
    overflow: hidden;
    animation: slideDown 0.25s ease-out;
  }

  @keyframes slideDown {
    from { opacity: 0; transform: translateY(-10px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .favorites-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 14px 18px;
    background: #f8fafc;
    border-bottom: 1px solid #edf2f7;
    font-weight: 700;
    color: #1e293b;
    font-size: 14px;
  }

  .clear-all-btn {
    background: none;
    border: none;
    color: #ef4444;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    padding: 2px 6px;
    border-radius: 4px;
    transition: background 0.2s;
  }

  .clear-all-btn:hover {
    background: #fecdd3;
  }

  .favorites-list {
    list-style: none;
    padding: 0;
    margin: 0;
    max-height: 320px;
    overflow-y: auto;
  }

  .favorite-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 18px;
    border-bottom: 1px solid #edf2f7;
    transition: background 0.2s;
  }

  .favorite-item:hover {
    background: #f8fafc;
  }

  .fav-item-img {
    width: 70px;
    height: 50px;
    object-fit: cover;
    border-radius: 6px;
    border: 1px solid #e2e8f0;
    flex-shrink: 0;
  }

  .fav-item-details {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
    cursor: pointer;
  }

  .fav-item-title {
    color: #1e293b;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.3;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 170px;
  }

  .fav-item-price {
    color: #e5c158;
    font-size: 12px;
    font-weight: 700;
  }

  .fav-remove-btn {
    background: none;
    border: none;
    color: #a0aec0;
    cursor: pointer;
    padding: 6px;
    font-size: 14px;
    transition: color 0.2s;
  }

  .fav-remove-btn:hover {
    color: #ef4444;
  }

  .favorites-empty {
    padding: 40px 20px;
    text-align: center;
    color: #a0aec0;
  }

  .favorites-empty i {
    font-size: 32px;
    margin-bottom: 10px;
    display: block;
  }

  .favorites-empty p {
    margin: 0;
    font-size: 13px;
    font-weight: 500;
  }
</style>