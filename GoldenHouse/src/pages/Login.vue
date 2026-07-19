<script setup>
  import { ref } from 'vue';
  import axios from 'axios';
  import { useRouter } from 'vue-router';
  import Swal from 'sweetalert2';

  // biến lưu giá trị nhập vào 
  const router = useRouter();
  const username = ref('');
  const password = ref('');

  //  trạng thái ẩn hiện 
  const isShowpass = ref(false);

   function filterUsername(event) {
      const input = event.target;

      input.value = input.value
        .normalize('NFD') 
        .replace(/[\u0300-\u036f]/g, '')      // xóa các dấu (dấu sắc, huyền, hỏi...)
        .replace(/[^a-zA-Z0-9]/g, '')         // xóa các ký tự đặc biệt
        .replace(/\s+/g, '');                 // xóa khoảng trắng

      username.value = input.value;
    }

    function filterpassword(event) {
      const input = event.target;

      input.value = input.value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, '');   

      password.value = input.value;
    }

  const handleLogin = async () => {
    try {
        const response = await axios.post('http://localhost:5000/api/login', {
            username: username.value,
            password: password.value
        });

        if (response.data.success) {
            Swal.fire({
            icon: 'success', // Dấu tick xanh
            title: 'Thành công!',
            text: 'Chào mừng ' + response.data.user.name + ' quay trở lại.',
            timer: 2000, // Tự động đóng sau 2 giây (2000ms)
            timerProgressBar: true, // Hiện thanh đếm ngược thời gian
            showConfirmButton: false // Ẩn luôn nút OK để tự nó chuyển trang cho mượt
            });
            // Lưu thông tin vào localStorage để giữ trạng thái đăng nhập
            localStorage.setItem('user', JSON.stringify(response.data.user));
            // Chuyển hướng theo vai trò
            if (response.data.user.role === 'admin') {
                router.push('/AdminDashboard');
            } else {
                router.push('/');
            }
        }
    } catch (error) {
         Swal.fire({
            icon: 'error',
            title: 'Lỗi!',
            text: error.response?.data?.message || "Đăng nhập thất bại",
            timer: 2000,
            timerProgressBar: true,
            showConfirmButton: false
        });
    }
};

</script>

<template>
  <section>
    <div class="main">
      <h1 class="heading">Đăng nhập </h1>
      <form @submit.prevent="handleLogin">
        <div class="input_group">
          <p><b>Tên Đăng Nhập</b></p>
          <div class="input_wrapper">
            <i class="fa-solid fa-user"></i>
            <input class="form_input" type="text" placeholder=" tên đăng nhập" v-model="username" @input="filterUsername">
          </div>
        </div>

        <div class="input_group">
          <p><b>Mật khẩu</b></p>
          <div class="input_wrapper">
            <input class="form_input" :type="isShowpass ? 'text' : 'password'" placeholder="Mật khẩu " v-model="password" @input="filterpassword">
              <div class="eye" @click="isShowpass = ! isShowpass">
                <i class="fa-solid" :class="isShowpass ? 'fa-eye-slash' : 'fa-eye'"></i>
              </div>
          </div>
          
        </div>

        <button type="submit" class="btn-submit">Đăng nhập</button>  
        <router-link class="register-link" to="/register">Chưa có tài khoản? Đăng ký ngay</router-link>
      </form>
    </div>
  </section>
</template>

<style scoped>

  section {
    background-image: url('../assets/img/background_login.png');
    background-size: cover; /* Giúp ảnh phủ kín màn hình */
    background-position: center; /* Canh giữa ảnh */
    min-height: 100vh; /* Chiều cao bằng 100% màn hình */
    display: flex; /* Dùng flexbox để căn giữa thẻ .main */
    align-items: center; 
    justify-content: center;
  }
  .main {
    max-width: 500px;
    width: 100%;
    margin: 150px auto;
    padding: 30px;
    border: 1px solid #000000;
    border-radius: 5px;
    background-color: rgba(255, 255, 255, 0.5);
    box-shadow: 0 0 20px gray;
  }

  .heading {
    text-align: center;
  }

  .input_group {
    padding-bottom: 10px;
  }

  .input_wrapper {
    position: relative;
    display: flex;
    align-items: center;
  }

  .fa-solid {
    position: absolute;
    right: 10px;
    top: 50%;
    transform: translateY(-50%);
    cursor: pointer;
  }

  .input_group input {
    width: 100%;
    border-radius: 5px ;
    border: 0px solid;
    outline: 0;
  }

  .input_group p{
    margin: 0;
  }

  .form_input::placeholder {
    padding: 10px;
  }

  .form_input {
    padding: 5px;
  }

  .btn-submit {
    width: 100%;
    border-radius: 5px;
    padding: 5px 0;
    border: 0px solid;
    background: linear-gradient(45deg, #FFD700, #FF8C00);
    transition: 0.3s;
  }

  .btn-submit:hover {
    background: linear-gradient(45deg, #FF8C00, #FFD700);
    transform: scale(1.1);
    box-shadow: 0 0 15px rgba(255, 165, 0, 0.7);
  }

  .register-link {
    text-decoration: none;
    color: #FF1744;
    font-weight: bold;
  }

</style>