<!-- Sidebar quản trị theo ngôn ngữ thiết kế cổng thông tin CTUT: Xanh Navy #0F2342 -->
<template>
  <div>
  <!-- Backdrop dùng trên màn hình nhỏ khi mở drawer sidebar -->
  <div
    v-if="isOpenMobile"
    class="fixed inset-0 z-30 bg-[#0F2342]/60 backdrop-blur-[1px] lg:hidden"
    @click="emit('close-mobile')"
  ></div>

  <aside
    class="fixed inset-y-0 left-0 z-40 flex w-[252px] shrink-0 flex-col border-r border-white/10 bg-[#0F2342] text-slate-200 transition-transform duration-200 ease-out lg:translate-x-0"
    :class="isOpenMobile ? 'translate-x-0 shadow-2xl lg:shadow-none' : '-translate-x-full'"
    aria-label="Menu điều hướng quản trị"
  >
  <!-- Header Sidebar: Logo CTUT + tên hệ thống -->
  <div class="flex h-16 items-center justify-between gap-2 border-b border-white/10 px-4">
    <RouterLink
      to="/admin"
      class="flex min-w-0 items-center gap-2.5"
      @click="emit('close-mobile')"
      aria-label="Trang chủ quản trị"
    >
      <img
        src="@/assets/logo-CTUT.png"
        alt="Logo CTUT"
        class="h-9 w-9 shrink-0 object-contain"
      />
      <div class="min-w-0 leading-none">
        <p class="text-[15px] font-extrabold tracking-[0.05em] text-white">SESS <span class="text-[#D4AF37]/90">·</span> CTUT</p>
        <p class="mt-0.5 text-[10.5px] font-medium tracking-wide text-slate-400">Hệ thống Quản trị</p>
      </div>
    </RouterLink>
    <button
      type="button"
      class="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden"
      aria-label="Đóng menu"
      @click="emit('close-mobile')"
    >
      <X class="h-4 w-4"></X>
    </button>
  </div>

  <!-- Danh mục điều hướng: 5 nhóm, chữ tiếng Việt hành chính, KHÔNG bị cắt -->
  <nav class="no-scrollbar flex-1 space-y-6 overflow-y-auto px-4 py-5">
    <div v-for="group in groups" :key="group.title" class="mb-2">
      <p class="mb-3 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
        {{ group.title }}
      </p>
      <div class="space-y-0.5">
        <button
          v-for="item in group.items"
          :key="item.key"
          type="button"
          class="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-colors duration-150"
          :class="
            activeKey === item.key
              ? 'bg-white/12 text-white font-semibold border-l-[3px] border-[#D4AF37] pl-5 pr-3 py-2'
              : 'text-slate-300 hover:bg-white/7 hover:text-white pl-5 pr-3 py-2'
          "
          @click="handleSelect(item)"
        >
          <span class="truncate">{{ item.label }}</span>
        </button>
      </div>
    </div>
  </nav>

  <!-- Đáy Sidebar: liên kết mở cổng thông tin Public -->
  <div class="border-t border-white/10 px-4 pb-6 pt-3 shrink-0">
    <a
      href="/"
      target="_blank"
      rel="noopener noreferrer"
      class="flex min-w-0 items-center gap-2 rounded-lg px-3 py-2 text-[12.5px] font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
    >
      <span class="text-[#D4AF37]/90">←</span>
      Xem cổng thông tin công khai
    </a>
  </div>
</aside>
</div>
</template>

<script setup>
import { RouterLink } from 'vue-router';
import { X } from 'lucide-vue-next';

defineProps({
  groups: {
    type: Array,
    required: true,
  },
  activeKey: {
    type: String,
    required: true,
  },
  isOpenMobile: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['select-item', 'close-mobile']);

function handleSelect(item) {
  emit('select-item', item);
  emit('close-mobile');
}
</script>

<style scoped>
a {
  text-decoration: none;
}
</style>
