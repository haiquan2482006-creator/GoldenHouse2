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
          <img :src="computedAvatarUrl" alt="Avatar" class="avatar">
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

      <!-- Banner Cảnh báo khóa tài khoản đếm ngược thời gian thực -->
      <div v-if="isUserLocked(loggedInUser)" class="user-lock-banner fade-in">
        <i class="fa-solid fa-triangle-exclamation lock-banner-icon"></i>
        <div class="lock-banner-info">
          <h4>Tài khoản của bạn hiện đang bị khóa tạm thời!</h4>
          <p v-if="loggedInUser?.lockReason">Lý do khóa: <strong>{{ loggedInUser.lockReason }}</strong></p>
          <p class="lock-countdown-text">
            <i class="fa-solid fa-clock"></i> Thời gian mở khóa còn lại: <strong>{{ getRemainingLockTime(loggedInUser.lockUntil) }}</strong>
          </p>
        </div>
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
                  <button v-if="item.trangThai !== 'Chờ phê duyệt' && item.status !== 'Chờ phê duyệt'" @click="openEditModal(item._id)" class="btn-action edit">Cập nhật</button>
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
        <h2 class="section-title">Lịch sử tin đăng (Đã bán)</h2>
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
                  <button v-if="item.trangThai !== 'Chờ phê duyệt' && item.status !== 'Chờ phê duyệt'" @click="openEditModal(item._id)" class="btn-action edit">Cập nhật</button>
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
            v-for="notif in filteredNotifications" 
            :key="notif._id" 
            class="notification-card" 
            :class="{ 'unread': !notif.isRead }"
          >
            <div class="notif-body" @click="handleNotificationClick(notif)" style="cursor: pointer;">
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

          <div v-if="filteredNotifications.length === 0" class="no-notifications">
            <i class="fa-solid fa-bell-slash"></i>
            <p>Bạn không có thông báo nào.</p>
          </div>
        </div>
      </section>
    </main>

    <!-- ================= BẢNG CẬP NHẬT BÀI ĐĂNG (MODAL) ================= -->
    <div v-if="showEditModal" class="modal-backdrop" @click.self="closeEditModal">
      <div class="modal-card">
        <div class="modal-header">
          <h3><i class="fa-solid fa-pen-to-square"></i> Cập nhật bài đăng bất động sản</h3>
          <button class="btn-close-modal" @click="closeEditModal">&times;</button>
        </div>

        <div class="modal-body">
          <form @submit.prevent="handleUpdateProperty" class="edit-property-form">
            
            <!-- Phần 1: Giá tiền & Tiêu đề -->
            <div class="form-section">
              <h4 class="section-subheading"><i class="fa-solid fa-tag"></i> Cập nhật giá tiền & Tiêu đề</h4>
              
              <div class="form-row">
                <div class="form-group flex-1">
                  <label>Giá tiền (VNĐ) <span class="required">*</span></label>
                  <input type="number" v-model.number="editForm.price" required class="modal-input" placeholder="Ví dụ: 2500000000" />
                  <span v-if="formattedPriceText" class="price-denomination-hint">
                    <i class="fa-solid fa-money-bill-wave"></i> {{ formattedPriceText }}
                  </span>
                </div>
                <div class="form-group flex-2">
                  <label>Tiêu đề bài đăng <span class="required">*</span></label>
                  <input type="text" v-model="editForm.title" required class="modal-input" placeholder="Nhập tiêu đề bài viết..." />
                </div>
              </div>
            </div>

            <!-- Phần 2: Thông tin mô tả -->
            <div class="form-section">
              <h4 class="section-subheading"><i class="fa-solid fa-align-left"></i> Thông tin mô tả</h4>
              <div class="form-group">
                <label>Mô tả chi tiết bài đăng</label>
                <textarea v-model="editForm.description" rows="5" class="modal-textarea" placeholder="Nhập chi tiết về bất động sản, vị trí, đặc điểm, thông tin liên hệ..."></textarea>
              </div>
            </div>

            <!-- Phần 3: Hình ảnh bất động sản (Quản lý nhiều ảnh) -->
            <div class="form-section image-section">
              <h4 class="section-subheading">
                <i class="fa-solid fa-images"></i> Hình ảnh bất động sản
                <span class="image-count-badge">Tổng {{ existingImages.length + selectedImages.length }} ảnh</span>
              </h4>
              
              <!-- Danh sách ảnh hiện có -->
              <div v-if="existingImages.length > 0" class="image-group">
                <label class="sub-label">Ảnh hiện có trên bài viết (Bấm vào nút rác để gỡ):</label>
                <div class="image-grid">
                  <div v-for="img in existingImages" :key="img._id" class="img-card-wrapper">
                    <img :src="`http://localhost:5000/${img.image_url}`" alt="Property image" class="img-preview" />
                    <button type="button" class="btn-delete-img" @click="removeExistingImage(img._id)" title="Xóa ảnh này">
                      <i class="fa-solid fa-trash-can"></i>
                    </button>
                    <span v-if="img.is_thumbnail" class="thumb-badge">Ảnh bìa</span>
                  </div>
                </div>
              </div>

              <!-- Tải thêm nhiều ảnh mới -->
              <div class="upload-zone-wrapper">
                <label class="sub-label">Tải bổ sung thêm nhiều ảnh mới:</label>
                <label class="custom-dropzone">
                  <input type="file" multiple accept="image/*" @change="handleSelectNewImages" class="hidden-file-input" />
                  <div class="dropzone-content">
                    <div class="upload-icon-circle">
                      <i class="fa-solid fa-cloud-arrow-up"></i>
                    </div>
                    <div class="dropzone-text">
                      <span class="main-drop-text">Nhấp vào đây để chọn nhiều ảnh từ máy tính / điện thoại</span>
                      <span class="sub-drop-text">Hỗ trợ chọn cùng lúc nhiều ảnh JPG, PNG, WEBP</span>
                    </div>
                  </div>
                </label>
                
                <!-- Danh sách xem trước ảnh mới vừa chọn -->
                <div v-if="previewImageUrls.length > 0" class="image-group new-images-group">
                  <label class="sub-label">Ảnh mới chọn chờ tải lên ({{ previewImageUrls.length }} ảnh):</label>
                  <div class="image-grid">
                    <div v-for="(url, idx) in previewImageUrls" :key="idx" class="img-card-wrapper new-img-wrapper">
                      <img :src="url" alt="New upload preview" class="img-preview" />
                      <button type="button" class="btn-delete-img" @click="removeNewImage(idx)" title="Gỡ ảnh này">
                        <i class="fa-solid fa-xmark"></i>
                      </button>
                      <span class="new-badge">Mới</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Modal Footer Actions -->
            <div class="modal-footer">
              <button type="button" class="btn-cancel-modal" @click="closeEditModal">Hủy bỏ</button>
              <button type="submit" class="btn-save-modal" :disabled="isUpdating">
                <i class="fa-solid fa-floppy-disk"></i> {{ isUpdating ? 'Đang lưu...' : 'Lưu thay đổi' }}
              </button>
            </div>

          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';
import { isUserLocked, getRemainingLockTime, checkUserLockAndNotify } from '../utils/userLock';

const router = useRouter();

const nowTimestamp = ref(Date.now());
let userDashboardTimer = null;

// 1. Sidebar Collapsed State
const isSidebarCollapsed = ref(false);
const toggleSidebar = () => {
  isSidebarCollapsed.value = !isSidebarCollapsed.value;
};

// 2. User info state
const storedUser = localStorage.getItem('user');
const loggedInUser = ref(storedUser ? JSON.parse(storedUser) : null);

const computedAvatarUrl = computed(() => {
  if (!loggedInUser.value) return '';
  if (!loggedInUser.value.avatarUrl) {
    const displayName = loggedInUser.value.name || loggedInUser.value.username || 'User';
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=1a73e8&color=fff&size=128`;
  }
  if (loggedInUser.value.avatarUrl.startsWith('http') || loggedInUser.value.avatarUrl.startsWith('data:') || loggedInUser.value.avatarUrl.startsWith('blob:')) {
    return loggedInUser.value.avatarUrl;
  }
  return `http://localhost:5000/${loggedInUser.value.avatarUrl}`;
});

// 3. Tab hiện tại
const currentTab = ref('overview');

// 4. Mảng chứa dữ liệu bài đăng, thông báo
const properties = ref([]);
const notificationsList = ref([]);

// Lọc thông báo: CHỈ hiển thị thông báo phê duyệt/cập nhật NẾU đó là bài đăng thuộc sở hữu của chính tài khoản đăng nhập
const filteredNotifications = computed(() => {
  if (!loggedInUser.value || !loggedInUser.value._id) return [];

  const currentUserIdStr = String(loggedInUser.value._id);

  return notificationsList.value.filter(notif => {
    if (!notif) return false;

    // Lấy thông tin ID người tạo bài đăng (nếu có property_id)
    let propOwnerId = '';
    if (notif.property_id) {
      if (typeof notif.property_id === 'object' && notif.property_id !== null) {
        propOwnerId = String(notif.property_id.user_id?._id || notif.property_id.user_id || '');
      }
    }

    const titleText = (notif.title || '').toLowerCase();
    const messageText = (notif.message || '').toLowerCase();

    // 1. Kiểm tra nếu thông báo có nội dung liên quan đến Phê duyệt / Mở bán / Cập nhật dự án
    const isApprovalOrUpdateNotif = titleText.includes('phê duyệt') || 
                                    messageText.includes('phê duyệt') || 
                                    messageText.includes('mở bán') || 
                                    titleText.includes('dự án yêu thích');

    if (isApprovalOrUpdateNotif) {
      // Nếu có thông tin chủ bài đăng mà KHÔNG KHỚP với tài khoản hiện tại -> ẨN LẬP TỨC!
      if (propOwnerId && propOwnerId !== currentUserIdStr) {
        return false;
      }
      
      // Nếu user_id trực tiếp trên thông báo không trùng với loggedInUser._id -> Ẩn
      const notifUserId = String(notif.user_id?._id || notif.user_id || '');
      if (notifUserId && notifUserId !== currentUserIdStr) {
        return false;
      }
    }

    return true;
  });
});

// Đếm số lượng thông báo chưa đọc
const unreadCount = computed(() => {
  return filteredNotifications.value.filter(n => !n.isRead).length;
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

// Lọc các bài đăng trong lịch sử (Chỉ hiển thị bài đăng Đã bán, không hiển thị bài đăng bị xóa)
const historyProperties = computed(() => {
  return myProperties.value
    .filter(item => item.status === 'Đã bán')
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

// Chuyển hướng tới trang chi tiết dự án khi nhấn vào thông báo (nếu bài viết chưa bị xóa)
const handleNotificationClick = async (notif) => {
  if (!notif) return;

  if (!notif.isRead) {
    await markNotificationAsRead(notif._id);
  }

  // Kiểm tra nếu đây là thông báo bài đăng đã bị xóa bởi Admin -> Chỉ đánh dấu đã đọc, không chuyển hướng trang
  const titleText = (notif.title || '').toLowerCase();
  const messageText = (notif.message || '').toLowerCase();
  const isDeletedNotif = titleText.includes('bị xóa') || 
                         messageText.includes('bị xóa') || 
                         (notif.property_id && typeof notif.property_id === 'object' && notif.property_id.status === 'Đã xóa');

  if (isDeletedNotif) {
    return;
  }

  let targetPropertyId = '';
  if (notif.property_id) {
    if (typeof notif.property_id === 'object' && notif.property_id !== null) {
      targetPropertyId = String(notif.property_id._id || notif.property_id.id || '');
    } else {
      targetPropertyId = String(notif.property_id);
    }
  }

  if (targetPropertyId && targetPropertyId !== '[object Object]') {
    router.push(`/property/${targetPropertyId}`);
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
  if (checkUserLockAndNotify(loggedInUser.value, 'gỡ hoặc hủy bài đăng này')) return;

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
  if (checkUserLockAndNotify(loggedInUser.value, 'đánh dấu đã bán bài đăng này')) return;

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
  if (checkUserLockAndNotify(loggedInUser.value, 'khôi phục bài đăng này')) return;

  if (confirm("Bạn có chắc chắn muốn khôi phục bài viết này về trạng thái hiển thị?")) {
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

// Đi tới trang đăng tin
const goToPostProperty = () => {
  router.push('/post-property');
};

// Quay lại trang chủ
const goToHome = () => {
  router.push('/');
};

// ================= BẢNG CẬP NHẬT BÀI ĐĂNG (MODAL LOGIC) =================
const showEditModal = ref(false);
const isUpdating = ref(false);
const selectedImages = ref([]);
const previewImageUrls = ref([]);
const existingImages = ref([]);
const deletedImageIds = ref([]);

const editForm = ref({
  _id: '',
  price: 0,
  title: '',
  description: ''
});

// Định dạng đọc mệnh giá tiền (VD: 2.500.000.000 VNĐ - 2 Tỷ 500 Triệu)
const formattedPriceText = computed(() => {
  const val = Number(editForm.value.price);
  if (!val || isNaN(val) || val <= 0) return '';
  
  const standardFormat = val.toLocaleString('vi-VN') + ' VNĐ';

  let wordFormat = '';
  if (val >= 1_000_000_000) {
    const ty = Math.floor(val / 1_000_000_000);
    const trieu = Math.floor((val % 1_000_000_000) / 1_000_000);
    if (trieu > 0) {
      wordFormat = `${ty} Tỷ ${trieu} Triệu`;
    } else {
      wordFormat = `${ty} Tỷ`;
    }
  } else if (val >= 1_000_000) {
    const trieu = Math.floor(val / 1_000_000);
    const nghin = Math.floor((val % 1_000_000) / 1_000);
    if (nghin > 0) {
      wordFormat = `${trieu} Triệu ${nghin} Nghìn`;
    } else {
      wordFormat = `${trieu} Triệu`;
    }
  } else if (val >= 1_000) {
    const nghin = Math.floor(val / 1_000);
    wordFormat = `${nghin} Nghìn`;
  }

  return wordFormat ? `${standardFormat} (${wordFormat})` : standardFormat;
});

// Mở modal cập nhật
const openEditModal = (targetId) => {
  const targetProperty = properties.value.find(p => p._id === targetId);
  if (!targetProperty) return;

  editForm.value = {
    _id: targetProperty._id,
    price: targetProperty.price || 0,
    title: targetProperty.title || '',
    description: targetProperty.description || ''
  };

  existingImages.value = [...(targetProperty.propertyImages || [])];
  deletedImageIds.value = [];
  selectedImages.value = [];
  previewImageUrls.value = [];
  showEditModal.value = true;
};

// Đóng modal cập nhật
const closeEditModal = () => {
  showEditModal.value = false;
  selectedImages.value = [];
  previewImageUrls.value = [];
  deletedImageIds.value = [];
};

// Gỡ 1 ảnh cũ trên bài viết
const removeExistingImage = (imgId) => {
  deletedImageIds.value.push(imgId);
  existingImages.value = existingImages.value.filter(img => img._id !== imgId);
};

// Chọn bổ sung thêm các file ảnh mới (cho phép bấm chọn nhiều lần)
const handleSelectNewImages = (event) => {
  const files = Array.from(event.target.files);
  if (files.length > 0) {
    const combinedFiles = [...selectedImages.value, ...files];
    selectedImages.value = combinedFiles;
    previewImageUrls.value = combinedFiles.map(file => URL.createObjectURL(file));
  }
};

// Gỡ 1 ảnh mới vừa chọn khỏi danh sách chờ upload
const removeNewImage = (index) => {
  selectedImages.value.splice(index, 1);
  previewImageUrls.value.splice(index, 1);
};

// Gửi dữ liệu cập nhật (Cập nhật Giá tiền, Tiêu đề, Mô tả và Quản lý nhiều Ảnh)
const handleUpdateProperty = async () => {
  if (!editForm.value._id) return;
  if (!editForm.value.price || editForm.value.price <= 0) {
    alert("Vui lòng nhập giá bán hợp lệ");
    return;
  }
  if (!editForm.value.title.trim()) {
    alert("Vui lòng nhập tiêu đề bài đăng");
    return;
  }

  try {
    isUpdating.value = true;
    const formData = new FormData();
    formData.append('price', editForm.value.price);
    formData.append('title', editForm.value.title);
    formData.append('description', editForm.value.description);

    // Gửi danh sách ID các ảnh cũ cần xóa khỏi CSDL
    if (deletedImageIds.value.length > 0) {
      formData.append('deletedImageIds', JSON.stringify(deletedImageIds.value));
    }

    // Gửi các ảnh mới cần upload thêm
    if (selectedImages.value.length > 0) {
      selectedImages.value.forEach(file => {
        formData.append('images', file);
      });
    }

    const response = await axios.put(`http://localhost:5000/api/properties/${editForm.value._id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });

    if (response.data.success) {
      alert("Cập nhật bài đăng thành công!");
      window.dispatchEvent(new CustomEvent('property-updated'));
      closeEditModal();
      fetchProperties();
    }
  } catch (error) {
    console.error("Lỗi cập nhật bài đăng:", error);
    alert(error.response?.data?.message || "Lỗi hệ thống khi cập nhật bài đăng");
  } finally {
    isUpdating.value = false;
  }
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

/* ================= MODAL BẢNG CẬP NHẬT BÀI ĐĂNG ================= */
.btn-action.edit {
  background-color: #3b82f6;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  margin-right: 6px;
  transition: background-color 0.2s;
}

.btn-action.edit:hover {
  background-color: #2563eb;
}

.modal-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background-color: rgba(15, 23, 42, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;
  padding: 20px;
  box-sizing: border-box;
}

.modal-card {
  background: #ffffff;
  width: 100%;
  max-width: 850px;
  max-height: 90vh;
  border-radius: 16px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  animation: modalFadeIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes modalFadeIn {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}

.modal-header {
  padding: 20px 24px;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #f8fafc;
}

.modal-header h3 {
  font-size: 18px;
  font-weight: 700;
  color: #1e293b;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.modal-header h3 i {
  color: #ef4444;
}

.btn-close-modal {
  background: none;
  border: none;
  font-size: 24px;
  color: #64748b;
  cursor: pointer;
  line-height: 1;
  transition: color 0.2s;
}

.btn-close-modal:hover {
  color: #ef4444;
}

.modal-body {
  padding: 24px;
  overflow-y: auto;
  flex: 1;
}

.form-section {
  margin-bottom: 24px;
  background: #f8fafc;
  padding: 18px;
  border-radius: 14px;
  border: 1px solid #edf2f7;
}

.section-subheading {
  font-size: 15px;
  font-weight: 700;
  color: #1e293b;
  margin: 0 0 16px 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.section-subheading i {
  color: #2563eb;
}

.form-row {
  display: flex;
  gap: 16px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.form-group {
  flex: 1;
  min-width: 180px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.flex-2 { flex: 2; }
.flex-1 { flex: 1; }

.form-group label {
  font-size: 13px;
  font-weight: 600;
  color: #475569;
}

.required {
  color: #ef4444;
}

.modal-input, .modal-textarea {
  width: 100%;
  padding: 11px 14px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 14px;
  outline: none;
  transition: all 0.2s;
  background: #ffffff;
  box-sizing: border-box;
}

.modal-input:focus, .modal-textarea:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.price-denomination-hint {
  font-size: 13px;
  font-weight: 600;
  color: #059669;
  background-color: #ecfdf5;
  border: 1px solid #a7f3d0;
  padding: 5px 10px;
  border-radius: 8px;
  margin-top: 4px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  animation: fadeIn 0.2s ease-in-out;
}

.sub-label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: #475569;
  margin-bottom: 8px;
}

/* GALLERY & MULTI-IMAGE STYLING */
.image-count-badge {
  margin-left: auto;
  font-size: 12px;
  background-color: #e0f2fe;
  color: #0284c7;
  padding: 4px 12px;
  border-radius: 14px;
  font-weight: 600;
}

.image-group {
  margin-bottom: 18px;
}

.new-images-group {
  margin-top: 16px;
}

.image-grid {
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
}

.img-card-wrapper {
  position: relative;
  width: 105px;
  height: 80px;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid #cbd5e1;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.06);
  transition: transform 0.2s, box-shadow 0.2s;
}

.img-card-wrapper:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
}

.img-card-wrapper .img-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.btn-delete-img {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background-color: rgba(239, 68, 68, 0.88);
  color: white;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  cursor: pointer;
  opacity: 0;
  transition: all 0.2s;
}

.img-card-wrapper:hover .btn-delete-img {
  opacity: 1;
}

.btn-delete-img:hover {
  background-color: #dc2626;
  transform: scale(1.1);
}

.thumb-badge {
  position: absolute;
  bottom: 4px;
  left: 4px;
  background-color: rgba(16, 185, 129, 0.9);
  color: white;
  font-size: 10px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 4px;
}

.new-badge {
  position: absolute;
  bottom: 4px;
  left: 4px;
  background-color: rgba(59, 130, 246, 0.9);
  color: white;
  font-size: 10px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 4px;
}

.new-img-wrapper {
  border: 2px solid #3b82f6;
}

/* CUSTOM DROPZONE UI */
.custom-dropzone {
  display: block;
  border: 2px dashed #cbd5e1;
  border-radius: 12px;
  padding: 20px;
  background-color: #ffffff;
  cursor: pointer;
  transition: all 0.2s;
}

.custom-dropzone:hover {
  border-color: #2563eb;
  background-color: #f0f7ff;
}

.hidden-file-input {
  display: none;
}

.dropzone-content {
  display: flex;
  align-items: center;
  gap: 16px;
  justify-content: center;
}

.upload-icon-circle {
  width: 46px;
  height: 46px;
  border-radius: 50%;
  background-color: #eff6ff;
  color: #2563eb;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
}

.dropzone-text {
  display: flex;
  flex-direction: column;
}

.main-drop-text {
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
}

.sub-drop-text {
  font-size: 12px;
  color: #64748b;
  margin-top: 2px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 18px;
  border-top: 1px solid #e2e8f0;
}

.btn-cancel-modal {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  color: #475569;
  padding: 11px 22px;
  border-radius: 10px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-cancel-modal:hover {
  background: #f1f5f9;
}

.btn-save-modal {
  background: linear-gradient(135deg, #ef4444, #dc2626);
  color: #ffffff;
  border: none;
  padding: 11px 24px;
  border-radius: 10px;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.25);
  transition: all 0.2s;
}

.btn-save-modal:hover {
  background: linear-gradient(135deg, #dc2626, #b91c1c);
  box-shadow: 0 6px 16px rgba(239, 68, 68, 0.35);
  transform: translateY(-1px);
}
</style>
