import { createRouter, createWebHistory } from 'vue-router';
import HomeView from '../pages/HomeView.vue';

const routes = [
  { path: '/', component: HomeView },
  { path: '/login', component: () => import('../pages/Login.vue') }, // Trang đăng nhập sau này
  { path: '/register', component: () => import('../pages/register.vue') }, // Trang đăng ký sau này
  { path: '/post-property', component: () => import('../pages/PostProperty.vue'), meta: { requiresAuth: true } },
  { path: '/UserDashboard', component: () => import('../pages/UserDashboard.vue'), meta: { requiresAuth: true } },
  { path: '/AdminDashboard', component: () => import('../pages/AdminDashboard.vue'), meta: { requiresAuth: true } },
  { path: '/property/:id', component: () => import('../pages/PropertyDetail.vue') },
  { path: '/for-rent', component: () => import('../pages/Forrent.vue') },
  { path: '/profilesetup', component: () => import('../pages/Profilesetup.vue') },
  { path: '/changepassword', component: () => import('../pages/Changepassword.vue') }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

router.beforeEach((to, from, next) => {
  // Lấy thông tin user từ localStorage
  const loggedInUserStr = localStorage.getItem('user');

  if (loggedInUserStr) {
    try {
      const user = JSON.parse(loggedInUserStr);
      // Nếu là admin, bắt buộc phải truy cập trang AdminDashboard (trừ trang đăng nhập /login)
      if (user && user.role === 'admin' && to.path !== '/AdminDashboard' && to.path !== '/login') {
        next('/AdminDashboard');
        return;
      }
      // Nếu là user thường, không được phép truy cập trang AdminDashboard
      if (user && user.role !== 'admin' && to.path === '/AdminDashboard') {
        next('/UserDashboard');
        return;
      }
    } catch (e) {
      console.error("Lỗi parse user:", e);
    }
  }

  // Nếu trang sắp tới (to) yêu cầu đăng nhập VÀ chưa có thông tin user
  if (to.meta.requiresAuth && !loggedInUserStr) {
    alert("Bạn cần đăng nhập để truy cập trang này!");
    next('/login'); // Bắt quay xe về trang đăng nhập
  } else {
    next(); // Hợp lệ thì cho đi tiếp
  }
});

export default router;