import { toast } from 'vue3-toastify';

/**
 * Kiểm tra xem tài khoản người dùng có đang trong thời gian bị khóa tạm thời hay không
 */
export const isUserLocked = (user) => {
  if (!user || !user.isLocked || !user.lockUntil) return false;
  const lockUntilTime = new Date(user.lockUntil).getTime();
  return lockUntilTime > Date.now();
};

/**
 * Tính toán chuỗi đếm ngược thời gian còn lại (hh:mm:ss hoặc mm:ss)
 */
export const getRemainingLockTime = (lockUntil) => {
  if (!lockUntil) return '';
  const targetTime = new Date(lockUntil).getTime();
  const diffMs = targetTime - Date.now();
  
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

/**
 * Kiểm tra xem tài khoản có bị khóa không. NẾU BỊ KHÓA -> Bắn thông báo toast đếm ngược và trả về true (chặn thao tác).
 * NẾU HẾT HẠN KHÓA -> Tự động giải phóng trạng thái khóa trong localStorage và trả về false (cho phép thao tác bình thường).
 */
export const checkUserLockAndNotify = (user, actionName = 'thực hiện thao tác này') => {
  const storedUserStr = localStorage.getItem('user');
  let currentObj = user;

  if (storedUserStr) {
    try {
      const parsed = JSON.parse(storedUserStr);
      if (parsed) {
        currentObj = { ...currentObj, ...parsed };
      }
    } catch (e) {}
  }

  if (!currentObj || !currentObj.isLocked || !currentObj.lockUntil) {
    return false;
  }

  const targetTime = new Date(currentObj.lockUntil).getTime();
  const now = Date.now();

  // NẾU ĐÃ HẾT THỜI GIAN KHÓA -> Tự động giải phóng khóa
  if (targetTime <= now) {
    currentObj.isLocked = false;
    currentObj.lockUntil = null;
    currentObj.lockReason = '';
    if (storedUserStr) {
      try {
        const u = JSON.parse(storedUserStr);
        u.isLocked = false;
        u.lockUntil = null;
        u.lockReason = '';
        localStorage.setItem('user', JSON.stringify(u));
        window.dispatchEvent(new CustomEvent('user-updated'));
      } catch (e) {}
    }
    return false; // Cho phép hoạt động bình thường
  }

  // TÀI KHOẢN ĐANG BỊ KHÓA -> Tính thời gian đếm ngược còn lại
  const countdown = getRemainingLockTime(currentObj.lockUntil);
  const reasonText = currentObj.lockReason ? ` Lý do: ${currentObj.lockReason}.` : '';

  toast.error(
    `Tài khoản của bạn đang bị khóa tạm thời.${reasonText} Không thể ${actionName}. Thời gian mở khóa còn lại: [ ${countdown} ]. Vui lòng quay lại sau!`,
    {
      toastId: 'user-locked-toast',
      autoClose: 3500,
      position: 'top-right',
      theme: 'colored'
    }
  );

  return true; // Bị khóa -> Chặn hành động
};

/**
 * Lắng nghe toàn bộ sự kiện click trên trang web. NẾU TÀI KHOẢN ĐANG BỊ KHÓA TẠM THỜI -> Chặn bất kỳ cú click nào và bắn thông báo đếm ngược!
 * Khi đếm ngược kết thúc (hết thời gian khóa) -> Tự động giải phóng khóa và cho phép tất cả thao tác bình thường.
 */
let globalInterceptorInitialized = false;

export const initGlobalLockInterceptor = () => {
  if (globalInterceptorInitialized) return;
  globalInterceptorInitialized = true;

  window.addEventListener('click', (event) => {
    const storedUserStr = localStorage.getItem('user');
    if (!storedUserStr) return;

    try {
      const user = JSON.parse(storedUserStr);
      if (!user || !user._id || user.role === 'admin') return;

      if (user.isLocked && user.lockUntil) {
        const targetTime = new Date(user.lockUntil).getTime();
        const now = Date.now();
        const diffMs = targetTime - now;

        if (diffMs > 0) {
          // Ngoại lệ: Cho phép bấm nút Đăng xuất
          const isLogoutBtn = event.target.closest('.btn-logout') || 
                              event.target.closest('.logout-item') || 
                              event.target.closest('.logout-btn');
          if (isLogoutBtn) return;

          // CHẶN HOÀN TOÀN TƯƠNG TÁC
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();

          const countdownStr = getRemainingLockTime(user.lockUntil);
          const reasonStr = user.lockReason ? ` Lý do: ${user.lockReason}.` : '';

          toast.error(
            `Tài khoản của bạn đang bị khóa tạm thời.${reasonStr} Thời gian mở khóa còn lại: [ ${countdownStr} ]. Vui lòng chờ hết thời gian khóa để tiếp tục tương tác!`,
            {
              toastId: 'global-lock-interceptor-toast',
              autoClose: 3500,
              position: 'top-right',
              theme: 'colored'
            }
          );
        } else {
          // HẾT HẠN KHÓA -> Tự động giải phóng và cho phép thao tác
          user.isLocked = false;
          user.lockUntil = null;
          user.lockReason = '';
          localStorage.setItem('user', JSON.stringify(user));
          window.dispatchEvent(new CustomEvent('user-updated'));
        }
      }
    } catch (e) {}
  }, true); // Sử dụng capture: true để chặn sự kiện ngay ở giai đoạn bắt
};
