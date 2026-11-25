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
  ongoing: { label: 'Đang nhận hồ sơ', dot: 'bg-[var(--sess-gold-500)]', pill: 'bg-[var(--sess-navy-900)]/5 text-[var(--sess-navy-900)] border-[var(--sess-navy-900)]/20' },
  upcoming: { label: 'Sắp khởi động', dot: 'bg-[var(--sess-gold-500)]', pill: 'bg-[var(--sess-navy-900)]/5 text-[var(--sess-navy-900)] border-[var(--sess-navy-900)]/20' },
  ended: { label: 'Đã tổng kết', dot: 'bg-[var(--sess-ink-muted)]', pill: 'bg-[var(--sess-surface-muted)] text-[var(--sess-ink-muted)] border-[var(--sess-border)]' },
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
    <div class="aspect-video relative overflow-hidden bg-[var(--sess-navy-900)] rounded-t-xl">
      <img v-if="bannerSrc()" :src="bannerSrc()" :alt="competition.title" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
      <div v-else class="w-full h-full flex items-center justify-center text-sm text-[var(--sess-ink-muted)]">Ảnh bìa chưa có</div>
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
      <dl class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        <div class="rounded-lg border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] p-3">
          <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Hồ sơ sơ khảo</dt>
          <dd class="text-sm font-semibold text-[var(--sess-navy-900)]">{{ formatDate(competition.milestones?.proposal) }}</dd>
        </div>
        <div class="rounded-lg border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] p-3">
          <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Chung kết</dt>
          <dd class="text-sm font-semibold text-[var(--sess-navy-900)]">{{ formatDate(competition.milestones?.final) }}</dd>
        </div>
        <div class="rounded-lg border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] p-3">
          <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Đội đã tham gia</dt>
          <dd class="text-sm font-bold text-[var(--sess-navy-900)]">{{ competition.teamCount ?? 0 }} đội</dd>
        </div>
        <div class="rounded-lg border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] p-3">
          <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Cấp tổ chức</dt>
          <dd class="text-sm font-bold text-[var(--sess-navy-900)]">{{ levelConfig[competition.level] || competition.level }}</dd>
        </div>
      </dl>
    </div>

    <!-- Hành động: màu xanh navy chuẩn mực -->
    <div class="mt-auto border-t border-[var(--sess-border)] bg-[var(--sess-surface-muted)]/50 p-5 sm:p-6 rounded-b-xl">
      <div class="grid grid-cols-2 gap-3">
        <router-link
          :to="{ name: 'competition-detail', params: { id: competition.id } }"
          class="sess-btn-secondary text-sm"
        >
          Xem chi tiết thể lệ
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
