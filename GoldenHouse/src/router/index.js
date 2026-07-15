import { createRouter, createWebHistory } from 'vue-router';
import HomeView from '../pages/HomeView.vue';

const routes = [
  { path: '/', component: HomeView },
  { path: '/login', component: () => import('../pages/Login.vue') }, // Trang đăng nhập sau này
  { path: '/register', component: () => import('../pages/Register.vue') }, // Trang đăng ký sau này
  { path: '/post-property', component: () => import('../pages/PostProperty.vue'), meta: { requiresAuth: true} },
  { path: '/AdminDashboard', component: () => import('../pages/AdminDashboard.vue'), meta: { requiresAuth: true} }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

router.beforeEach((to, from, next) => {
  // Lấy thông tin user từ localStorage
  const loggedInUser = localStorage.getItem('user');

  // Nếu trang sắp tới (to) yêu cầu đăng nhập VÀ chưa có thông tin user
  if (to.meta.requiresAuth && !loggedInUser) {
    alert("Bạn cần đăng nhập để truy cập trang này!");
    next('/login'); // Bắt quay xe về trang đăng nhập
  } else {
    next(); // Hợp lệ thì cho đi tiếp
  }
});

export default router;