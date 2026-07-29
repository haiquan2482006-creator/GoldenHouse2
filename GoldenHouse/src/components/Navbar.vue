<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';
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

// Trạng thái thông báo
const isNotifOpen = ref(false);
const notificationsList = ref([]);
let notifInterval = null;

const checkNotifMatchesFavorite = (notif, fav) => {
  if (!fav || !notif || !notif.property_id) return false;
  
  const favId = typeof fav === 'string' ? fav : String(fav._id || fav.id || '');
  const notifPropId = typeof notif.property_id === 'object' && notif.property_id !== null
    ? String(notif.property_id._id || notif.property_id.id || '')
    : String(notif.property_id || '');
  
  if (!favId || !notifPropId || favId !== notifPropId) return false;

  // CHỈ hiển thị thông báo NẾU thời gian tạo thông báo diễn ra SAU THỜI ĐIỂM người dùng bấm Yêu thích bài đăng đó
  if (fav && fav.favoritedAt && notif.created_at) {
    const notifTime = new Date(notif.created_at).getTime();
    const favoritedTime = new Date(fav.favoritedAt).getTime();
    if (notifTime < favoritedTime) {
      return false; // Thông báo cập nhật trước khi bấm yêu thích -> Không hiển thị
    }
  }

  return true;
};

// Kiểm tra xem một thông báo có thuộc dự án đang nằm trong mục Yêu thích hay không
const isFavoritedPropertyNotif = (notif) => {
  if (!notif || !notif.property_id) return false;
  if (!favoriteList.value || favoriteList.value.length === 0) return false;
  return favoriteList.value.some(fav => checkNotifMatchesFavorite(notif, fav));
};

// Lọc thông báo: CHỈ hiển thị thông báo phê duyệt/cập nhật NẾU đó là bài đăng thuộc sở hữu của chính tài khoản đăng nhập
const filteredNotifications = computed(() => {
  if (!currentUser.value || !currentUser.value._id) return [];

  const currentUserIdStr = String(currentUser.value._id);

  return notificationsList.value.filter(notif => {
    if (!notif) return false;

    // Lấy thông tin ID người tạo bài đăng (nếu có property_id)
    let propOwnerId = '';
    if (notif.property_id) {
      if (typeof notif.property_id === 'object' && notif.property_id !== null) {
        propOwnerId = String(notif.property_id.user_id?._id || notif.property_id.user_id || '');
      }
    }

    const titleText = (notif.title || '').toLowerCase();
    const messageText = (notif.message || '').toLowerCase();

    // 1. Kiểm tra nếu thông báo có nội dung liên quan đến Phê duyệt / Mở bán / Cập nhật dự án
    const isApprovalOrUpdateNotif = titleText.includes('phê duyệt') || 
                                    messageText.includes('phê duyệt') || 
                                    messageText.includes('mở bán') || 
                                    titleText.includes('dự án yêu thích');

    if (isApprovalOrUpdateNotif) {
      // Nếu có thông tin chủ bài đăng mà KHÔNG KHỚP với tài khoản hiện tại -> ẨN LẬP TỨC!
      if (propOwnerId && propOwnerId !== currentUserIdStr) {
        return false;
      }
      
      // Nếu user_id trực tiếp trên thông báo không trùng với currentUser._id -> Ẩn
      const notifUserId = String(notif.user_id?._id || notif.user_id || '');
      if (notifUserId && notifUserId !== currentUserIdStr) {
        return false;
      }
    }

    return true;
  });
});

const unreadNotifCount = computed(() => {
  return filteredNotifications.value.filter(n => !n.isRead).length;
});

const fetchNotifications = async () => {
  if (!currentUser.value || !currentUser.value._id) return;
  try {
    const response = await axios.get(`http://localhost:5000/api/notifications`, {
      params: { user_id: currentUser.value._id }
    });
    if (response.data.success) {
      notificationsList.value = response.data.data;
    }
  } catch (error) {
    console.error("Lỗi lấy thông báo Header:", error);
  }
};

const toggleNotifDropdown = () => {
  isNotifOpen.value = !isNotifOpen.value;
  if (isNotifOpen.value) {
    isFavoritesOpen.value = false;
    isDropdownOpen.value = false;
    fetchNotifications();
  }
};

const markNotificationAsRead = async (id) => {
  try {
    const response = await axios.put(`http://localhost:5000/api/notifications/${id}/read`);
    if (response.data.success) {
      fetchNotifications();
    }
  } catch (error) {
    console.error(error);
  }
};

const handleNotificationClick = async (notif) => {
  if (!notif) return;

  if (!notif.isRead) {
    await markNotificationAsRead(notif._id);
  }

  isNotifOpen.value = false;

  // Kiểm tra nếu đây là thông báo bài đăng đã bị xóa bởi Admin -> Không chuyển hướng trang
  const titleText = (notif.title || '').toLowerCase();
  const messageText = (notif.message || '').toLowerCase();
  const isDeletedNotif = titleText.includes('bị xóa') || 
                         messageText.includes('bị xóa') || 
                         (notif.property_id && typeof notif.property_id === 'object' && notif.property_id.status === 'Đã xóa');

  if (isDeletedNotif) {
    return;
  }

  let targetPropertyId = '';

  if (notif.property_id) {
    if (typeof notif.property_id === 'object' && notif.property_id !== null) {
      targetPropertyId = String(notif.property_id._id || notif.property_id.id || '');
    } else {
      targetPropertyId = String(notif.property_id);
    }
  }

  if (!targetPropertyId && favoriteList.value && favoriteList.value.length > 0) {
    const matchedFav = favoriteList.value.find(fav => checkNotifMatchesFavorite(notif, fav));
    if (matchedFav) {
      targetPropertyId = String(matchedFav._id || matchedFav.id || '');
    }
  }

  if (targetPropertyId && targetPropertyId !== '[object Object]') {
    router.push(`/property/${targetPropertyId}`);
  }
};

const markAllNotificationsAsRead = async () => {
  if (!currentUser.value || !currentUser.value._id) return;
  try {
    const response = await axios.put(`http://localhost:5000/api/notifications/read-all`, {
      user_id: currentUser.value._id
    });
    if (response.data.success) {
      fetchNotifications();
      toast.success("Đã đánh dấu đọc tất cả thông báo");
    }
  } catch (error) {
    console.error(error);
  }
};

const deleteNotification = async (id) => {
  try {
    const response = await axios.delete(`http://localhost:5000/api/notifications/${id}`);
    if (response.data.success) {
      fetchNotifications();
    }
  } catch (error) {
    console.error(error);
  }
};

const formatNotifTime = (timeStr) => {
  if (!timeStr) return '';
  return new Date(timeStr).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit'
  });
};

// Đường dẫn Avatar hiển thị đồng bộ với Profilesetup.vue
const computedAvatarUrl = computed(() => {
  if (!currentUser.value) return '';
  if (!currentUser.value.avatarUrl) {
    const displayName = currentUser.value.name || currentUser.value.username || 'User';
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=e5c158&color=0f172a&size=128`;
  }
  if (currentUser.value.avatarUrl.startsWith('http') || currentUser.value.avatarUrl.startsWith('data:') || currentUser.value.avatarUrl.startsWith('blob:')) {
    return currentUser.value.avatarUrl;
  }
  return `http://localhost:5000/${currentUser.value.avatarUrl}`;
});

const loadUser = () => {
  const storedUser = localStorage.getItem('user');
  if (storedUser) {
    try {
      currentUser.value = JSON.parse(storedUser);
      fetchNotifications();
    } catch (e) {
      currentUser.value = null;
    }
  } else {
    currentUser.value = null;
  }
};

const getFavKey = () => {
  if (currentUser.value && (currentUser.value._id || currentUser.value.username)) {
    return `favorites_${currentUser.value._id || currentUser.value.username}`;
  }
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
  const key = getFavKey();
  favoriteList.value = favoriteList.value.filter(item => item._id !== id);
  localStorage.setItem(key, JSON.stringify(favoriteList.value));
  favoriteCount.value = favoriteList.value.length;
  window.dispatchEvent(new CustomEvent('favorites-updated', { detail: { id, isFavorited: false } }));
  
  // 2. Hiện thông báo khi XÓA 1 dự án (Dùng màu cam/info)
  toast.info("Đã bỏ yêu thích dự án", {
    autoClose: 2000,
    position: 'top-right', 
  });
};

const clearAllFavorites = () => {
  const key = getFavKey();
  favoriteList.value = [];
  localStorage.removeItem(key);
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
  fetchNotifications();
  
  if (event && event.detail && event.detail.isFavorited === true) {
    toast.success("Đã thêm vào danh sách yêu thích!", {
      autoClose: 2000,
      position: 'top-right',
    });
  }
};

const syncUserLockStatus = async () => {
  if (!currentUser.value || !currentUser.value._id) return;
  try {
    const res = await axios.get(`http://localhost:5000/api/users/${currentUser.value._id}`);
    if (res.data.success && res.data.user) {
      const fresh = res.data.user;
      const updated = {
        ...currentUser.value,
        isLocked: fresh.isLocked || false,
        lockUntil: fresh.lockUntil || null,
        lockReason: fresh.lockReason || ''
      };
      currentUser.value = updated;
      localStorage.setItem('user', JSON.stringify(updated));
    }
  } catch (e) {}
};

// Đóng tất cả dropdown khi click bên ngoài
const closeAllDropdowns = (e) => {
  const target = e.target;
  if (!target.closest('.profile-container') && 
      !target.closest('.notif-dropdown-container') && 
      !target.closest('.favorites-container') && 
      !target.closest('.menu')) {
    isDropdownOpen.value = false;
    isNotifOpen.value = false;
    isFavoritesOpen.value = false;
    isSubMenuOpen.value = false;
  }
};

onMounted(() => {
  loadUser();
  loadFavorites();
  fetchNotifications();
  syncUserLockStatus();

  // Tự động quét thông báo mới và đồng bộ trạng thái khóa mỗi 3 giây
  notifInterval = setInterval(() => {
    if (currentUser.value && currentUser.value._id) {
      fetchNotifications();
      syncUserLockStatus();
    }
  }, 3000);

  window.addEventListener('favorites-updated', handleFavoritesUpdated);
  window.addEventListener('user-updated', loadUser);
  window.addEventListener('property-updated', fetchNotifications);
  window.addEventListener('storage', loadUser);
  window.addEventListener('click', closeAllDropdowns);
});

onUnmounted(() => {
  if (notifInterval) clearInterval(notifInterval);
  window.removeEventListener('favorites-updated', handleFavoritesUpdated);
  window.removeEventListener('user-updated', loadUser);
  window.removeEventListener('property-updated', fetchNotifications);
  window.removeEventListener('storage', loadUser);
  window.removeEventListener('click', closeAllDropdowns);
});

// Hàm bật/tắt Sub menu Trang chủ
const toggleSubMenu = () => {
  isSubMenuOpen.value = !isSubMenuOpen.value;
};

const toggleDropdown = () => {
  isDropdownOpen.value = !isDropdownOpen.value;
  isFavoritesOpen.value = false; // Đóng favorites nếu đang mở
  isNotifOpen.value = false;     // Đóng thông báo nếu đang mở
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
        <button class="mobile-menu-btn" @click.stop="toggleMobileMenu" aria-label="Toggle navigation">
          <i class="fa-solid" :class="isMobileMenuOpen ? 'fa-xmark' : 'fa-bars-staggered'"></i>
        </button>

        <router-link to="/" class="logo-link" @click="closeMobileMenu">
            <img src="../assets/img/Screenshot 2026-02-02 143636.png" alt="Golden House Logo">
            <span class="logo-text">GOLDEN<span class="gold-highlight">HOUSE</span></span>
        </router-link>
        
        <ul class="menu" :class="{ 'menu-mobile-open': isMobileMenuOpen }">
          
          <!-- Thay đổi nút Trang chủ thành dạng Toggle (Click để mở) -->
          <li :class="{ 'dropdown-open': isSubMenuOpen }">
            <a href="#" @click.prevent="toggleSubMenu" :class="{ 'active-link': isSubMenuOpen }">
              <i class="fa-solid fa-house nav-icon"></i> Trang chủ <i class="fa-solid fa-chevron-down icon-small"></i>
            </a>
            <transition name="dropdown-fade">
              <ul v-if="isSubMenuOpen" class="sub-menu">
                <li @click="closeMobileMenu">
                  <router-link to="/">
                    <i class="fa-solid fa-arrow-left icon-sub"></i> Về trang chủ
                  </router-link>
                </li>
                <li @click="closeMobileMenu">
                  <router-link to="/about">
                    <i class="fa-solid fa-shield-halved icon-sub"></i> Vì sao chọn chúng tôi
                  </router-link>
                </li>
                <li @click="closeMobileMenu">
                  <router-link to="/about">
                    <i class="fa-solid fa-images icon-sub"></i> Hình ảnh dự án
                  </router-link>
                </li>
              </ul>
            </transition>
          </li>

          <!-- Các trang khác -->
          <li @click="closeMobileMenu">
            <router-link to="/about" active-class="active-link">
              <i class="fa-solid fa-circle-info nav-icon"></i> Giới thiệu
            </router-link>
          </li>
          <li @click="closeMobileMenu">
            <router-link to="/for-rent" active-class="active-link">
              <i class="fa-solid fa-key nav-icon"></i> Cho thuê
            </router-link>
          </li>
          <li @click="closeMobileMenu">
            <router-link to="/post-property" active-class="active-link">
              <i class="fa-solid fa-file-circle-plus nav-icon"></i> Đăng Bán
            </router-link>
          </li>
        </ul>

        <div class="header-action">
          
          <!-- Favorites Widget -->
          <div v-if="currentUser" class="favorites-container">
            <button class="action-btn favorites-btn" @click.stop="toggleFavoritesDropdown" title="Danh sách yêu thích">
              <i class="fa-solid fa-heart"></i>
              <span v-if="favoriteCount > 0" class="action-badge favorites-badge">{{ favoriteCount }}</span>
            </button>

            <!-- Dropdown Favorites -->
            <transition name="dropdown-fade">
              <div v-if="isFavoritesOpen" class="dropdown-panel favorites-dropdown">
                <div class="panel-header">
                  <div class="panel-title">
                    <div class="panel-icon-badge fav-badge-icon">
                      <i class="fa-solid fa-heart"></i>
                    </div>
                    <span>Yêu thích</span>
                    <span class="count-pill">{{ favoriteCount }}</span>
                  </div>
                  <button class="clear-all-btn" @click="clearAllFavorites" v-if="favoriteCount > 0">
                    <i class="fa-solid fa-broom"></i> Xóa hết
                  </button>
                </div>
                
                <ul class="favorites-list" v-if="favoriteCount > 0">
                  <li v-for="item in favoriteList" :key="item._id" class="favorite-item">
                    <div class="img-wrapper" @click="goToDetail(item._id)">
                      <img :src="item.images && item.images.length > 0 ? `http://localhost:5000/${item.images[0]}` : 'https://placehold.co/80x60?text=No+Image'" class="fav-item-img" alt="Property">
                    </div>
                    <div class="fav-item-details" @click="goToDetail(item._id)">
                      <span class="fav-item-title">{{ item.title }}</span>
                      <span class="fav-item-price">{{ formatPrice(item.price) }}</span>
                    </div>
                    <button class="remove-action-btn" @click.stop="removeFavorite(item._id)" title="Bỏ yêu thích">
                      <i class="fa-solid fa-trash-can"></i>
                    </button>
                  </li>
                </ul>
                
                <div class="panel-empty" v-else>
                  <div class="empty-icon-wrapper red-tint">
                    <i class="fa-regular fa-heart"></i>
                  </div>
                  <p class="empty-title">Chưa có dự án yêu thích</p>
                  <p class="empty-desc">Bấm biểu tượng trái tim ở các tin đăng để lưu lại</p>
                </div>
              </div>
            </transition>
          </div>

          <!-- Notification Widget (Nút Thông báo) -->
          <div v-if="currentUser" class="notif-dropdown-container">
            <button class="action-btn notif-header-btn" @click.stop="toggleNotifDropdown" title="Thông báo của tôi">
              <i class="fa-solid fa-bell"></i>
              <span v-if="unreadNotifCount > 0" class="action-badge notif-badge-count">{{ unreadNotifCount }}</span>
            </button>

            <!-- Dropdown Thông báo -->
            <transition name="dropdown-fade">
              <div v-if="isNotifOpen" class="dropdown-panel notif-menu-dropdown">
                <div class="panel-header">
                  <div class="panel-title">
                    <div class="panel-icon-badge notif-badge-icon">
                      <i class="fa-solid fa-bell"></i>
                    </div>
                    <span>Thông báo</span>
                    <span class="count-pill gold-pill">{{ filteredNotifications.length }}</span>
                  </div>
                  <button v-if="unreadNotifCount > 0" class="btn-read-all-notif" @click="markAllNotificationsAsRead">
                    <i class="fa-solid fa-check-double"></i> Đã đọc tất cả
                  </button>
                </div>

                <div class="notif-dropdown-body">
                  <ul v-if="filteredNotifications.length > 0" class="notif-items-list">
                    <li v-for="notif in filteredNotifications" :key="notif._id" class="notif-list-item" :class="{ 'notif-unread': !notif.isRead }">
                      <div class="notif-item-left" @click="handleNotificationClick(notif)">
                        <div class="notif-icon-circle">
                          <i class="fa-solid fa-bell"></i>
                        </div>
                        <div class="notif-text-details">
                          <div class="notif-title-row">
                            <h5 class="notif-item-title">{{ notif.title }}</h5>
                            <span v-if="isFavoritedPropertyNotif(notif)" class="fav-notif-tag">
                              <i class="fa-solid fa-heart"></i> Yêu thích
                            </span>
                          </div>
                          <p class="notif-item-desc">{{ notif.message }}</p>
                          <span class="notif-item-time">
                            <i class="fa-regular fa-clock"></i> {{ formatNotifTime(notif.created_at) }}
                          </span>
                        </div>
                      </div>
                      <button class="remove-action-btn" @click.stop="deleteNotification(notif._id)" title="Xóa thông báo">
                        <i class="fa-solid fa-xmark"></i>
                      </button>
                    </li>
                  </ul>

                  <div v-else class="panel-empty">
                    <div class="empty-icon-wrapper gold-tint">
                      <i class="fa-regular fa-bell-slash"></i>
                    </div>
                    <p class="empty-title">Không có thông báo mới</p>
                    <p class="empty-desc">Chúng tôi sẽ thông báo cho bạn khi có cập nhật mới</p>
                  </div>
                </div>
              </div>
            </transition>
          </div>
          
          <!-- TRƯỜNG HỢP 1: ĐÃ ĐĂNG NHẬP -->
          <div v-if="currentUser" class="profile-container">
            <!-- Avatar tròn -->
            <div class="avatar-trigger" @click.stop="toggleDropdown" title="Hồ sơ tài khoản">
              <img :src="computedAvatarUrl" alt="Avatar" class="navbar-avatar-img" />
              <div class="online-indicator"></div>
            </div>
            
            <!-- Menu thả xuống của Avatar -->
            <transition name="dropdown-fade">
              <div v-if="isDropdownOpen" class="dropdown-panel profile-dropdown">
                <div class="user-info-card">
                  <div class="avatar-large-wrapper">
                    <img v-if="computedAvatarUrl" :src="computedAvatarUrl" alt="Avatar" class="avatar-mini-img" />
                    <span v-else class="avatar-mini">{{ currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U' }}</span>
                  </div>
                  <div class="user-text">
                    <div class="user-role-badge">
                      <i :class="currentUser.role === 'admin' ? 'fa-solid fa-user-shield' : 'fa-solid fa-user'"></i>
                      {{ currentUser.role === 'admin' ? 'Quản trị viên' : 'Thành viên' }}
                    </div>
                    <p class="user-name">{{ currentUser.name || currentUser.username }}</p>
                    <p class="user-email" v-if="currentUser.email">{{ currentUser.email }}</p>
                  </div>
                </div>
                
                <div class="dropdown-divider"></div>

                <ul class="profile-menu-list">
                  <li>
                    <router-link :to="currentUser.role === 'admin' ? '/AdminDashboard' : '/UserDashboard'" @click="toggleDropdown">
                      <div class="menu-icon-wrapper">
                        <i class="fa-solid fa-chart-line"></i>
                      </div>
                      <span>Quản lý tin đăng</span>
                    </router-link>
                  </li>
                  <li>
                    <router-link to="/Profilesetup" @click="toggleDropdown">
                      <div class="menu-icon-wrapper">
                        <i class="fa-solid fa-sliders"></i>
                      </div>
                      <span>Cài đặt tài khoản</span>
                    </router-link>
                  </li>
                  <!-- Nút Đăng xuất -->
                  <li class="logout-item" @click="handleLogout">
                    <div class="menu-icon-wrapper red-wrapper">
                      <i class="fa-solid fa-arrow-right-from-bracket"></i>
                    </div>
                    <span>Đăng xuất</span>
                  </li>
                </ul>
              </div>
            </transition>
          </div>

          <!-- TRƯỜNG HỢP 2: CHƯA ĐĂNG NHẬP -->
          <div v-else class="auth-buttons">
            <router-link to="/login" class="btn-login">
              <i class="fa-solid fa-right-to-bracket"></i> Đăng nhập
            </router-link>
            <router-link to="/register" class="btn-register">
              <i class="fa-solid fa-user-plus"></i> Đăng ký
            </router-link>
          </div>

        </div>
      </div>
    </header>
</template>

<style scoped>
/* Dark Theme Design Tokens */
:root, * {
  --primary-gold: #e5c158;
  --hover-gold: #fbbf24;
  --gold-glow: rgba(229, 193, 88, 0.3);
  --dark-slate-deep: #0b0f19;
  --dark-card: #151c2c;
  --dark-header: #1e293b;
  --glass-bg: rgba(11, 15, 25, 0.92);
  --glass-border: rgba(255, 255, 255, 0.08);
  --glass-border-gold: rgba(229, 193, 88, 0.25);
  --danger-red: #f87171;
  --text-bright: #f8fafc;
  --text-regular: #cbd5e1;
  --text-muted: #94a3b8;
}

/* ================= HEADER & NAVBAR ================= */
.navbar-glass {
  width: 100%;
  height: 72px; 
  background-color: var(--glass-bg);
  backdrop-filter: blur(16px); 
  -webkit-backdrop-filter: blur(16px);
  position: fixed; 
  top: 0; left: 0;
  z-index: 999;
  border-bottom: 1px solid var(--glass-border);
  box-shadow: 0 10px 30px -10px rgba(0, 0, 0, 0.6);
  transition: all 0.3s cubic-bezier(0.165, 0.84, 0.44, 1);
}

.header-main {
  max-width: 1280px;
  height: 100%;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 24px;
}

/* Logo Styling */
.logo-link {
  display: flex;
  align-items: center;
  gap: 12px;
  text-decoration: none;
  transition: transform 0.3s ease;
}

.logo-link:hover {
  transform: translateY(-1px);
}

.logo-link img {
  height: 44px; 
  object-fit: contain;
  filter: drop-shadow(0 2px 8px rgba(229, 193, 88, 0.25));
}

.logo-text {
  font-size: 18px;
  font-weight: 800;
  color: #ffffff;
  letter-spacing: 1px;
  font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
  display: flex;
  align-items: center;
}

.gold-highlight {
  color: var(--primary-gold);
  margin-left: 2px;
}

.mobile-menu-btn {
  display: none;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #fff;
  font-size: 20px;
  cursor: pointer;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.mobile-menu-btn:hover {
  background: rgba(255, 255, 255, 0.12);
  color: var(--primary-gold);
}


/* ================= MENU CHÍNH ================= */
.menu {
  display: flex;
  list-style: none;
  gap: 6px;
  margin: 0;
  padding: 0;
  align-items: center;
}

.menu > li {
  position: relative;
  height: 72px; 
  display: flex;
  align-items: center;
}

.menu li a {
  text-decoration: none;
  color: var(--text-regular);
  font-weight: 600;
  font-size: 14.5px;
  transition: all 0.25s ease;
  padding: 8px 14px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.nav-icon {
  font-size: 14px;
  opacity: 0.75;
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.menu li a:hover {
  color: var(--primary-gold);
  background-color: rgba(229, 193, 88, 0.12);
}

.menu li a:hover .nav-icon {
  opacity: 1;
  transform: translateY(-1px);
}

.menu li a.active-link {
  color: var(--primary-gold);
  background-color: rgba(229, 193, 88, 0.15);
  box-shadow: inset 0 -2px 0 0 var(--primary-gold);
}

.icon-small {
  font-size: 11px;
  transition: transform 0.3s ease;
  margin-left: 2px;
}

.menu > li.dropdown-open .icon-small {
  transform: rotate(180deg);
}

/* --- MENU CON (SUB-MENU DARK) --- */
.sub-menu {
  position: absolute; 
  top: 68px; 
  left: 0;
  width: 230px;        
  background-color: var(--dark-card);
  list-style: none;
  padding: 8px;          
  border-radius: 14px;
  box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.08); 
  border: 1px solid rgba(255, 255, 255, 0.1);
  z-index: 1000;       
}

.sub-menu li {
  width: 100%;
  margin-bottom: 2px;
}

.sub-menu li:last-child {
  margin-bottom: 0;
}

.sub-menu li a {
  color: var(--text-regular);
  padding: 10px 14px; 
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 500;
  font-size: 14px;
  border-radius: 8px;
}

.icon-sub {
  font-size: 14px;
  color: var(--text-muted);
  width: 16px;
  transition: color 0.2s ease;
}

.sub-menu li a:hover {
  background-color: rgba(229, 193, 88, 0.12); 
  color: var(--primary-gold);
}

.sub-menu li a:hover .icon-sub {
  color: var(--primary-gold);
}


/* ================= HEADER ACTIONS & BUTTONS ================= */
.header-action {
  display: flex;
  align-items: center;
  gap: 14px;
}

/* Circular Action Buttons (Favorites & Notifications) */
.action-btn {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: var(--text-regular);
  width: 42px; 
  height: 42px;
  border-radius: 50%;
  font-size: 17px;
  cursor: pointer;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.favorites-btn {
  color: #fca5a5;
}

.favorites-btn:hover {
  background: rgba(239, 68, 68, 0.18);
  border-color: rgba(239, 68, 68, 0.4);
  color: #f87171;
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(239, 68, 68, 0.25);
}

.notif-header-btn {
  color: #fde047;
}

.notif-header-btn:hover {
  background: rgba(229, 193, 88, 0.18);
  border-color: rgba(229, 193, 88, 0.4);
  color: var(--primary-gold);
  transform: translateY(-2px);
  box-shadow: 0 6px 16px var(--gold-glow);
}

.action-badge {
  position: absolute;
  top: -3px; 
  right: -3px;
  background: #ef4444;
  color: #ffffff;
  font-size: 11px;
  font-weight: 800;
  min-width: 20px; 
  height: 20px;
  padding: 0 4px;
  border-radius: 10px;
  display: flex; 
  align-items: center; 
  justify-content: center;
  border: 2px solid var(--dark-slate-deep);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
}

.notif-badge-count {
  animation: pulse-glow 2.5s infinite;
}

@keyframes pulse-glow {
  0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }
  70% { box-shadow: 0 0 0 8px rgba(239, 68, 68, 0); }
  100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
}

/* Auth Buttons */
.auth-buttons {
  display: flex;
  align-items: center;
  gap: 10px;
}

.btn-login {
  color: var(--text-regular);
  text-decoration: none;
  font-weight: 600;
  font-size: 14px;
  padding: 9px 18px;
  border-radius: 10px;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.btn-login:hover {
  background: rgba(255, 255, 255, 0.12);
  color: #ffffff;
}

.btn-register {
  background: linear-gradient(135deg, var(--primary-gold), var(--hover-gold));
  color: var(--dark-slate-deep);
  text-decoration: none;
  padding: 9px 20px;
  border-radius: 10px;
  font-weight: 700;
  font-size: 14px;
  transition: all 0.3s cubic-bezier(0.25, 1, 0.5, 1);
  box-shadow: 0 4px 14px rgba(229, 193, 88, 0.3);
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-register:hover { 
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(229, 193, 88, 0.45);
}


/* ================= AVATAR & PROFILE ================= */
.profile-container, .favorites-container, .notif-dropdown-container {
  position: relative;
}

.avatar-trigger {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  cursor: pointer;
  border: 2px solid var(--primary-gold);
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 4px 12px rgba(0,0,0,0.4);
  position: relative;
  padding: 2px;
  background: rgba(255, 255, 255, 0.1);
}

.avatar-trigger:hover {
  transform: scale(1.08);
  border-color: #ffffff;
  box-shadow: 0 6px 18px var(--gold-glow);
}

.navbar-avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
  display: block;
}

.online-indicator {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 12px;
  height: 12px;
  background: #22c55e;
  border: 2px solid var(--dark-slate-deep);
  border-radius: 50%;
}


/* ================= SHARED DARK DROPDOWN PANELS ================= */
.dropdown-panel {
  position: absolute;
  top: 56px; 
  right: 0;
  background: var(--dark-card);
  border-radius: 16px;
  box-shadow: 0 24px 50px -10px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(255, 255, 255, 0.1);
  z-index: 1000;
  overflow: hidden;
  transform-origin: top right;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 18px;
  background: var(--dark-header);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 700;
  color: var(--text-bright);
  font-size: 15px;
}

.panel-icon-badge {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
}

.fav-badge-icon {
  background: rgba(239, 68, 68, 0.18);
  color: #f87171;
}

.notif-badge-icon {
  background: rgba(229, 193, 88, 0.18);
  color: var(--primary-gold);
}

.count-pill {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 12px;
}

.gold-pill {
  background: rgba(229, 193, 88, 0.2);
  color: var(--primary-gold);
}

.clear-all-btn, .btn-read-all-notif {
  background: transparent;
  border: none;
  color: var(--text-muted);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  padding: 5px 10px;
  border-radius: 6px;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 6px;
}

.clear-all-btn:hover {
  background: rgba(239, 68, 68, 0.18);
  color: #f87171;
}

.btn-read-all-notif {
  color: #38bdf8;
}

.btn-read-all-notif:hover {
  background: rgba(56, 189, 248, 0.15);
}


/* Dark Empty State Styling */
.panel-empty {
  padding: 40px 24px;
  text-align: center;
}

.empty-icon-wrapper {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 12px;
  font-size: 24px;
}

.red-tint {
  background: rgba(239, 68, 68, 0.15);
  color: #f87171;
}

.gold-tint {
  background: rgba(229, 193, 88, 0.15);
  color: var(--primary-gold);
}

.empty-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-bright);
  margin: 0 0 4px;
}

.empty-desc {
  font-size: 13px;
  color: var(--text-muted);
  margin: 0;
}


/* ================= DARK PROFILE DROPDOWN ================= */
.profile-dropdown {
  width: 270px;
}

.user-info-card {
  padding: 18px;
  background: linear-gradient(135deg, var(--dark-header), var(--dark-card));
  display: flex;
  align-items: center;
  gap: 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.avatar-large-wrapper {
  flex-shrink: 0;
}

.avatar-mini-img, .avatar-mini {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--primary-gold);
}

.avatar-mini {
  background: var(--primary-gold);
  color: var(--dark-slate-deep);
  font-size: 20px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
}

.user-text {
  overflow: hidden;
}

.user-role-badge {
  font-size: 11px;
  font-weight: 700;
  color: var(--primary-gold);
  background: rgba(229, 193, 88, 0.15);
  padding: 2px 8px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 4px;
  border: 1px solid rgba(229, 193, 88, 0.25);
}

.user-name {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-bright);
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-email {
  font-size: 12px;
  color: var(--text-muted);
  margin: 2px 0 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dropdown-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.08);
}

.profile-menu-list {
  list-style: none;
  padding: 8px;
  margin: 0;
}

.profile-menu-list li a, .logout-item {
  text-decoration: none;
  color: var(--text-regular);
  font-weight: 600;
  font-size: 14px;
  padding: 10px 12px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.menu-icon-wrapper {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.06);
  color: var(--text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  transition: all 0.2s ease;
}

.profile-menu-list li a:hover {
  background-color: rgba(255, 255, 255, 0.05);
  color: var(--text-bright);
}

.profile-menu-list li a:hover .menu-icon-wrapper {
  background-color: rgba(229, 193, 88, 0.2);
  color: var(--primary-gold);
}

.logout-item:hover {
  background-color: rgba(239, 68, 68, 0.12);
  color: #f87171;
}

.logout-item:hover .red-wrapper {
  background-color: rgba(239, 68, 68, 0.2);
  color: #f87171;
}


/* ================= DARK FAVORITES DROPDOWN ================= */
.favorites-dropdown {
  width: 360px;
}

.favorites-list {
  list-style: none;
  padding: 0; 
  margin: 0;
  max-height: 360px;
  overflow-y: auto;
}

.favorites-list::-webkit-scrollbar { width: 5px; }
.favorites-list::-webkit-scrollbar-thumb { background-color: #334155; border-radius: 10px; }

.favorite-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  transition: background 0.2s ease;
}

.favorite-item:hover { background: rgba(255, 255, 255, 0.04); }

.img-wrapper {
  width: 72px; 
  height: 52px;
  border-radius: 10px;
  overflow: hidden;
  flex-shrink: 0;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(0,0,0,0.3);
}

.fav-item-img {
  width: 100%; 
  height: 100%;
  object-fit: cover;
  transition: transform 0.4s ease;
}

.favorite-item:hover .fav-item-img { transform: scale(1.08); }

.fav-item-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  cursor: pointer;
}

.fav-item-title {
  color: var(--text-bright);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.3;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.fav-item-price {
  color: #f87171;
  font-size: 13px;
  font-weight: 700;
}

.remove-action-btn {
  background: rgba(255, 255, 255, 0.06);
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  width: 30px; 
  height: 30px;
  border-radius: 50%;
  display: flex; 
  align-items: center; 
  justify-content: center;
  font-size: 13px;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.remove-action-btn:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #f87171;
  transform: rotate(90deg);
}


/* ================= DARK NOTIFICATIONS DROPDOWN ================= */
.notif-menu-dropdown {
  width: 380px;
}

.notif-dropdown-body {
  max-height: 380px;
  overflow-y: auto;
}

.notif-dropdown-body::-webkit-scrollbar { width: 5px; }
.notif-dropdown-body::-webkit-scrollbar-thumb { background-color: #334155; border-radius: 10px; }

.notif-items-list {
  list-style: none;
  padding: 0; margin: 0;
}

.notif-list-item {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 14px 18px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  transition: background 0.2s ease;
  position: relative;
  background: var(--dark-card);
}

.notif-list-item:hover {
  background: rgba(255, 255, 255, 0.04);
}

.notif-list-item.notif-unread {
  background: rgba(229, 193, 88, 0.06);
}

.notif-list-item.notif-unread::before {
  content: '';
  position: absolute;
  left: 0; 
  top: 0; 
  bottom: 0;
  width: 4px;
  background: var(--primary-gold);
}

.notif-item-left {
  display: flex;
  gap: 12px;
  flex: 1;
  cursor: pointer;
}

.notif-icon-circle {
  width: 36px; 
  height: 36px;
  border-radius: 50%;
  background: rgba(229, 193, 88, 0.15);
  color: var(--primary-gold);
  display: flex; 
  align-items: center; 
  justify-content: center;
  flex-shrink: 0;
  font-size: 14px;
  margin-top: 2px;
}

.notif-unread .notif-icon-circle {
  background: var(--primary-gold);
  color: var(--dark-slate-deep);
}

.notif-text-details {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}

.notif-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.notif-item-title {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--text-bright);
  margin: 0;
  line-height: 1.3;
}

.fav-notif-tag {
  background: rgba(239, 68, 68, 0.15);
  color: #f87171;
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 10px;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  border: 1px solid rgba(239, 68, 68, 0.3);
}

.notif-item-desc {
  font-size: 13px;
  color: var(--text-regular);
  margin: 0;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.notif-item-time {
  font-size: 11px;
  color: var(--text-muted);
  margin-top: 4px;
  display: flex;
  align-items: center;
  gap: 4px;
}


/* ================= VUE TRANSITIONS ================= */
.dropdown-fade-enter-active,
.dropdown-fade-leave-active {
  transition: opacity 0.25s cubic-bezier(0.165, 0.84, 0.44, 1), 
              transform 0.25s cubic-bezier(0.165, 0.84, 0.44, 1);
}

.dropdown-fade-enter-from,
.dropdown-fade-leave-to {
  opacity: 0;
  transform: scale(0.95) translateY(-8px);
}


/* ================= RESPONSIVE (MOBILE DARK) ================= */
@media (max-width: 992px) {
  .header-main {
    padding: 0 16px;
  }

  .mobile-menu-btn {
    display: flex;
  }

  .logo-text {
    font-size: 16px;
  }

  /* Mobile slide-out menu */
  .menu {
    position: fixed;
    top: 72px;
    left: -100%;
    width: 280px;
    height: calc(100vh - 72px);
    background-color: var(--dark-slate-deep);
    flex-direction: column;
    align-items: flex-start;
    padding: 20px 16px;
    transition: left 0.35s cubic-bezier(0.165, 0.84, 0.44, 1);
    box-shadow: 10px 0 30px rgba(0,0,0,0.7);
    overflow-y: auto;
    border-right: 1px solid var(--glass-border);
  }

  .menu.menu-mobile-open {
    left: 0;
  }

  .menu > li {
    width: 100%;
    height: auto;
    flex-direction: column;
    align-items: flex-start;
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    margin-bottom: 4px;
  }

  .menu > li > a {
    width: 100%;
    padding: 12px 10px;
    justify-content: space-between;
  }

  .sub-menu {
    position: static;
    width: 100%;
    box-shadow: none;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.08);
    margin-top: 4px;
    margin-bottom: 8px;
  }

  .sub-menu li a {
    color: var(--text-regular);
  }

  .sub-menu li a:hover {
    background-color: rgba(255, 255, 255, 0.08);
    color: var(--primary-gold);
  }

  .dropdown-panel {
    position: fixed;
    top: 78px;
    right: 12px;
    left: 12px;
    width: auto;
    max-width: calc(100vw - 24px);
  }
}

@media (max-width: 480px) {
  .logo-text {
    display: none;
  }
  
  .btn-login {
    padding: 8px 12px;
    font-size: 13px;
  }
  
  .btn-register {
    padding: 8px 14px;
    font-size: 13px;
  }
}
</style>