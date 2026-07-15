<script setup>
import { ref, onMounted, computed } from 'vue';
import axios from 'axios';

const transactionType = ref('bán'); // Giá trị mặc định là "bán"

// ==========================================
// 0. BIẾN TRẠNG THÁI (STATUS) MỚI THÊM VÀO
// ==========================================
// Bạn có thể đổi thành 'active' nếu muốn bài hiện lên luôn không cần Admin duyệt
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
const detailedAddress = ref(''); // Biến lưu địa chỉ chi tiết (bạn có thẻ input nhưng quên khai báo biến)

// Hàm chặn gõ dấu âm, dấu cộng và chữ 'e'
const preventNegative = (e) => {
  if (e.key === '-' || e.key === '+' || e.key === 'e') {
    e.preventDefault();
  }
};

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

  if (num >= 1000000000) {
    const ty = Math.floor(num / 1000000000);
    const trieu = Math.floor((num % 1000000000) / 1000000);
    return trieu > 0 ? `${ty} Tỷ ${trieu} Triệu` : `${ty} Tỷ`;
  } else if (num >= 1000000) {
    const trieu = Math.floor(num / 1000000);
    const tramNgan = Math.floor((num % 1000000) / 100000);
    return tramNgan > 0 ? `${trieu} Triệu ${tramNgan}00 Nghìn` : `${trieu} Triệu`;
  } else if (num > 0) {
    return num.toLocaleString('vi-VN') + ' VNĐ';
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

// Lưu ý: Đổi tên hàm từ handleImageUpload thành handleFileChange để khớp với template của bạn
const handleFileChange = (event) => {
  const files = event.target.files;
  if (files && files.length > 0) {
    selectedImages.value = Array.from(files);
    console.log("Đã bắt được các ảnh:", selectedImages.value);
  } else {
    selectedImages.value = [];
  }
};

// ==========================================
// 5. HÀM SUBMIT (GỬI DỮ LIỆU LÊN SERVER)
// ==========================================
const submitProperty = async () => {
  // 1. Kiểm tra sơ bộ xem người dùng đã nhập đủ các trường Bắt buộc chưa
  if (!title.value || !propertyType.value || !price.value || !area.value || selectedImages.value.length === 0) {
    alert("Vui lòng nhập đầy đủ Tiêu đề, Loại bất động sản, Giá, Diện tích và chọn ít nhất 1 hình ảnh!");
    return;
  }

  // 2. Vì có đính kèm file ảnh, ta PHẢI dùng FormData thay vì JSON bình thường
  const formData = new FormData();
  
  // Gắn các thông tin chữ số vào
  formData.append('user_id', '507f1f77bcf86cd799439011');
  formData.append('title', title.value);
  formData.append('description', description.value);
  formData.append('transaction_type', transactionType.value === 'bán' ? 'sale' : 'rent');
  formData.append('property_type', propertyType.value);
  formData.append('price', price.value);
  formData.append('area', area.value);
  formData.append('bedrooms', bedrooms.value);
  formData.append('bathrooms', bathrooms.value);
  
  // Gắn trạng thái (status) vào - Đây là cái công tắc bạn hỏi
  formData.append('status', status.value); 
  
  // --- TÌM TÊN TỈNH/HUYỆN/XÃ TỪ MÃ CODE ---
  const provinceObj = provinces.value.find(p => p.code === selectedProvince.value);
  const districtObj = districts.value.find(d => d.code === selectedDistrict.value);
  const wardObj = wards.value.find(w => w.code === selectedWard.value);

  const cityName = provinceObj ? provinceObj.name : '';
  const districtName = districtObj ? districtObj.name : '';
  const wardName = wardObj ? wardObj.name : '';

  // Nối Xã, Huyện, Tỉnh vào một chuỗi địa chỉ chi tiết
  const fullAddress = `${detailedAddress.value ? detailedAddress.value + ', ' : ''}${wardName}, ${districtName}, ${cityName}`;

  // Xử lý Location (Chuyển thành chuỗi JSON để gửi)
  const locationData = {
    address: fullAddress, // Gửi địa chỉ đầy đủ có tên xã
    district: districtName, // Gửi TÊN huyện (VD: Quận Ba Đình)
    city: cityName          // Gửi TÊN tỉnh (VD: Thành phố Hà Nội)
  };
  formData.append('location', JSON.stringify(locationData));
  
  // Xử lý mảng features
  formData.append('features', JSON.stringify(features.value));

  // Gắn từng file ảnh vào formData
  selectedImages.value?.forEach((file) => {
    formData.append('images', file); // 'images' là key backend sẽ hứng
  });

  // 3. Gửi API (Ví dụ mẫu, bạn cần thay bằng API thật của backend)
  try {
    console.log("Đang gửi dữ liệu lên server...");
    
    // Đã MỞ KHÓA đoạn này và trỏ đúng cổng 5000
    const response = await axios.post('http://localhost:5000/api/properties', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    
    if(response.data.success) {
        alert(`Đăng bài thành công! Trạng thái hiện tại: ${status.value}`);
        isDetailModalOpen.value = false;
        // Bỏ trống các ô sau khi đăng thành công (tùy chọn)
    }
  } catch (error) {
    console.error("Lỗi khi đăng bài:", error);
    alert("Có lỗi xảy ra khi đăng bài.");
  }
};

</script>


<template>
  <header>
    <h3><i class="fa-solid fa-house"></i> Tạo Bài Đăng</h3>
    <div class="exit-button">
      <button><b>Thoát</b></button>
    </div>
  </header>

  <section>
    <div class="main">
      <div class="demand">
        <h5> Nhu Cầu </h5>
        <div class="sell" :class="{ 'active-demand': transactionType === 'bán' }" @click="transactionType = 'bán'"> <i class="fa-solid fa-tag"> </i><p>Bán</p></div>
        <div class="for-rent" :class="{ 'active-demand' : transactionType === 'Cho Thuê'}" @click="transactionType = 'Cho Thuê'"> <i class="fa-solid fa-key"> </i><p>Cho Thuê</p></div>
      </div>
    </div>
  </section>

  <div class="Address">
    <div class="sup_Address">
      <h5> Địa Chỉ </h5>
      <div class="icons">
        <i class="fa-solid fa-magnifying-glass"></i>
        <input 
          class="sup_input" 
          :class="{ 'input-error': addressError }"
          type="text" 
          placeholder="Nhập địa chỉ (Nhấn Enter để kiểm tra)"
          v-model="addressInput"
          @keyup.enter="checkAddress" 
          @input="addressError = false"
        >
      </div>
      <small v-if="addressError" class="error-text">
        Địa chỉ không đúng. Vui lòng nhập đúng Tỉnh/Thành!
      </small>
    </div>
  </div>

<transition name="modal-fade" >
  <div class="modal-overlay" v-if="isModalOpen" >
    <div class="modal-box">
      <div class="modal-header">
        <h4>Xác nhận địa chỉ</h4>
        <i class="fa-solid fa-xmark close-icon" @click="isModalOpen = false"></i>
      </div>

      <div class="modal-body">
        
        <div class="form-group">
          <label>Tỉnh/Thành <span class="text-danger">*</span></label>
          <select v-model="selectedProvince" @change="onProvinceChange" class="form-control">
            <option value="" disabled>Chọn Tỉnh/Thành</option>
            <option  v-for="prov in provinces" :key="prov.code" :value="prov.code">
              {{ prov.name }}
            </option>
          </select>
        </div>

        <div class="form-group">
          <label>Quận/Huyện <span class="text-danger">*</span></label>
          <select v-model="selectedDistrict" @change="onDistrictChange" class="form-control" :disabled="!selectedProvince">
            <option value="" disabled>Chọn Quận/Huyện</option>
            <option  v-for="dist in districts" :key="dist.code" :value="dist.code">
              {{ dist.name }}
            </option>
          </select>
        </div>

        <div class="form-group">
          <label>Phường/Xã <span class="text-danger">*</span></label>
          <select v-model="selectedWard" class="form-control" :disabled="!selectedDistrict" :class="{ 'input-error': selectedDistrict && !selectedWard }">
            <option value="" disabled>Chọn phường/xã</option>
            <option  v-for="ward in wards" :key="ward.code" :value="ward.code">
              {{ ward.name }}
            </option>
          </select>
          <small v-if="selectedDistrict && !selectedWard" class="text-danger mt-1">Thông tin này bắt buộc phải điền</small>
        </div>

        <div class="form-group">
          <label> Địa chỉ chi tiết</label>
          <input type="text" v-model="detailedAddress" class="form-control" :disabled="!selectedWard">
        </div>

      </div>

      <div class="modal-footer">
        <span class="back-link" @click="isModalOpen = false"><p>Quay lại</p></span>
        <button class="btn-confirm" @click="goToDetails">Xác nhận</button>
      </div>

    </div>
  </div>
</transition>

<transition name="modal-fade">
  <div class="modal-overlay" v-if="isDetailModalOpen">
    <div class="modal-box detail-box">
      <div class="modal-header">
        <h4>Chi tiết bất động sản</h4>
        <i class="fa-solid fa-xmark close-icon" @click="isDetailModalOpen = false"></i>
      </div>

      <div class="modal-body scrollable-body">
        
        <div class="form-group">
          <label>Tiêu đề bài đăng <span class="text-danger">*</span></label>
          <input type="text" class="form-control" v-model="title" placeholder="VD: Bán nhà mặt tiền đường quận 1, nội thất cao cấp">
        </div>

        <div class="form-group">
          <label>Loại Bất Động Sản <span class="text-danger">*</span></label>
          <select class="form-control" v-model="propertyType">
            <option value="" disabled selected>Chọn loại bất động sản</option>
            <option value="Nhà bán">Nhà bán</option>
            <option value="Đất nền">Đất nền</option>
            <option value="Căn hộ chung cư">Căn hộ chung cư</option>
            <option value="Mặt bằng kinh doanh">Mặt bằng kinh doanh</option>
          </select>
        </div>

        <div class="form-row">
          <div class="form-group half-width">
            <label>Giá (VNĐ) <span class="text-danger">*</span></label>
            <input type="number" class="form-control" v-model="price" placeholder="VD: 3500000000" min="0" @keydown="preventNegative">
            <small class="price-hint" v-if="priceToText">{{ priceToText }}</small>
          </div>
          
          <div class="form-group half-width">
            <label>Diện tích (m²) <span class="text-danger">*</span></label>
            <input type="number" class="form-control" v-model="area" placeholder="VD: 85" min="0" @keydown="preventNegative">
          </div>
        </div>

        <div class="form-row">
          <div class="form-group half-width">
            <label>Số phòng ngủ</label>
            <input type="number" class="form-control" v-model="bedrooms" min="0" @keydown="preventNegative">
          </div>
          <div class="form-group half-width">
            <label>Số phòng tắm</label>
            <input type="number" class="form-control" v-model="bathrooms" min="0" @keydown="preventNegative">
          </div>
        </div>

        <div class="form-group">
          <label>Tiện ích nổi bật</label>
          <div class="checkbox-group">
            <label class="checkbox-item"><input type="checkbox" value="Bãi đỗ xe" v-model="features"> Bãi đỗ xe</label>
            <label class="checkbox-item"><input type="checkbox" value="Hồ bơi" v-model="features"> Hồ bơi</label>
            <label class="checkbox-item"><input type="checkbox" value="Sân vườn" v-model="features"> Sân vườn</label>
            <label class="checkbox-item"><input type="checkbox" value="Bảo vệ 24/7" v-model="features"> Bảo vệ 24/7</label>
            <label class="checkbox-item"><input type="checkbox" value="Gần trường học" v-model="features"> Gần trường học</label>
          </div>
        </div>

        <div class="form-group">
          <label>Mô tả chi tiết</label>
          <textarea class="form-control textarea-box" v-model="description" rows="5" placeholder="Mô tả các điểm nổi bật của bất động sản, pháp lý, tiện ích xung quanh..."></textarea>
        </div>

        <div class="form-group">
          <label>Hình ảnh dự án <span class="text-danger">*</span></label>
          <input type="file" multiple accept="image/*" class="file-input" @change="handleFileChange">
          <small>Có thể chọn nhiều ảnh cùng lúc</small>
        </div>

      </div>

      <div class="modal-footer">
        <span class="back-link" @click="isDetailModalOpen = false; isModalOpen = true"><u>Quay lại</u></span>
        <button class="btn-confirm" @click="submitProperty">Đăng Bài</button>
      </div>
    </div>
  </div>
</transition>

</template>

<style scoped>
/* Toàn bộ style của bạn giữ nguyên, không thay đổi gì */
header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 80px;
  background-color: #bdbdbd
}

header h3 {
  margin-left: 20px;
}

header .exit-button {
  margin-right: 20px;
}

.exit-button button {
  padding: 5px 20px;
  border-radius: 20px;
}

.exit-button button:hover {
  background-color: #72fd0f;
  transition: 0.5s;
  transform: scale(1.1);
}

.active-demand {
  background-color: #686868 !important; 
  color: #fff; 
  border: 1px solid #333333 !important;
  transform: scale(1.03); 
  transition: 0.3s;
}

.active-demand .fa-solid,
.active-demand p {
  color: #fff !important; 
  margin: 0; 
}

.demand .sell p, .demand .for-rent p {
  display: inline-block;
  margin: 0 0 0 10px;
}

section {
  max-width: 800px;
  width: 100%;
  margin: 0 auto;
  margin-top: 40px;
}

.demand {
  position: relative;
  border: 1px solid #e0e0e0;
  border-radius: 10px;
  padding: 15px;
  max-width: 600px;
  margin-top: 20px;
  font-family: sans-serif;
  display: flex;
  flex-direction: row;
  gap: 20px;
}

.demand h5 {
  position: absolute;
  margin-top: -25px;       
  background-color: #fff;   
  padding: 0 10px;
}

.demand .sell {
  border: 1px solid #e0e0e0;
  border-radius:5px;
  margin-top: 20px;
  padding: 10px;
  flex: 1;
}

.demand .sell:hover {
  background-color:#bdbdbd;
  border:1px solid #333333;
  transition: 0.3s;
  transform: scale(1.03);
}

.demand .for-rent {
  border:1px solid #e0e0e0;
  border-radius:5px;
  margin-top: 20px;
  padding: 10px;
  flex: 1;
}

.demand .for-rent:hover {
  background-color:#bdbdbd;
  border:1px solid #333333;
  transition: 0.3s;
  transform: scale(1.03);
}

.Address {
  max-width: 800px;
  width: 100%;
  margin: 0 auto;
  margin-top: 40px;
}

.sup_Address {
  max-width: 600px;
  padding: 15px;
  border: 1px solid #e0e0e0;
  border-radius: 10px;
}

.icons {
  position:relative;
}

.icons .fa-solid {
  position:absolute;
  top: 50%;
  left: 10px;
  transform: translateY(-50%);
  color: #333333;
}

.sup_input {
  width: 100%;
  padding: 10px;
  padding-left: 30px;
  border: 1px solid #e0e0e0;
  border-radius: 20px;
}

.sup_input::placeholder {
  padding-left: 10px;
}

.error-text {
  color: red;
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
  transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); 
}

.modal-fade-enter-from .modal-box,
.modal-fade-leave-to .modal-box {
  transform: translateY(-50px) scale(0.9); 
  opacity: 0;
}

.modal-overlay {
  position: fixed;
  top: 0; 
  left: 0; 
  width: 100%; 
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5); 
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000; 
}

.modal-box {
  background-color: #fff;
  max-width:90%;
  width: 800px;
  height: auto;
  border-radius:10px;
  overflow: hidden;
  box-shadow: 0 5px 15px rgba(0,0,0,0.3);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 60px;
  background-color: #000;
  color:#fff;
}

.modal-header h4 {
  padding:10px 20px;
}

.modal-header .fa-solid{
  padding-right: 30px;
}

.modal-header .fa-solid:hover {
  color: yellow;
  transition: 0.3s;
  transform: scale(1.2);
}

.form-group {
  padding:0 20px;
}

.form-control {
  width: 100%;
  height: 40px;
  padding: 0 15px;       
  margin-top: 10px;       
  border: 1px solid #ccc;
  border-radius: 8px;      
  font-size: 15px;         
  outline: none;
  cursor: pointer;
}

.form-group label {
  font-weight: bold;
  color: #333;
  display: block;
  margin-top: 20px; 
}

.modal-footer {
  display: flex;
  justify-content: space-between; 
  align-items: center;
  padding: 15px 20px 25px 20px;  
  margin-top: 10px;
}

.back-link {
  font-weight: bold;
  cursor: pointer;
  color: #333;
  text-decoration: none;
}

.back-link:hover {
  color: red;
  transition :0.3s;
  transform: scale(1.05);
}

.btn-confirm {
  background-color: #d32f2f;
  color: white;
  border: none;
  padding: 10px 30px;
  border-radius: 25px;
  font-weight: bold;
  font-size: 16px;
  cursor: pointer;
  transition: 0.3s;
}

.btn-confirm:hover {
  background-color: #b71c1c;
  transform: scale(1.05); 
}

.detail-box {
  width: 700px; 
  max-height: 90vh; 
  display: flex;
  flex-direction: column;
}

.scrollable-body {
  overflow-y: auto; 
  padding-right: 10px; 
}

.form-row {
  display: flex;
  justify-content: space-between;
  gap: 15px; 
}

.half-width {
  width: 48%; 
}

.textarea-box {
  height: auto;
  padding: 15px;
  border-radius: 15px;
  resize: vertical; 
}

.checkbox-group {
  display: flex;
  flex-wrap: wrap; 
  gap: 15px;
  margin-top: 10px;
}

.price-hint {
  display: block;
  margin-top: 5px;
  color: #28a745; 
  font-weight: bold;
  font-size: 14px;
}

.checkbox-item {
  display: flex;
  align-items: center;
  gap: 5px;
  font-weight: normal;
  cursor: pointer;
}

.file-input {
  margin-top: 10px;
}
</style>