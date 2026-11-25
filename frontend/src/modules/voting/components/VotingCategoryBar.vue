<script setup>
/**
 * Thanh danh mục lọc cuộn ngang sticky cho trang bình chọn.
 * Sticky dùng top-16 (64px) để khớp chính xác chiều cao cố định của Navbar/StudentNavbar.
 */
import { ref } from 'vue';
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';

defineProps({
  categories: {
    type: Array,
    default: () => [],
  },
  selectedCategory: {
    type: String,
    required: true,
  },
});

const emit = defineEmits(['select']);

const categoryContainerRef = ref(null);

function handleScrollCategories(offset) {
  if (!categoryContainerRef.value) return;
  categoryContainerRef.value.scrollBy({
    left: offset,
    behavior: 'smooth',
  });
}

function handleSelectCategory(category) {
  emit('select', category);
}
</script>

<template>
  <!-- Thanh tab danh mục cuộn ngang bám ngay dưới Navbar cố định 64px -->
  <section
    class="border-b border-slate-200/90 bg-white/95 backdrop-blur-md py-2.5 sticky top-16 z-30 shadow-2xs"
  >
    <div class="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 flex items-center gap-2">
      <button
        type="button"
        class="h-8 w-8 rounded-full flex items-center justify-center text-slate-400 hover:text-[#1E56D9] hover:bg-[#EFF6FF] transition shrink-0 cursor-pointer"
        title="Cuộn sang trái"
        aria-label="Cuộn danh mục sang trái"
        @click="handleScrollCategories(-240)"
      >
        <ChevronLeft class="w-4 h-4" />
      </button>

      <div
        ref="categoryContainerRef"
        class="flex-1 flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar scroll-smooth py-1"
      >
        <button
          v-for="category in categories"
          :key="category"
          type="button"
          class="whitespace-nowrap py-2.5 px-1 text-xs sm:text-sm transition cursor-pointer relative"
          :class="
            category === selectedCategory
              ? 'text-[#1E56D9] font-bold'
              : 'text-slate-600 hover:text-slate-900 font-medium'
          "
          @click="handleSelectCategory(category)"
        >
          <span>{{ category }}</span>
          <span
            v-if="category === selectedCategory"
            class="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1E56D9] rounded-full"
          ></span>
        </button>
      </div>

      <button
        type="button"
        class="h-8 w-8 rounded-full flex items-center justify-center text-slate-400 hover:text-[#1E56D9] hover:bg-[#EFF6FF] transition shrink-0 cursor-pointer"
        title="Cuộn sang phải"
        aria-label="Cuộn danh mục sang phải"
        @click="handleScrollCategories(240)"
      >
        <ChevronRight class="w-4 h-4" />
      </button>
    </div>
  </section>
</template>
