import { createApp } from 'vue'
import App from './App.vue'
import router from './router' // Kiểm tra xem đường dẫn này đúng chưa
import'./assets/css/themify-icons.css'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'
import 'bootstrap-icons/font/bootstrap-icons.css'



// Lờ đi các lỗi unhandled promise từ tiện ích mở rộng của trình duyệt (ví dụ: onboarding.js của Cốc Cốc)
window.addEventListener('unhandledrejection', (event) => {
  if (event.reason && (String(event.reason).includes('getImageNode') || (event.reason.stack && event.reason.stack.includes('onboarding.js')))) {
    event.preventDefault();
  }
});

const app = createApp(App)
app.use(router) // Phải có dòng này thì router mới chạy
app.mount('#app')