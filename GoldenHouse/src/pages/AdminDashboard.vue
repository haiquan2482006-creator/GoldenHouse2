<template>
  <div class="user-dashboard-container" :class="{ 'sidebar-collapsed': isSidebarCollapsed }">
    
    <!-- LEFT SIDEBAR HEADER -->
    <header class="dashboard-header" :class="{ 'collapsed': isSidebarCollapsed }">
      
      <!-- Top Branding & Toggle Button -->
      <div class="sidebar-top">
        <div class="logo">
          <i class="fa-solid fa-house-chimney icon-logo"></i>
          <span v-if="!isSidebarCollapsed">GoldenHouse - Admin</span>
        </div>
        <button class="btn-toggle-sidebar" @click="toggleSidebar" :title="isSidebarCollapsed ? 'Mở rộng' : 'Thu gọn'">
          <i class="fa-solid" :class="isSidebarCollapsed ? 'fa-chevron-right' : 'fa-chevron-left'"></i>
        </button>
      </div>
      
      <!-- Navigation Links for ADMIN -->
      <nav class="main-nav">
        <button 
          :class="{ active: currentTab === 'pending' }" 
          @click="currentTab = 'pending'"
          :title="isSidebarCollapsed ? 'Bài đăng chờ duyệt' : ''"
        >
          <i class="fa-solid fa-clipboard-question nav-icon"></i>
          <span v-if="!isSidebarCollapsed">Bài đăng chờ duyệt</span>
        </button>
        <button 
          :class="{ active: currentTab === 'users' }" 
          @click="currentTab = 'users'"
          :title="isSidebarCollapsed ? 'Quản lý người dùng' : ''"
        >
          <i class="fa-solid fa-user-gear nav-icon"></i>
          <span v-if="!isSidebarCollapsed">Quản lý người dùng</span>
        </button>
      </nav>

      <!-- Bottom Profile Area -->
      <div class="sidebar-bottom">
        <div class="user-profile" :class="{ 'collapsed-profile': isSidebarCollapsed }">
          <img :src="`https://ui-avatars.com/api/?name=${loggedInUser?.name || 'Admin'}&background=ef4444&color=fff`" alt="Avatar" class="avatar">
          <div class="user-info" v-if="!isSidebarCollapsed">
            <span class="user-name">{{ loggedInUser?.name }}</span>
            <span class="user-role">Administrator</span>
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
      
      <!-- [ADMIN] PENDING POSTS TAB -->
      <section v-if="currentTab === 'pending'" class="tab-content fade-in">
        <h2 class="section-title">Danh sách bài đăng mới đang chờ phê duyệt</h2>
        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Mã tin</th>
                <th>Tiêu đề / Thông tin</th>
                <th>Giá bán</th>
                <th>Người đăng</th>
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
                <td>{{ item.nguoiDang }}</td>
                <td>
                  <span class="status-badge warning">
                    {{ item.trangThai }}
                  </span>
                </td>
                <td>
                  <button @click="approvePost(item._id)" class="btn-action approve">Phê duyệt</button>
                  <button @click="triggerDeletePost(item._id)" class="btn-action delete">Xóa</button>
                </td>
              </tr>

              <tr v-if="pendingProperties.length === 0">
                <td colspan="6" style="text-align: center; padding: 40px; color: #64748b;">
                  Hiện không có bài đăng nào đang chờ phê duyệt.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- [ADMIN] QUẢN LÝ NGƯỜI DÙNG TAB -->
      <section v-if="currentTab === 'users'" class="tab-content fade-in">
        <h2 class="section-title">Hệ thống quản lý người dùng</h2>
        
        <!-- Bộ lọc tìm kiếm -->
        <div class="search-box">
          <input 
            type="text" 
            v-model="searchQuery" 
            placeholder="Tìm kiếm tài khoản theo Tên, Username, Email, Số điện thoại..." 
            @keyup.enter="searchUsers"
            class="search-input"
          />
          <button @click="searchUsers" class="btn-search">Tìm kiếm</button>
        </div>

        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Tài khoản</th>
                <th>Họ và tên</th>
                <th>Email</th>
                <th>Số điện thoại</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="user in usersList" :key="user._id">
                <td class="clickable-username" @click="openUserDetailModal(user)"><strong>{{ user.username }}</strong></td>
                <td>{{ user.full_name }}</td>
                <td>{{ user.email }}</td>
                <td>{{ user.phone_number || 'Chưa cập nhật' }}</td>
                <td>
                  <span v-if="isUserLocked(user)" class="status-badge danger" :title="'Khóa đến: ' + formatTime(user.lockUntil)">
                    <i class="fa-solid fa-clock" style="margin-right: 4px;"></i>
                    Đã khóa (Còn {{ getRemainingLockTime(user.lockUntil) }})
                  </span>
                  <span v-else class="status-badge success">
                    <i class="fa-solid fa-circle-check" style="margin-right: 4px;"></i>
                    Hoạt động
                  </span>
                </td>
                <td>
                  <button @click="openLockModal(user)" class="btn-action lock">Khóa tạm thời</button>
                  <button @click="deleteUser(user._id)" class="btn-action delete">Xóa</button>
                </td>
              </tr>

              <tr v-if="usersList.length === 0">
                <td colspan="6" style="text-align: center; padding: 40px; color: #64748b;">
                  Hãy nhập thông tin vào ô tìm kiếm để tìm tài khoản người dùng.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>

    <!-- MODAL KHÓA TÀI KHOẢN TẠM THỜI -->
    <div v-if="showLockModal" class="modal-overlay">
      <div class="modal-content fade-in">
        <h3 class="modal-title">Khóa tài khoản tạm thời</h3>
        <p class="modal-subtitle">Tài khoản: <strong>{{ selectedUserForLock?.username }}</strong></p>
        
        <div class="form-group">
          <label>Lý do khóa:</label>
          <textarea 
            v-model="lockReason" 
            placeholder="Nhập lý do khóa tài khoản..." 
            rows="3"
            class="form-control"
          ></textarea>
        </div>

        <div class="form-group">
          <label>Thời gian khóa (phút):</label>
          <input 
            type="number" 
            v-model="lockDuration" 
            min="1"
            class="form-control"
          />
        </div>

        <div class="modal-actions">
          <button @click="confirmLockUser" class="btn-modal-action confirm">Xác nhận khóa</button>
          <button @click="closeLockModal" class="btn-modal-action cancel">Hủy</button>
        </div>
      </div>
    </div>

    <!-- MODAL ĐIỀN LÝ DO XÓA BÀI ĐĂNG (Dành cho ADMIN) -->
    <div v-if="showDeleteReasonModal" class="modal-overlay top-modal-overlay">
      <div class="modal-content fade-in">
        <h3 class="modal-title">Xóa bài đăng bất động sản</h3>
        <p class="modal-subtitle">Vui lòng điền lý do xóa bài đăng này để thông báo đến người đăng tin.</p>
        
        <div class="form-group">
          <label>Lý do xóa:</label>
          <textarea 
            v-model="deleteReason" 
            placeholder="Ví dụ: Nội dung tin đăng không hợp lệ, hình ảnh vi phạm điều khoản..." 
            rows="4"
            class="form-control"
          ></textarea>
        </div>

        <div class="modal-actions">
          <button @click="confirmDeletePost" class="btn-modal-action confirm">Xác nhận xóa</button>
          <button @click="closeDeleteReasonModal" class="btn-modal-action cancel">Hủy</button>
        </div>
      </div>
    </div>
    <!-- MODAL CHI TIẾT TÀI KHOẢN (Dành cho ADMIN) -->
    <div v-if="showUserDetailModal" class="modal-overlay">
      <div class="modal-content detail-modal fade-in">
        <div class="modal-header">
          <h3 class="modal-title"><i class="fa-solid fa-user-tag"></i> Chi tiết tài khoản</h3>
          <button class="close-btn" @click="closeUserDetailModal"><i class="fa-solid fa-xmark"></i></button>
        </div>
        
        <div class="modal-body scrollable-body">
          <!-- Thông tin định danh -->
          <div class="info-section">
            <h4 class="info-title"><i class="fa-solid fa-id-card"></i> Thông tin định danh</h4>
            <div class="info-grid">
              <div class="info-item">
                <span class="info-label">Tên tài khoản:</span>
                <span class="info-value">{{ selectedUserDetail?.username }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">Họ và tên:</span>
                <span class="info-value">{{ selectedUserDetail?.full_name }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">Email:</span>
                <span class="info-value">{{ selectedUserDetail?.email }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">Số điện thoại:</span>
                <span class="info-value">{{ selectedUserDetail?.phone_number || 'Chưa cập nhật' }}</span>
              </div>
            </div>
          </div>

          <!-- Lịch sử hoạt động -->
          <div class="info-section">
            <h4 class="info-title"><i class="fa-solid fa-chart-line"></i> Lịch sử hoạt động</h4>
            <div class="info-grid">
              <div class="info-item">
                <span class="info-label">Ngày tạo tài khoản:</span>
                <span class="info-value">{{ formatDate(selectedUserDetail?.created_at) }}</span>
              </div>
            </div>
          </div>

          <!-- Lịch sử vi phạm -->
          <div class="info-section">
            <h4 class="info-title"><i class="fa-solid fa-triangle-exclamation"></i> Lịch sử vi phạm</h4>
            <div v-if="selectedUserDetail?.lockHistory && selectedUserDetail.lockHistory.length > 0" class="lock-history-list">
              <table class="nested-table">
                <thead>
                  <tr>
                    <th>Ngày khóa</th>
                    <th>Thời gian khóa</th>
                    <th>Lý do</th>
                    <th>Mở khóa lúc</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(log, idx) in selectedUserDetail.lockHistory" :key="idx">
                    <td>{{ formatTime(log.lockedAt) }}</td>
                    <td>{{ log.durationMinutes }} phút</td>
                    <td>{{ log.reason }}</td>
                    <td>{{ formatTime(log.unlockAt) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-else class="no-history">
              <span class="status-badge success">Tài khoản chưa từng bị khóa</span>
            </div>
          </div>

          <!-- Danh sách bài đăng -->
          <div class="info-section">
            <h4 class="info-title"><i class="fa-solid fa-clipboard-list"></i> Danh sách bài đăng ({{ userProperties.length }})</h4>
            <div v-if="userProperties.length > 0" class="user-properties-list">
              <table class="nested-table">
                <thead>
                  <tr>
                    <th>Mã tin</th>
                    <th>Tiêu đề</th>
                    <th>Giá</th>
                    <th>Diện tích</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="prop in userProperties" :key="prop._id">
                    <td>{{ prop._id.substring(prop._id.length - 6).toUpperCase() }}</td>
                    <td>{{ prop.title }}</td>
                    <td>{{ formatPrice(prop.price) }}</td>
                    <td>{{ prop.area }} m²</td>
                    <td>
                      <span class="status-badge" :class="{
                        'success': prop.status === 'Đang Mở Bán',
                        'warning': prop.status === 'Chờ phê duyệt',
                        'danger': prop.status === 'Đã xóa' || prop.status === 'Tạm ngưng'
                      }">
                        {{ prop.status }}
                      </span>
                    </td>
                    <td>
                      <button 
                        v-if="prop.status !== 'Đã xóa'" 
                        @click="triggerDeletePost(prop._id)" 
                        class="btn-action delete"
                        title="Xóa bài đăng này"
                      >
                        <i class="fa-solid fa-trash-can" style="margin-right: 4px;"></i> Xóa bài đăng
                      </button>
                      <button 
                        v-else 
                        @click="restorePost(prop._id)" 
                        class="btn-action approve"
                        title="Khôi phục bài đăng này về Đang Mở Bán"
                      >
                        <i class="fa-solid fa-rotate-left" style="margin-right: 4px;"></i> Khôi phục
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-else class="no-history">
              Chưa có bài đăng nào.
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';

const router = useRouter();

// Biến thời gian thực để kích hoạt đếm ngược tự động theo từng giây
const nowTimestamp = ref(Date.now());
let countdownTimer = null;

// 1. Sidebar Collapsed State
const isSidebarCollapsed = ref(false);
const toggleSidebar = () => {
  isSidebarCollapsed.value = !isSidebarCollapsed.value;
};

// 2. User info and Role state
const storedUser = localStorage.getItem('user');
const loggedInUser = ref(storedUser ? JSON.parse(storedUser) : null);

// 3. Quản lý trạng thái tab hiện tại
const currentTab = ref('pending');

// 4. Mảng chứa dữ liệu bài đăng và người dùng
const properties = ref([]);
const usersList = ref([]);
const searchQuery = ref('');

// 5. Trạng thái các Modal
const showLockModal = ref(false);
const selectedUserForLock = ref(null);
const lockReason = ref('');
const lockDuration = ref(60);

const showDeleteReasonModal = ref(false);
const selectedPostForDelete = ref(null);
const deleteReason = ref('');

// Lọc các bài đăng chờ phê duyệt (tất cả bài viết)
const pendingProperties = computed(() => {
  return properties.value
    .filter(item => item.status === 'Chờ phê duyệt')
    .map(item => ({
      _id: item._id,
      maTin: item._id ? item._id.substring(item._id.length - 6).toUpperCase() : '',
      tieuDe: item.title,
      ngayCapNhat: item.createdAt ? new Date(item.createdAt).toLocaleDateString('vi-VN') : '',
      giaBan: item.price ? item.price.toLocaleString('vi-VN') + ' VNĐ' : 'Liên hệ',
      trangThai: item.status,
      nguoiDang: item.user_id ? (item.user_id.full_name || item.user_id.username || 'N/A') : 'N/A'
    }));
});

// Lấy danh sách bài đăng từ Backend
const fetchProperties = async () => {
  try {
    const response = await axios.get('http://localhost:5000/api/properties');
    properties.value = response.data;
  } catch (error) {
    console.error("Lỗi lấy danh sách bài đăng:", error);
  }
};

// Phê duyệt bài đăng
const approvePost = async (id) => {
  if (confirm("Bạn có chắc chắn muốn phê duyệt bài đăng này?")) {
    try {
      const response = await axios.put(`http://localhost:5000/api/properties/${id}/approve`);
      if (response.data.success) {
        alert("Đã phê duyệt bài đăng thành công!");
        fetchProperties();
        window.dispatchEvent(new CustomEvent('property-updated'));
      }
    } catch (error) {
      alert("Lỗi phê duyệt bài đăng");
      console.error(error);
    }
  }
};

// Kích hoạt tiến trình xóa bài viết
const triggerDeletePost = (id) => {
  selectedPostForDelete.value = id;
  deleteReason.value = '';
  showDeleteReasonModal.value = true;
};

// Admin xác nhận lý do và thực hiện xóa bài
const confirmDeletePost = () => {
  if (!deleteReason.value.trim()) {
    alert("Vui lòng điền lý do xóa bài đăng!");
    return;
  }
  executeDeletePost(selectedPostForDelete.value, deleteReason.value);
};

// Gọi API xóa bài viết
const executeDeletePost = async (id, reason) => {
  try {
    const response = await axios.delete(`http://localhost:5000/api/properties/${id}`, {
      data: { reason: reason }
    });
    if (response.data.success) {
      alert("Đã xóa bài đăng thành công!");
      showDeleteReasonModal.value = false;
      selectedPostForDelete.value = null;
      fetchProperties();
    }
  } catch (error) {
    alert("Lỗi xóa bài đăng");
    console.error(error);
  }
};

// Gọi API khôi phục bài đăng đã bị xóa về trạng thái Đang Mở Bán
const restorePost = async (id) => {
  if (confirm("Bạn có chắc chắn muốn khôi phục bài đăng này về trạng thái 'Đang Mở Bán'?")) {
    try {
      const response = await axios.put(`http://localhost:5000/api/properties/${id}/status`, {
        status: 'Đang Mở Bán'
      });
      if (response.data.success) {
        alert("Đã khôi phục bài đăng thành công!");
        fetchProperties();
      }
    } catch (error) {
      alert("Lỗi khôi phục bài đăng");
      console.error(error);
    }
  }
};

const closeDeleteReasonModal = () => {
  showDeleteReasonModal.value = false;
  selectedPostForDelete.value = null;
};

// Tìm kiếm người dùng
const searchUsers = async () => {
  try {
    const response = await axios.get(`http://localhost:5000/api/users/search`, {
      params: { q: searchQuery.value }
    });
    if (response.data.success) {
      usersList.value = response.data.data;
    }
  } catch (error) {
    console.error("Lỗi tìm kiếm người dùng:", error);
    alert("Không thể tìm kiếm người dùng");
  }
};

// Kiểm tra user có đang bị khóa hay không dựa trên mốc thời gian thực hiện tại
const isUserLocked = (user) => {
  if (!user || !user.isLocked || !user.lockUntil) return false;
  return new Date(user.lockUntil).getTime() > nowTimestamp.value;
};

// Tính toán thời gian đếm ngược còn lại của tài khoản bị khóa
const getRemainingLockTime = (lockUntil) => {
  if (!lockUntil) return '';
  const targetTime = new Date(lockUntil).getTime();
  const diffMs = targetTime - nowTimestamp.value;
  
  if (diffMs <= 0) return '00:00';
  
  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  
  const pad = (num) => String(num).padStart(2, '0');
  
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
};

// Định dạng thời gian
const formatTime = (timeStr) => {
  if (!timeStr) return '';
  return new Date(timeStr).toLocaleString('vi-VN');
};

// Mở modal khóa tài khoản
const openLockModal = (user) => {
  selectedUserForLock.value = user;
  lockReason.value = '';
  lockDuration.value = 60;
  showLockModal.value = true;
};

// Đóng modal khóa tài khoản
const closeLockModal = () => {
  showLockModal.value = false;
  selectedUserForLock.value = null;
};

// Xác nhận khóa tài khoản
const confirmLockUser = async () => {
  if (!lockReason.value.trim()) {
    alert("Vui lòng nhập lý do khóa!");
    return;
  }
  if (lockDuration.value <= 0) {
    alert("Thời gian khóa phải lớn hơn 0 phút!");
    return;
  }
  try {
    const response = await axios.put(`http://localhost:5000/api/users/${selectedUserForLock.value._id}/lock`, {
      reason: lockReason.value,
      durationMinutes: lockDuration.value
    });
    if (response.data.success) {
      alert(response.data.message);
      closeLockModal();
      searchUsers();
    }
  } catch (error) {
    alert("Lỗi khóa tài khoản");
    console.error(error);
  }
};

// Xóa người dùng
const deleteUser = async (id) => {
  if (confirm("Bạn có chắc chắn muốn xóa tài khoản này? Hành động này không thể hoàn tác!")) {
    try {
      const response = await axios.delete(`http://localhost:5000/api/users/${id}`);
      if (response.data.success) {
        alert("Đã xóa tài khoản người dùng thành công!");
        searchUsers();
      }
    } catch (error) {
      alert("Lỗi xóa tài khoản");
      console.error(error);
    }
  }
};

// State for User Detail Modal
const showUserDetailModal = ref(false);
const selectedUserDetail = ref(null);

const openUserDetailModal = (user) => {
  selectedUserDetail.value = user;
  showUserDetailModal.value = true;
};

const closeUserDetailModal = () => {
  showUserDetailModal.value = false;
  selectedUserDetail.value = null;
};

// Computed property to get properties posted by the selected user
const userProperties = computed(() => {
  if (!selectedUserDetail.value) return [];
  return properties.value.filter(prop => {
    if (typeof prop.user_id === 'object' && prop.user_id !== null) {
      return prop.user_id._id === selectedUserDetail.value._id;
    }
    return prop.user_id === selectedUserDetail.value._id;
  });
});

const formatDate = (timeStr) => {
  if (!timeStr) return '';
  return new Date(timeStr).toLocaleDateString('vi-VN');
};

const formatPrice = (val) => {
  if (!val || isNaN(val)) return 'Liên hệ';
  return val.toLocaleString('vi-VN') + ' VNĐ';
};

// Đăng xuất
const handleLogout = () => {
  localStorage.removeItem('user');
  router.push('/login');
};

// Chạy khi khởi tạo
onMounted(() => {
  if (!loggedInUser.value || loggedInUser.value.role !== 'admin') {
    alert("Bạn cần quyền quản trị viên để truy cập trang này!");
    router.push('/login');
    return;
  }
  fetchProperties();

  // Kích hoạt bộ đếm ngược chạy mỗi giây
  countdownTimer = setInterval(() => {
    nowTimestamp.value = Date.now();
  }, 1000);
});

onUnmounted(() => {
  if (countdownTimer) clearInterval(countdownTimer);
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

/* Profile and Logout Area at Bottom */
.sidebar-bottom {
  border-top: 1px solid #e2e8f0;
  padding-top: 20px;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 15px;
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

/* THANH TÌM KIẾM */
.search-box {
  display: flex;
  gap: 10px;
  margin-bottom: 24px;
}

.search-input {
  flex: 1;
  padding: 10px 16px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 15px;
  outline: none;
  transition: border-color 0.2s;
}

.search-input:focus {
  border-color: #ef4444;
}

.btn-search {
  background-color: #ef4444;
  color: white;
  border: none;
  padding: 10px 24px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn-search:hover {
  background-color: #dc2626;
}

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

.status-badge.danger {
  background-color: #fee2e2;
  color: #dc2626;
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

.btn-action.approve:hover {
  border-color: #059669;
  color: #059669;
  background-color: #f0fdf4;
}

.btn-action.lock:hover {
  border-color: #d97706;
  color: #d97706;
  background-color: #fffbeb;
}

.btn-action.delete:hover {
  border-color: #ef4444;
  color: #ef4444;
  background-color: #fef2f2;
}

/* MODAL OVERLAY */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-overlay.top-modal-overlay {
  z-index: 2000;
}

.modal-content {
  background: white;
  padding: 30px;
  border-radius: 12px;
  width: 100%;
  max-width: 450px;
  box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1);
}

.modal-title {
  margin-top: 0;
  font-size: 20px;
  color: #1e293b;
}

.modal-subtitle {
  font-size: 14px;
  color: #64748b;
  margin-bottom: 20px;
}

.form-group {
  margin-bottom: 16px;
}

.form-group label {
  display: block;
  font-weight: 500;
  margin-bottom: 6px;
  color: #475569;
}

.form-control {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font-size: 14px;
  box-sizing: border-box;
}

.form-control:focus {
  outline: none;
  border-color: #ef4444;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 24px;
}

.btn-modal-action {
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
  border: none;
}

.btn-modal-action.confirm {
  background-color: #ef4444;
  color: white;
}

.btn-modal-action.confirm:hover {
  background-color: #dc2626;
}

.btn-modal-action.cancel {
  background-color: #e2e8f0;
  color: #475569;
}

.btn-modal-action.cancel:hover {
  background-color: #cbd5e1;
}

/* Animation chuyển tab */
.fade-in {
  animation: fadeIn 0.3s ease-in-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

/* CUSTOM STYLES FOR USER DETAIL MODAL */
.modal-content.detail-modal {
  max-width: 800px;
  width: 90%;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
}

.modal-header {
  padding: 20px 24px;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-header h3 {
  margin: 0;
  font-size: 20px;
  color: #0f172a;
}

.close-btn {
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  color: #64748b;
  transition: color 0.2s;
}

.close-btn:hover {
  color: #0f172a;
}

.scrollable-body {
  padding: 24px;
  overflow-y: auto;
  flex: 1;
}

.info-section {
  margin-bottom: 28px;
}

.info-title {
  font-size: 16px;
  color: #1e293b;
  margin-top: 0;
  margin-bottom: 12px;
  border-bottom: 2px solid #f1f5f9;
  padding-bottom: 6px;
  font-weight: 600;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
}

.info-item {
  display: flex;
  flex-direction: column;
}

.info-label {
  font-size: 12px;
  color: #64748b;
  text-transform: uppercase;
  margin-bottom: 4px;
}

.info-value {
  font-size: 15px;
  color: #0f172a;
  font-weight: 500;
}

.nested-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 8px;
}

.nested-table th, .nested-table td {
  padding: 10px 12px;
  text-align: left;
  border-bottom: 1px solid #e2e8f0;
  font-size: 14px;
}

.nested-table th {
  background-color: #f8fafc;
  color: #475569;
  font-weight: 600;
}

.nested-table tr:hover {
  background-color: #f1f5f9;
}

.clickable-username {
  color: #2563eb;
  cursor: pointer;
  transition: color 0.2s;
}

.clickable-username:hover {
  color: #1d4ed8;
  text-decoration: underline;
}

.no-history {
  color: #64748b;
  font-size: 14px;
  padding: 8px 0;
}
</style>