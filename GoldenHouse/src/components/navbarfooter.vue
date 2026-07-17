<script setup>
import router from '../router';


</script>

<template>
    <footer class="site-footer">
    <div class="footer-container">
      
      <!-- PHẦN TRÊN: LOGO & HOTLINE -->
      <div class="footer-top">
        <div class="brand-logo">
          <img class="logo" src="../assets/img/Screenshot 2026-02-02 143636.png" alt="logo">
          <div class="brand-text">
            <h2>GoldenHouse</h2>
            <span>by Team HaNoi</span>
          </div>
        </div>

        <div class="contact-info-group">
          <div class="contact-item">
            <i class="fa-solid fa-phone-volume contact-icon"></i>
            <div>
              <p class="contact-label">Hotline</p>
              <p class="contact-value">1900 1881</p>
            </div>
          </div>
          <div class="contact-item">
            <i class="fa-regular fa-circle-question contact-icon"></i>
            <div>
              <p class="contact-label">Hỗ trợ khách hàng</p>
              <p class="contact-value">trogiup.goldenhouse.vn</p>
            </div>
          </div>
          <div class="contact-item">
            <i class="fa-solid fa-headset contact-icon"></i>
            <div>
              <p class="contact-label">Chăm sóc khách hàng</p>
              <p class="contact-value">hotro@goldenhouse.vn</p>
            </div>
          </div>
        </div>
      </div>

      <hr class="footer-divider" />

      <!-- PHẦN DƯỚI: 4 CỘT THÔNG TIN -->
      <div class="footer-main">
        
        <!-- Cột 1: Thông tin công ty -->
        <div class="footer-col company-info">
          <h3 class="col-title">Trung Tâm BĐS GOLDENHOUSE VIỆT NAM</h3>
          <ul class="info-list">
            <li>
              <i class="fa-solid fa-location-dot"></i>
              <span>Trường Cao Đẳng Công Nghệ Cao Hà Nội</span>
            </li>
            <li>
              <i class="fa-solid fa-phone"></i>
              <span>0377120866</span>
            </li>
          </ul>
        </div>

        <!-- Cột 2: Hướng dẫn -->
        <div class="footer-col">
          <h3 class="col-title">HƯỚNG DẪN</h3>
          <ul class="link-list">
            <li><a href="#">Về chúng tôi</a></li>
            <li><a href="#">Báo giá và hỗ trợ</a></li>
            <li><a href="#">Câu hỏi thường gặp</a></li>
            <li><a href="#">Góp ý báo lỗi</a></li>
            <li><a href="#">Sitemap</a></li>
          </ul>
        </div>

        <!-- Cột 3: Quy định -->
        <div class="footer-col">
          <h3 class="col-title">QUY ĐỊNH</h3>
          <ul class="link-list">
            <li><a href="#">Quy định đăng tin</a></li>
            <li><a href="#">Quy chế hoạt động</a></li>
            <li><a href="#">Điều khoản thỏa thuận</a></li>
            <li><a href="#">Chính sách bảo mật</a></li>
            <li><a href="#">Giải quyết khiếu nại</a></li>
          </ul>
        </div>

      </div>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  padding: 60px 0 40px;
  color: #94a3b8;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  border-top: 1px solid #1e293b;
}

.footer-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
  box-sizing: border-box;
}

/* PHẦN TRÊN (Logo & Hotline) - Dùng Flexbox */
.footer-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  flex-wrap: wrap;
  gap: 20px;
}

.logo {
  width: auto;
  height: 50px;
  border-radius: 30px;
  border: 2px solid #334155;
  background-color: #ffffff;
}

.brand-logo {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-text h2 {
  margin: 0;
  font-size: 24px;
  font-weight: 800;
  color: #ffffff;
  line-height: 1.2;
}

.brand-text span {
  font-size: 13px;
  color: #94a3b8;
}

.contact-info-group {
  display: flex;
  gap: 40px;
  flex-wrap: wrap;
}

.contact-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.contact-icon {
  font-size: 24px;
  color: #fbbf24;
}

.contact-label {
  margin: 0;
  font-size: 12px;
  color: #94a3b8;
}

.contact-value {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #f8fafc;
}

/* Đường kẻ ngang */
.footer-divider {
  border: none;
  border-top: 1px solid #334155;
  margin-bottom: 40px;
}

/* PHẦN DƯỚI (3 Cột) - Dùng CSS Grid */
.footer-main {
  display: grid;
  grid-template-columns: 1.5fr 1fr 1fr;
  gap: 40px;
}

.col-title {
  font-size: 14px;
  font-weight: 700;
  color: #ffffff;
  margin-bottom: 20px;
  text-transform: uppercase;
  position: relative;
  padding-bottom: 8px;
}

.col-title::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  width: 35px;
  height: 2px;
  background-color: #fbbf24;
}

.mt-4 { margin-top: 30px; }

/* Cột 1: List thông tin */
.info-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.info-list li {
  display: flex;
  gap: 10px;
  margin-bottom: 12px;
  font-size: 14px;
  color: #94a3b8;
  line-height: 1.5;
}

.info-list i {
  margin-top: 4px;
  color: #fbbf24;
}

/* Cột 2 & 3: Danh sách Link */
.link-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.link-list li {
  margin-bottom: 12px;
}

.link-list a {
  text-decoration: none;
  color: #94a3b8;
  font-size: 14px;
  transition: all 0.2s ease-in-out;
}

.link-list a:hover {
  color: #fbbf24;
  padding-left: 4px;
}

/* Responsive cho Điện thoại & Tablet */
@media (max-width: 992px) {
  .footer-main {
    grid-template-columns: 1.2fr 1fr 1fr;
  }
}

@media (max-width: 768px) {
  .contact-info-group {
    flex-direction: column;
    gap: 15px;
  }
  .footer-main {
    grid-template-columns: 1fr;
    gap: 30px;
  }
}
</style>
