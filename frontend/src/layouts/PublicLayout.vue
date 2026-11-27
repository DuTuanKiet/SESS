<template>
  <div class="min-h-screen flex flex-col bg-white overflow-x-clip">
    <StudentNavbar v-if="shouldUseStudentNavbar" />
    <Navbar v-else />
    <!-- Cơ chế duy nhất toàn bộ Public Layout: Navbar cố định fixed top-0 (--nav-h: 64px), main dùng pt-16 (64px) đệm ngay phía dưới → Navbar liền mạch đầu trang, không khe trắng giữa Navbar và PublicPageHeader, tiêu đề không bị cắt -->
    <main class="flex-1 pt-16">
      <router-view />
    </main>
    <Footer />
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useAuthStore } from '@/stores/authStore';
import Navbar from '@/components/common/Navbar.vue';
import StudentNavbar from '@/modules/student/common/StudentNavbar.vue';
import Footer from '@/components/common/Footer.vue';

const route = useRoute();
const authStore = useAuthStore();

// Giữ nguyên StudentNavbar khi sinh viên đã đăng nhập xem các trang nội dung công khai (trừ trang chủ '/')
const shouldUseStudentNavbar = computed(() => {
  return Boolean(authStore.isAuthenticated && authStore.isStudent && route.name !== 'home');
});
</script>
