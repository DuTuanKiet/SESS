<script setup>
/**
 * Thẻ hiển thị đề tài trong lưới bình chọn 4 cột.
 */
const props = defineProps({
  project: {
    type: Object,
    required: true,
  },
  voteCount: {
    type: [Number, null],
    required: true,
  },
  isVoted: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['open']);

const isHidden = props.voteCount === null;
</script>

<template>
  <article
    role="button"
    tabindex="0"
    class="group rounded-2xl bg-white border border-slate-200/90 hover:border-blue-300 hover:shadow-lg transition-all duration-200 overflow-hidden flex flex-col justify-between cursor-pointer shadow-2xs hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-[#1E56D9]/40"
    title="Nhấn để xem poster và chi tiết đề tài"
    @click="emit('open', project.id)"
    @keydown.enter.prevent="emit('open', project.id)"
    @keydown.space.prevent="emit('open', project.id)"
  >
    <div>
      <div class="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 border-b border-slate-100">
        <img
          v-if="project.poster"
          :src="project.poster"
          :alt="project.title"
          class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-103"
          loading="lazy"
        />
        <div
          v-else
          class="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-400 bg-gradient-to-br from-slate-50 to-slate-100"
        >
          <span class="text-[10px] font-medium uppercase tracking-wider">Chưa có ảnh</span>
        </div>
        <div
          v-if="isVoted"
          class="absolute top-2.5 right-2.5 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[10px] font-bold text-[#1E56D9] shadow-xs flex items-center gap-1"
        >
          <span>Đã bình chọn</span>
        </div>
      </div>

      <div class="p-4">
        <div class="text-[11px] font-bold text-slate-400 tracking-wider uppercase">
          {{ project.code }}
        </div>

        <h3
          class="mt-1.5 text-xs sm:text-[13px] font-bold text-slate-900 leading-snug line-clamp-3 group-hover:text-[#1E56D9] transition-colors uppercase"
          :title="project.title"
        >
          {{ project.title }}
        </h3>

        <div class="mt-2 text-xs text-slate-500 truncate font-normal" :title="project.leader">
          {{ project.leader }}
        </div>
      </div>
    </div>

    <div class="px-4 pb-4 pt-1 flex items-center justify-between">
      <span
        class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs shadow-2xs"
        :class="
          isVoted
            ? 'bg-[#EFF6FF] text-[#1E56D9] border border-[#C7D7F5] font-bold'
            : 'bg-slate-100 text-slate-700 font-semibold border border-slate-200/80'
        "
      >
        <span v-if="isHidden">Đang ẩn kết quả</span>
        <span v-else>{{ voteCount }}</span>
      </span>

      <span class="text-[11px] font-medium text-slate-400 group-hover:text-[#1E56D9] transition-colors">
        Xem chi tiết
      </span>
    </div>
  </article>
</template>
