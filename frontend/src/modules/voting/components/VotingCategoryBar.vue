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
  <!-- Thanh tab danh mục cuộn ngang sticky cho trang bình chọn -->
  <section
    class="border-b border-[var(--sess-border)] bg-[var(--sess-surface)]/95 backdrop-blur-md py-2.5 sticky top-16 z-30 shadow-2xs"
  >
    <div class="sess-container flex items-center gap-2">
      <button
        type="button"
        class="h-8 w-8 rounded-full flex items-center justify-center text-[var(--sess-ink-muted)] hover:text-[var(--sess-gold-500)] hover:bg-[var(--sess-navy-900)]/5 transition shrink-0 cursor-pointer"
        title="Cuộn sang trái"
        aria-label="Cuộn danh mục sang trái"
        @click="handleScrollCategories(-240)"
      >
        <ChevronLeft class="w-4 h-4" />
      </button>

      <div
        ref="categoryContainerRef"
        class="flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth py-1"
      >
        <button
          v-for="category in categories"
          :key="category"
          type="button"
          class="whitespace-nowrap py-1.5 px-3 text-xs sm:text-sm font-medium rounded-full transition cursor-pointer shrink-0"
          :class="
            category === selectedCategory
              ? 'bg-[var(--sess-navy-900)] text-white shadow-sm'
              : 'bg-white text-[var(--sess-ink)] border border-[var(--sess-border)] hover:bg-[var(--sess-surface-muted)] hover:border-[var(--sess-navy-900)]/30'
          "
          @click="handleSelectCategory(category)"
        >
          {{ category }}
        </button>
      </div>

      <button
        type="button"
        class="h-8 w-8 rounded-full flex items-center justify-center text-[var(--sess-ink-muted)] hover:text-[var(--sess-gold-500)] hover:bg-[var(--sess-navy-900)]/5 transition shrink-0 cursor-pointer"
        title="Cuộn sang phải"
        aria-label="Cuộn danh mục sang phải"
        @click="handleScrollCategories(240)"
      >
        <ChevronRight class="w-4 h-4" />
      </button>
    </div>
  </section>
</template>
