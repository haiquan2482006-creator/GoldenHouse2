<template>
  <div class="user-dashboard-container">
    <header class="dashboard-header">
      <div class="logo">
        <i class="icon-home"></i>
        <span>GoldenHouse</span>
      </div>
      
      <nav class="main-nav">
        <button 
          :class="{ active: currentTab === 'overview' }" 
          @click="currentTab = 'overview'"
        >
          Tổng quan của tôi
        </button>
        <button 
          :class="{ active: currentTab === 'pending' }" 
          @click="currentTab = 'pending'"
        >
          Chờ phê duyệt
        </button>
        <button 
          :class="{ active: currentTab === 'manage' }" 
          @click="currentTab = 'manage'"
        >
          Danh sách tin đăng
        </button>
      </nav>

      <div class="header-actions">
        <button class="btn-post-new">
          + Đăng tin mới
        </button>
        <div class="user-profile">
          <img src="https://ui-avatars.com/api/?name=User&background=f59e0b&color=fff" alt="Avatar" class="avatar">
          <span class="user-name">Người bán</span>
        </div>
      </div>
    </header>

    <main class="content-area">
      
      <section v-if="currentTab === 'overview'" class="tab-content fade-in">
        <h2 class="section-title">Hiệu quả tin đăng của bạn</h2>
        <div class="stats-grid">
          <div class="stat-card">
            <h3>Tin đang hiển thị</h3>
            <p class="stat-number text-blue">{{ approvedProperties.length }}</p>
          </div>
          <div class="stat-card">
            <h3>Tin đang chờ duyệt</h3>
            <p class="stat-number text-orange">{{ pendingProperties.length }}</p>
          </div>
          <div class="stat-card">
            <h3>Tổng lượt xem (tháng này)</h3>
            <p class="stat-number text-green">345</p>
          </div>
        </div>
      </section>

      <section v-if="currentTab === 'pending'" class="tab-content fade-in">
        <h2 class="section-title">Danh sách bài đăng đang chờ Admin phê duyệt</h2>
        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Mã tin</th>
                <th>Tiêu đề / Thông tin</th>
                <th>Giá bán</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in pendingProperties" :key="item._id">
                <td>{{ item.maTin }}</td>
                <td>
                  <strong>{{ item.tieuDe }}</strong><br>
                  <span class="sub-text">Ngày tạo: {{ item.ngayCapNhat }}</span>
                </td>
                <td>{{ item.giaBan }}</td>
                <td>
                  <span class="status-badge warning">
                    {{ item.trangThai }}
                  </span>
                </td>
                <td>
                  <button class="btn-action edit">Sửa</button>
                  <button class="btn-action delete">Xóa</button>
                </td>
              </tr>

              <tr v-if="pendingProperties.length === 0">
                <td colspan="5" style="text-align: center; padding: 30px; color: #64748b;">
                  Hiện không có bài đăng nào đang chờ phê duyệt.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section v-if="currentTab === 'manage'" class="tab-content fade-in">
        <h2 class="section-title">Danh sách bất động sản đang hiển thị</h2>
        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Mã tin</th>
                <th>Tiêu đề / Thông tin</th>
                <th>Giá bán</th>
                <th>Trạng thái</th>
                <th>Lượt xem</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in approvedProperties" :key="item._id">
                <td>{{ item.maTin }}</td>
                <td>
                  <strong>{{ item.tieuDe }}</strong><br>
                  <span class="sub-text">Cập nhật: {{ item.ngayCapNhat }}</span>
                </td>
                <td>{{ item.giaBan }}</td>
                <td>
                  <span class="status-badge success">
                    {{ item.trangThai }}
                  </span>
                </td>
                <td>{{ item.luotXem }} <i class="icon-eye"></i></td>
                <td>
                  <button class="btn-action edit">Sửa</button>
                  <button class="btn-action delete">Xóa</button>
                </td>
              </tr>

              <tr v-if="approvedProperties.length === 0">
                <td colspan="6" style="text-align: center; padding: 30px; color: #64748b;">
                  Bạn chưa có bài đăng nào đang hiển thị. Hãy tạo bài viết mới nhé!
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';

// 1. Quản lý trạng thái tab hiện tại
const currentTab = ref('pending');

// 2. Mảng chứa toàn bộ dữ liệu các bài đăng gốc
const properties = ref([]);

// 3. Sử dụng computed để tự động lọc dữ liệu thành 2 mảng riêng biệt
const pendingProperties = computed(() => {
  return properties.value.filter(item => item.trangThai === 'Chờ phê duyệt');
});

const approvedProperties = computed(() => {
  return properties.value.filter(item => item.trangThai === 'Đang hiển thị');
});

// 4. Hàm giả lập lấy dữ liệu từ Database (Backend)
const fetchMyProperties = () => {
  // Dữ liệu mẫu: 1 bài đã duyệt, 1 bài chờ duyệt
  // Nhờ computed, Vue sẽ tự động ném 2 bài này vào 2 tab tương ứng
  properties.value = [];
};

// 5. Chạy hàm lấy dữ liệu ngay khi trang vừa được tải lên
onMounted(() => {
  fetchMyProperties();
});
</script>

<style scoped>
/* Màu sắc chủ đạo */
:root {
  --primary-color: #0ea5e9;
  --bg-color: #f8fafc;
  --text-dark: #1e293b;
  --border-color: #e2e8f0;
}

.user-dashboard-container {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  background-color: #f8fafc;
  min-height: 100vh;
}

/* --- HEADER --- */
.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: #ffffff;
  padding: 0 30px;
  height: 70px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.05);
  position: sticky;
  top: 0;
  z-index: 100;
}

.logo {
  font-size: 24px;
  font-weight: bold;
  color: #0ea5e9;
  display: flex;
  align-items: center;
  gap: 10px;
}

.main-nav {
  display: flex;
  gap: 20px;
}

.main-nav button {
  background: none;
  border: none;
  font-size: 16px;
  font-weight: 500;
  color: #64748b;
  cursor: pointer;
  padding: 10px 15px;
  position: relative;
  transition: all 0.3s ease;
}

.main-nav button:hover, .main-nav button.active {
  color: #0ea5e9;
}

.main-nav button.active::after {
  content: '';
  position: absolute;
  bottom: -15px;
  left: 0;
  width: 100%;
  height: 3px;
  background-color: #0ea5e9;
  border-radius: 3px 3px 0 0;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 20px;
}

.btn-post-new {
  background-color: #0ea5e9;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.3s;
}

.btn-post-new:hover {
  background-color: #0284c7;
}

.user-profile {
  display: flex;
  align-items: center;
  gap: 12px;
}

.avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
}

/* --- MAIN CONTENT --- */
.content-area {
  padding: 40px;
  max-width: 1200px;
  margin: 0 auto;
}

.section-title {
  color: #1e293b;
  font-size: 22px;
  margin-bottom: 24px;
  font-weight: 600;
}

/* THỐNG KÊ */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
}

.stat-card {
  background: white;
  padding: 24px;
  border-radius: 12px;
  box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);
  border: 1px solid #e2e8f0;
}

.stat-card h3 {
  font-size: 16px;
  color: #64748b;
  margin-bottom: 10px;
}

.stat-number {
  font-size: 32px;
  font-weight: bold;
}
.text-blue { color: #0ea5e9; }
.text-orange { color: #f59e0b; }
.text-green { color: #10b981; }

/* BẢNG DỮ LIỆU */
.table-container {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);
  border: 1px solid #e2e8f0;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
}

.data-table th, .data-table td {
  padding: 16px 24px;
  text-align: left;
  border-bottom: 1px solid #e2e8f0;
}

.data-table th {
  background-color: #f8fafc;
  font-weight: 600;
  color: #475569;
}

.sub-text {
  font-size: 13px;
  color: #94a3b8;
}

/* Trạng thái (Badge) */
.status-badge {
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 500;
}

.status-badge.success {
  background-color: #d1fae5;
  color: #059669;
}

.status-badge.warning {
  background-color: #fef3c7;
  color: #d97706;
}

/* Nút Thao tác */
.btn-action {
  background: none;
  border: 1px solid #cbd5e1;
  padding: 6px 12px;
  border-radius: 6px;
  cursor: pointer;
  margin-right: 8px;
  font-weight: 500;
  transition: all 0.2s;
}

.btn-action.edit:hover {
  border-color: #0ea5e9;
  color: #0ea5e9;
}

.btn-action.delete:hover {
  border-color: #ef4444;
  color: #ef4444;
}

/* Animation chuyển tab */
.fade-in {
  animation: fadeIn 0.3s ease-in-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>