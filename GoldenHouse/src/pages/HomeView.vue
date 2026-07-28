<script setup>
import { ref, onMounted , onUnmounted , computed , nextTick } from 'vue';
import axios from 'axios';
import { useRouter } from 'vue-router';
import AOS from 'aos';
import 'aos/dist/aos.css' //animation
import Navbar from '../components/Navbar.vue';
import navbarfooter from '../components/navbarfooter.vue';

const router = useRouter();

const goToDetail = (id) => {
  router.push(`/property/${id}`);
};

onMounted(() => {
  AOS.init({
    duration: 1000, 
    once: true,     
    offset: 100     
  });
});

//bỏ qua dấu tiếng việt 
const removeAccents = (str) => {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
};

const properties = ref([]);
const loading = ref(true);

onMounted(async () => {
  try {
    const response = await axios.get('http://localhost:5000/api/properties');
    properties.value = response.data.filter(item => item.status === 'Đang Mở Bán' && item.transaction_type !== 'rent' && item.transaction_type !== 'Cho Thuê');

    await nextTick();
    AOS.refresh();
  } catch (error) {
    console.error("Lỗi lấy dữ liệu:", error);
  } finally {
    loading.value = false;
  }
});

const currentIndex = ref(0)

const images = [
  { 
    src: new URL('../assets/img/goldenhous .png', import.meta.url).href, 
    alt: 'Banner 1' 
  },
  { 
    src: new URL('../assets/img/nha.png', import.meta.url).href, 
    alt: 'Banner 2' 
  },
  { 
    src: new URL('../assets/img/phong .png', import.meta.url).href, 
    alt: 'Banner 3' 
  },
]

const nextSlide = () => {
  currentIndex.value = (currentIndex.value + 1) % images.length
}

const prevSlide = () => {
  currentIndex.value = (currentIndex.value - 1 + images.length) % images.length
}

let timer = null
onMounted(() => {
  timer = setInterval(nextSlide, 5000) // Tăng thời gian lên 5s để mượt hơn
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})

const formatPrice = (value) => {
  if (!value || isNaN(value)) return 'Liên hệ';
  
  const numValue = Number(value);
  
  if (numValue >= 1000000000) {
    const ty = numValue / 1000000000;
    return (ty % 1 === 0 ? ty : ty.toFixed(2).replace(/\.?0+$/, "")) + " tỷ";
  } 
  else if (numValue >= 1000000) {
    const trieu = numValue / 1000000;
    return (trieu % 1 === 0 ? trieu : trieu.toFixed(2).replace(/\.?0+$/, "")) + " triệu";
  } 
  else {
    return new Intl.NumberFormat('vi-VN').format(numValue) + " đ";
  }
};

const getImageUrl = (item) => {
  if (item.images && item.images.length > 0) {
    const imagePath = item.images[0];
    return `http://localhost:5000/${imagePath}`;
  }
  return 'https://via.placeholder.com/300x200'; 
};

const searchPriceRange = ref('');
const searchAddress = ref('');
const filteredProperties = ref([]);

const handleSearch = () => {
  const searchVal = removeAccents(searchAddress.value);
  const keywords = searchVal.split(' ').filter(k => k !== ''); 
  filteredProperties.value = properties.value.filter(item => {
    const addressVal = removeAccents(item.address || '');
    const titleVal = removeAccents(item.title || '');
    const matchesAddress = !searchAddress.value || keywords.every(kw => 
      addressVal.includes(kw) || titleVal.includes(kw)
    );
    
    let matchesPrice = true;
    const priceVal = Number(item.price);
    if (searchPriceRange.value === 'under_1b') {
      matchesPrice = priceVal < 1000000000;
    } else if (searchPriceRange.value === '1b_3b') {
      matchesPrice = priceVal >= 1000000000 && priceVal <= 3000000000;
    } else if (searchPriceRange.value === '3b_5b') {
      matchesPrice = priceVal >= 3000000000 && priceVal <= 5000000000;
    } else if (searchPriceRange.value === '5b_10b') {
      matchesPrice = priceVal >= 5000000000 && priceVal <= 10000000000;
    } else if (searchPriceRange.value === 'above_10b') {
      matchesPrice = priceVal > 10000000000;
    }
    
    return matchesAddress && matchesPrice;
  });
  currentPage.value = 1;
};

onMounted(async () => {
  try {
    const response = await axios.get('http://localhost:5000/api/properties');
    const activeProps = response.data.filter(item => item.status === 'Đang Mở Bán' && item.transaction_type !== 'rent' && item.transaction_type !== 'Cho Thuê');
    properties.value = activeProps;
    filteredProperties.value = activeProps; 
  } catch (error) {
    console.error("Lỗi lấy dữ liệu:", error);
  } finally {
    loading.value = false;
  }
});

const resetSearch = () => {
  searchPriceRange.value = '';     
  searchAddress.value = '';  
  currentPage.value = 1;     
  filteredProperties.value = properties.value;
};

const currentPage = ref(1); 
const itemsPerPage = 12;    

const totalPages = computed(() => {
  return Math.ceil(filteredProperties.value.length / itemsPerPage);
});

const paginatedProperties = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage;
  const end = start + itemsPerPage;
  return filteredProperties.value.slice(start, end);
});

const goToPage = (page) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page;
  }
};

const newsList = ref([]);
const newsLoading = ref(true);

const extractImageUrl = (htmlString) => {
  if (!htmlString) return 'https://placehold.co/200x140?text=No+Image'; 
  const match = htmlString.match(/src="([^"]+)"/);
  return match ? match[1] : 'https://placehold.co/200x140?text=News'; 
};

const fetchNews = async () => {
  try {
    const response = await axios.get('http://localhost:5000/api/news');
    if (response.data.success) {
      newsList.value = response.data.data;
    }
  } catch (error) {
    console.error("Lỗi lấy tin tức:", error);
  } finally {
    newsLoading.value = false;
  }
};

const favorites = ref([]);

const loadFavorites = () => {
  const saved = localStorage.getItem('favorites');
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
  const isFav = isPropertyFavorited(item._id);
  if (isFav) {
    favorites.value = favorites.value.filter(fav => fav._id !== item._id);
  } else {
    favorites.value.push(item);
  }
  localStorage.setItem('favorites', JSON.stringify(favorites.value));
  window.dispatchEvent(new CustomEvent('favorites-updated', { detail: { id: item._id, isFavorited: !isFav } }));
};

onMounted(() => {
  fetchNews();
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
    
    <!-- Hero Slider -->
    <main class="hero-section">
      <div class="slider-container">
        <div class="slides-wrapper" :style="{ transform: `translateX(-${currentIndex * 100}%)` }">
          <div v-for="(img, index) in images" :key="index" class="slide">
              <div class="overlay"></div> <!-- Thêm overlay tối nhẹ để hình ảnh sang hơn -->
              <img :src="img.src" :alt="img.alt" />
          </div>
        </div>

        <button class="nav-btn prev" @click="prevSlide"><i class="fa-solid fa-chevron-left"></i></button>
        <button class="nav-btn next" @click="nextSlide"><i class="fa-solid fa-chevron-right"></i></button>
      </div>
    </main>

    <!-- Thanh tìm kiếm thiết kế nằm dưới Slider -->
    <section class="search-section">
      <div class="container">
        <div class="search-box" data-aos="fade-up" data-aos-delay="100">
          <form @submit.prevent="handleSearch" class="search-form">
             <select class="search-input custom-select" v-model="searchPriceRange">
                <option value="" disabled selected>Chọn mức giá</option>
                <option value="all">Tất cả mức giá</option>
                <option value="under_1b">Dưới 1 tỷ</option>
                <option value="1b_3b">1 đến 3 tỷ</option>
                <option value="3b_5b">3 đến 5 tỷ</option>
                <option value="5b_10b">5 đến 10 tỷ</option>
                <option value="above_10b">Trên 10 tỷ</option>
             </select>

             <div class="search-input-wrapper">
               <i class="fa-solid fa-location-dot search-icon"></i>
               <input type="text" class="search-input" placeholder="Nhập địa chỉ, khu vực..." v-model="searchAddress">
             </div>
             
             <button type="submit" class="btn-search">
                <i class="fa-solid fa-magnifying-glass"></i> Tìm kiếm
             </button>

              <button type="button" class="btn-reset" @click="resetSearch" title="Làm mới tìm kiếm">
                <i class="fa-solid fa-rotate-right"></i> Làm mới
              </button>
          </form>
        </div>
      </div>
    </section>

    <!-- Bất động sản nổi bật -->
    <section class="featured-projects">
        <div class="container">
            <div class="product-title" data-aos="fade-up">
              <h2 class="section-title">DỰ ÁN NỔI BẬT</h2>
            </div>
            <p class="section-subtitle" data-aos="fade-up" data-aos-delay="100">Khám phá các bất động sản đẳng cấp nhất vừa được cập nhật</p>

            <div v-if="loading" class="loading-wrapper">
              <div class="loader"></div>
              <p>Đang tải dữ liệu...</p>
            </div>

            <div v-else>
              <div v-if="filteredProperties.length > 0" class="project-grid">
                  <div v-for="(item, index) in paginatedProperties" :key="item._id" class="project-card" data-aos="fade-up" :data-aos-delay="100 + (index * 50)">
                      <div class="card-image">
                          <img :src="item.images && item.images.length > 0 ? `http://localhost:5000/${item.images[0]}` : 'https://placehold.co/300x200?text=No+Image'" alt="Hình ảnh dự án">
                          <span v-if="item.isVip" class="badge-vip"><i class="fa-solid fa-crown"></i> VIP</span>
                          <button class="favorite-heart-btn" :class="{ favorited: isPropertyFavorited(item._id) }" @click.stop="toggleFavoriteProperty(item)" title="Yêu thích">
                              <i class="fa-solid fa-heart"></i>
                          </button>
                      </div>
              
                      <div class="card-content">
                          <h3 class="card-title" :title="item.title">{{ item.title }}</h3>
                          <div class="card-info">
                              <span class="info-item" :title="item.address"><i class="fa-solid fa-location-dot"></i> {{ item.address }}</span>
                              <span class="info-item"><i class="fa-solid fa-vector-square"></i> {{ item.area }}</span>
                          </div>
                          <div class="card-footer">
                              <span class="price">{{ formatPrice(item.price) }}</span>
                              <button class="btn-detail" @click="goToDetail(item._id)">Chi tiết <i class="fa-solid fa-arrow-right"></i></button>
                          </div>
                      </div>
                  </div>
              </div>

              <div v-else class="no-results-container" data-aos="fade-in">
                  <div class="no-results-content">
                      <div class="icon-circle"><i class="fa-solid fa-magnifying-glass"></i></div>
                      <h3>Không tìm thấy dự án phù hợp</h3>
                      <p>Vui lòng thử lại với từ khóa khác hoặc bấm nút <b>"Làm mới"</b> để xem tất cả dự án.</p>
                  </div>
              </div>
            </div>

            <!-- Phân trang -->
             <div class="pagination" v-if="totalPages > 1 && !loading">
                <button class="page-btn nav-page" :disabled="currentPage === 1" @click="goToPage(currentPage - 1)">
                  <i class="fa-solid fa-chevron-left"></i>
                </button>
                
                <button v-for="page in totalPages" :key="page" class="page-btn" :class="{ active: currentPage === page }" @click="goToPage(page)">
                  {{ page }}
                </button>
                
                <button class="page-btn nav-page" :disabled="currentPage === totalPages" @click="goToPage(currentPage + 1)">
                  <i class="fa-solid fa-chevron-right"></i>
                </button>
            </div>
        </div>
    </section>

    <!-- Tin tức -->
     <section class="Housing_news">
      <div class="container">
        <div class="product-title" data-aos="fade-up">
          <h2 class="section-title">TIN TỨC THỊ TRƯỜNG</h2>
        </div>
        <p class="section-subtitle" data-aos="fade-up" data-aos-delay="100">Cập nhật thông tin nhanh nhất về bất động sản</p>

        <div v-if="newsLoading" class="loading-wrapper">
           <div class="loader"></div>
        </div>

        <div v-else class="news-layout">
          <div v-for="(news, index) in newsList" :key="index" class="News-content" data-aos="fade-up" :data-aos-delay="100 + (index * 100)">
            
            <div class="left-news-img-container">
              <img :src="extractImageUrl(news.description)" alt="Tin tức">
            </div>
            
            <div class="news-text-box">
                <a :href="news.link" target="_blank" class="news-external-link">
                  {{ news.title }}
                </a>
              <span class="news-time"><i class="fa-regular fa-calendar"></i> {{ new Date(news.pubDate).toLocaleDateString('vi-VN') }}</span>
            </div>

          </div>
        </div>
      </div>
     </section>

    <!-- Giới thiệu -->
     <section class="introduction">
      <div class="container">
        <div class="intro-header" data-aos="fade-down">
          <h2>Vì Sao Bạn Nên Chọn <span>Golden House?</span></h2>
        </div>
        
        <div class="sub_introduction">
            <div class="Introduction_content" data-aos="fade-up" data-aos-delay="100">
              <div class="icon-wrapper">
                <img src="https://cdn-icons-png.flaticon.com/512/1828/1828640.png" alt="Chất lượng">
              </div>
              <div class="text_box">
                <h4>Trải Nghiệm Tối Ưu</h4>
                <p>Giao diện thân thiện, hiện đại giúp khách hàng dễ dàng tiếp cận mọi dịch vụ bất động sản.</p>
              </div>
            </div>

            <div class="Introduction_content" data-aos="fade-up" data-aos-delay="200">
              <div class="icon-wrapper">
                <img src="https://cdn-icons-png.flaticon.com/512/751/751463.png" style="filter: brightness(0) invert(1);" alt="Tìm kiếm">
              </div>
              <div class="text_box">
                  <h4>Tìm Kiếm Thông Minh</h4>
                  <p>Dễ dàng lọc và tìm kiếm chính xác các dự án bất động sản mong muốn với công cụ phân tích sâu.</p>
                </div>
            </div>

            <div class="Introduction_content" data-aos="fade-up" data-aos-delay="300">
              <div class="icon-wrapper">
                <img src="https://cdn-icons-png.flaticon.com/512/1077/1077063.png" style="filter: brightness(0) invert(1);" alt="Liên kết">
              </div>
              <div class="text_box">
                  <h4>Kết Nối Trực Tiếp</h4>
                  <p>Tương tác và nhận tư vấn nhanh chóng từ chủ đầu tư, đại lý phân phối không qua trung gian.</p>
                </div>
            </div>

            <div class="Introduction_content" data-aos="fade-up" data-aos-delay="400">
              <div class="icon-wrapper">
                <img src="https://cdn-icons-png.flaticon.com/512/2784/2784459.png" alt="Tiết kiệm">
              </div>
              <div class="text_box">
                  <h4>Tiết Kiệm Thời Gian</h4>
                  <p>Tham quan dự án trực tuyến và đánh giá khách quan giúp bạn đưa ra quyết định tối ưu ngân sách.</p>
                </div>
            </div>
        </div>
      </div>
     </section>

     <navbarfooter/>
  </div>
</template>

<style scoped>
/* Biến màu sắc toàn cục */
* {
  --primary-gold: #e5c158;
  --dark-text: #2F2F2F;
  --light-bg: #f8f9fa;
  --danger-red: #ef4444;
  --hover-gold: #d4af37;
}

/* ================= HERO SLIDER ================= */
.slider-container {
  position: relative;
  width: 100%;
  height: 65vh; 
  min-height: 500px;
  overflow: hidden; 
  margin-top: 70px;
}

.slides-wrapper {
  display: flex;
  width: 100%;
  height: 100%;
  transition: transform 0.8s cubic-bezier(0.65, 0, 0.35, 1); 
}

.slide {
  min-width: 100%;
  height: 100%;
  position: relative;
}

.slide .overlay {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background: linear-gradient(to bottom, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.4) 100%);
  z-index: 1;
}

.slide img {
  width: 100%;
  height: 100%;
  object-fit: cover; 
}

.nav-btn {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(8px);
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.4);
  width: 45px;
  height: 45px;
  border-radius: 50%;
  cursor: pointer;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  transition: all 0.3s ease;
}

.nav-btn:hover {
  background: var(--primary-gold);
  border-color: var(--primary-gold);
  transform: translateY(-50%) scale(1.1);
}

.next { right: 30px; }
.prev { left: 30px; }


/* ================= SEARCH SECTION (ĐÃ ĐƯỢC CHỈNH SỬA) ================= */
.search-section {
  position: relative;
  z-index: 20;
  margin-top: 40px; /* Đẩy xuống dưới slider */
  margin-bottom: 10px; /* Tạo khoảng cách với phần bên dưới */
  display: flex;
  justify-content: center;
}

.search-box {
  background: #ffffff;
  padding: 15px 20px;
  border-radius: 12px;
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
  box-shadow: 0 10px 30px rgba(0,0,0,0.08);
  /* Chỉnh viền ngoài cùng của box đậm hơn một chút */
  border: 1px solid #cbd5e1; 
}

.search-form {
  display: flex;
  gap: 15px;
  align-items: center;
  width: 100%;
  justify-content: space-between;
  flex-wrap: wrap;
}

.custom-select {
  flex: 1;
  min-width: 180px;
  cursor: pointer;
}

.search-input-wrapper {
  position: relative;
  flex: 2; 
  min-width: 250px;
}

.search-icon {
  position: absolute;
  left: 15px;
  top: 50%;
  transform: translateY(-50%);
  color: #888;
}

.search-form .search-input {
  width: 100%;
  height: 48px;
  /* Viền các ô nhập liệu được làm đậm hơn (từ #e2e8f0 sang #94a3b8) */
  border: 1px solid #94a3b8; 
  border-radius: 8px;
  padding: 0 15px;
  font-size: 15px;
  transition: all 0.3s ease;
  background: #f8fafc;
  color: #334155;
}

.search-input-wrapper .search-input {
  padding-left: 40px;
}

.search-form .search-input:hover {
  background-color: #fff;
  /* Đổi màu viền đậm hơn khi rê chuột vào */
  border-color: #64748b; 
}

.search-input:focus {
  background: #fff;
  border: 1px solid var(--primary-gold);
  box-shadow: 0 0 0 3px rgba(229, 193, 88, 0.2);
  outline: none;
}

.btn-search, .btn-reset {
  flex-shrink: 0;
}

.btn-search {
  height: 48px;
  padding: 0 25px;
  border-radius: 8px;
  background-color: var(--primary-gold);
  color: #fff;
  font-weight: 600;
  font-size: 15px;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.3s ease;
}

.btn-search:hover {
  background-color: var(--hover-gold);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(229, 193, 88, 0.4);
}

.btn-reset {
  height: 48px;
  padding: 0 20px;
  background-color: #f1f5f9;
  /* Chỉnh viền nút làm mới đậm tương đương các ô nhập */
  border: 1px solid #94a3b8; 
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
  color: #64748b;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.3s ease;
}

.btn-reset:hover {
  background-color: #e2e8f0;
  color: #0f172a;
}


/* ================= CHUNG CHO SECTION ================= */
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 15px;
}

.product-title {
  text-align: center;
  margin-bottom: 10px;
  padding-top: 50px;
}

.section-title {
  font-size: 32px;
  color: var(--dark-text);
  font-weight: 800;
  position: relative;
  display: inline-block;
}

.section-title::after {
  content: '';
  position: absolute;
  bottom: -10px;
  left: 50%;
  transform: translateX(-50%);
  width: 60px;
  height: 4px;
  background: var(--primary-gold);
  border-radius: 2px;
}

.section-subtitle {
  text-align: center;
  color: #64748b;
  margin-bottom: 40px;
  font-size: 16px;
}


/* ================= FEATURED PROJECTS (LƯỚI SẢN PHẨM) ================= */
.featured-projects {
  background-color: var(--light-bg);
  padding-bottom: 60px;
}

.project-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 30px;
}

.project-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 15px rgba(0,0,0,0.05);
  transition: all 0.4s ease;
  border: 1px solid #f1f5f9;
  display: flex;
  flex-direction: column;
}

.project-card:hover {
  transform: translateY(-8px); 
  box-shadow: 0 15px 30px rgba(0,0,0,0.1);
  border-color: #e2e8f0;
}

.card-image {
  width: 100%;
  height: 220px;
  position: relative;
  overflow: hidden;
}

.card-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s ease;
}

.project-card:hover .card-image img {
  transform: scale(1.05);
}

.badge-vip {
  position: absolute;
  top: 15px;
  right: 15px;
  background-color: #ef4444;
  color: white;
  padding: 6px 12px;
  font-size: 11px;
  font-weight: bold;
  border-radius: 20px;
  box-shadow: 0 2px 10px rgba(239, 68, 68, 0.4);
  letter-spacing: 1px;
}

.favorite-heart-btn {
  position: absolute;
  top: 15px;
  left: 15px;
  background: rgba(255, 255, 255, 0.8);
  border: none;
  color: #94a3b8;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  backdrop-filter: blur(4px);
  z-index: 5;
  font-size: 16px;
}

.favorite-heart-btn:hover {
  background: #fff;
  color: var(--danger-red);
  transform: scale(1.1);
}

.favorite-heart-btn.favorited {
  color: var(--danger-red);
  background: #fff;
  box-shadow: 0 4px 10px rgba(239, 68, 68, 0.2);
}

.card-content {
  padding: 20px;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.card-title {
  font-size: 17px;
  font-weight: 700;
  margin-bottom: 12px;
  color: var(--dark-text);
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 20px;
  font-size: 13.5px;
  color: #64748b;
  flex: 1;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap; 
  overflow: hidden;
  text-overflow: ellipsis;
}

.info-item i {
  color: var(--primary-gold);
  width: 14px;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px dashed #e2e8f0;
  padding-top: 15px;
}

.price {
  font-size: 18px;
  font-weight: 800;
  color: var(--danger-red); 
}

.btn-detail {
  background-color: var(--dark-text);
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 6px;
  transition: all 0.3s ease;
}

.btn-detail:hover {
  background-color: var(--primary-gold);
  color: #fff;
}


/* ================= NO RESULTS & LOADING ================= */
.no-results-container {
  display: flex;
  justify-content: center;
  padding: 50px 0;
}

.no-results-content {
  text-align: center;
  background: white;
  padding: 40px;
  border-radius: 12px;
  box-shadow: 0 4px 15px rgba(0,0,0,0.05);
  max-width: 400px;
}

.icon-circle {
  width: 80px;
  height: 80px;
  background: #f1f5f9;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 20px;
  font-size: 30px;
  color: #94a3b8;
}

.loading-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 0;
  color: #64748b;
}

.loader {
  border: 4px solid #f3f3f3;
  border-top: 4px solid var(--primary-gold);
  border-radius: 50%;
  width: 40px;
  height: 40px;
  animation: spin 1s linear infinite;
  margin-bottom: 15px;
}

@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }

/* ================= PHÂN TRANG ================= */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  margin-top: 50px;
}

.page-btn {
  min-width: 38px;
  height: 38px;
  padding: 0 10px;
  border: 1px solid #e2e8f0;
  background-color: white;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
  color: #64748b;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.page-btn:hover:not(:disabled) {
  border-color: var(--primary-gold);
  color: var(--primary-gold);
}

.page-btn.active {
  background-color: var(--primary-gold);
  border-color: var(--primary-gold);
  color: #fff;
  box-shadow: 0 4px 10px rgba(229, 193, 88, 0.3);
}

.page-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  background: #f8fafc;
}


/* ================= TIN TỨC ================= */
.Housing_news {
  padding-bottom: 60px;
  background-color: #ffffff; 
}

.news-layout {
  display: grid;
  grid-template-columns: repeat(2, 1fr); 
  gap: 25px;
}

.News-content {
  display: flex;
  gap: 20px;
  padding: 15px;
  border: 1px solid #f1f5f9;
  border-radius: 12px;
  background: #fff;
  transition: all 0.3s ease;
}

.News-content:hover {
  box-shadow: 0 10px 25px rgba(0,0,0,0.06);
  transform: translateY(-4px); 
  border-color: #e2e8f0; 
}

.left-news-img-container {
  width: 160px; 
  height: 120px;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: 8px;
}

:deep(.left-news-img-container img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s ease;
}

.News-content:hover :deep(.left-news-img-container img) {
  transform: scale(1.08); 
}

.news-text-box {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
}

.news-external-link {
  text-decoration: none;
  color: var(--dark-text);
  font-size: 16px; 
  font-weight: 600;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  transition: color 0.3s;
}

.news-external-link:hover {
  color: var(--primary-gold);
}

.news-time {
  font-size: 13px;
  color: #94a3b8;
  display: flex;
  align-items: center;
  gap: 6px;
}

/* Ẩn thẻ br của RSS */
:deep(.left-news-img-container br),
:deep(.left-news-img-container a) {
  display: none;
}


/* ================= GIỚI THIỆU ================= */
.introduction {
  padding: 80px 0;
  background-image: linear-gradient(rgba(15, 23, 42, 0.85), rgba(15, 23, 42, 0.85)), url('../assets/img/anh_nha_nen.png');
  background-size: cover;
  background-attachment: fixed; /* Tạo hiệu ứng parallax nhẹ */
  background-position: center;
  color: #fff;
}

.intro-header h2 {
  text-align: center;
  font-size: 32px;
  margin-bottom: 50px;
  font-weight: 700;
}

.intro-header h2 span {
  color: var(--primary-gold);
}

.sub_introduction {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 30px;
}

.Introduction_content {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  background: rgba(255, 255, 255, 0.05);
  padding: 30px 20px;
  border-radius: 12px;
  backdrop-filter: blur(5px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  transition: all 0.3s ease;
}

.Introduction_content:hover {
  transform: translateY(-10px);
  background: rgba(255, 255, 255, 0.1);
  border-color: var(--primary-gold);
}

.icon-wrapper {
  width: 70px;
  height: 70px;
  background: rgba(229, 193, 88, 0.2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20px;
  transition: all 0.5s ease;
}

.Introduction_content:hover .icon-wrapper {
  background: var(--primary-gold);
  transform: rotateY(180deg);
}

.Introduction_content img {
  width: 35px;
}

.text_box h4 {
  font-size: 18px;
  margin-bottom: 10px;
  color: var(--primary-gold);
}

.text_box p {
  margin: 0;
  line-height: 1.6;
  font-size: 14px;
  color: #cbd5e1;
}

/* ================= RESPONSIVE ================= */
@media (max-width: 768px) {
  .search-section { margin-top: 20px; margin-bottom: 20px; } 
  .search-form { flex-direction: column; }
  .search-input-wrapper, .custom-select, .btn-search, .btn-reset { 
    width: 100%;
    flex: none; 
  }
  .news-layout { grid-template-columns: 1fr; }
  .slider-container { height: 50vh; min-height: 400px; }
}
</style>