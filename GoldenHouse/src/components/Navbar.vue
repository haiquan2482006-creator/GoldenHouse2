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
// Biến trạng thái bật/tắt menu mobile (hamburger)
const isMobileMenuOpen = ref(false);
// Biến trạng thái bật/tắt Sub-menu (Trang chủ)
const isSubMenuOpen = ref(false);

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
    isDropdownOpen.value = false; // Đóng profile nếu đang mở
    isSubMenuOpen.value = false;  // Đóng submenu nếu đang mở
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

// 4. Bắt sự kiện khi người dùng bấm THÊM yêu thích từ trang khác
const handleFavoritesUpdated = (event) => {
  loadFavorites();
  
  if (event && event.detail && event.detail.isFavorited === true) {
    toast.success("Đã thêm vào danh sách yêu thích!", {
      autoClose: 2000,
      position: 'top-right',
    });
  }
};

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

// Hàm bật/tắt Sub menu Trang chủ
const toggleSubMenu = () => {
  isSubMenuOpen.value = !isSubMenuOpen.value;
};

const toggleDropdown = () => {
  isDropdownOpen.value = !isDropdownOpen.value;
  isFavoritesOpen.value = false; // Đóng favorites nếu đang mở
  isSubMenuOpen.value = false;   // Đóng submenu nếu đang mở
};

const toggleMobileMenu = () => {
  isMobileMenuOpen.value = !isMobileMenuOpen.value;
};

const closeMobileMenu = () => {
  isMobileMenuOpen.value = false;
  isSubMenuOpen.value = false; // Khi đóng menu chính, đóng luôn menu con
};

const handleLogout = () => {
  localStorage.removeItem('user'); 
  window.location.href = '/'; 
};
</script>

<template>
    <header class="navbar-glass">
      <div class="header-main">
        
        <!-- Nút Menu Mobile (Hamburger) -->
        <button class="mobile-menu-btn" @click="toggleMobileMenu">
          <i class="fa-solid" :class="isMobileMenuOpen ? 'fa-xmark' : 'fa-bars'"></i>
        </button>

        <router-link to="/" class="logo-link" @click="closeMobileMenu">
            <img src="../assets/img/Screenshot 2026-02-02 143636.png" alt="Golden House Logo">
        </router-link>
        
        <ul class="menu" :class="{ 'menu-mobile-open': isMobileMenuOpen }">
          
          <!-- Thay đổi nút Trang chủ thành dạng Toggle (Click để mở) -->
          <li :class="{ 'dropdown-open': isSubMenuOpen }">
            <a href="#" @click.prevent="toggleSubMenu" :class="{ 'active-link': isSubMenuOpen }">
              Trang chủ <i class="fa-solid fa-chevron-down icon-small"></i>
            </a>
            <ul class="sub-menu">
              <!-- Bổ sung nút quay về trang chủ để người dùng điện thoại dễ thao tác -->
              <li @click="closeMobileMenu"><router-link to="/">Về trang chủ</router-link></li>
              <li @click="closeMobileMenu"><router-link to="">Vì sao nên chọn chúng tôi</router-link></li>
              <li @click="closeMobileMenu"><router-link to="">Một số hình ảnh dự án</router-link></li>
            </ul>
          </li>

          <!-- Các trang khác -->
          <li @click="closeMobileMenu"><router-link to="">Giới thiệu</router-link></li>
          <li @click="closeMobileMenu"><router-link to="/for-rent">Cho thuê</router-link></li>
          <li @click="closeMobileMenu"><router-link to="/post-property">Đăng Bán</router-link></li>
        </ul>

        <div class="header-action">
          
          <!-- Favorites Widget -->
          <div v-if="currentUser" class="favorites-container">
            <button class="favorites-btn" @click="toggleFavoritesDropdown" title="Danh sách yêu thích">
              <i class="fa-solid fa-heart"></i>
              <span v-if="favoriteCount > 0" class="favorites-badge">{{ favoriteCount }}</span>
            </button>

            <!-- Dropdown Favorites -->
            <transition name="dropdown-fade">
              <div v-if="isFavoritesOpen" class="favorites-dropdown">
                <div class="favorites-header">
                  <span><i class="fa-solid fa-heart" style="color: #ef4444; margin-right: 5px;"></i> Yêu thích ({{ favoriteCount }})</span>
                  <button class="clear-all-btn" @click="clearAllFavorites" v-if="favoriteCount > 0">Xóa hết</button>
                </div>
                
                <ul class="favorites-list" v-if="favoriteCount > 0">
                  <li v-for="item in favoriteList" :key="item._id" class="favorite-item">
                    <div class="img-wrapper">
                      <img :src="item.images && item.images.length > 0 ? `http://localhost:5000/${item.images[0]}` : 'https://placehold.co/50x50?text=No+Image'" class="fav-item-img">
                    </div>
                    <div class="fav-item-details" @click="goToDetail(item._id)">
                      <span class="fav-item-title">{{ item.title }}</span>
                      <span class="fav-item-price">{{ formatPrice(item.price) }}</span>
                    </div>
                    <button class="fav-remove-btn" @click.stop="removeFavorite(item._id)" title="Bỏ yêu thích">
                      <i class="fa-solid fa-trash-can"></i>
                    </button>
                  </li>
                </ul>
                
                <div class="favorites-empty" v-else>
                  <i class="fa-regular fa-heart"></i>
                  <p>Chưa có dự án nào được lưu</p>
                </div>
              </div>
            </transition>
          </div>
          
          <!-- TRƯỜNG HỢP 1: ĐÃ ĐĂNG NHẬP -->
          <div v-if="currentUser" class="profile-container">
            <!-- Avatar tròn -->
            <div class="avatar-trigger" @click="toggleDropdown">
              <span>{{ currentUser.name.charAt(0).toUpperCase() }}</span>
            </div>
            
            <!-- Menu thả xuống của Avatar -->
            <transition name="dropdown-fade">
              <div v-if="isDropdownOpen" class="profile-dropdown">
                <div class="user-info">
                  <span class="avatar-mini">{{ currentUser.name.charAt(0).toUpperCase() }}</span>
                  <div class="user-text">
                    <p class="greeting">Xin chào,</p>
                    <p class="user-name">{{ currentUser.name }}</p>
                  </div>
                </div>
                <ul class="profile-menu-list">
                  <li>
                    <router-link :to="currentUser.role === 'admin' ? '/AdminDashboard' : '/UserDashboard'" @click="toggleDropdown">
                      <i class="fa-solid fa-list-check"></i> Quản lý tin đăng
                    </router-link>
                  </li>
                  <li>
                    <router-link to="" @click="toggleDropdown">
                      <i class="fa-solid fa-gear"></i> Cài đặt tài khoản
                    </router-link>
                  </li>
                  <!-- Nút Đăng xuất -->
                  <li class="logout-item" @click="handleLogout">
                    <i class="fa-solid fa-arrow-right-from-bracket"></i> Đăng xuất
                  </li>
                </ul>
              </div>
            </transition>
          </div>

          <!-- TRƯỜNG HỢP 2: CHƯA ĐĂNG NHẬP -->
          <div v-else class="auth-buttons">
            <router-link to="/login" class="btn-text">Đăng nhập</router-link>
            <router-link to="/register" class="btn-contact">Đăng ký</router-link>
          </div>

        </div>
      </div>
    </header>
</template>

<style scoped>
/* Biến màu sắc toàn cục - Khớp với trang chủ */
* {
  --primary-gold: #e5c158;
  --dark-text: #2F2F2F;
  --light-bg: #f8f9fa;
  --danger-red: #ef4444;
  --hover-gold: #d4af37;
  --deep-slate: rgba(15, 23, 42, 0.95);
}

/* ================= HEADER & NAVBAR ================= */
.navbar-glass {
  width: 100%;
  height: 70px; 
  background-color: var(--deep-slate);
  backdrop-filter: blur(12px); 
  -webkit-backdrop-filter: blur(12px);
  position: fixed; 
  top: 0; left: 0;
  z-index: 999;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  box-shadow: 0 4px 20px rgba(0,0,0,0.3);
  transition: all 0.4s ease;
}

.header-main {
  max-width: 1200px;
  height: 100%;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
}

.logo-link img {
  height: 50px; 
  object-fit: contain;
}

.mobile-menu-btn {
  display: none; /* Ẩn mặc định trên PC */
  background: none;
  border: none;
  color: #fff;
  font-size: 24px;
  cursor: pointer;
  padding: 5px;
}


/* ================= MENU CHÍNH ================= */
.menu {
  display: flex;
  list-style: none;
  gap: 10px;
  margin: 0;
  padding: 0;
  align-items: center;
}

.menu > li {
  position: relative;
  height: 70px; 
  display: flex;
  align-items: center;
}

.menu li a {
  text-decoration: none;
  color: #cbd5e1;
  font-weight: 600;
  font-size: 15px;
  transition: all 0.3s cubic-bezier(0.25, 1, 0.5, 1);
  padding: 8px 16px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.menu li a:hover, .menu li a.active-link {
  color: var(--primary-gold);
  background-color: rgba(229, 193, 88, 0.1);
}

.icon-small {
  font-size: 11px;
  transition: transform 0.3s ease;
}

/* Xoay icon khi menu được mở (Bấm) */
.menu > li.dropdown-open .icon-small {
  transform: rotate(180deg);
}

/* --- MENU CON (SUB-MENU) --- */
.sub-menu {
  visibility: hidden;
  opacity: 0;
  position: absolute; 
  top: 80px; 
  left: 0;
  width: 240px;        
  background-color: #ffffff;
  list-style: none;
  padding: 8px 0;          
  border-radius: 8px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.15); 
  border: 1px solid #f1f5f9;
  z-index: 1000;       
  transition: all 0.4s cubic-bezier(0.165, 0.84, 0.44, 1);
  will-change: transform, opacity;
}

.sub-menu::before {
  content: '';
  position: absolute;
  top: -6px;
  left: 20px;
  width: 12px;
  height: 12px;
  background: #ffffff;
  transform: rotate(45deg);
  border-left: 1px solid #f1f5f9;
  border-top: 1px solid #f1f5f9;
}

/* Hiện sub-menu khi class là 'dropdown-open' (bằng sự kiện click) thay vì 'hover' */
.menu li.dropdown-open .sub-menu {
  visibility: visible;
  opacity: 1;
  top: 65px; 
}

.sub-menu li {
  padding: 0 8px;
  height: auto;
}

.sub-menu li a {
  color: var(--dark-text);
  padding: 10px 16px; 
  display: block;
  font-weight: 500;
  border-radius: 6px;
}

.sub-menu li a:hover {
  background-color: #f8fafc; 
  color: var(--primary-gold);
  transform: translateX(4px); 
}


/* ================= HEADER ACTIONS & BUTTONS ================= */
.header-action {
  display: flex;
  align-items: center;
  gap: 20px;
}

.auth-buttons {
  display: flex;
  align-items: center;
  gap: 15px;
}

.btn-text {
  color: #cbd5e1;
  text-decoration: none;
  font-weight: 600;
  font-size: 15px;
  transition: color 0.3s ease;
}

.btn-text:hover {
  color: #fff;
}

.btn-contact {
  background-color: var(--primary-gold);
  color: var(--dark-text);
  text-decoration: none;
  padding: 10px 22px;
  border-radius: 8px;
  font-weight: 700;
  font-size: 15px;
  transition: all 0.4s cubic-bezier(0.25, 1, 0.5, 1);
  box-shadow: 0 4px 10px rgba(229, 193, 88, 0.2);
  display: inline-block;
  will-change: transform, box-shadow;
}

.btn-contact:hover { 
  background-color: var(--hover-gold); 
  transform: translateY(-2px);
  box-shadow: 0 6px 15px rgba(229, 193, 88, 0.4);
}


/* ================= AVATAR & HỒ SƠ ================= */
.profile-container, .favorites-container {
  position: relative;
}

.avatar-trigger {
  width: 42px;
  height: 42px;
  background: linear-gradient(135deg, var(--primary-gold), var(--hover-gold));
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 18px;
  font-weight: 800;
  color: #fff;
  border: 2px solid rgba(255,255,255,0.2);
  transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 4px 10px rgba(0,0,0,0.3);
}

.avatar-trigger:hover {
  transform: scale(1.1);
  border-color: #fff;
  box-shadow: 0 4px 15px rgba(229, 193, 88, 0.5);
}

.profile-dropdown {
  position: absolute;
  top: 55px; 
  right: 0;
  width: 260px;
  background-color: #ffffff;
  border-radius: 12px;
  box-shadow: 0 15px 35px rgba(0,0,0,0.15);
  border: 1px solid #f1f5f9;
  overflow: hidden;
  z-index: 1000;
  transform-origin: top right;
}

.user-info {
  padding: 20px;
  background-color: #f8fafc;
  display: flex;
  align-items: center;
  gap: 15px;
  border-bottom: 1px solid #e2e8f0;
}

.avatar-mini {
  width: 45px; height: 45px;
  background: var(--primary-gold);
  color: #fff;
  font-size: 20px; font-weight: bold;
  border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
}

.user-text .greeting {
  font-size: 13px;
  color: #64748b;
  margin: 0;
}

.user-text .user-name {
  font-size: 16px;
  font-weight: 700;
  color: var(--dark-text);
  margin: 0;
}

.profile-menu-list {
  list-style: none;
  padding: 8px;
  margin: 0;
}

.profile-menu-list li {
  padding: 4px;
}

.profile-menu-list li a, .logout-item {
  text-decoration: none;
  color: #475569;
  font-weight: 500;
  font-size: 14px;
  padding: 10px 15px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.profile-menu-list li a i, .logout-item i {
  font-size: 16px;
  width: 20px;
  text-align: center;
  color: #94a3b8;
  transition: color 0.3s ease;
}

.profile-menu-list li a:hover {
  background-color: #f1f5f9;
  color: var(--dark-text);
  transform: translateX(4px);
}

.profile-menu-list li a:hover i {
  color: var(--primary-gold);
}

.logout-item:hover {
  background-color: #fef2f2 !important;
  color: var(--danger-red) !important;
  transform: translateX(4px);
}
.logout-item:hover i {
  color: var(--danger-red);
}


/* ================= FAVORITES (YÊU THÍCH) ================= */
.favorites-btn {
  background: rgba(255,255,255,0.1);
  border: 1px solid rgba(255,255,255,0.1);
  color: #fca5a5;
  width: 42px; height: 42px;
  border-radius: 50%;
  font-size: 18px;
  cursor: pointer;
  position: relative;
  transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
  display: flex;
  align-items: center;
  justify-content: center;
}

.favorites-btn:hover {
  background: #fff;
  color: var(--danger-red);
  transform: scale(1.1);
  box-shadow: 0 4px 15px rgba(239, 68, 68, 0.3);
}

.favorites-badge {
  position: absolute;
  top: -4px; right: -4px;
  background: var(--danger-red);
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  width: 20px; height: 20px;
  border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  border: 2px solid var(--deep-slate);
  box-shadow: 0 2px 5px rgba(0,0,0,0.2);
}

.favorites-dropdown {
  position: absolute;
  top: 55px;
  right: -20px;
  width: 340px;
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 15px 35px rgba(0, 0, 0, 0.15);
  border: 1px solid #f1f5f9;
  z-index: 1000;
  overflow: hidden;
  transform-origin: top right;
}

.favorites-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
  font-weight: 700;
  color: var(--dark-text);
  font-size: 15px;
}

.clear-all-btn {
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: all 0.2s;
}

.clear-all-btn:hover {
  background: #fef2f2;
  color: var(--danger-red);
}

.favorites-list {
  list-style: none;
  padding: 0; margin: 0;
  max-height: 350px;
  overflow-y: auto;
}

.favorites-list::-webkit-scrollbar { width: 6px; }
.favorites-list::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 10px; }

.favorite-item {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 15px 20px;
  border-bottom: 1px solid #f1f5f9;
  transition: background 0.3s ease;
  cursor: pointer;
}

.favorite-item:hover { background: #f8fafc; }

.img-wrapper {
  width: 70px; height: 50px;
  border-radius: 8px;
  overflow: hidden;
  flex-shrink: 0;
}

.fav-item-img {
  width: 100%; height: 100%;
  object-fit: cover;
  transition: transform 0.4s ease;
}
.favorite-item:hover .fav-item-img { transform: scale(1.1); }

.fav-item-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.fav-item-title {
  color: var(--dark-text);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.3;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.fav-item-price {
  color: var(--danger-red);
  font-size: 13px;
  font-weight: 700;
}

.fav-remove-btn {
  background: #f1f5f9;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  width: 32px; height: 32px;
  border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 13px;
  transition: all 0.3s ease;
}

.fav-remove-btn:hover {
  background: var(--danger-red);
  color: #fff;
  transform: rotate(10deg);
}

.favorites-empty {
  padding: 50px 20px;
  text-align: center;
  color: #94a3b8;
}

.favorites-empty i {
  font-size: 40px;
  margin-bottom: 12px;
  display: block;
  color: #e2e8f0;
}

.favorites-empty p {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
}


/* ================= VUE TRANSITIONS ================= */
.dropdown-fade-enter-active,
.dropdown-fade-leave-active {
  transition: opacity 0.3s cubic-bezier(0.165, 0.84, 0.44, 1), 
              transform 0.3s cubic-bezier(0.165, 0.84, 0.44, 1);
}

.dropdown-fade-enter-from,
.dropdown-fade-leave-to {
  opacity: 0;
  transform: scale(0.95) translateY(-10px);
}


/* ================= RESPONSIVE (MOBILE) ================= */
@media (max-width: 768px) {
  .header-main {
    padding: 0 15px;
  }
  
  .mobile-menu-btn {
    display: block; /* Hiện nút Hamburger */
  }

  /* Định dạng lại Logo trên mobile */
  .logo-link {
    margin-right: auto;
    margin-left: 10px;
  }
  
  .logo-link img {
    height: 40px;
  }

  /* Biến Menu ngang thành Menu trượt dọc (Off-canvas) */
  .menu {
    position: absolute;
    top: 70px;
    left: -100%; /* Ẩn ra khỏi màn hình bên trái */
    width: 100%;
    height: calc(100vh - 70px);
    background-color: var(--deep-slate);
    flex-direction: column;
    align-items: flex-start;
    padding: 20px;
    transition: left 0.4s cubic-bezier(0.165, 0.84, 0.44, 1);
    box-shadow: 4px 10px 20px rgba(0,0,0,0.5);
    overflow-y: auto;
  }

  .menu.menu-mobile-open {
    left: 0; /* Trượt vào màn hình khi bấm nút */
  }

  .menu > li {
    width: 100%;
    height: auto;
    flex-direction: column;
    align-items: flex-start;
    border-bottom: 1px solid rgba(255,255,255,0.1);
  }

  .menu > li > a {
    width: 100%;
    padding: 15px 0;
    justify-content: space-between;
  }

  /* Tinh chỉnh Sub-menu trên Mobile - Đổi hành vi sang Bấm (Click) */
  .sub-menu {
    position: static;
    visibility: hidden; /* Mặc định ẩn */
    opacity: 0;
    width: 100%;
    box-shadow: none;
    background: transparent;
    border: none;
    padding-left: 15px;
    display: none; 
  }
  
  .sub-menu::before {
    display: none;
  }
  
  .sub-menu li a {
    color: #94a3b8;
  }
  
  .sub-menu li a:hover {
    background-color: rgba(255,255,255,0.05);
  }

  /* CSS: Khi bấm mở thì mới block ra thay vì hover (Lưu ý: bỏ .menu li:hover .sub-menu) */
  .menu li.dropdown-open .sub-menu {
    display: block; 
    visibility: visible;
    opacity: 1;
  }

  /* Tinh chỉnh Nút đăng nhập/đăng ký */
  .header-action {
    gap: 12px;
  }
  
  .btn-text {
    display: none; 
  }
  
  .btn-contact {
    padding: 8px 16px;
    font-size: 13px;
  }

  /* Fix chống tràn cho Dropdown (Yêu thích & Avatar) */
  .favorites-dropdown {
    width: calc(100vw - 30px);
    right: -10px; /* Khít với lề màn hình */
  }

  .profile-dropdown {
    width: calc(100vw - 30px);
    right: -10px;
  }
}
</style>