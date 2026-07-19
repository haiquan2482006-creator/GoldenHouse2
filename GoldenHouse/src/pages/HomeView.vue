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
    duration: 1000, // Độ dài hiệu ứng (1 giây)
    once: true,     // Hiệu ứng chỉ chạy một lần khi cuộn xuống
    offset: 100     // Khoảng cách từ mép màn hình đến vật thể trước khi chạy animation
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
    // Gọi API lấy danh sách nhà từ Backend cổng 5000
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

// 1. Khai báo chỉ số ảnh hiện tại (bắt đầu từ 0)
const currentIndex = ref(0)

// 2. Danh sách các ảnh trong banner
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

// 3. Hàm chuyển đến ảnh tiếp theo
const nextSlide = () => {
  currentIndex.value = (currentIndex.value + 1) % images.length
}

// 4. Hàm quay lại ảnh trước đó
const prevSlide = () => {
  currentIndex.value = (currentIndex.value - 1 + images.length) % images.length
}

// 5. Thiết lập tự động chuyển ảnh sau mỗi 4 giây
let timer = null
onMounted(() => {
  timer = setInterval(nextSlide, 4000)
})

// Dọn dẹp bộ nhớ khi chuyển trang để tránh lỗi hiệu năng
onUnmounted(() => {
  if (timer) clearInterval(timer)
})

// Hàm định dạng giá tiền (Ví dụ: 700000000 -> 700.000.000 ₫)
const formatPrice = (value) => {
  if (!value || isNaN(value)) return 'Liên hệ';
  
  const numValue = Number(value);
  
  // Trường hợp từ 1 tỷ trở lên
  if (numValue >= 1000000000) {
    const ty = numValue / 1000000000;
    // Nếu là số nguyên thì không hiện .0, nếu lẻ thì hiện tối đa 2 chữ số thập phân
    return (ty % 1 === 0 ? ty : ty.toFixed(2).replace(/\.?0+$/, "")) + " tỷ";
  } 
  
  // Trường hợp từ 1 triệu trở lên
  else if (numValue >= 1000000) {
    const trieu = numValue / 1000000;
    return (trieu % 1 === 0 ? trieu : trieu.toFixed(2).replace(/\.?0+$/, "")) + " triệu";
  } 
  
  // Trường hợp nhỏ hơn 1 triệu (ví dụ phí dịch vụ hoặc giá đất nhỏ)
  else {
    return new Intl.NumberFormat('vi-VN').format(numValue) + " đ";
  }
};

const getImageUrl = (item) => {
  if (item.images && item.images.length > 0) {
    const imagePath = item.images[0];
    // Nếu path bắt đầu bằng uploads, nối thêm địa chỉ server
    return `http://localhost:5000/${imagePath}`;
  }
  return 'https://via.placeholder.com/300x200'; // Ảnh thay thế nếu lỗi
};

// Tìm kiếm
const searchPriceRange = ref('');
const searchAddress = ref('');
const filteredProperties = ref([]);

const handleSearch = () => {
  const searchVal = removeAccents(searchAddress.value);
  const keywords = searchVal.split(' ').filter(k => k !== ''); // Tách từng từ
  filteredProperties.value = properties.value.filter(item => {
    // Lọc theo địa chỉ & tiêu đề (Thông minh: không dấu + chứa các từ khóa)
    const addressVal = removeAccents(item.address || '');
    const titleVal = removeAccents(item.title || '');
    // Chỉ cần địa chỉ hoặc tiêu đề chứa TẤT CẢ các từ trong ô tìm kiếm là khớp
    const matchesAddress = !searchAddress.value || keywords.every(kw => 
      addressVal.includes(kw) || titleVal.includes(kw)
    );
    
    // Lọc theo khoảng giá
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

// Cập nhật filteredProperties khi dữ liệu tải xong
onMounted(async () => {
  try {
    const response = await axios.get('http://localhost:5000/api/properties');
    const activeProps = response.data.filter(item => item.status === 'Đang Mở Bán' && item.transaction_type !== 'rent' && item.transaction_type !== 'Cho Thuê');
    properties.value = activeProps;
    filteredProperties.value = activeProps; // Gán ban đầu
  } catch (error) {
    console.error("Lỗi lấy dữ liệu:", error);
  } finally {
    loading.value = false;
  }
});

// Hàm để đưa mọi thứ về trạng thái ban đầu
const resetSearch = () => {
  searchPriceRange.value = '';     // Xóa khoảng giá đã chọn
  searchAddress.value = '';  // Xóa nội dung ô tìm kiếm địa chỉ
  currentPage.value = 1;     // Đưa về trang đầu tiên
  filteredProperties.value = properties.value;
};

//phân trang 
const currentPage = ref(1); // Trang hiện tại
const itemsPerPage = 12;     // Số sản phẩm trên 1 trang

// Tính tổng số trang
const totalPages = computed(() => {
  return Math.ceil(filteredProperties.value.length / itemsPerPage);
});

// Lấy ra các sản phẩm chỉ dành riêng cho trang hiện tại
const paginatedProperties = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage;
  const end = start + itemsPerPage;
  return filteredProperties.value.slice(start, end);
});

// Hàm chuyển trang
const goToPage = (page) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page;
  }
};

// --- LOGIC LẤY TIN TỨC THỰC TẾ ---
const newsList = ref([]);
const newsLoading = ref(true);

  // Hàm bóc tách link ảnh từ đống HTML lộn xộn của VnExpress
  const extractImageUrl = (htmlString) => {
    // 1. Nếu bài báo không có mô tả (trống rỗng), trả về ảnh mặc định ngay
    if (!htmlString) return 'https://placehold.co/200x140?text=No+Image'; 
  
    // 2. Nếu có, tiến hành bóc tách ảnh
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

// Favorite handling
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

// Gọi hàm lấy tin tức khi trang web vừa load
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
<!-- ảnh chuyển động  -->
    <main class="hero-section">
      <div class="slider-container">
        <div class="slides-wrapper" :style="{ transform: `translateX(-${currentIndex * 100}%)` }">
          <div v-for="(img, index) in images" :key="index" class="slide">
              <img :src="img.src" :alt="img.alt" />
          </div>
        </div>

        <button class="nav-btn prev" @click="prevSlide">❮</button>
        <button class="nav-btn next" @click="nextSlide">❯</button>

        <div class="search-overlay">
        </div>
      </div>
    </main>

<!-- tìm kếm  -->

    <section class="search-section">
      <div class="container search-box">
        <form @submit.prevent="handleSearch"   class="search-form">
           <select class="search-input" v-model="searchPriceRange">
              <option value="" disabled selected>Chọn mức giá</option>
              <option value="all">Tất cả mức giá</option>
              <option value="under_1b">Dưới 1 tỷ</option>
              <option value="1b_3b">1 đến 3 tỷ</option>
              <option value="3b_5b">3 đến 5 tỷ</option>
              <option value="5b_10b">5 đến 10 tỷ</option>
              <option value="above_10b">Trên 10 tỷ</option>
           </select>

           <input type="text" class="search-input" placeholder="Nhập địa chỉ muốn tìm" v-model="searchAddress">
           
           <button type="submit" class="btn-search"><b>Tìm kiếm nhanh</b></button>

            <button class="btn-reset" @click="resetSearch" title="Làm mới tìm kiếm">
              <i class="ti-reload"></i> Trở về
            </button>
        </form>
      </div>
    </section>
    <section class="featured-projects"></section>

<!-- phần sản phẩm  -->
    <section class="featured-projects">
        <div class="container">
            <div class="product-title">
              <h2 class="section-title">DỰ ÁN NỔI BẬT</h2>
            </div>

            <p class="section-subtitle">Danh sách các bất động sản mới nhất vừa được cập nhật</p>

            <div v-if="loading" class="loading-text">Đang tải dữ liệu...</div>

                    <div v-if="filteredProperties.length > 0" class="project-grid" data-aos="fade-up" data-aos-delay="200">
                <div v-for="item in paginatedProperties" :key="item._id" class="project-card" >
                    <div class="card-image">
                        <img :src="item.images && item.images.length > 0 ? `http://localhost:5000/${item.images[0]}` : 'https://placehold.co/300x200?text=No+Image'" alt="Hình ảnh dự án">
                        <span v-if="item.isVip" class="badge-vip">VIP</span>
                        <button class="favorite-heart-btn" :class="{ favorited: isPropertyFavorited(item._id) }" @click.stop="toggleFavoriteProperty(item)" title="Yêu thích">
                            <i class="fa-solid fa-heart"></i>
                        </button>
                    </div>
            
                    <div class="card-content">
                        <h3 class="card-title">{{ item.title }}</h3>
                        <div class="card-info">
                            <span>📍 {{ item.address }}</span>
                            <span>📐 {{ item.area }}</span>
                        </div>
                        <div class="card-footer">
                            <span class="price">{{ formatPrice(item.price) }}</span>
                            <button class="btn-detail" @click="goToDetail(item._id)">Chi tiết</button>
                        </div>
                    </div>
                </div>
            </div>

            <div v-else class="no-results-container">
                <div class="no-results-content">
                    <i class="ti-search"></i>
                    <h3>Rất tiếc, không tìm thấy dự án nào!</h3>
                    <p>Vui lòng thử lại với từ khóa khác hoặc bấm nút <b>"Trở về"</b> để xem tất cả dự án.</p>
                </div>
            </div>
            <!-- phân trang -->
             <div class="pagination" v-if="totalPages > 1">
                <button 
                  class="page-btn" 
                  :disabled="currentPage === 1" 
                  @click="goToPage(currentPage - 1)">
                  &laquo; Trước
                </button>
                
                <button 
                  v-for="page in totalPages" 
                  :key="page" 
                  class="page-btn" 
                  :class="{ active: currentPage === page }" 
                  @click="goToPage(page)">
                  {{ page }}
                </button>
                
                <button 
                  class="page-btn" 
                  :disabled="currentPage === totalPages" 
                  @click="goToPage(currentPage + 1)">
                  Sau &raquo;
                </button>
            </div>
        </div>
    </section>
    <!-- tin tức  -->
     <section class="Housing_news">
      <div class="product-title">
        <h2 class="section-title">Tin Tức Thị Trường</h2>
      </div>

      <div v-if="newsLoading" style="text-align: center; padding: 20px;">
        Đang tải tin tức mới nhất...
      </div>

      <div v-else class="news-layout">
        <div v-for="(news, index) in newsList" :key="index" class="News-content" data-aos="fade-up">
          
          <div class="left-news-img-container">
            <img :src="extractImageUrl(news.description)" alt="Tin tức">
          </div>
          
          <div class="news-text-box">
            <p>
              <b>
                <a :href="news.link" target="_blank" class="news-external-link">
                  {{ news.title }}
                </a>
              </b>
            </p>
            <span class="news-time">📅 {{ new Date(news.pubDate).toLocaleDateString('vi-VN') }}</span>
          </div>

        </div>
      </div>
     </section>
<!-- giới thiệu  -->
     <section class="introduction">
      <h2 data-aos="fade-down">Vì Sao Bạn Nên Chọn <samp><b>Golen House?</b></samp></h2>
      <div class="sub_introduction">
          <div class="Introduction_content" data-aos="fade-right" data-aos-delay="100">
            <img src="https://cdn-icons-png.flaticon.com/512/1828/1828640.png" alt="">
            <div class="text_box">
              <p><b>Chất lượng tốt </b></p>
              <p>giao diện website dễ dùng , dễ tiếp cận </p>
            </div>
          </div>

          <div class="Introduction_content" data-aos="fade-left" data-aos-delay="200">
            <img src="https://cdn-icons-png.flaticon.com/512/751/751463.png" style="filter: brightness(0) invert(1);" alt="">
            <div class="text_box">
                <p><b>Tìm Kiếm Thông Minh , dễ dàng </b></p>
                <p>NGười dùng có thể dễ dàng tìm kiếm các ngôi nhà (bất động sản ) mà mình mong muốn 1 cách đơn giản bằng việc nhập thông tin nơi mà mình muốn mua </p>
              </div>
          </div>

          <div class="Introduction_content" data-aos="fade-right" data-aos-delay="300">
            <img src="https://cdn-icons-png.flaticon.com/512/1077/1077063.png" style="filter: brightness(0) invert(1);" alt="">
            <div class="text_box">
                <p><b>Dễ Dàng Liên Kết  Với Chủ Đầu Tư , Người Bán </b></p>
                <p>Trang web cho phép người dùng đễ dàng liên hệ với bên bán hoặc chủ đầu tư của dự án mà mình quan tâm </p>
              </div>
          </div>

          <div class="Introduction_content" data-aos="fade-left" data-aos-delay="400">
            <img src="https://cdn-icons-png.flaticon.com/512/2784/2784459.png" alt="">
            <div class="text_box">
                <p><b>Tiết Kiệm Thời Gian Và Chi Phí </b></p>
                <p>NGười dùng có thể tiết kiệm thời gian khi chọn lựa các dự án không cần phải đi lại nhiều nơi , chỉ cần ưng ý và liên hệ trực tiếp với chủ đầu tư và đến xem trực tiếp </p>
              </div>
          </div>
      </div>
     </section>
     <navbarfooter/>
  </div>
</template>


<style scoped>
/* phần ảnh chuyển động  */
.slider-container {
  position: relative;
  width: 100%;
  height: 600px; 
  overflow: hidden; 
  margin-top: 80px;
}

.slides-wrapper {
  display: flex;
  width: 100%;
  height: 100%;
  transition: transform 0.8s cubic-bezier(0.4, 0, 0.2, 1); 
}

.slide {
  min-width: 100%;
  height: 100%;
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
  background: rgba(255,255,255,0.7);
  border: none;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  cursor: pointer;
  z-index: 10;
  
}
.next { right: 20px; }
.prev { left: 20px; }

/* thanh tìm kiếm  */

.search-section {
  background-color: #415461;
  padding: 40px 0;
  display:flex;
  justify-content:center;
}

.search-box {
  background: #d5e7f7;
  padding:20px;
  border-radius: 10px;
  width: 100%;
  max-width: 1000px;
}

.search-form {
  display: flex;
  gap:15px;
  align-items: center;
  margin-left:200px;
}

.search-form .search-input {
  width: 250px;
  height: 30px;
  border: #f0f0f0 0px solid;
  border-radius: 40px;
  padding-left: 10px;
}

.search-form .search-input:hover {
  background-color: #e1e1e1;
  transition: 0.3s;
}

.search-form .btn-search {
  padding: 3px 20px;
  border-radius:5px;
  background-color: rgb(255, 204, 0);
}

.search-form .btn-search:hover {
  background-color: #72fd0f;
  transition: 0.3s;
}

.search-input:focus{
  border:2px solid #e50914;
  box-shadow: 0 0 10px #e50914;
  outline: none;
}

.btn-reset {
  height: 45px;
  padding: 0 20px;
  background-color: #f4f4f4; /* Màu xám nhẹ */
  border: 1px solid #ccc;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
  color: #333;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.3s ease;
  white-space: nowrap; /* Không cho chữ nhảy xuống dòng */
}

.btn-reset i {
  font-size: 14px;
}

.btn-reset:hover {
  background-color: #e0e0e0;
  border-color: #999;
  color: #000;
}

/* Tùy chỉnh lại search-form-live để nút không bị dính vào input */
.search-form-live {
  display: flex;
  gap: 15px;
  justify-content: center;
  align-items: center;
}



/*phần sản phâm */

.product-title {
    position: relative;
    display: inline-block;
    text-align: center;
    width: 100%;
    padding-bottom: 12px; 
}

.product-title h2 {
  font-size: 35px;
}

.product-title h2::after {
    content: '';
    position: absolute;
    bottom: 0;
    left: 50%;
    transform: translateX(-50%);  /* căn giữa theo chiều ngang */
    width: 80px;
    height: 3px;
    background: #e5c158;
    border-radius: 2px;
}

.featured-projects {
    padding: 30px 20px;
    background-color: #f9f9f9;
}

.container {
    max-width: 1200px;
    margin: 0 auto;
}

.section-title {
    text-align: center;
    font-size: 32px;
    color: #e5c158;
    margin-bottom: 10px;
    font-weight: 700;
}

.section-subtitle {
    text-align: center;
    color: #666;
    margin-bottom: 40px;
}

.project-grid {
    display: grid;
    /* Tự động chia cột: nhỏ nhất 300px, màn hình to thì chia nhiều cột */
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 30px;
}

.project-card {
    background: white;
    border-radius: 10px;
    overflow: hidden;
    box-shadow: 0 5px 15px rgba(0,0,0,0.1);
    transition: transform 0.3s ease;
}

.project-card:hover {
    transform: translateY(-5px); /* Hiệu ứng nhấc thẻ lên khi di chuột */
}

.card-image {
    width: 100%;
    height: 220px;
    position: relative;
}

.card-image img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.badge-vip {
    position: absolute;
    top: 10px;
    right: 10px;
    background-color: #ff0000;
    color: white;
    padding: 5px 10px;
    font-size: 12px;
    font-weight: bold;
    border-radius: 3px;
}

.card-content {
    padding: 20px;
}

.card-title {
    font-size: 18px;
    font-weight: bold;
    margin-bottom: 10px;
    color: #2F2F2F;
    white-space: nowrap; 
    overflow: hidden;
    text-overflow: ellipsis; /* Cắt bớt tiêu đề nếu quá dài */
}

.card-info {
    display: flex;
    justify-content: space-between;
    margin-bottom: 15px;
    font-size: 14px;
    color: #666;
}

.card-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid #eee;
    padding-top: 15px;
}

.price {
    font-size: 18px;
    font-weight: bold;
    color: #d32f2f; /* Màu đỏ cho giá */
}

.btn-detail {
    background-color: #2F2F2F;
    color: white;
    border: none;
    padding: 8px 15px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 13px;
}

.btn-detail:hover {
    background-color: #ffcc00;
    color: black;
}

/* bắt đầu tin tức  */
.Housing_news {
  padding: 50px 20px;
  background-color: #ffffff; 
}



/* Bố cục lưới 2 cột */
.news-layout {
  display: grid;
  grid-template-columns: repeat(2, 1fr); /* Tự động chia 2 cột bằng nhau */
  gap: 30px;
  max-width: 1200px;
  margin: 0 auto;
}

/* Từng thẻ bài báo */
.News-content {
  display: flex;
  gap: 20px;
  padding: 15px;
  border: 1px solid #f0f0f0; /* Khung viền nhẹ nhàng */
  border-radius: 10px;
  background: #fff;
  transition: all 0.3s ease;
}

.News-content:hover {
  box-shadow: 0 8px 20px rgba(0,0,0,0.06);
  transform: translateY(-5px); /* Hiệu ứng nhấc thẻ lên */
  border-color: #ffd700; /* Viền sáng lên màu vàng đồng bộ logo */
}

/* Khung ảnh báo */
.left-news-img-container {
  width: 180px; /* Kích thước ảnh gọn lại cho vừa 2 cột */
  height: 120px;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: 8px;
}

.left-news-img-container img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.4s ease;
}

.News-content:hover .left-news-img-container img {
  transform: scale(1.08); /* Zoom nhẹ ảnh khi trỏ chuột */
}

/* Phần chữ */
.news-text-box {
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  gap: 10px;
}

.news-external-link {
  text-decoration: none;
  color: #2F2F2F;
  font-size: 16px; 
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  transition: color 0.3s;
}

.news-external-link:hover {
  color: #d32f2f;
}

.news-time {
  font-size: 13px;
  color: #888;
  margin-top: auto; /* Tự động đẩy ngày tháng xuống sát mép dưới */
}

/* --- Từng thẻ bài báo (Bên trái) --- */
.News-content {
  display: flex;
  gap: 25px;
  padding: 15px;
  border-bottom: 1px solid #eee;
  border-radius: 8px;
  transition: all 0.3s ease;
}

/* Hiệu ứng nổi bật bài báo khi di chuột vào */
.News-content:hover {
  background-color: #fcfcfc;
  box-shadow: 0 4px 12px rgba(0,0,0,0.05);
  transform: translateX(5px); /* Trượt nhẹ sang phải */
  border-bottom-color: transparent;
}

/* Khung chứa ảnh tự động từ VnExpress */
.left-news-img-container {
  width: 220px;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: 8px;
}

/* Ép khuôn ảnh từ API cho đều nhau */
:deep(.left-news-img-container img) {
  width: 100%;
  height: 140px;
  object-fit: cover;
  display: block;
  transition: transform 0.4s ease;
}

/* Phóng to ảnh báo khi trỏ chuột vào bài */
.News-content:hover :deep(.left-news-img-container img) {
  transform: scale(1.08); 
}

/* Ẩn text/link rác đi kèm trong RSS của VnExpress */
:deep(.left-news-img-container br),
:deep(.left-news-img-container a) {
  display: none;
}

/* --- Phần chữ của bài báo --- */
.news-text-box {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 12px;
}

.news-external-link {
  text-decoration: none;
  color: #2F2F2F;
  font-size: 18px;
  line-height: 1.4;
  transition: color 0.3s;
  /* Giới hạn tiêu đề tối đa 3 dòng, dài quá tự ra dấu ... */
  display: -webkit-box;
  line-clamp: 3;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.news-external-link:hover {
  color: #d32f2f; /* Màu đỏ nổi bật giống các trang báo */
}

.news-time {
  font-size: 13px;
  color: #888;
  font-style: italic;
}

/* CSS cho phần phân trang */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
  margin-top: 40px;
}

.page-btn {
  padding: 8px 15px;
  border: 1px solid #ccc;
  background-color: white;
  border-radius: 5px;
  cursor: pointer;
  font-weight: bold;
  transition: 0.3s;
}

.page-btn:hover:not(:disabled) {
  background-color: #f0f0f0;
}

.page-btn.active {
  background-color: #ffcc00;
  border-color: #ffcc00;
  color: #333;
}

.page-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* giới thiệu */



.introduction {
  margin-top:40px;
  min-height: 500px;
  background-image:url(../assets/img/anh_nha_nen.png);
  background-size: cover;
  background-repeat: no-repeat;
  background-position: center;
  color: #fff;
}

.introduction h2 {
  text-align: center;
  padding-top: 20px;
  padding-bottom: 40px;
  color: #FFF176;
}

.sub_introduction {
  display:flex;
  flex-wrap: wrap;
  justify-content: center; 
  max-width: 1200px;
  margin: 0 auto;
  gap: 30px;
}

.Introduction_content {
  display:flex;
  width: 45%;
  align-items: flex-start;
  min-width: 300px;
}

.Introduction_content img {
  width: 50px; 
  transition: 0.3s;
}

.Introduction_content img:hover {
  transform: rotate(360deg);
}

.text_box p {
  margin: 0;
  padding-left:20px ;
  line-height: 1.5;
}


.favorite-heart-btn {
  position: absolute;
  top: 10px;
  left: 10px;
  background: rgba(15, 23, 42, 0.6);
  border: none;
  color: #ffffff;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  backdrop-filter: blur(4px);
  z-index: 5;
}

.favorite-heart-btn:hover {
  background: rgba(15, 23, 42, 0.85);
  transform: scale(1.1);
}

.favorite-heart-btn.favorited {
  color: #ef4444;
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 4px 10px rgba(239, 68, 68, 0.25);
}
</style>