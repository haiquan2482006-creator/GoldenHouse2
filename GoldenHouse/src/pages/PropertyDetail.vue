<template>
  <MyPropertyDetail 
    v-if="property && isOwner" 
    :property="property" 
    :propertyId="propertyId" 
    :contacts="contacts" 
    @goBack="goBack" 
  />
  <VisitorPropertyDetail 
    v-else-if="property" 
    :property="property" 
    :propertyId="propertyId" 
    @goBack="goBack" 
  />
  <div v-else class="loading-state">
    <i class="fa-solid fa-circle-notch fa-spin spinner"></i>
    <p>Đang tải chi tiết bài đăng...</p>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import axios from 'axios';
import MyPropertyDetail from './MyPropertyDetail.vue';
import VisitorPropertyDetail from './VisitorPropertyDetail.vue';

const route = useRoute();
const router = useRouter();

const propertyId = route.params.id;
const property = ref(null);
const contacts = ref([]);

// Lấy user đăng nhập từ localStorage
const storedUser = localStorage.getItem('user');
const loggedInUser = ref(storedUser ? JSON.parse(storedUser) : null);

// Kiểm tra quyền sở hữu
const isOwner = computed(() => {
  if (!property.value || !loggedInUser.value) return false;
  const propUserId = property.value.user_id?._id || property.value.user_id;
  const currentUserId = loggedInUser.value?._id || loggedInUser.value?.id;
  return propUserId === currentUserId;
});

// Chuyển hướng quay lại trang trước
const goBack = () => {
  if (loggedInUser.value?.role === 'admin') {
    router.push('/AdminDashboard');
  } else if (isOwner.value) {
    router.push('/UserDashboard');
  } else {
    router.push('/');
  }
};

// Lấy thông tin bài đăng từ backend
const fetchPropertyDetails = async () => {
  try {
    const response = await axios.get('http://localhost:5000/api/properties');
    const matched = response.data.find(item => item._id === propertyId);
    if (matched) {
      property.value = matched;
    } else {
      alert("Không tìm thấy bài viết bất động sản này!");
      goBack();
    }
  } catch (error) {
    console.error("Lỗi tải chi tiết bất động sản:", error);
  }
};

// Lấy danh sách liên hệ khách hàng (chủ nhà mới được lấy)
const fetchContacts = async () => {
  try {
    const response = await axios.get(`http://localhost:5000/api/contacts/property/${propertyId}`);
    contacts.value = response.data;
  } catch (error) {
    console.error("Lỗi lấy thông tin khách liên hệ:", error);
  }
};

// Tăng lượt xem bài đăng
const incrementViewCount = async () => {
  try {
    await axios.put(`http://localhost:5000/api/properties/${propertyId}/view`);
  } catch (error) {
    console.error("Lỗi tăng lượt xem bài đăng:", error);
  }
};

onMounted(async () => {
  await fetchPropertyDetails();
  if (isOwner.value) {
    fetchContacts();
  } else {
    incrementViewCount();
  }
});
</script>

<style scoped>
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100vh;
  background-color: #f8fafc;
  color: #64748b;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

.spinner {
  font-size: 40px;
  color: #ef4444;
  margin-bottom: 15px;
}
</style>
