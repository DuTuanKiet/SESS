<script setup>
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/authStore';
import { resolveMediaUrl } from '@/utils/media';

const props = defineProps({
  competition: {
    type: Object,
    required: true,
  },
});

const router = useRouter();
const authStore = useAuthStore();

const formatDate = (d) => {
  if (!d) return '—';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return String(d);
  return dt.toLocaleDateString('vi-VN');
};

const statusConfig = {
  open: { label: 'Đang diễn ra', dot: 'bg-[var(--sess-gold-500)]', pill: 'bg-[var(--sess-navy-900)]/5 text-[var(--sess-navy-900)] border-[var(--sess-navy-900)]/20' },
  ongoing: { label: 'Đang diễn ra', dot: 'bg-[var(--sess-gold-500)]', pill: 'bg-[var(--sess-navy-900)]/5 text-[var(--sess-navy-900)] border-[var(--sess-navy-900)]/20' },
  upcoming: { label: 'Sắp diễn ra', dot: 'bg-[var(--sess-gold-500)]', pill: 'bg-[var(--sess-navy-900)]/5 text-[var(--sess-navy-900)] border-[var(--sess-navy-900)]/20' },
  completed: { label: 'Đã kết thúc', dot: 'bg-[var(--sess-ink-muted)]', pill: 'bg-[var(--sess-surface-muted)] text-[var(--sess-ink-muted)] border-[var(--sess-border)]' },
  closed: { label: 'Đã đóng', dot: 'bg-[var(--sess-ink-muted)]', pill: 'bg-[var(--sess-surface-muted)] text-[var(--sess-ink-muted)] border-[var(--sess-border)]' },
  ended: { label: 'Đã kết thúc', dot: 'bg-[var(--sess-ink-muted)]', pill: 'bg-[var(--sess-surface-muted)] text-[var(--sess-ink-muted)] border-[var(--sess-border)]' },
};

const levelConfig = {
  faculty: 'Cấp Khoa',
  university: 'Cấp Trường',
  ministry: 'Cấp Bộ',
};

const statusClass = (status) => {
  const cfg = statusConfig[String(status || '').toLowerCase()] || statusConfig.ended;
  return `inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider border ${cfg.pill}`;
};

const isOpen = (status) => ['open', 'ongoing'].includes(String(status || '').toLowerCase());

const handleViewDetail = () => {
  router.push({ name: 'competition-detail', params: { id: props.competition.id } });
};

const handleSubmit = () => {
  if (!authStore.isAuthenticated) {
    router.push({
      path: '/auth/login',
      query: { redirect: `/student/projects?registerCompetitionId=${props.competition.id}` },
    });
    return;
  }
  router.push({
    path: '/student/projects',
    query: { registerCompetitionId: props.competition.id },
  });
};

const bannerSrc = () => resolveMediaUrl(props.competition.bannerUrl) || '';
</script>

<template>
  <article class="sess-card flex flex-col shadow-sm hover:shadow-md transition-shadow group">
    <!-- Ảnh bìa: aspect-video, phẳng sạch -->
<div class="aspect-video relative overflow-hidden bg-gradient-to-br from-[#13294B] via-[#1B3A6B] to-[#0E203D] rounded-t-xl">
  <img v-if="bannerSrc()" :src="bannerSrc()" :alt="competition.title" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
  <div v-else class="w-full h-full flex items-center justify-center text-sm text-white/90 font-semibold">{{ competition.code || 'SESS 2025' }} · {{ levelConfig[competition.level] || 'Cấp Trường' }} · Trường ĐH Kỹ thuật - Công nghệ Cần Thơ</div>
</div>

    <div class="p-5 sm:p-6 flex-1 flex flex-col">
      <div class="mb-3">
        <span :class="statusClass(competition.status)">
          <span class="w-1.5 h-1.5 rounded-full" :class="statusConfig[String(competition.status || '').toLowerCase()]?.dot || statusConfig.ended.dot"></span>
          {{ statusConfig[String(competition.status || '').toLowerCase()]?.label || competition.status }}
        </span>
      </div>
      <router-link
        :to="{ name: 'competition-detail', params: { id: competition.id } }"
        class="text-base font-bold text-[var(--sess-navy-900)] leading-tight mb-2 block group-hover:text-[var(--sess-gold-500)] transition-colors"
      >
        {{ competition.title }}
      </router-link>
      <p v-if="competition.description" class="text-sm text-[var(--sess-ink-muted)] leading-relaxed line-clamp-2 mb-4">{{ competition.description }}</p>

      <!-- Ngày mốc và số đội thật, căn hàng ngăn nắp -->
<dl class="grid grid-cols-2 gap-2.5 mb-4">
  <div class="rounded-lg border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] p-3">
    <dt class="text-[11px] uppercase tracking-wider text-slate-400 mb-1">Hồ sơ sơ khảo</dt>
    <dd class="text-[13px] font-semibold text-slate-800 whitespace-nowrap tabular-nums">{{ formatDate(competition.milestones?.proposal) }}</dd>
  </div>
  <div class="rounded-lg border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] p-3">
    <dt class="text-[11px] uppercase tracking-wider text-slate-400 mb-1">Chung kết</dt>
    <dd class="text-[13px] font-semibold text-slate-800 whitespace-nowrap tabular-nums">{{ formatDate(competition.milestones?.final) }}</dd>
  </div>
  <div class="rounded-lg border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] p-3">
    <dt class="text-[11px] uppercase tracking-wider text-slate-400 mb-1">Đội đã tham gia</dt>
    <dd class="text-[13px] font-semibold text-slate-800 whitespace-nowrap tabular-nums">{{ competition.teamCount ?? 0 }} đội</dd>
  </div>
  <div class="rounded-lg border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] p-3">
    <dt class="text-[11px] uppercase tracking-wider text-slate-400 mb-1">Cấp tổ chức</dt>
    <dd class="text-[13px] font-semibold text-slate-800 whitespace-nowrap tabular-nums">{{ levelConfig[competition.level] || competition.level }}</dd>
  </div>
</dl>
    </div>

    <!-- Hành động: màu xanh navy chuẩn mực -->
    <div class="mt-auto border-t border-[var(--sess-border)] bg-[var(--sess-surface-muted)]/50 p-5 sm:p-6 rounded-b-xl">
      <div class="grid grid-cols-2 gap-3">
<router-link
  :to="{ name: 'competition-detail', params: { id: competition.id } }"
  class="sess-btn-secondary text-sm w-full justify-center whitespace-nowrap"
>
  Xem chi tiết cuộc thi
</router-link>
        <button
          v-if="isOpen(competition.status)"
          @click="handleSubmit"
          :disabled="!authStore.isAuthenticated"
          class="sess-btn-primary text-sm"
        >
          Nộp hồ sơ ngay
        </button>
      </div>
    </div>
  </article>
</template>
