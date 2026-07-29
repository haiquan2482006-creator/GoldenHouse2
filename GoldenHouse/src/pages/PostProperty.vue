<script setup>
import { ref, onMounted, computed } from 'vue';
import axios from 'axios';
import { checkUserLockAndNotify } from '../utils/userLock';

const transactionType = ref('bán'); // Giá trị mặc định là "bán"

// ==========================================
// 0. BIẾN TRẠNG THÁI (STATUS) MỚI THÊM VÀO
// ==========================================
const status = ref('Chờ phê duyệt'); 

// ==========================================
// 1. BIẾN DÀNH CHO Ô NHẬP TÌM KIẾM
// ==========================================
const addressInput = ref('');    
const addressError = ref(false); 

// ==========================================
// 2. BIẾN DÀNH CHO BẢNG POPUP (MODAL)
// ==========================================
const isModalOpen = ref(false); // Trạng thái đóng/mở bảng chi tiết
const provinces = ref([]);
const districts = ref([]);
const wards = ref([]);

const selectedProvince = ref('');
const selectedDistrict = ref('');
const selectedWard = ref('');
const detailedAddress = ref(''); 

const handleExit = () => {
  window.location.href = '/';
};

// Hàm chặn gõ dấu âm, dấu cộng và chữ 'e'
function preventNegative(e) {
  if (e.key === '-' || e.key === '+' || e.key === 'e') {
    e.preventDefault();
  }
}

// bảng thông tin chi tiết dự án  
const isDetailModalOpen = ref(false);

const title = ref('');
const area = ref('');
const bedrooms = ref(1);
const bathrooms = ref(1);
const description = ref('');
const features = ref([]);
const price = ref('');
const propertyType = ref(''); //lưu loại bất động sản 

// Hàm tự động quy đổi số tiền ra chữ (Tỷ / Triệu)
const priceToText = computed(() => {
  if (!price.value) return '';
  const num = Number(price.value);
  if (isNaN(num)) return 'Vui lòng nhập số hợp lệ';

  const suffix = transactionType.value === 'bán' ? '' : ' / tháng';

  if (num >= 1000000000) {
    const ty = Math.floor(num / 1000000000);
    const trieu = Math.floor((num % 1000000000) / 1000000);
    return (trieu > 0 ? `${ty} Tỷ ${trieu} Triệu` : `${ty} Tỷ`) + suffix;
  } else if (num >= 1000000) {
    const trieu = Math.floor(num / 1000000);
    const tramNgan = Math.floor((num % 1000000) / 100000);
    return (tramNgan > 0 ? `${trieu} Triệu ${tramNgan}00 Nghìn` : `${trieu} Triệu`) + suffix;
  } else if (num > 0) {
    return num.toLocaleString('vi-VN') + ' VNĐ' + suffix;
  } else {
    return '';
  }
});

const goToDetails = () => {
  if (!selectedProvince.value || !selectedDistrict.value || !selectedWard.value) {
    alert("Vui lòng chọn đầy đủ thông tin Tỉnh/Thành, Quận/Huyện và Phường/Xã!");
    return;
  }
  isModalOpen.value = false;       
  isDetailModalOpen.value = true;  
};

onMounted(async () => {
  try {
    const response = await axios.get('https://provinces.open-api.vn/api/p/');
    provinces.value = response.data;
  } catch (error) {
    console.error("Lỗi lấy danh sách Tỉnh/Thành:", error);
  }
});

const checkAddress = () => {
  if (!addressInput.value.trim()) {
    addressError.value = false;
    return;
  }

  const inputLower = addressInput.value.toLowerCase();
  let matchedProvince = null;

  const isValid = provinces.value.some(p => {
    const cleanProvinceName = p.name.toLowerCase().replace('tỉnh ', '').replace('thành phố ', '');
    if (inputLower.includes(cleanProvinceName)) {
      matchedProvince = p; 
      return true;
    }
    return false;
  });

  if (!isValid) {
    addressError.value = true;
  } else {
    addressError.value = false;
    isModalOpen.value = true; 
    
    if (matchedProvince) {
      selectedProvince.value = matchedProvince.code;
      onProvinceChange(); 
    }
  }
};

const onProvinceChange = async () => {
  selectedDistrict.value = '';
  selectedWard.value = '';
  districts.value = [];
  wards.value = [];
  if (!selectedProvince.value) return;
  try {
    const response = await axios.get(`https://provinces.open-api.vn/api/p/${selectedProvince.value}?depth=2`);
    districts.value = response.data.districts;
  } catch (error) {
    console.error("Lỗi lấy Quận/Huyện:", error);
  }
};

const onDistrictChange = async () => {
  selectedWard.value = '';
  wards.value = [];
  if (!selectedDistrict.value) return;
  try {
    const response = await axios.get(`https://provinces.open-api.vn/api/d/${selectedDistrict.value}?depth=2`);
    wards.value = response.data.wards;
  } catch (error) {
    console.error("Lỗi lấy Phường/Xã:", error);
  }
};

const selectedImages = ref([]);
const imagePreviews = ref([]);

const handleFileChange = (event) => {
  const files = event.target.files;
  if (files && files.length > 0) {
    const newFiles = Array.from(files);
    selectedImages.value = [...selectedImages.value, ...newFiles];
    imagePreviews.value = selectedImages.value.map(file => URL.createObjectURL(file));
  }
};

const removeImage = (index) => {
  selectedImages.value.splice(index, 1);
  imagePreviews.value.splice(index, 1);
};

const submitProperty = async () => {
  const isRent = transactionType.value !== 'bán';
  if (!title.value || !price.value || !area.value || (isRent && !propertyType.value) || selectedImages.value.length === 0) {
    alert("Vui lòng nhập đầy đủ Tiêu đề, Giá, Diện tích" + (isRent ? ", Loại bất động sản" : "") + " và chọn ít nhất 1 hình ảnh!");
    return;
  }

  const storedUser = localStorage.getItem('user');
  let currentUserId = '507f1f77bcf86cd799439011'; // giá trị dự phòng
  if (storedUser) {
    try {
      const userObj = JSON.parse(storedUser);
      if (checkUserLockAndNotify(userObj, 'đăng tin bất động sản mới')) {
        return; // Bị khóa -> Chặn hành động
      }
      if (userObj && userObj._id) {
        currentUserId = userObj._id;
      }
    } catch (e) {}
  }

  const formData = new FormData();
  formData.append('user_id', currentUserId);
  formData.append('title', title.value);
  formData.append('description', description.value);
  formData.append('transaction_type', transactionType.value === 'bán' ? 'sale' : 'rent');
  formData.append('property_type', propertyType.value);
  formData.append('price', price.value);
  formData.append('area', area.value);
  formData.append('bedrooms', bedrooms.value);
  formData.append('bathrooms', bathrooms.value);
  formData.append('status', status.value); 
  
  const provinceObj = provinces.value.find(p => p.code === selectedProvince.value);
  const districtObj = districts.value.find(d => d.code === selectedDistrict.value);
  const wardObj = wards.value.find(w => w.code === selectedWard.value);

  const cityName = provinceObj ? provinceObj.name : '';
  const districtName = districtObj ? districtObj.name : '';
  const wardName = wardObj ? wardObj.name : '';

  const fullAddress = `${detailedAddress.value ? detailedAddress.value + ', ' : ''}${wardName}, ${districtName}, ${cityName}`;

  const locationData = {
    address: fullAddress, 
    district: districtName, 
    city: cityName          
  };
  formData.append('location', JSON.stringify(locationData));
  formData.append('features', JSON.stringify(features.value));

  selectedImages.value?.forEach((file) => {
    formData.append('images', file); 
  });

  try {
    const response = await axios.post('http://localhost:5000/api/properties', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    
    if(response.data.success) {
        alert(`Đăng bài thành công! Trạng thái hiện tại: ${status.value}`);
        isDetailModalOpen.value = false;
        // Reset form
        title.value = '';
        price.value = '';
        area.value = '';
        description.value = '';
        features.value = [];
        selectedImages.value = [];
        imagePreviews.value = [];
        addressInput.value = '';
    }
  } catch (error) {
    console.error("Lỗi khi đăng bài:", error);
    alert("Có lỗi xảy ra khi đăng bài.");
  }
};


</script>

<template>
  <div class="page-container">
    <header class="app-header">
      <div class="header-content">
        <h3 class="header-title">
          <i class="fa-solid fa-house-chimney"></i> Tạo Bài Đăng Mới
        </h3>
        <button class="exit-btn" @click="handleExit">
          <span>Thoát</span> <i class="fa-solid fa-arrow-right-from-bracket"></i>
        </button>
      </div>
    </header>

    <main class="form-wrapper">
      <!-- Section: Nhu Cầu -->
      <section class="form-card">
        <h4 class="card-heading">1. Nhu Cầu Giao Dịch</h4>
        <div class="demand-selector">
          <button 
            type="button"
            class="demand-option" 
            :class="{ active: transactionType === 'bán' }" 
            @click="transactionType = 'bán'"
          >
            <div class="icon-circle"><i class="fa-solid fa-tag"></i></div>
            <div class="text-content">
              <h5>Bán Bất Động Sản</h5>
              <p>Đăng tin bán nhà đất, căn hộ</p>
            </div>
          </button>
          
          <button 
            type="button"
            class="demand-option" 
            :class="{ active: transactionType === 'Cho Thuê' }" 
            @click="transactionType = 'Cho Thuê'"
          >
            <div class="icon-circle"><i class="fa-solid fa-key"></i></div>
            <div class="text-content">
              <h5>Cho Thuê</h5>
              <p>Cho thuê căn hộ, mặt bằng, nhà ở</p>
            </div>
          </button>
        </div>
      </section>

      <!-- Section: Địa Chỉ -->
      <section class="form-card mt-4">
        <h4 class="card-heading">2. Địa Chỉ & Vị Trí</h4>
        <p class="section-desc">Nhập tỉnh thành hoặc địa chỉ của bất động sản để tiến hành xác nhận chính xác vị trí.</p>
        <div class="search-input-wrapper">
          <i class="fa-solid fa-location-dot input-icon"></i>
          <input 
            class="custom-input search-input" 
            :class="{ error: addressError }"
            type="text" 
            placeholder="Nhập tỉnh thành (Ví dụ: Hà Nội, Hồ Chí Minh) và nhấn Enter"
            v-model="addressInput"
            @keyup.enter="checkAddress" 
            @input="addressError = false"
          >
          <button class="btn-check" @click="checkAddress">Kiểm tra</button>
        </div>
        <transition name="fade">
          <span v-if="addressError" class="validation-message text-danger">
            <i class="fa-solid fa-circle-exclamation"></i> Không tìm thấy Tỉnh/Thành khớp. Vui lòng kiểm tra lại.
          </span>
        </transition>
      </section>
    </main>

    <!-- Modal 1: Xác nhận địa chỉ chi tiết -->
    <transition name="modal-fade">
      <div class="modal-overlay" v-if="isModalOpen">
        <div class="modal-box glass-modal">
          <div class="modal-header">
            <h4><i class="fa-solid fa-map-location-dot"></i> Xác nhận vị trí chi tiết</h4>
            <button class="close-btn" @click="isModalOpen = false"><i class="fa-solid fa-xmark"></i></button>
          </div>

          <div class="modal-body">
            <div class="grid-form">
              <div class="form-group">
                <label>Tỉnh / Thành Phố <span class="required">*</span></label>
                <div class="select-wrapper">
                  <select v-model="selectedProvince" @change="onProvinceChange" class="custom-select">
                    <option value="" disabled>Chọn Tỉnh/Thành</option>
                    <option v-for="prov in provinces" :key="prov.code" :value="prov.code">
                      {{ prov.name }}
                    </option>
                  </select>
                </div>
              </div>

              <div class="form-group">
                <label>Quận / Huyện <span class="required">*</span></label>
                <div class="select-wrapper">
                  <select v-model="selectedDistrict" @change="onDistrictChange" class="custom-select" :disabled="!selectedProvince">
                    <option value="" disabled>Chọn Quận/Huyện</option>
                    <option v-for="dist in districts" :key="dist.code" :value="dist.code">
                      {{ dist.name }}
                    </option>
                  </select>
                </div>
              </div>

              <div class="form-group">
                <label>Phường / Xã <span class="required">*</span></label>
                <div class="select-wrapper">
                  <select v-model="selectedWard" class="custom-select" :disabled="!selectedDistrict" :class="{ error: selectedDistrict && !selectedWard }">
                    <option value="" disabled>Chọn phường/xã</option>
                    <option v-for="ward in wards" :key="ward.code" :value="ward.code">
                      {{ ward.name }}
                    </option>
                  </select>
                </div>
                <span v-if="selectedDistrict && !selectedWard" class="field-error">Trường này là bắt buộc</span>
              </div>

              <div class="form-group full-width">
                <label>Địa chỉ chi tiết (Tên đường, số nhà)</label>
                <input type="text" v-model="detailedAddress" class="custom-input" placeholder="Ví dụ: Số 12, Ngõ 45" :disabled="!selectedWard">
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn-cancel" @click="isModalOpen = false">Quay lại</button>
            <button class="btn-primary" @click="goToDetails">Xác nhận & Tiếp tục</button>
          </div>
        </div>
      </div>
    </transition>

    <!-- Modal 2: Thông tin chi tiết bài viết -->
    <transition name="modal-fade">
      <div class="modal-overlay" v-if="isDetailModalOpen">
        <div class="modal-box detail-box glass-modal">
          <div class="modal-header">
            <h4><i class="fa-solid fa-edit"></i> Thông tin chi tiết bất động sản</h4>
            <button class="close-btn" @click="isDetailModalOpen = false"><i class="fa-solid fa-xmark"></i></button>
          </div>

          <div class="modal-body scrollable-body">
            <div class="vertical-form">
              
              <div class="form-group">
                <label>Tiêu đề bài đăng <span class="required">*</span></label>
                <input type="text" class="custom-input" v-model="title" placeholder="VD: Bán căn hộ cao cấp 2 phòng ngủ Quận 1">
              </div>

              <div v-if="transactionType !== 'bán'" class="form-group">
                <label>Loại bất động sản <span class="required">*</span></label>
                <div class="property-type-pills">
                  <button 
                    v-for="type in [
                      { value: 'apartment', label: 'Căn hộ chung cư' },
                      { value: 'house', label: 'Nhà riêng' },
                      { value: 'villa', label: 'Biệt thự liền kề' },
                      { value: 'room', label: 'Nhà trọ / Phòng trọ' }
                    ]"
                    :key="type.value"
                    type="button"
                    class="pill-btn"
                    :class="{ active: propertyType === type.value }"
                    @click="propertyType = type.value"
                  >
                    {{ type.label }}
                  </button>
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label>Giá mong muốn (VNĐ) <span class="required">*</span></label>
                  <div class="input-unit-wrapper">
                    <input type="number" class="custom-input" v-model="price" placeholder="VD: 3500000000" min="0" @keydown="preventNegative">
                    <span class="input-unit">đ</span>
                  </div>
                  <transition name="fade">
                    <small class="price-convert-hint" v-if="priceToText">
                      <i class="fa-solid fa-coins"></i> Quy đổi: {{ priceToText }}
                    </small>
                  </transition>
                </div>
                
                <div class="form-group">
                  <label>Diện tích (m²) <span class="required">*</span></label>
                  <div class="input-unit-wrapper">
                    <input type="number" class="custom-input" v-model="area" placeholder="VD: 85" min="0" @keydown="preventNegative">
                    <span class="input-unit">m²</span>
                  </div>
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label>Số phòng ngủ</label>
                  <div class="counter-input">
                    <button type="button" @click="bedrooms > 0 && bedrooms--" class="counter-btn">-</button>
                    <input type="number" v-model="bedrooms" min="0" readonly class="counter-val">
                    <button type="button" @click="bedrooms++" class="counter-btn">+</button>
                  </div>
                </div>
                <div class="form-group">
                  <label>Số phòng tắm</label>
                  <div class="counter-input">
                    <button type="button" @click="bathrooms > 0 && bathrooms--" class="counter-btn">-</button>
                    <input type="number" v-model="bathrooms" min="0" readonly class="counter-val">
                    <button type="button" @click="bathrooms++" class="counter-btn">+</button>
                  </div>
                </div>
              </div>

              <div class="form-group">
                <label>Tiện ích nổi bật</label>
                <div class="features-toggles">
                  <label 
                    v-for="feat in ['Bãi đỗ xe', 'Hồ bơi', 'Sân vườn', 'Bảo vệ 24/7', 'Gần trường học']" 
                    :key="feat"
                    class="feature-toggle-pill"
                    :class="{ checked: features.includes(feat) }"
                  >
                    <input type="checkbox" :value="feat" v-model="features">
                    <span class="pill-text">{{ feat }}</span>
                  </label>
                </div>
              </div>

              <div class="form-group">
                <label>Mô tả chi tiết</label>
                <textarea class="custom-textarea" v-model="description" rows="4" placeholder="Mô tả thông tin chi tiết về căn nhà (vị trí địa lý, tiện ích xung quanh, phong thủy, pháp lý...)"></textarea>
              </div>

              <div class="form-group">
                <label>Hình ảnh dự án <span class="required">*</span></label>
                <div class="upload-dropzone">
                  <i class="fa-solid fa-cloud-arrow-up cloud-icon"></i>
                  <span class="upload-title">Kéo thả hoặc Click để chọn ảnh</span>
                  <span class="upload-subtitle">Định dạng hỗ trợ: JPEG, PNG, WebP (Tối thiểu 1 ảnh)</span>
                  <input type="file" multiple accept="image/*" class="hidden-file-input" @change="handleFileChange">
                </div>

                <transition-group name="fade" tag="div" class="preview-gallery" v-if="imagePreviews.length > 0">
                  <div v-for="(src, index) in imagePreviews" :key="src" class="preview-card">
                    <img :src="src" alt="Preview Image">
                    <span class="preview-badge" v-if="index === 0">Ảnh bìa</span>
                    <button type="button" class="remove-img-btn" @click="removeImage(index)" title="Xóa ảnh">
                      <i class="fa-solid fa-xmark"></i>
                    </button>
                  </div>
                </transition-group>
              </div>

            </div>
          </div>

          <div class="modal-footer">
            <button class="btn-cancel" @click="isDetailModalOpen = false; isModalOpen = true">Quay lại</button>
            <button class="btn-primary btn-submit" @click="submitProperty">
              <i class="fa-solid fa-paper-plane"></i> Đăng Bài Viết
            </button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<style scoped>
/* Modern Light Design System Tokens */
:root, * {
  --primary-gold: #e5c158;
  --hover-gold: #d4af37;
  --gold-glow: rgba(229, 193, 88, 0.25);
  --dark-slate: #0f172a;
  --text-dark: #1e293b;
  --text-muted: #64748b;
  --light-bg: #f8fafc;
  --white-card: #ffffff;
  --border-color: #cbd5e1;
  --danger-red: #ef4444;
  --emerald-green: #10b981;
}

/* GENERAL STYLINGS */
.page-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
  font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
  color: var(--text-dark);
  padding-bottom: 60px;
}

/* APP HEADER */
.app-header {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-bottom: 1px solid #e2e8f0;
  position: sticky;
  top: 0;
  z-index: 100;
  box-shadow: 0 4px 20px rgba(15, 23, 42, 0.05);
}

.header-content {
  max-width: 1000px;
  margin: 0 auto;
  padding: 0 20px;
  height: 72px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-title {
  font-size: 20px;
  font-weight: 800;
  color: var(--dark-slate);
  display: flex;
  align-items: center;
  gap: 10px;
  letter-spacing: 0.5px;
}

.header-title i {
  color: #d97706;
}

.exit-btn {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  color: var(--text-muted);
  padding: 8px 20px;
  border-radius: 30px;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.25s ease;
}

.exit-btn:hover {
  background: #fef2f2;
  border-color: #fca5a5;
  color: var(--danger-red);
  transform: translateY(-1px);
}

/* FORM LAYOUT */
.form-wrapper {
  max-width: 1000px;
  margin: 40px auto 0;
  padding: 0 20px;
}

.form-card {
  background: #ffffff;
  border-radius: 20px;
  padding: 32px;
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.05);
  border: 1px solid #e2e8f0;
}

.card-heading {
  font-size: 18px;
  font-weight: 800;
  color: var(--dark-slate);
  margin-bottom: 20px;
  border-left: 4px solid var(--primary-gold);
  padding-left: 14px;
}

.section-desc {
  font-size: 14px;
  color: var(--text-muted);
  margin-bottom: 20px;
}

.mt-4 {
  margin-top: 24px;
}

/* DEMAND SELECTOR */
.demand-selector {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.demand-option {
  background: #f8fafc;
  border: 2px solid #e2e8f0;
  border-radius: 16px;
  padding: 20px;
  text-align: left;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 16px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.demand-option .icon-circle {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
  font-size: 18px;
  transition: all 0.3s;
}

.demand-option .text-content h5 {
  font-size: 16px;
  font-weight: 700;
  color: var(--dark-slate);
  margin: 0 0 4px 0;
}

.demand-option .text-content p {
  font-size: 13px;
  color: var(--text-muted);
  margin: 0;
}

.demand-option:hover {
  border-color: #cbd5e1;
  background: #ffffff;
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.05);
}

.demand-option.active {
  border-color: var(--primary-gold);
  background: rgba(229, 193, 88, 0.1);
}

.demand-option.active .icon-circle {
  background: linear-gradient(135deg, var(--primary-gold), var(--hover-gold));
  color: var(--dark-slate);
  box-shadow: 0 4px 12px var(--gold-glow);
}

/* SEARCH INPUT WRAPPER */
.search-input-wrapper {
  position: relative;
  display: flex;
  gap: 12px;
}

.search-input-wrapper .input-icon {
  position: absolute;
  left: 18px;
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
  font-size: 18px;
}

.custom-input {
  width: 100%;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  padding: 14px 20px;
  font-size: 15px;
  color: var(--text-dark);
  outline: none;
  transition: all 0.25s ease;
}

.search-input {
  padding-left: 48px;
}

.custom-input:focus {
  border-color: var(--primary-gold);
  background: #ffffff;
  box-shadow: 0 0 0 3px var(--gold-glow);
}

.custom-input.error {
  border-color: var(--danger-red);
  background: #fef2f2;
}

.btn-check {
  background: linear-gradient(135deg, var(--primary-gold), var(--hover-gold));
  color: var(--dark-slate);
  border: none;
  padding: 0 26px;
  border-radius: 12px;
  font-weight: 700;
  font-size: 15px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.3s ease;
  box-shadow: 0 4px 14px rgba(229, 193, 88, 0.3);
}

.btn-check:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(229, 193, 88, 0.45);
}

.validation-message {
  display: block;
  margin-top: 10px;
  font-size: 13px;
  font-weight: 600;
}

.text-danger {
  color: var(--danger-red);
}

/* LIGHT GLASS MODAL */
.modal-overlay {
  position: fixed;
  top: 0; 
  left: 0; 
  width: 100%; 
  height: 100%;
  background-color: rgba(15, 23, 42, 0.45); 
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000; 
}

.modal-box {
  background: #ffffff;
  max-width: 90%;
  width: 650px;
  border-radius: 24px;
  box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.25);
  border: 1px solid #e2e8f0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 22px 30px;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
}

.modal-header h4 {
  font-size: 18px;
  font-weight: 800;
  color: var(--dark-slate);
  margin: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.modal-header h4 i {
  color: #d97706;
}

.close-btn {
  background: #f1f5f9;
  border: none;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--text-muted);
  transition: all 0.2s ease;
}

.close-btn:hover {
  background: #fee2e2;
  color: var(--danger-red);
}

.modal-body {
  padding: 30px;
  max-height: 70vh;
}

.scrollable-body {
  overflow-y: auto;
}

.scrollable-body::-webkit-scrollbar { width: 6px; }
.scrollable-body::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 10px; }

/* FORM CONTROLS IN MODALS */
.grid-form {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.grid-form .full-width {
  grid-column: span 2;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group label {
  font-size: 14px;
  font-weight: 600;
  color: var(--dark-slate);
}

.required {
  color: var(--danger-red);
}

.select-wrapper {
  position: relative;
}

.select-wrapper::after {
  content: '\f107';
  font-family: 'Font Awesome 6 Free';
  font-weight: 900;
  position: absolute;
  right: 18px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  pointer-events: none;
}

.custom-select {
  width: 100%;
  appearance: none;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  padding: 14px 20px;
  font-size: 15px;
  color: var(--text-dark);
  outline: none;
  cursor: pointer;
  transition: all 0.25s ease;
}

.custom-select option {
  background-color: #ffffff;
  color: var(--text-dark);
}

.custom-select:focus {
  border-color: var(--primary-gold);
  background: #ffffff;
  box-shadow: 0 0 0 3px var(--gold-glow);
}

.custom-select:disabled {
  background: #f1f5f9;
  cursor: not-allowed;
  color: #94a3b8;
}

.field-error {
  font-size: 12px;
  color: var(--danger-red);
}

/* DETAIL MODAL CUSTOMS */
.detail-box {
  width: 750px;
}

.vertical-form {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

/* PROPERTY TYPE PILLS */
.property-type-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.pill-btn {
  background: #f8fafc;
  border: 1px solid #cbd5e1;
  padding: 10px 20px;
  border-radius: 30px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
  transition: all 0.25s ease;
}

.pill-btn:hover {
  border-color: #94a3b8;
  color: var(--dark-slate);
}

.pill-btn.active {
  background: rgba(229, 193, 88, 0.15);
  border-color: var(--primary-gold);
  color: #b45309;
}

/* COUNTER INPUT */
.counter-input {
  display: flex;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  background: #f8fafc;
  overflow: hidden;
  width: 140px;
}

.counter-btn {
  background: transparent;
  border: none;
  width: 44px;
  height: 44px;
  font-size: 18px;
  font-weight: 700;
  cursor: pointer;
  color: var(--text-muted);
  transition: background 0.2s, color 0.2s;
}

.counter-btn:hover {
  background: #e2e8f0;
  color: var(--dark-slate);
}

.counter-val {
  width: 52px;
  border: none;
  background: transparent;
  text-align: center;
  font-size: 16px;
  font-weight: 700;
  color: var(--dark-slate);
  outline: none;
}

/* PRICE CONVERT HINT */
.input-unit-wrapper {
  position: relative;
}

.input-unit {
  position: absolute;
  right: 18px;
  top: 50%;
  transform: translateY(-50%);
  font-weight: 700;
  color: #d97706;
  font-size: 15px;
}

.price-convert-hint {
  font-size: 13px;
  color: #059669;
  font-weight: 600;
  margin-top: 4px;
  display: flex;
  align-items: center;
  gap: 6px;
}

/* FEATURES CHECKBOX TOGGLES */
.features-toggles {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.feature-toggle-pill {
  position: relative;
  cursor: pointer;
}

.feature-toggle-pill input {
  position: absolute;
  opacity: 0;
  cursor: pointer;
  height: 0;
  width: 0;
}

.feature-toggle-pill .pill-text {
  display: inline-block;
  background: #f8fafc;
  border: 1px solid #cbd5e1;
  padding: 10px 20px;
  border-radius: 30px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-muted);
  transition: all 0.25s ease;
}

.feature-toggle-pill:hover .pill-text {
  border-color: #94a3b8;
  color: var(--dark-slate);
}

.feature-toggle-pill.checked .pill-text {
  background: rgba(16, 185, 129, 0.1);
  border-color: var(--emerald-green);
  color: #059669;
}

/* CUSTOM TEXTAREA */
.custom-textarea {
  width: 100%;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  padding: 14px 20px;
  font-size: 15px;
  color: var(--text-dark);
  outline: none;
  resize: vertical;
  transition: all 0.25s ease;
}

.custom-textarea:focus {
  border-color: var(--primary-gold);
  background: #ffffff;
  box-shadow: 0 0 0 3px var(--gold-glow);
}

/* DRAG & DROP UPLOAD ZONE */
.upload-dropzone {
  border: 2px dashed #cbd5e1;
  background: #f8fafc;
  border-radius: 16px;
  padding: 30px;
  text-align: center;
  position: relative;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  transition: all 0.3s ease;
}

.upload-dropzone:hover {
  border-color: var(--primary-gold);
  background: #ffffff;
}

.upload-dropzone .cloud-icon {
  font-size: 38px;
  color: #d97706;
  margin-bottom: 6px;
}

.upload-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--dark-slate);
}

.upload-subtitle {
  font-size: 12px;
  color: var(--text-muted);
}

.hidden-file-input {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

/* IMAGE PREVIEW GALLERY */
.preview-gallery {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 12px;
  margin-top: 16px;
}

.preview-card {
  position: relative;
  aspect-ratio: 1;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid #cbd5e1;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.06);
}

.preview-card img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.preview-badge {
  position: absolute;
  bottom: 4px;
  left: 4px;
  right: 4px;
  background: rgba(15, 23, 42, 0.8);
  color: var(--primary-gold);
  font-size: 10px;
  font-weight: 800;
  text-align: center;
  padding: 3px 0;
  border-radius: 6px;
}

/* MODAL FOOTER */
.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 20px 30px;
  border-top: 1px solid #e2e8f0;
  background: #f8fafc;
}

.btn-cancel {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  color: var(--text-muted);
  padding: 12px 24px;
  border-radius: 12px;
  font-weight: 600;
  font-size: 15px;
  cursor: pointer;
  transition: all 0.25s ease;
}

.btn-cancel:hover {
  background: #e2e8f0;
  color: var(--dark-slate);
}

.btn-primary {
  background: linear-gradient(135deg, var(--primary-gold), var(--hover-gold));
  color: var(--dark-slate);
  border: none;
  padding: 12px 26px;
  border-radius: 12px;
  font-weight: 700;
  font-size: 15px;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 14px rgba(229, 193, 88, 0.3);
}

.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(229, 193, 88, 0.45);
}

.btn-submit {
  background: linear-gradient(135deg, var(--emerald-green), #059669);
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.3);
}

.btn-submit:hover {
  box-shadow: 0 6px 20px rgba(16, 185, 129, 0.45);
}

/* ANIMATIONS */
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.3s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-fade-enter-active .modal-box,
.modal-fade-leave-active .modal-box {
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); 
}

.modal-fade-enter-from .modal-box,
.modal-fade-leave-to .modal-box {
  transform: translateY(20px) scale(0.95); 
  opacity: 0;
}

.remove-img-btn {
  position: absolute;
  top: 4px;
  right: 4px;
  background: rgba(239, 68, 68, 0.9);
  color: #ffffff;
  border: none;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  z-index: 10;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
}

.remove-img-btn:hover {
  background: rgba(220, 38, 38, 1);
  transform: scale(1.1);
}
</style>