<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue';
import axios from 'axios';
import { useRouter } from 'vue-router';
import Navbar from '../components/Navbar.vue';
import { checkUserLockAndNotify } from '../utils/userLock';

const router = useRouter();
const properties = ref([]);
const loading = ref(true);

const filters = ref({
    type: '',
    price: '',
    area: ''
});

const fetchProperties = async () => {
    try {
        const response = await axios.get('http://localhost:5000/api/properties');
        properties.value = response.data;
    } catch (error) {
        console.error("Lỗi lấy danh sách nhà cho thuê:", error);
    } finally {
        loading.value = false;
    }
};

onMounted(() => {
    fetchProperties();
});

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
    router.push(`/property/${id}`);
};

const resetFilters = () => {
    filters.value.type = '';
    filters.value.price = '';
    filters.value.area = '';
};

const filteredProperties = computed(() => {
    return properties.value.filter(item => {
        // Hỗ trợ cả 'rent' và 'Cho Thuê'
        const isRent = item.transaction_type === 'rent' || item.transaction_type === 'Cho Thuê';
        if (!isRent) return false;

        // Chỉ hiện tin đã duyệt
        if (item.status !== 'Đang Mở Bán') return false;

        // Lọc loại
        if (filters.value.type && item.property_type !== filters.value.type) {
            return false;
        }

        // Lọc giá
        if (filters.value.price) {
            const priceVal = Number(item.price);
            if (filters.value.price === '1-5') {
                if (priceVal < 1000000 || priceVal > 5000000) return false;
            } else if (filters.value.price === '5-10') {
                if (priceVal < 5000000 || priceVal > 10000000) return false;
            } else if (filters.value.price === '10-20') {
                if (priceVal < 10000000 || priceVal > 20000000) return false;
            } else if (filters.value.price === '20+') {
                if (priceVal < 20000000) return false;
            }
        }

        // Lọc diện tích
        if (filters.value.area) {
            const areaVal = Number(item.area);
            if (filters.value.area === 'under30') {
                if (areaVal >= 30) return false;
            } else if (filters.value.area === '30-50') {
                if (areaVal < 30 || areaVal > 50) return false;
            } else if (filters.value.area === '50-70') {
                if (areaVal < 50 || areaVal > 70) return false;
            } else if (filters.value.area === '70+') {
                if (areaVal < 70) return false;
            }
        }

        return true;
    });
});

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
    router.push('/login');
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

const handleSearch = () => {
    console.log('Search filters triggered. Found items:', filteredProperties.value.length);
};

onMounted(() => {
  loadFavorites();
  window.addEventListener('favorites-updated', loadFavorites);
});

onUnmounted(() => {
  window.removeEventListener('favorites-updated', loadFavorites);
});
</script>

<template>
    <div class="main">
        <Navbar/>
        <section class="search-section">
            <div class="search-container">
                <div class="search-header">
                    <h2 class="search-title">Tìm Kiếm Bất Động Sản Cho Thuê</h2>
                    <p class="search-subtitle">Khám phá các căn hộ, biệt thự và phòng trọ lý tưởng phù hợp với phong cách của bạn</p>
                </div>
                
                <div class="search-card">
                    <form @submit.prevent="handleSearch" class="search-form-grid">
                        <!-- Loại nhà -->
                        <div class="search-group">
                            <label class="search-label">
                                <i class="bi bi-house-door-fill label-icon"></i>
                                <span>Loại nhà</span>
                            </label>
                            <div class="select-container">
                                <select v-model="filters.type" class="search-select">
                                    <option value="" disabled selected>Chọn loại nhà</option>
                                    <option value="apartment">Căn hộ chung cư</option>
                                    <option value="house">Nhà riêng</option>
                                    <option value="villa">Biệt thự liền kề</option>
                                    <option value="room">Nhà trọ / Phòng trọ</option>
                                </select>
                                <i class="bi bi-chevron-down select-arrow"></i>
                            </div>
                        </div>

                        <!-- Khoảng giá -->
                        <div class="search-group">
                            <label class="search-label">
                                <i class="bi bi-cash-coin label-icon"></i>
                                <span>Khoảng giá</span>
                            </label>
                            <div class="select-container">
                                <select v-model="filters.price" class="search-select">
                                    <option value="" disabled selected>Chọn khoảng giá</option>
                                    <option value="1-5">1 triệu - 5 triệu</option>
                                    <option value="5-10">5 triệu - 10 triệu</option>
                                    <option value="10-20">10 triệu - 20 triệu</option>
                                    <option value="20+">Trên 20 triệu</option>
                                </select>
                                <i class="bi bi-chevron-down select-arrow"></i>
                            </div>
                        </div>

                        <!-- Diện tích -->
                        <div class="search-group">
                            <label class="search-label">
                                <i class="bi bi-arrows-fullscreen label-icon"></i>
                                <span>Diện tích</span>
                            </label>
                            <div class="select-container">
                                <select v-model="filters.area" class="search-select">
                                    <option value="" disabled selected>Chọn diện tích</option>
                                    <option value="under30">Dưới 30m²</option>
                                    <option value="30-50">30m² - 50m²</option>
                                    <option value="50-70">50m² - 70m²</option>
                                    <option value="70+">Trên 70m²</option>
                                </select>
                                <i class="bi bi-chevron-down select-arrow"></i>
                            </div>
                        </div>

                        <!-- Action Button -->
                        <div class="search-action">
                            <button type="submit" class="btn-search">
                                <i class="bi bi-search search-btn-icon"></i>
                                <span>Tìm Kiếm</span>
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </section>
        
        <section class="Product-section">
            <div class="product-container">
                <div class="product-title">
                    <h2>Cho Thuê Nhà Đất Toản Việt Nam</h2>
                </div>

                <div v-if="loading" class="loading-text">
                    <i class="bi bi-arrow-repeat spin-icon"></i> Đang tải dữ liệu...
                </div>

                <div v-else-if="filteredProperties.length > 0" class="project-grid">
                    <div v-for="item in filteredProperties" :key="item._id" class="project-card">
                        <div class="card-image">
                            <img :src="item.images && item.images.length > 0 ? `http://localhost:5000/${item.images[0]}` : 'https://placehold.co/300x200?text=No+Image'" alt="Hình ảnh dự án">
                            <span v-if="item.isVip" class="badge-vip">VIP</span>
                            <button class="favorite-heart-btn" :class="{ favorited: isPropertyFavorited(item._id) }" @click.stop="toggleFavoriteProperty(item)" title="Yêu thích">
                                <i class="fa-solid fa-heart"></i>
                            </button>
                        </div>
                
                        <div class="card-content">
                            <h3 class="card-title" :title="item.title">{{ item.title }}</h3>
                            <div class="card-info">
                                <span class="info-item">📍 {{ item.address || (item.location ? item.location.address : 'Chưa cập nhật') }}</span>
                                <span class="info-item">📐 {{ item.area }} m²</span>
                            </div>
                            <div class="card-footer">
                                <span class="price">{{ formatPrice(item.price) }} / tháng</span>
                                <button class="btn-detail" @click="goToDetail(item._id)">Chi tiết</button>
                            </div>
                        </div>
                    </div>
                </div>

                <div v-else class="no-results-container">
                    <div class="no-results-content">
                        <i class="bi bi-exclamation-circle no-results-icon"></i>
                        <h3>Rất tiếc, không tìm thấy kết quả phù hợp!</h3>
                        <p>Vui lòng chọn tiêu chí khác hoặc bấm nút dưới đây để làm mới bộ lọc.</p>
                        <button class="btn-reset-filters" @click="resetFilters">Làm mới bộ lọc</button>
                    </div>
                </div>
            </div>
        </section>
    </div>
</template>

<style scoped>
.main {
    margin: 0 auto;
    max-width: 1200px;
    padding: 0 20px;
}

.search-section {
    margin-top: 120px;
    margin-bottom: 40px;
    animation: fadeIn 0.8s ease-in-out;
}

.search-container {
    background: radial-gradient(circle at 10% 20%, rgba(47, 47, 47, 0.4) 0%, rgba(30, 30, 30, 0.8) 90%);
    border-radius: 20px;
    padding: 40px 30px;
    border: 1px solid rgba(212, 175, 55, 0.15);
    box-shadow: 0 15px 35px rgba(0, 0, 0, 0.4);
}

.search-header {
    text-align: center;
    margin-bottom: 35px;
}

.search-title {
    color: #e5c158;
    font-size: 35px;
    font-weight: 700;
    margin-bottom: 10px;
    letter-spacing: 0.5px;
    text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
}

.search-subtitle {
    color: #b0b0b0;
    font-size: 1rem;
    font-weight: 300;
    max-width: 600px;
    margin: 0 auto;
}

.search-card {
    background: rgba(25, 25, 25, 0.7);
    border-radius: 15px;
    padding: 25px;
    border: 1px solid rgba(255, 255, 255, 0.05);
}

.search-form-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 20px;
    align-items: flex-end;
}

/* Adjust layout so the button fits nicely at the end */
@media (min-width: 992px) {
    .search-form-grid {
        grid-template-columns: repeat(3, 1fr) 180px;
    }
}

.search-group {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.search-label {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #e0e0e0;
    font-size: 0.9rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
}

.label-icon {
    color: #e5c158;
    font-size: 1.1rem;
}

.select-container {
    position: relative;
    width: 100%;
}

.search-select {
    width: 100%;
    background: rgba(40, 40, 40, 0.9);
    color: #ffffff;
    border: 1.5px solid rgba(255, 255, 255, 0.1);
    border-radius: 10px;
    padding: 12px 40px 12px 16px;
    font-size: 0.95rem;
    cursor: pointer;
    appearance: none;
    -webkit-appearance: none;
    -moz-appearance: none;
    transition: all 0.3s ease;
}

.search-select:focus {
    outline: none;
    border-color: #e5c158;
    box-shadow: 0 0 10px rgba(229, 193, 88, 0.2);
    background: rgba(50, 50, 50, 0.95);
}

.search-select:hover {
    border-color: rgba(229, 193, 88, 0.5);
}

.select-arrow {
    position: absolute;
    right: 15px;
    top: 50%;
    transform: translateY(-50%);
    color: #e5c158;
    font-size: 0.85rem;
    pointer-events: none;
    transition: transform 0.3s ease;
}

.search-select:focus + .select-arrow {
    transform: translateY(-50%) rotate(180deg);
}

.search-action {
    display: flex;
    align-items: stretch;
}

.btn-search {
    width: 100%;
    height: 48px;
    background: linear-gradient(135deg, #e5c158 0%, #c59f37 100%);
    color: #1a1a1a;
    border: none;
    border-radius: 10px;
    font-weight: 700;
    font-size: 1rem;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    cursor: pointer;
    transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
    box-shadow: 0 4px 15px rgba(229, 193, 88, 0.3);
}

.btn-search:hover {
    background: linear-gradient(135deg, #f0d175 0%, #d5ae43 100%);
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(229, 193, 88, 0.4);
}

.btn-search:active {
    transform: translateY(1px);
}

.search-btn-icon {
    font-size: 1.1rem;
}

@keyframes fadeIn {
    from {
        opacity: 0;
        transform: translateY(20px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

/* PRODUCT SECTION & CARD STYLE */
.Product-section {
    padding: 60px 0;
    animation: fadeIn 1s ease-in-out;
}

.product-container {
    max-width: 1200px;
    margin: 0 auto;
}

.product-title {
    margin-bottom: 40px;
    text-align: center;
}

.product-title h2 {
    color: #e5c158;
    font-size: 2.2rem;
    font-weight: 700;
    position: relative;
    display: inline-block;
    padding-bottom: 12px;
}

.product-title h2::after {
    content: '';
    position: absolute;
    bottom: 0;
    left: 50%;
    transform: translateX(-50%);
    width: 80px;
    height: 3px;
    background: #e5c158;
    border-radius: 2px;
}

.loading-text {
    text-align: center;
    color: #b0b0b0;
    font-size: 1.2rem;
    padding: 40px 0;
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 10px;
}

.spin-icon {
    animation: spin 1s infinite linear;
}

@keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
}

.project-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 30px;
}

.project-card {
    background: #1e1e1e;
    border-radius: 16px;
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.05);
    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
    transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
}

.project-card:hover {
    transform: translateY(-8px);
    border-color: rgba(229, 193, 88, 0.4);
    box-shadow: 0 15px 35px rgba(229, 193, 88, 0.15);
}

.card-image {
    position: relative;
    height: 220px;
    width: 100%;
    overflow: hidden;
}

.card-image img {
    height: 100%;
    width: 100%;
    object-fit: cover;
    transition: transform 0.5s ease;
}

.project-card:hover .card-image img {
    transform: scale(1.08);
}

.badge-vip {
    position: absolute;
    top: 15px;
    right: 15px;
    background: linear-gradient(135deg, #ef4444 0%, #b91c1c 100%);
    color: #ffffff;
    font-size: 0.75rem;
    font-weight: 700;
    padding: 6px 12px;
    border-radius: 6px;
    box-shadow: 0 4px 10px rgba(239, 68, 68, 0.4);
}

.card-content {
    padding: 24px;
}

.card-title {
    color: #ffffff;
    font-size: 1.15rem;
    font-weight: 600;
    margin-bottom: 12px;
    line-height: 1.4;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.card-info {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 20px;
}

.info-item {
    color: #a0a0a0;
    font-size: 0.9rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    display: block;
}

.card-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid rgba(255, 255, 255, 0.05);
    padding-top: 18px;
}

.price {
    color: #e5c158;
    font-size: 1.25rem;
    font-weight: 700;
}

.btn-detail {
    background: rgba(229, 193, 88, 0.1);
    color: #e5c158;
    border: 1.5px solid #e5c158;
    padding: 8px 18px;
    border-radius: 8px;
    font-size: 0.9rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.3s ease;
}

.btn-detail:hover {
    background: #e5c158;
    color: #1a1a1a;
    box-shadow: 0 4px 12px rgba(229, 193, 88, 0.2);
}

/* NO RESULTS CONTENT */
.no-results-container {
    padding: 60px 20px;
    text-align: center;
    background: rgba(30, 30, 30, 0.5);
    border-radius: 16px;
    border: 1px dashed rgba(255, 255, 255, 0.1);
    margin-top: 20px;
}

.no-results-content {
    max-width: 450px;
    margin: 0 auto;
}

.no-results-icon {
    font-size: 3rem;
    color: #808080;
    margin-bottom: 20px;
}

.no-results-content h3 {
    color: #ffffff;
    font-size: 1.3rem;
    font-weight: 600;
    margin-bottom: 10px;
}

.no-results-content p {
    color: #808080;
    font-size: 0.95rem;
    margin-bottom: 24px;
}

.btn-reset-filters {
    background: transparent;
    border: 1.5px solid rgba(255, 255, 255, 0.2);
    color: #ffffff;
    padding: 10px 24px;
    border-radius: 8px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.3s ease;
}

.btn-reset-filters:hover {
    border-color: #e5c158;
    color: #e5c158;
    background: rgba(229, 193, 88, 0.05);
}

.favorite-heart-btn {
  position: absolute;
  top: 15px;
  left: 15px;
  background: rgba(0, 0, 0, 0.6);
  border: none;
  color: #ffffff;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  backdrop-filter: blur(4px);
  z-index: 5;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.favorite-heart-btn:hover {
  background: rgba(0, 0, 0, 0.85);
  transform: scale(1.1);
}

.favorite-heart-btn.favorited {
  color: #ef4444;
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
  border-color: transparent;
}
</style>