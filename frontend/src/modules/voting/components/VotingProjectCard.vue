<script setup>
/**
 * Thẻ hiển thị đề tài trong lưới bình chọn 4 cột.
 */
import { resolveMediaUrl } from '@/utils/media';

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
    class="group rounded-2xl bg-[var(--sess-surface)] border border-[var(--sess-border)] hover:border-[var(--sess-navy-900)]/30 hover:shadow-lg transition-all duration-200 overflow-hidden flex flex-col justify-between cursor-pointer shadow-2xs hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-[var(--sess-gold-500)]/40"
    title="Nhấn để xem poster và chi tiết đề tài"
    @click="emit('open', project.id)"
    @keydown.enter.prevent="emit('open', project.id)"
    @keydown.space.prevent="emit('open', project.id)"
  >
    <div>
      <div class="relative aspect-[4/3] w-full overflow-hidden bg-[var(--sess-surface-muted)] border-b border-[var(--sess-border)]">
        <img
          v-if="resolveMediaUrl(project.poster)"
          :src="resolveMediaUrl(project.poster)"
          :alt="project.title"
          class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-103"
          loading="lazy"
        />
        <div
          v-else
          class="w-full h-full flex flex-col items-center justify-center gap-2 text-[var(--sess-ink-muted)] bg-gradient-to-br from-[var(--sess-surface-muted)] to-[var(--sess-border)]"
        >
          <span class="text-[10px] font-medium uppercase tracking-wider">Chưa có ảnh</span>
        </div>
        <div
          v-if="isVoted"
          class="absolute top-2.5 right-2.5 rounded-full bg-[var(--sess-navy-900)]/5 px-2.5 py-0.5 text-[10px] font-bold text-[var(--sess-navy-900)] shadow-xs flex items-center gap-1 border border-[var(--sess-navy-900)]/20"
        >
          <span>Đã bình chọn</span>
        </div>
      </div>

      <div class="p-4">
        <div class="text-[11px] font-bold text-[var(--sess-ink-muted)] tracking-wider uppercase">
          {{ project.code }}
        </div>

        <h3
          class="mt-1.5 text-xs sm:text-[13px] font-bold text-[var(--sess-navy-900)] leading-snug line-clamp-3 group-hover:text-[var(--sess-gold-500)] transition-colors uppercase"
          :title="project.title"
        >
          {{ project.title }}
        </h3>

        <div class="mt-2 text-xs text-[var(--sess-ink-muted)] truncate font-normal" :title="project.leader">
          {{ project.leader }}
        </div>
      </div>
    </div>

    <div class="px-4 pb-4 pt-1 flex items-center justify-between">
      <span
        class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs shadow-2xs"
        :class="
          isVoted
            ? 'bg-[var(--sess-navy-900)]/5 text-[var(--sess-navy-900)] border border-[var(--sess-navy-900)]/20 font-bold'
            : 'bg-[var(--sess-surface-muted)] text-[var(--sess-ink)] font-semibold border border-[var(--sess-border)]/80'
        "
      >
        <span v-if="isHidden">Đang ẩn kết quả</span>
        <span v-else>{{ voteCount }}</span>
      </span>

      <span class="text-[11px] font-medium text-[var(--sess-ink-muted)] group-hover:text-[var(--sess-gold-500)] transition-colors">
        Xem chi tiết
      </span>
    </div>
  </article>
</template>
