<template>
  <router-view />
</template>

<script setup>
import { onMounted } from 'vue';
import { initGlobalLockInterceptor } from './utils/userLock';

onMounted(() => {
  initGlobalLockInterceptor();
});
</script>

<style>
/* Reset nhẹ để giao diện đẹp hơn */
body {
  margin: 0;
  padding: 0;
  font-family: sans-serif;
}

/* Thêm vào file CSS dùng chung hoặc App.vue */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  overflow-x: hidden; /* Tránh bị thanh cuộn ngang khi làm slide */
}
</style>