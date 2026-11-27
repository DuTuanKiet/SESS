<template>
  <div class="min-h-screen flex flex-col bg-[var(--sess-bg-page)] overflow-x-clip">
    <StudentNavbar v-if="shouldUseStudentNavbar" />
    <Navbar v-else />
    <!-- Cơ chế duy nhất toàn bộ Public Layout: Navbar cố định fixed top-0 (--nav-h: 64px), main dùng pt-16 (64px) đệm ngay phía dưới → Navbar liền mạch đầu trang, không khe trắng giữa Navbar và PublicPageHeader, tiêu đề không bị cắt -->
    <main class="flex-1 pt-16">
      <div
        v-if="error"
        class="w-full border-b border-[var(--sess-border)] bg-[#FEF3C7] text-[var(--sess-navy-900)] px-4 py-3 shadow-sm sticky top-[64px] z-30"
        role="alert"
        aria-live="polite"
      >
        <div class="max-w-[1380px] mx-auto flex items-center gap-3 px-5 sm:px-7">
          <span class="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--sess-gold-700)]">Có lỗi xảy ra</span>
          <span class="text-xs text-slate-700 truncate">{{ errorMessage }}</span>
        </div>
        <div class="max-w-[1380px] mx-auto flex items-center justify-center px-5 sm:px-7 pb-3">
          <button type="button" @click="reloadPage" class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--sess-navy-900)] bg-[var(--sess-navy-900)] px-3 py-1.5 text-xs font-medium text-white transition">Tải lại trang</button>
          <button type="button" @click="goHome" class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--sess-navy-900)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--sess-navy-900)] transition">Về trang chủ</button>
        </div>
      </div>
      <router-view />
    </main>
    <Footer />
  </div>
</template>

<script setup>
import { computed, onErrorCaptured, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/authStore';
import Navbar from '@/components/common/Navbar.vue';
import StudentNavbar from '@/modules/student/common/StudentNavbar.vue';
import Footer from '@/components/common/Footer.vue';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const error = ref(null);
const errorMessage = ref('');

// Bắt mọi lỗi runtime ở trang con, hiển thị khung thông báo nhưng GIỮ NGUYÊN thanh điều hướng
onErrorCaptured((err) => {
  error.value = err;
  errorMessage.value = err?.message || 'Không thể hiển thị trang này.';
  return false;
});

// Reset lỗi mỗi khi chuyển route mới
watch(() => route.path, () => {
  error.value = null;
  errorMessage.value = '';
});

function reloadPage() {
  window.location.reload();
}

function goHome() {
  error.value = null;
  errorMessage.value = '';
  router.push('/');
}

// Giữ nguyên StudentNavbar khi sinh viên đã đăng nhập xem các trang nội dung công khai (trừ trang chủ '/')
const shouldUseStudentNavbar = computed(() => {
  return Boolean(authStore.isAuthenticated && authStore.isStudent && route.name !== 'home');
});
</script>
