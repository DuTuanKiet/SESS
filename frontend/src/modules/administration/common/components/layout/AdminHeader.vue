<template>
  <header class="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200/90 px-5 lg:px-7 flex items-center justify-between gap-4 min-w-0 shrink-0">
    <div class="flex min-w-0 items-center gap-3 sm:gap-4">
      <button
        type="button"
        class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/60 bg-white text-slate-600 transition hover:border-[#1E56D9] hover:text-[#1E56D9] lg:hidden"
        aria-label="Mở menu quản trị"
        @click="emit('toggle-mobile-sidebar')"
      >
        <Menu class="h-4 w-4" />
      </button>

      <p class="min-w-0 truncate text-sm text-slate-500">
        Quản trị
        <span class="mx-1 text-slate-300">/</span>
        <span class="font-semibold text-[#0F2342]">{{ crumbLabel }}</span>
      </p>
    </div>

    <div class="flex shrink-0 items-center gap-3">
      <button
        type="button"
        class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg bg-[#0F2342] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#16305c]"
        @click="emit('open-broadcast')"
      >
        Phát thông báo
      </button>

      <div class="hidden h-8 w-px bg-slate-200 sm:block" />

      <div class="hidden flex flex-col items-end shrink-0 sm:flex">
        <p class="max-w-[200px] truncate text-[13px] font-semibold text-slate-900">
          {{ userName }}
        </p>
        <p class="max-w-[200px] truncate text-[10.5px] text-slate-500">{{ userEmail }}</p>
      </div>

      <button
        type="button"
        class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#0F2342] hover:text-[#0F2342]"
        @click="emit('logout')"
      >
        Đăng xuất
      </button>
    </div>
  </header>
</template>

<script setup>
import { Menu } from 'lucide-vue-next';

defineProps({
  crumbLabel: {
    type: String,
    default: 'Tổng quan',
  },
  userName: {
    type: String,
    default: 'Quản trị viên',
  },
  userEmail: {
    type: String,
    default: '',
  },
});

const emit = defineEmits(['open-broadcast', 'logout', 'toggle-mobile-sidebar']);
</script>
