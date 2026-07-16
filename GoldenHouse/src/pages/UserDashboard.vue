<template>
  <div class="user-dashboard-container" :class="{ 'sidebar-collapsed': isSidebarCollapsed }">
    
    <!-- LEFT SIDEBAR HEADER -->
    <header class="dashboard-header" :class="{ 'collapsed': isSidebarCollapsed }">
      
      <!-- Top Branding & Toggle Button -->
      <div class="sidebar-top">
        <div class="logo">
          <i class="fa-solid fa-house-chimney icon-logo"></i>
          <span v-if="!isSidebarCollapsed">GoldenHouse</span>
        </div>
        <button class="btn-toggle-sidebar" @click="toggleSidebar" :title="isSidebarCollapsed ? 'Mở rộng' : 'Thu gọn'">
          <i class="fa-solid" :class="isSidebarCollapsed ? 'fa-chevron-right' : 'fa-chevron-left'"></i>
        </button>
      </div>
      
      <!-- Navigation Links for NORMAL USER -->
      <nav class="main-nav">
        <button 
          :class="{ active: currentTab === 'overview' }" 
          @click="currentTab = 'overview'"
          :title="isSidebarCollapsed ? 'Tổng quan của tôi' : ''"
        >
          <i class="fa-solid fa-chart-line nav-icon"></i>
          <span v-if="!isSidebarCollapsed">Tổng quan của tôi</span>
        </button>
        <button 
          :class="{ active: currentTab === 'pending' }" 
          @click="currentTab = 'pending'"
          :title="isSidebarCollapsed ? 'Chờ phê duyệt' : ''"
        >
          <i class="fa-solid fa-hourglass-half nav-icon"></i>
          <span v-if="!isSidebarCollapsed">Chờ phê duyệt ({{ pendingProperties.length }})</span>
        </button>
        <button 
          :class="{ active: currentTab === 'manage' }" 
          @click="currentTab = 'manage'"
          :title="isSidebarCollapsed ? 'Danh sách tin đăng' : ''"
        >
          <i class="fa-solid fa-list-check nav-icon"></i>
          <span v-if="!isSidebarCollapsed">Tin đang hiển thị ({{ approvedProperties.length }})</span>
        </button>
        <button 
          :class="{ active: currentTab === 'history' }" 
          @click="currentTab = 'history'"
          :title="isSidebarCollapsed ? 'Lịch sử tin đăng' : ''"
        >
          <i class="fa-solid fa-clock-rotate-left nav-icon"></i>
          <span v-if="!isSidebarCollapsed">Lịch sử tin đăng ({{ historyProperties.length }})</span>
        </button>
        <button 
          :class="{ active: currentTab === 'notifications' }" 
          @click="currentTab = 'notifications'"
          :title="isSidebarCollapsed ? 'Thông báo' : ''"
          class="btn-nav-notif"
        >
          <i class="fa-solid fa-bell nav-icon"></i>
          <span v-if="!isSidebarCollapsed">Thông báo</span>
          <span v-if="unreadCount > 0" class="badge-unread" :class="{ 'badge-dot-only': isSidebarCollapsed }">
            {{ isSidebarCollapsed ? '' : unreadCount }}
          </span>
        </button>
      </nav>

      <!-- Bottom Profile Area -->
      <div class="sidebar-bottom">
        <!-- Đăng tin mới button for normal users -->
        <button v-if="!isSidebarCollapsed" @click="goToPostProperty" class="btn-post-new">
          + Đăng tin mới
        </button>
        <button v-else @click="goToPostProperty" class="btn-post-new-icon" title="Đăng tin mới">
          <i class="fa-solid fa-plus"></i>
        </button>

        <div class="user-profile" :class="{ 'collapsed-profile': isSidebarCollapsed }">
          <img :src="`https://ui-avatars.com/api/?name=${loggedInUser?.name || 'User'}&background=f59e0b&color=fff`" alt="Avatar" class="avatar">
          <div class="user-info" v-if="!isSidebarCollapsed">
            <span class="user-name">{{ loggedInUser?.name }}</span>
            <span class="user-role">Người bán</span>
          </div>
        </div>
        <button @click="handleLogout" class="btn-logout" :title="isSidebarCollapsed ? 'Đăng xuất' : ''">
          <i class="fa-solid fa-right-from-bracket logout-icon"></i>
          <span v-if="!isSidebarCollapsed">Đăng xuất</span>
        </button>
      </div>
    </header>

    <!-- MAIN CONTENT AREA -->
    <main class="content-area">
      
      <!-- Top Action Area (Floating Exit Button) -->
      <div class="content-top-actions">
        <button @click="goToHome" class="btn-exit-dashboard" title="Quay lại Trang chủ">
          <i class="fa-solid fa-arrow-right-from-bracket"></i>
          <span>Thoát về trang chủ</span>
        </button>
      </div>

      <!-- [USER] OVERVIEW TAB -->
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
            <p class="stat-number text-green">
              {{ approvedProperties.reduce((sum, item) => sum + (item.luotXem || 0), 0) }}
            </p>
          </div>
        </div>
      </section>

      <!-- [USER] PENDING POSTS TAB -->
      <section v-if="currentTab === 'pending'" class="tab-content fade-in">
        <h2 class="section-title">Bài đăng đang chờ Admin phê duyệt</h2>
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
                  <button @click="deletePost(item._id)" class="btn-action delete">Hủy đăng</button>
                </td>
              </tr>

              <tr v-if="pendingProperties.length === 0">
                <td colspan="5" style="text-align: center; padding: 40px; color: #64748b;">
                  Hiện không có bài đăng nào đang chờ phê duyệt.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- [USER] ACTIVE PROPERTIES TAB -->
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
                  <router-link :to="'/property/' + item._id" class="property-link">
                    <strong>{{ item.tieuDe }}</strong>
                  </router-link><br>
                  <span class="sub-text">Cập nhật: {{ item.ngayCapNhat }}</span>
                </td>
                <td>{{ item.giaBan }}</td>
                <td>
                  <span class="status-badge success">
                    {{ item.trangThai }}
                  </span>
                </td>
                <td>{{ item.luotXem }} <i class="fa-solid fa-eye"></i></td>
                <td>
                  <button @click="markAsSold(item._id)" class="btn-action sold">Đã bán</button>
                  <button @click="deletePost(item._id)" class="btn-action delete">Gỡ tin</button>
                </td>
              </tr>

              <tr v-if="approvedProperties.length === 0">
                <td colspan="6" style="text-align: center; padding: 40px; color: #64748b;">
                  Bạn chưa có bài đăng nào đang hiển thị. Hãy tạo bài viết mới nhé!
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- [USER] HISTORY TAB -->
      <section v-if="currentTab === 'history'" class="tab-content fade-in">
        <h2 class="section-title">Lịch sử tin đăng (Đã bán / Đã xóa)</h2>
        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Mã tin</th>
                <th>Tiêu đề / Thông tin</th>
                <th>Giá bán</th>
                <th>Trạng thái</th>
                <th>Ngày cập nhật</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in historyProperties" :key="item._id">
                <td>{{ item.maTin }}</td>
                <td>
                  <router-link :to="'/property/' + item._id" class="property-link">
                    <strong>{{ item.tieuDe }}</strong>
                  </router-link>
                </td>
                <td>{{ item.giaBan }}</td>
                <td>
                  <span class="status-badge" :class="item.trangThai === 'Đã bán' ? 'success' : 'danger'">
                    {{ item.trangThai }}
                  </span>
                </td>
                <td>{{ item.ngayCapNhat }}</td>
                <td>
                  <button @click="restorePost(item._id)" class="btn-action restore">Khôi phục</button>
                </td>
              </tr>

              <tr v-if="historyProperties.length === 0">
                <td colspan="6" style="text-align: center; padding: 40px; color: #64748b;">
                  Không có lịch sử tin đăng nào.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- [USER] NOTIFICATIONS TAB -->
      <section v-if="currentTab === 'notifications'" class="tab-content fade-in">
        <div class="notifications-header">
          <h2 class="section-title">Thông báo của bạn</h2>
          <button v-if="unreadCount > 0" @click="markAllNotificationsAsRead" class="btn-mark-all">
            Đánh dấu tất cả đã đọc
          </button>
        </div>

        <div class="notifications-list">
          <div 
            v-for="notif in notificationsList" 
            :key="notif._id" 
            class="notification-card" 
            :class="{ 'unread': !notif.isRead }"
          >
            <div class="notif-body">
              <h4 class="notif-title">
                {{ notif.title }}
                <span v-if="!notif.isRead" class="unread-badge">Mới</span>
              </h4>
              <p class="notif-message">{{ notif.message }}</p>
              <span class="notif-time">{{ formatTime(notif.created_at) }}</span>
            </div>
            <div class="notif-actions">
              <button v-if="!notif.isRead" @click="markNotificationAsRead(notif._id)" class="btn-notif-action read" title="Đánh dấu đã đọc">
                <i class="fa-solid fa-check"></i>
              </button>
              <button @click="deleteNotification(notif._id)" class="btn-notif-action delete" title="Xóa thông báo">
                <i class="fa-solid fa-trash-can"></i>
              </button>
            </div>
          </div>

          <div v-if="notificationsList.length === 0" class="no-notifications">
            <i class="fa-regular fa-bell-slash no-notif-icon"></i>
            <p>Hộp thư thông báo của bạn trống.</p>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';

const router = useRouter();

// 1. Sidebar Collapsed State
const isSidebarCollapsed = ref(false);
const toggleSidebar = () => {
  isSidebarCollapsed.value = !isSidebarCollapsed.value;
};

// 2. User info state
const storedUser = localStorage.getItem('user');
const loggedInUser = ref(storedUser ? JSON.parse(storedUser) : null);

// 3. Tab hiện tại
const currentTab = ref('overview');

// 4. Mảng chứa dữ liệu bài đăng, thông báo
const properties = ref([]);
const notificationsList = ref([]);

// Đếm số lượng thông báo chưa đọc
const unreadCount = computed(() => {
  return notificationsList.value.filter(n => !n.isRead).length;
});

// Lọc bài viết của người dùng hiện tại
const myProperties = computed(() => {
  return properties.value.filter(item => {
    return item.user_id && (
      item.user_id.username === loggedInUser.value?.username || 
      item.user_id.email === loggedInUser.value?.email ||
      item.user_id._id === loggedInUser.value?._id
    );
  });
});

// Lọc các bài đăng chờ phê duyệt
const pendingProperties = computed(() => {
  return myProperties.value
    .filter(item => item.status === 'Chờ phê duyệt')
    .map(item => ({
      _id: item._id,
      maTin: item._id ? item._id.substring(item._id.length - 6).toUpperCase() : '',
      tieuDe: item.title,
      ngayCapNhat: item.createdAt ? new Date(item.createdAt).toLocaleDateString('vi-VN') : '',
      giaBan: item.price ? item.price.toLocaleString('vi-VN') + ' VNĐ' : 'Liên hệ',
      trangThai: item.status
    }));
});

// Lọc các bài đăng đã được duyệt
const approvedProperties = computed(() => {
  return myProperties.value
    .filter(item => item.status === 'Đang Mở Bán' || item.status === 'Đang hiển thị')
    .map(item => ({
      _id: item._id,
      maTin: item._id ? item._id.substring(item._id.length - 6).toUpperCase() : '',
      tieuDe: item.title,
      ngayCapNhat: item.createdAt ? new Date(item.createdAt).toLocaleDateString('vi-VN') : '',
      giaBan: item.price ? item.price.toLocaleString('vi-VN') + ' VNĐ' : 'Liên hệ',
      trangThai: item.status === 'Đang Mở Bán' ? 'Đang hiển thị' : item.status,
      luotXem: item.views || 0
    }));
});

// Lọc các bài đăng trong lịch sử (Đã bán, Đã xóa)
const historyProperties = computed(() => {
  return myProperties.value
    .filter(item => item.status === 'Đã bán' || item.status === 'Đã xóa')
    .map(item => ({
      _id: item._id,
      maTin: item._id ? item._id.substring(item._id.length - 6).toUpperCase() : '',
      tieuDe: item.title,
      ngayCapNhat: item.createdAt ? new Date(item.createdAt).toLocaleDateString('vi-VN') : '',
      giaBan: item.price ? item.price.toLocaleString('vi-VN') + ' VNĐ' : 'Liên hệ',
      trangThai: item.status
    }));
});

// Lấy danh sách bài đăng
const fetchProperties = async () => {
  try {
    const response = await axios.get('http://localhost:5000/api/properties');
    properties.value = response.data;
  } catch (error) {
    console.error("Lỗi lấy danh sách bài đăng:", error);
  }
};

// Lấy danh sách thông báo
const fetchNotifications = async () => {
  if (!loggedInUser.value) return;
  try {
    const response = await axios.get(`http://localhost:5000/api/notifications`, {
      params: { user_id: loggedInUser.value._id }
    });
    if (response.data.success) {
      notificationsList.value = response.data.data;
    }
  } catch (error) {
    console.error("Lỗi lấy thông báo:", error);
  }
};

// Đánh dấu 1 thông báo đã đọc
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

// Đánh dấu tất cả thông báo là đã đọc
const markAllNotificationsAsRead = async () => {
  try {
    const response = await axios.put(`http://localhost:5000/api/notifications/read-all`, {
      user_id: loggedInUser.value._id
    });
    if (response.data.success) {
      fetchNotifications();
    }
  } catch (error) {
    console.error(error);
  }
};

// Xóa thông báo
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

// Xóa bài đăng
const deletePost = async (id) => {
  if (confirm("Bạn có chắc chắn muốn gỡ/hủy đăng bài viết này?")) {
    try {
      const response = await axios.delete(`http://localhost:5000/api/properties/${id}`);
      if (response.data.success) {
        alert("Đã gỡ bài đăng thành công!");
        fetchProperties();
      }
    } catch (error) {
      alert("Lỗi xóa bài đăng");
      console.error(error);
    }
  }
};

// Đánh dấu đã bán
const markAsSold = async (id) => {
  if (confirm("Bạn có chắc chắn muốn đánh dấu bài viết này là Đã bán?")) {
    try {
      const response = await axios.put(`http://localhost:5000/api/properties/${id}/status`, {
        status: 'Đã bán'
      });
      if (response.data.success) {
        alert("Đã đánh dấu đã bán thành công!");
        fetchProperties();
      }
    } catch (error) {
      alert("Lỗi cập nhật trạng thái");
      console.error(error);
    }
  }
};

// Khôi phục bài đăng từ lịch sử
const restorePost = async (id) => {
  if (confirm("Bạn có chắc chắn muốn khôi phục bài viết này về trạng thái hiển thị?")) {
    try {
      const response = await axios.put(`http://localhost:5000/api/properties/${id}/status`, {
        status: 'Đang Mở Bán'
      });
      if (response.data.success) {
        alert("Khôi phục bài đăng thành công!");
        fetchProperties();
      }
    } catch (error) {
      alert("Lỗi khôi phục bài đăng");
      console.error(error);
    }
  }
};

// Đi tới trang đăng tin
const goToPostProperty = () => {
  router.push('/post-property');
};

// Quay lại trang chủ
const goToHome = () => {
  router.push('/');
};

// Định dạng thời gian
const formatTime = (timeStr) => {
  if (!timeStr) return '';
  return new Date(timeStr).toLocaleString('vi-VN');
};

// Chạy khi khởi tạo
onMounted(() => {
  if (!loggedInUser.value || loggedInUser.value.role === 'admin') {
    alert("Bạn cần đăng nhập bằng tài khoản người dùng thường để truy cập!");
    router.push('/login');
    return;
  }

  fetchNotifications();
  fetchProperties();
});
</script>

<style scoped>
/* Main Layout structure */
.user-dashboard-container {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  background-color: #f8fafc;
  min-height: 100vh;
  display: flex;
}

/* --- SIDEBAR HEADER --- */
.dashboard-header {
  width: 260px;
  background-color: #ffffff;
  border-right: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 24px 16px;
  height: 100vh;
  position: sticky;
  top: 0;
  z-index: 100;
  transition: width 0.3s ease, padding 0.3s ease;
  box-shadow: 2px 0 10px rgba(0,0,0,0.02);
  box-sizing: border-box;
}

.dashboard-header.collapsed {
  width: 80px;
  padding: 24px 10px;
  align-items: center;
}

.sidebar-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 30px;
  width: 100%;
}
.dashboard-header.collapsed .sidebar-top {
  flex-direction: column;
  gap: 15px;
}

.logo {
  font-size: 18px;
  font-weight: 800;
  color: #ef4444;
  display: flex;
  align-items: center;
  gap: 10px;
  white-space: nowrap;
}

.icon-logo {
  font-size: 24px;
}

.btn-toggle-sidebar {
  background: #f1f5f9;
  border: none;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #64748b;
  transition: all 0.2s;
  flex-shrink: 0;
}
.btn-toggle-sidebar:hover {
  background: #ef4444;
  color: white;
}

/* Navigation Links */
.main-nav {
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex-grow: 1;
  width: 100%;
}

.main-nav button {
  background: none;
  border: none;
  font-size: 15px;
  font-weight: 600;
  color: #64748b;
  cursor: pointer;
  padding: 12px 16px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 12px;
  transition: all 0.2s ease;
  text-align: left;
  width: 100%;
  position: relative;
}

.dashboard-header.collapsed .main-nav button {
  justify-content: center;
  padding: 12px 0;
}

.nav-icon {
  font-size: 18px;
}

.main-nav button:hover, .main-nav button.active {
  color: #ef4444;
  background-color: #fef2f2;
}

.badge-unread {
  background-color: #ef4444;
  color: white;
  font-size: 11px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 20px;
  margin-left: auto;
}

.badge-dot-only {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  padding: 0;
  margin: 0;
  position: absolute;
  top: 10px;
  right: 25px;
}

/* Profile and Logout Area at Bottom */
.sidebar-bottom {
  border-top: 1px solid #e2e8f0;
  padding-top: 20px;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.btn-post-new {
  background-color: #ef4444;
  color: white;
  border: none;
  padding: 10px 16px;
  border-radius: 8px;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.2s;
  width: 100%;
}
.btn-post-new:hover {
  background-color: #dc2626;
}

.btn-post-new-icon {
  background-color: #ef4444;
  color: white;
  border: none;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 18px;
  transition: background-color 0.2s;
}
.btn-post-new-icon:hover {
  background-color: #dc2626;
}

.user-profile {
  display: flex;
  align-items: center;
  gap: 12px;
}
.user-profile.collapsed-profile {
  justify-content: center;
}

.avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
}

.user-info {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.user-name {
  font-size: 14px;
  font-weight: bold;
  color: #1e293b;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}

.user-role {
  font-size: 11px;
  color: #94a3b8;
}

.btn-logout {
  background-color: #f1f5f9;
  color: #64748b;
  border: 1px solid #cbd5e1;
  padding: 10px 16px;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 10px;
  justify-content: center;
  transition: all 0.2s;
  width: 100%;
}
.btn-logout:hover {
  background-color: #ef4444;
  color: white;
  border-color: #ef4444;
}

.logout-icon {
  font-size: 16px;
}

/* --- MAIN CONTENT AREA --- */
.content-area {
  flex-grow: 1;
  padding: 40px;
  transition: padding 0.3s ease;
  overflow-y: auto;
}

.section-title {
  color: #1e293b;
  font-size: 22px;
  margin-bottom: 24px;
  font-weight: 600;
}

/* TOP ACTIONS (EXIT BUTTON) */
.content-top-actions {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 24px;
}

.btn-exit-dashboard {
  background-color: #ffffff;
  color: #64748b;
  border: 1px solid #cbd5e1;
  padding: 10px 18px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s ease;
  font-size: 14px;
}
.btn-exit-dashboard:hover {
  background-color: #ef4444;
  color: #ffffff;
  border-color: #ef4444;
}

/* THỐNG KÊ (USER) */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
  margin-bottom: 30px;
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

.status-badge {
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 500;
  display: inline-block;
}

.status-badge.success {
  background-color: #d1fae5;
  color: #059669;
}

.status-badge.warning {
  background-color: #fef3c7;
  color: #d97706;
}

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
.btn-action.delete:hover {
  border-color: #ef4444;
  color: #ef4444;
  background-color: #fef2f2;
}

.btn-action.sold:hover {
  border-color: #10b981;
  color: #10b981;
  background-color: #ecfdf5;
}

.btn-action.restore:hover {
  border-color: #3b82f6;
  color: #3b82f6;
  background-color: #eff6ff;
}

.status-badge.danger {
  background-color: #fee2e2;
  color: #ef4444;
}

/* --- THÔNG BÁO --- */
.notifications-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.btn-mark-all {
  background: none;
  border: 1px solid #cbd5e1;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
  color: #475569;
  transition: all 0.2s;
}
.btn-mark-all:hover {
  border-color: #ef4444;
  color: #ef4444;
  background: #fef2f2;
}

.notifications-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.notification-card {
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 16px 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 2px 4px rgba(0,0,0,0.02);
  transition: all 0.2s;
}

.notification-card.unread {
  border-left: 4px solid #ef4444;
  background-color: #fafbfd;
}

.notif-body {
  flex: 1;
}

.notif-title {
  margin: 0 0 6px 0;
  font-size: 15px;
  color: #1e293b;
  display: flex;
  align-items: center;
  gap: 8px;
}

.unread-badge {
  background-color: #ef4444;
  color: white;
  font-size: 9px;
  padding: 1px 5px;
  border-radius: 10px;
  font-weight: 700;
}

.notif-message {
  margin: 0 0 8px 0;
  color: #475569;
  font-size: 14px;
}

.notif-time {
  font-size: 12px;
  color: #94a3b8;
}

.notif-actions {
  display: flex;
  gap: 8px;
  margin-left: 20px;
}

.btn-notif-action {
  background: #f1f5f9;
  border: none;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #64748b;
  transition: all 0.2s;
}

.btn-notif-action.read:hover {
  background-color: #d1fae5;
  color: #059669;
}

.btn-notif-action.delete:hover {
  background-color: #fee2e2;
  color: #dc2626;
}

.no-notifications {
  text-align: center;
  padding: 60px 20px;
  color: #64748b;
}

.no-notif-icon {
  font-size: 48px;
  color: #cbd5e1;
  margin-bottom: 15px;
}

.property-link {
  color: #1e293b;
  text-decoration: none;
  cursor: pointer;
  transition: color 0.2s;
}

.property-link:hover {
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
