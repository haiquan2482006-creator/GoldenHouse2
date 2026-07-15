import { createApp } from 'vue'
import App from './App.vue'
import router from './router' // Kiểm tra xem đường dẫn này đúng chưa
import'./assets/css/themify-icons.css'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'
import 'bootstrap-icons/font/bootstrap-icons.css'



const app = createApp(App)
app.use(router) // Phải có dòng này thì router mới chạy
app.mount('#app')