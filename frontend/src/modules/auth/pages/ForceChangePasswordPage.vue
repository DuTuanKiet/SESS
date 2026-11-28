<script setup>
import { reactive, ref, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useAuthStore } from '@/stores/authStore';
import { changePasswordApi } from '@/services/authService';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();

const form = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
});
const loading = ref(false);
const errorMessage = ref('');
const successMessage = ref('');

const COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

const roleToPath = computed(() => {
  const role = (authStore.user?.role || authStore.user?.systemRole || '').toLowerCase();
  const map = {
    student: '/student',
    mentor: '/advisor',
    teacher: '/advisor',
    judge: '/judge',
    admin: '/admin',
  };
  return map[role] || '/';
});

function validate() {
  errorMessage.value = '';
  if (!form.currentPassword) {
    errorMessage.value = 'Vui lòng nhập mật khẩu tạm hiện tại.';
    return false;
  }
  if (form.newPassword.length < 8) {
    errorMessage.value = 'Mật khẩu mới phải có tối thiểu 8 ký tự.';
    return false;
  }
  if (!COMPLEXITY_REGEX.test(form.newPassword)) {
    errorMessage.value = 'Mật khẩu mới cần có chữ hoa, chữ thường, chữ số và ký tự đặc biệt.';
    return false;
  }
  if (form.newPassword !== form.confirmPassword) {
    errorMessage.value = 'Xác nhận mật khẩu mới không khớp.';
    return false;
  }
  if (form.newPassword === form.currentPassword) {
    errorMessage.value = 'Mật khẩu mới không được trùng với mật khẩu hiện tại.';
    return false;
  }
  return true;
}

async function submit() {
  successMessage.value = '';
  if (!validate()) return;
  loading.value = true;
  try {
    await changePasswordApi({
      currentPassword: form.currentPassword,
      newPassword: form.newPassword,
    });
    if (authStore.user) {
      authStore.user.mustChangePassword = false;
      try {
        authStore._applyUser(authStore.user);
      } catch {
        /* ignore storage errors */
      }
    }
    successMessage.value = 'Đổi mật khẩu thành công. Đang chuyển về trang chính...';
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '';
    const target = redirect && redirect !== '/force-change-password' ? redirect : roleToPath.value;
    setTimeout(() => {
      router.replace(target);
    }, 600);
  } catch (e) {
    errorMessage.value = e?.message || 'Đổi mật khẩu thất bại. Vui lòng thử lại.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#F0F5FA] via-[#F8FAFD] to-[#EAF1F9] px-4 py-10 text-slate-800">
    <div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
      <div class="mb-6 text-center">
        <div class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01M5.07 19h13.86a2 2 0 001.74-3l-6.93-12a2 2 0 00-3.47 0l-6.93 12a2 2 0 001.73 3z" />
          </svg>
        </div>
        <h1 class="text-xl font-bold text-[#0B1F4B]">Bắt buộc đổi mật khẩu</h1>
        <p class="mt-1 text-sm text-slate-500">
          Tài khoản của bạn vừa được cấp lại mật khẩu. Vui lòng đặt mật khẩu mới trước khi tiếp tục sử dụng hệ thống.
        </p>
      </div>

      <form class="space-y-4" @submit.prevent="submit">
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700" for="currentPassword">Mật khẩu tạm hiện tại</label>
          <input
            id="currentPassword"
            v-model="form.currentPassword"
            type="password"
            autocomplete="current-password"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1E56D9] focus:outline-none focus:ring-1 focus:ring-[#1E56D9]"
          />
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700" for="newPassword">Mật khẩu mới</label>
          <input
            id="newPassword"
            v-model="form.newPassword"
            type="password"
            autocomplete="new-password"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1E56D9] focus:outline-none focus:ring-1 focus:ring-[#1E56D9]"
          />
          <p class="mt-1 text-xs text-slate-400">Tối thiểu 8 ký tự, có chữ hoa, chữ thường, chữ số và ký tự đặc biệt.</p>
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700" for="confirmPassword">Xác nhận mật khẩu mới</label>
          <input
            id="confirmPassword"
            v-model="form.confirmPassword"
            type="password"
            autocomplete="new-password"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1E56D9] focus:outline-none focus:ring-1 focus:ring-[#1E56D9]"
          />
        </div>

        <p v-if="errorMessage" role="alert" class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {{ errorMessage }}
        </p>
        <p v-if="successMessage" class="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          {{ successMessage }}
        </p>

        <button
          type="submit"
          :disabled="loading"
          class="w-full rounded-lg bg-[#1E56D9] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1747b3] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {{ loading ? 'Đang xử lý...' : 'Đổi mật khẩu & tiếp tục' }}
        </button>
      </form>
    </div>
  </div>
</template>