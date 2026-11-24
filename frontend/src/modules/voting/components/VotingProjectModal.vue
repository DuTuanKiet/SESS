<script setup>
/**
 * Modal chi tiết đề tài (92vh không cuộn dọc) tích hợp Lightbox phóng to poster toàn màn hình.
 * Dùng Teleport ra body để tránh bị ảnh hưởng stacking context từ Navbar cố định.
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { X } from 'lucide-vue-next';

const props = defineProps({
  project: {
    type: Object,
    default: null,
  },
  voteCount: {
    type: [Number, null],
    default: 0,
  },
  isVoted: {
    type: Boolean,
    default: false,
  },
  isAuthenticated: {
    type: Boolean,
    default: false,
  },
  isStudent: {
    type: Boolean,
    default: false,
  },
  isCampaignOpen: {
    type: Boolean,
    default: true,
  },
});

const emit = defineEmits(['close', 'vote']);

const isLightboxOpen = ref(false);

watch(
  () => props.project,
  (nextProject) => {
    isLightboxOpen.value = false;
    if (typeof document !== 'undefined') {
      document.body.style.overflow = nextProject ? 'hidden' : '';
    }
  },
  { immediate: true }
);

function handleCloseModal() {
  isLightboxOpen.value = false;
  emit('close');
}

function handleOpenLightbox() {
  if (!props.project) return;
  isLightboxOpen.value = true;
}

function handleCloseLightbox() {
  isLightboxOpen.value = false;
}

/**
 * Ưu tiên đóng Lightbox trước khi đóng Modal chi tiết khi người dùng nhấn Esc.
 */
function handleKeydown(event) {
  if (event.key !== 'Escape' || !props.project) return;
  if (isLightboxOpen.value) {
    handleCloseLightbox();
    return;
  }
  handleCloseModal();
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
  if (typeof document !== 'undefined') {
    document.body.style.overflow = '';
  }
});
</script>

<template>
  <Teleport to="body">
    <!-- Modal chi tiết đề tài 92vh -->
    <div
      v-if="project"
      class="fixed inset-0 flex items-center justify-center p-2 sm:p-4 overflow-hidden z-[1000]"
      role="dialog"
      aria-modal="true"
      :aria-label="project.title"
    >
      <div class="fixed inset-0 modal-backdrop" @click="handleCloseModal"></div>

      <div
        class="relative w-full max-w-4xl h-[92vh] max-h-[92vh] rounded-3xl bg-white border border-slate-200/90 shadow-2xl overflow-hidden my-auto animate-fade-in z-10 flex flex-col"
      >
        <div
          class="px-5 py-3 sm:px-6 sm:py-3.5 border-b border-slate-200/90 bg-white flex items-center justify-between gap-4 shrink-0"
        >
          <h2
            class="text-xs sm:text-sm md:text-base font-black text-slate-900 leading-snug uppercase line-clamp-2"
          >
            {{ project.title }}
          </h2>
          <button
            type="button"
            class="text-slate-400 hover:text-slate-700 p-1.5 rounded-xl hover:bg-slate-100 transition shrink-0 cursor-pointer"
            title="Đóng modal (Phím Esc)"
            aria-label="Đóng chi tiết đề tài"
            @click="handleCloseModal"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <div
          class="flex-1 min-h-0 flex items-center justify-center p-3 sm:p-4 overflow-hidden bg-slate-50/50"
        >
          <img
            v-if="project.poster"
            :src="project.poster"
            :alt="`Poster khoa học ${project.code}`"
            class="max-h-full max-w-full w-auto h-auto object-contain rounded-xl shadow-md border border-slate-200/80 select-none cursor-pointer"
            title="Nhấn để xem toàn màn hình"
            @click="handleOpenLightbox"
          />
          <div
            v-else
            class="flex flex-col items-center justify-center gap-3 text-slate-400"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 18.75h16.5A1.5 1.5 0 0021.75 17.25V6.75A1.5 1.5 0 0020.25 5.25H3.75A1.5 1.5 0 002.25 6.75v10.5a1.5 1.5 0 001.5 1.5z" />
            </svg>
            <span class="text-xs font-medium uppercase tracking-wider">Đề tài chưa có poster</span>
          </div>
        </div>

        <div
          class="px-5 py-3 sm:px-6 sm:py-3.5 border-t border-slate-200 bg-white flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0"
        >
          <div
            class="flex items-center gap-6 sm:gap-10 text-xs w-full sm:w-auto justify-between sm:justify-start"
          >
            <div>
              <span class="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                MÃ
              </span>
              <span class="font-black text-slate-900 text-xs sm:text-sm">
                {{ project.code }}
              </span>
            </div>

            <div>
              <span class="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                TÁC GIẢ
              </span>
              <span
                class="font-bold text-slate-900 text-xs sm:text-sm truncate max-w-[140px] sm:max-w-xs block"
                :title="project.leader"
              >
                {{ project.leader }}
              </span>
            </div>

            <div>
              <span class="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                LƯỢT BÌNH CHỌN
              </span>
              <span class="font-black text-[#1E56D9] text-xs sm:text-sm" v-if="voteCount !== null">
                {{ voteCount }}
              </span>
              <span class="font-medium text-slate-500 text-xs sm:text-sm" v-else>
                Đang ẩn kết quả
              </span>
            </div>
          </div>

          <div class="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button
              type="button"
              class="text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 px-4 py-2 rounded-xl hover:bg-slate-100 transition cursor-pointer"
              @click="handleCloseModal"
            >
              Đóng
            </button>

            <button
              v-if="!isCampaignOpen"
              type="button"
              disabled
              class="rounded-xl border border-slate-200 bg-slate-100 px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-400 cursor-not-allowed"
            >
              Cổng bình chọn đã đóng
            </button>

            <button
              v-else-if="!isAuthenticated"
              type="button"
              class="rounded-xl bg-[#1E56D9] hover:bg-blue-700 px-6 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition cursor-pointer"
              @click="emit('vote', project.id)"
            >
              Bình chọn
            </button>

            <button
              v-else-if="!isStudent"
              type="button"
              class="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs sm:text-sm font-semibold text-amber-800 hover:bg-amber-100 transition cursor-pointer"
              title="Chỉ sinh viên CTUT mới có quyền bình chọn"
              @click="emit('vote', project.id)"
            >
              Chỉ sinh viên được bình chọn
            </button>

            <button
              v-else-if="isVoted"
              type="button"
              class="rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 px-5 py-2.5 text-xs sm:text-sm font-bold text-rose-700 transition cursor-pointer flex items-center gap-1.5"
              title="Nhấn để rút lại phiếu bình chọn"
              @click="emit('vote', project.id)"
            >
              <span>✓ Đã bình chọn (Hủy)</span>
            </button>

            <button
              v-else
              type="button"
              class="rounded-xl bg-[#1E56D9] hover:bg-blue-700 px-6 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition cursor-pointer"
              @click="emit('vote', project.id)"
            >
              Bình chọn
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Lightbox phóng to poster toàn màn hình -->
    <div
      v-if="project && isLightboxOpen"
      class="fixed inset-0 flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-md z-[9999]"
      role="dialog"
      aria-modal="true"
      aria-label="Poster toàn màn hình"
      @click="handleCloseLightbox"
    >
      <button
        type="button"
        class="absolute top-4 right-4 text-white/90 hover:text-white p-2.5 rounded-full bg-slate-800/90 hover:bg-slate-700 transition cursor-pointer shadow-lg border border-slate-700/80 z-10"
        title="Đóng phóng to (Phím Esc)"
        aria-label="Đóng poster toàn màn hình"
        @click.stop="handleCloseLightbox"
      >
        <X class="w-6 h-6" />
      </button>
      <img
        :src="project.poster"
        :alt="`Poster toàn màn hình ${project.code}`"
        class="max-w-[95vw] max-h-[93vh] w-auto h-auto object-contain rounded-2xl shadow-2xl select-none border border-slate-700/80 bg-white"
        @click.stop
      />
    </div>
  </Teleport>
</template>

<style scoped>
.modal-backdrop {
  background-color: rgba(15, 23, 42, 0.7);
  backdrop-filter: blur(8px);
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-fade-in {
  animation: fadeIn 180ms ease-out forwards;
}
</style>
