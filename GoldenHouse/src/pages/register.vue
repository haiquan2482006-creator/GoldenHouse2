<script setup>
import { ref } from 'vue';
import axios from 'axios';
import { useRouter } from 'vue-router';
import 'vue3-toastify/dist/index.css';
import { toast } from 'vue3-toastify';
import Swal from 'sweetalert2';

const router = useRouter();

// Biến lưu dữ liệu người dùng nhập
const email = ref('');
const Phonenumber = ref('');
const username = ref('');
const name = ref('');
const password = ref('');
const confirmPassword = ref('');

// Trạng thái ẩn/hiện mật khẩu
const isShowPass = ref(false);
const isShowConfirmPass = ref(false);
//lưu lỗi định dạng gmail
const emailError = ref('');

// hàm kiểm tra gmail
const validateEmail = () => {
  if (!email.value) {
    emailError.value = 'Vui lòng nhập Gmail.';
    return false;
  }

  // 1. Kiểm tra khoảng trắng
  if (email.value.includes(' ')) {
    emailError.value = 'Gmail không được chứa khoảng trắng.';
    return false;
  }

  // 2. Kiểm tra dấu câu (dấu phẩy, chấm phẩy, hai chấm, cảm thán, chấm hỏi, ngoặc, v.v.)
  const punctuationRegex = /[,;:!?/\\~^<>="'`#%()\[\]{}]/;
  if (punctuationRegex.test(email.value)) {
    emailError.value = 'Gmail không được chứa dấu câu (ví dụ: , ; : ! ?).';
    return false;
  }

  // 3. Kiểm tra ký tự không hợp lệ khác
  const allowedCharsRegex = /^[a-zA-Z0-9._%+-@]+$/;
  if (!allowedCharsRegex.test(email.value)) {
    emailError.value = 'Gmail chứa ký tự không hợp lệ.';
    return false;
  }

  // 4. Kiểm tra định dạng chuẩn đuôi @gmail.com theo Regex
  const gmailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;
  if (!gmailRegex.test(email.value)) {
    emailError.value = 'Vui lòng nhập đúng định dạng đuôi @gmail.com (ví dụ: example@gmail.com).';
    return false;
  }

  emailError.value = '';
  return true;
};

function filternumer(event) {
  const input = event.target;

  input.value = input.value
    .replace(/[^0-9]/g, '')
    .slice(0, 10);
  Phonenumber.value = input.value;
}

const handleRegister = async () => {
    // kiểm tra gmail
    if (!validateEmail()) {
      return;
    }

    // 1. Kiểm tra xác nhận mật khẩu có khớp không
    if (password.value !== confirmPassword.value) {
        toast.info("Mật khẩu xác nhận không trùng khớp!");
        return; // Dừng lại, không gửi lên server
    }

    // 2. Nếu khớp thì gửi lên Backend
    try {
        const response = await axios.post('http://localhost:5000/api/register', {
            email: email.value,
            username: username.value,
            name: name.value,
            password: password.value,
            phonenumber: Phonenumber.value
        });

        if (response.data.success) {
            Swal.fire({
            icon: 'success', // Dấu tick xanh
            title: 'Thành công!',
            text: "Đăng Ký thành công đang chuyển hướng đến trang đăng nhập",
            timer: 2000, // Tự động đóng sau 2 giây (2000ms)
            timerProgressBar: true, // Hiện thanh đếm ngược thời gian
            showConfirmButton: false // Ẩn luôn nút OK để tự nó chuyển trang cho mượt
            });
            router.push('/login'); // Đá người dùng về trang đăng nhập
        }
    } catch (error) {
        toast.info(error.response?.data?.message || "Đăng ký thất bại");
    }
};
</script>

<template>
  <section>
    <div class="mail_register">
      <h2 class="heading">Đăng ký tài khoản</h2>
      <form @submit.prevent="handleRegister">
        
        <div class="input_group">
          <p><b>Gmail</b></p>
          <div class="input_wrapper">
            <input 
              class="from_input" 
              :class="{ 'input-error': emailError }" 
              type="text" 
              placeholder="Nhập Gmail (vd: example@gmail.com)" 
              v-model="email" 
              @input="validateEmail" 
              required
            >
            <i class="fa-solid fa-envelope"></i>
          </div>
          <div class="error-container">
            <span v-if="emailError" class="error-msg">{{ emailError }}</span>
          </div>
        </div>

        <div class="input_group">
          <p><b>Số Điện Thoại</b></p>
          <div class="input_wrapper">
            <input class="from_input" type="text" placeholder="Nhập số điện thoại" v-model="Phonenumber" required @input="filternumer">
            <i class="fa-solid fa-phone"></i>
          </div>
          <div class="error-container"></div>
        </div>

        <div class="input_group">
          <p><b>Tên đăng nhập</b></p>
          <div class="input_wrapper">
            <input class="from_input" type="text" placeholder="Tên đăng nhập" v-model="username" autocomplete="username" required>
            <i class="fa-solid fa-user"></i>
          </div>
          <div class="error-container"></div>
        </div>

        <div class="input_group">
          <p><b>Tên tài khoản</b></p>
          <div class="input_wrapper">
            <input class="from_input" type="text" placeholder="Tên tài khoản" v-model="name" autocomplete="name" required>
            <i class="fa-solid fa-user"></i>
          </div>
          <div class="error-container"></div>
        </div>

        <div class="input_group">
          <p><b>Mật khẩu</b></p>
          <div class="input_wrapper">
            <input class="from_input" :type="isShowPass ? 'text' : 'password'" placeholder="Mật khẩu" v-model="password" autocomplete="new-password" required>
            <i class="fa-solid cursor-pointer" :class="isShowPass ? 'fa-eye-slash' : 'fa-eye'" @click="isShowPass = !isShowPass"></i>
          </div>
          <div class="error-container"></div>
        </div>

        <div class="input_group">
          <p><b>Nhập lại mật khẩu</b></p>
          <div class="input_wrapper">
            <input class="from_input" :type="isShowConfirmPass ? 'text' : 'password'" placeholder="Nhập lại mật khẩu" v-model="confirmPassword" autocomplete="new-password" required>
            <i class="fa-solid cursor-pointer" :class="isShowConfirmPass ? 'fa-eye-slash' : 'fa-eye'" @click="isShowConfirmPass = !isShowConfirmPass"></i>
          </div>
          <div class="error-container"></div>
        </div>

        <button type="submit" class="btn-submit">Đăng ký</button>
        <router-link class="login-link" to="/login">Đã có tài khoản? Đăng nhập ngay</router-link>
      </form>
    </div>
  </section>
</template>

<style scoped>
section {
  background-image: url('../assets/img/background_login.png'); /* Sửa lại ảnh nền nếu cần */
  background-size: cover;
  background-position: center;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
}

.mail_register {
  width: 100%;
  max-width: 500px;
  margin: 100px auto;
  padding: 30px;
  border: 1px solid #000000;
  border-radius: 5px;
  background-color: rgba(255, 255, 255, 0.6);
  box-shadow: 0 0 20px gray;
}

.heading {
  text-align: center;
  text-transform: uppercase;
  margin-bottom: 20px;
}

.input_group {
  margin-bottom: 2px;
}

.input_group p {
  margin: 0 0 5px 0;
}

.input_wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.from_input {
  width: 100%;
  padding: 10px;
  padding-right: 35px; /* Chừa khoảng trống bên phải cho icon */
  border-radius: 5px;
  border: 1px solid #ccc;
  outline: none;
  box-sizing: border-box; 
  transition: border-color 0.2s ease;
}

.from_input.input-error {
  border-color: #d90429 !important;
}

/* Khung chứa thông báo lỗi chiếm không gian cố định, chống dịch chuyển layout (layout shift) */
.error-container {
  min-height: 22px;
  display: flex;
  align-items: center;
  margin-top: 3px;
}

.error-msg {
  color: #d90429;
  font-size: 12.5px;
  font-weight: bold;
  line-height: 1.2;
}

.fa-solid {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  color: #666;
}

.cursor-pointer {
  cursor: pointer;
}

.btn-submit {
  width: 100%;
  border-radius: 5px;
  padding: 10px 0;
  border: 0px solid;
  background: linear-gradient(45deg, #FFD700, #FF8C00);
  font-weight: bold;
  font-size: 16px;
  transition: 0.3s;
  cursor: pointer;
  margin-top: 10px;
}

.btn-submit:hover {
  background: linear-gradient(45deg, #FF8C00, #FFD700);
  transform: scale(1.02);
  box-shadow: 0 0 15px rgba(255, 165, 0, 0.7);
}

.login-link {
  display: block;
  text-align: center;
  margin-top: 15px;
  text-decoration: none;
  color: #FF1744;
  font-weight: bold;
}
</style>