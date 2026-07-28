<script setup>
import { useRouter } from 'vue-router';
const router = useRouter();
</script>

<template>
  <footer class="site-footer">
    <div class="footer-container">
      
      <div class="footer-top">
        <div class="brand-logo">
          <div class="logo-wrapper">
            <img class="logo" src="../assets/img/Screenshot 2026-02-02 143636.png" alt="logo">
          </div>
          <div class="brand-text">
            <h2>GoldenHouse</h2>
            <span>Đẳng cấp bất động sản</span>
          </div>
        </div>

        <div class="contact-info-group">
          <div class="contact-item">
            <div class="icon-box">
              <i class="fa-solid fa-phone-volume contact-icon"></i>
            </div>
            <div>
              <p class="contact-label">Hotline 24/7</p>
              <p class="contact-value">1900 1881</p>
            </div>
          </div>
          <div class="contact-item">
            <div class="icon-box">
              <i class="fa-regular fa-circle-question contact-icon"></i>
            </div>
            <div>
              <p class="contact-label">Hỗ trợ khách hàng</p>
              <p class="contact-value">trogiup.goldenhouse.vn</p>
            </div>
          </div>
          <div class="contact-item">
            <div class="icon-box">
              <i class="fa-solid fa-headset contact-icon"></i>
            </div>
            <div>
              <p class="contact-label">Chăm sóc khách hàng</p>
              <p class="contact-value">hotro@goldenhouse.vn</p>
            </div>
          </div>
        </div>
      </div>

      <hr class="footer-divider" />

      <div class="footer-main">
        
        <div class="footer-col company-info">
          <h3 class="col-title">GOLDENHOUSE VIỆT NAM</h3>
          <ul class="info-list">
            <li>
              <i class="fa-solid fa-location-dot"></i>
              <span>Trường Cao Đẳng Công Nghệ Cao Hà Nội, Phường Tây Mỗ, Quận Nam Từ Liêm, Hà Nội</span>
            </li>
            <li>
              <i class="fa-solid fa-phone"></i>
              <span>0377.120.866</span>
            </li>
            <li>
              <i class="fa-solid fa-envelope"></i>
              <span>contact@goldenhouse.vn</span>
            </li>
          </ul>
        </div>

        <div class="footer-col">
          <h3 class="col-title">HƯỚNG DẪN</h3>
          <ul class="link-list">
            <li><a href="#"><i class="fa-solid fa-angle-right"></i> Về chúng tôi</a></li>
            <li><a href="#"><i class="fa-solid fa-angle-right"></i> Báo giá và hỗ trợ</a></li>
            <li><a href="#"><i class="fa-solid fa-angle-right"></i> Câu hỏi thường gặp</a></li>
            <li><a href="#"><i class="fa-solid fa-angle-right"></i> Góp ý báo lỗi</a></li>
            <li><a href="#"><i class="fa-solid fa-angle-right"></i> Sitemap</a></li>
          </ul>
        </div>

        <div class="footer-col">
          <h3 class="col-title">QUY ĐỊNH</h3>
          <ul class="link-list">
            <li><a href="#"><i class="fa-solid fa-angle-right"></i> Quy định đăng tin</a></li>
            <li><a href="#"><i class="fa-solid fa-angle-right"></i> Quy chế hoạt động</a></li>
            <li><a href="#"><i class="fa-solid fa-angle-right"></i> Điều khoản thỏa thuận</a></li>
            <li><a href="#"><i class="fa-solid fa-angle-right"></i> Chính sách bảo mật</a></li>
            <li><a href="#"><i class="fa-solid fa-angle-right"></i> Giải quyết khiếu nại</a></li>
          </ul>
        </div>

      </div>
      
      <div class="footer-bottom">
        <p>&copy; 2026 GoldenHouse. Thiết kế và phát triển bởi Team HaNoi.</p>
        <div class="social-links">
          <a href="#" title="Facebook"><i class="fa-brands fa-facebook-f"></i></a>
          <a href="#" title="YouTube"><i class="fa-brands fa-youtube"></i></a>
          <a href="#" title="Tiktok"><i class="fa-brands fa-tiktok"></i></a>
        </div>
      </div>
    </div>
  </footer>
</template>

<style scoped>
/* Biến màu sắc đồng bộ */
* {
  --primary-gold: #e5c158;
  --hover-gold: #d4af37;
  --dark-bg: #0f172a;
  --light-text: #cbd5e1;
  --gray-border: #334155;
}

.site-footer {
  background: linear-gradient(to bottom, #1e293b 0%, var(--dark-bg) 100%);
  padding: 70px 0 20px;
  color: var(--light-text);
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  border-top: 3px solid var(--primary-gold); 
}

.footer-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
  box-sizing: border-box;
}

/* ================= PHẦN TRÊN ================= */
.footer-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 40px;
  flex-wrap: wrap;
  gap: 30px;
}

.brand-logo {
  display: flex;
  align-items: center;
  gap: 15px;
  cursor: default;
}

.logo-wrapper {
  background-color: #ffffff;
  padding: 5px;
  border-radius: 12px;
  border: 2px solid var(--gray-border);
  box-shadow: 0 4px 15px rgba(0,0,0,0.3);
  transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.brand-logo:hover .logo-wrapper {
  transform: scale(1.05) rotate(-2deg);
  border-color: var(--primary-gold);
}

.logo {
  width: auto;
  height: 45px;
  object-fit: contain;
  display: block;
}

.brand-text h2 {
  margin: 0;
  font-size: 26px;
  font-weight: 800;
  color: #ffffff;
  letter-spacing: 0.5px;
}

.brand-text span {
  font-size: 13px;
  color: var(--primary-gold);
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.contact-info-group {
  display: flex;
  gap: 35px;
  flex-wrap: wrap;
}

.contact-item {
  display: flex;
  align-items: center;
  gap: 15px;
  transition: transform 0.3s ease;
}

.contact-item:hover {
  transform: translateY(-3px);
}

.icon-box {
  width: 45px;
  height: 45px;
  background: rgba(229, 193, 88, 0.1);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.4s cubic-bezier(0.25, 1, 0.5, 1);
}

.contact-item:hover .icon-box {
  background: var(--primary-gold);
  box-shadow: 0 4px 15px rgba(229, 193, 88, 0.3);
}

.contact-icon {
  font-size: 20px;
  color: var(--primary-gold);
  transition: color 0.4s ease;
}

.contact-item:hover .contact-icon {
  color: #fff;
}

.contact-label {
  margin: 0 0 3px 0;
  font-size: 12.5px;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.contact-value {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #f8fafc;
}

/* ================= ĐƯỜNG KẺ ================= */
.footer-divider {
  border: none;
  height: 1px;
  background: linear-gradient(to right, transparent, var(--gray-border), transparent);
  margin-bottom: 50px;
}


/* ================= PHẦN DƯỚI (LƯỚI 3 CỘT) ================= */
.footer-main {
  display: grid;
  grid-template-columns: 1.5fr 1fr 1fr;
  gap: 50px;
  margin-bottom: 40px;
}

.col-title {
  font-size: 16px;
  font-weight: 700;
  color: #ffffff;
  margin-bottom: 25px;
  text-transform: uppercase;
  position: relative;
  padding-bottom: 12px;
  letter-spacing: 1px;
}

.col-title::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  width: 40px;
  height: 3px;
  background-color: var(--primary-gold);
  border-radius: 2px;
  transition: width 0.3s ease;
}

.footer-col:hover .col-title::after {
  width: 60px;
}

/* Cột 1: List thông tin */
.info-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.info-list li {
  display: flex;
  gap: 15px;
  margin-bottom: 18px;
  font-size: 14.5px;
  color: var(--light-text);
  line-height: 1.6;
  transition: color 0.3s ease;
}

.info-list li:hover {
  color: #fff;
}

.info-list i {
  margin-top: 4px;
  color: var(--primary-gold);
  font-size: 16px;
}

/* Cột 2 & 3: Danh sách Link */
.link-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.link-list li {
  margin-bottom: 14px;
}

.link-list a {
  text-decoration: none;
  color: var(--light-text);
  font-size: 14.5px;
  display: flex;
  align-items: center;
  transition: all 0.3s cubic-bezier(0.25, 1, 0.5, 1);
}

.link-list a i {
  font-size: 12px;
  margin-right: 8px;
  color: var(--gray-border);
  transition: all 0.3s ease;
}

.link-list a:hover {
  color: var(--primary-gold);
  transform: translateX(6px); 
}

.link-list a:hover i {
  color: var(--primary-gold);
}


/* ================= PHẦN BẢN QUYỀN ================= */
.footer-bottom {
  border-top: 1px solid var(--gray-border);
  padding-top: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 15px;
}

.footer-bottom p {
  margin: 0;
  font-size: 13.5px;
  color: #64748b;
}

.social-links {
  display: flex;
  gap: 15px;
}

.social-links a {
  width: 36px;
  height: 36px;
  background: rgba(255,255,255,0.05);
  color: #94a3b8;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.social-links a:hover {
  background: var(--primary-gold);
  color: #fff;
  transform: translateY(-3px);
  box-shadow: 0 5px 15px rgba(229, 193, 88, 0.4);
}


/* ================= RESPONSIVE ĐƯỢC TỐI ƯU HÓA HOÀN TOÀN ================= */
@media (max-width: 992px) {
  .footer-main {
    grid-template-columns: 1.2fr 1fr 1fr;
    gap: 30px;
  }
}

@media (max-width: 768px) {
  /* Thu nhỏ không gian chung để không quá chiếm chỗ trên mobile */
  .site-footer {
    padding: 40px 0 20px;
  }

  /* Căn giữa phần Logo và thay đổi bố cục */
  .footer-top {
    flex-direction: column;
    align-items: center;
    text-align: center;
    margin-bottom: 30px;
    gap: 25px;
  }
  
  .brand-logo {
    flex-direction: column; /* Đẩy chữ nằm dưới Logo */
    gap: 10px;
  }
  
  .brand-text h2 {
    font-size: 22px;
  }

  /* Xếp dọc và căn giữa các box liên hệ */
  .contact-info-group {
    flex-direction: column;
    align-items: center;
    gap: 20px;
    width: 100%;
  }

  .contact-item {
    flex-direction: column; /* Icon nằm trên chữ */
    text-align: center;
    gap: 8px;
  }

  .footer-divider {
    margin-bottom: 30px;
  }

  /* Chuyển lưới thành 1 cột */
  .footer-main {
    grid-template-columns: 1fr;
    gap: 35px;
    text-align: center; /* Căn giữa toàn bộ nội dung */
  }

  /* Điều chỉnh thanh kẻ vàng phía dưới tiêu đề để luôn nằm giữa */
  .col-title::after {
    left: 50%;
    transform: translateX(-50%);
  }

  /* Xử lý riêng cột thông tin công ty để căn giữa */
  .info-list li {
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }
  
  .info-list i {
    margin-top: 0;
  }

  /* Căn giữa chữ và icon mũi tên cho các đường link */
  .link-list a {
    justify-content: center;
  }

  /* Bản quyền & Mạng xã hội */
  .footer-bottom {
    flex-direction: column;
    text-align: center;
    justify-content: center;
    gap: 20px;
    padding-top: 25px;
  }
}
</style>