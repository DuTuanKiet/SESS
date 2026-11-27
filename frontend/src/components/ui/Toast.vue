<script setup>
import { useToastStore } from '@/stores/toast';
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
} from 'lucide-vue-next';

/**
 * Component hiển thị thông báo Toast toàn cục.
 * Chuẩn hành chính CTUT: nền trắng, viền mảnh #CBD5E1, vạch trái 3px theo loại, bóng nhẹ, chữ 13px.
 */
const toastStore = useToastStore();

const typeClasses = {
  error: 'gov-toast--error',
  success: 'gov-toast--success',
  info: 'gov-toast--info',
  warning: 'gov-toast--warning',
};

const iconComponents = {
  error: AlertCircle,
  success: CheckCircle2,
  info: Info,
  warning: AlertTriangle,
};

const iconClasses = {
  error: 'text-[#B91C1C]',
  success: 'text-[#047857]',
  info: 'text-[#0B2545]',
  warning: 'text-[#B45309]',
};
</script>

<template>
  <!-- Container cố định ở góc trên bên phải, hỗ trợ xếp chồng danh sách Toast -->
  <div class="fixed top-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
    <TransitionGroup name="toast-slide">
      <div
        v-for="toast in toastStore.toasts"
        :key="toast.id"
        class="gov-toast pointer-events-auto"
        :class="typeClasses[toast.type] || typeClasses.info"
        role="alert"
      >
        <component
          :is="iconComponents[toast.type] || Info"
          class="w-4 h-4 shrink-0 mt-0.5"
          :class="iconClasses[toast.type] || iconClasses.info"
        />

        <div class="flex-1 min-w-0">
          <p class="font-medium leading-snug break-words">
            {{ toast.message }}
          </p>
        </div>

        <button
          type="button"
          @click="toastStore.remove(toast.id)"
          class="text-slate-400 hover:text-slate-700 transition-colors p-0.5 -mr-0.5 -mt-0.5 rounded cursor-pointer shrink-0"
          aria-label="Đóng thông báo"
        >
          <X class="w-4 h-4" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-slide-enter-active,
.toast-slide-leave-active {
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}
.toast-slide-enter-from {
  opacity: 0;
  transform: translateX(100%);
}
.toast-slide-leave-to {
  opacity: 0;
  transform: translateX(100%) scale(0.95);
}
</style>