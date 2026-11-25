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
  ongoing: { label: 'Đang nhận hồ sơ', dot: 'bg-emerald-600', pill: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
  upcoming: { label: 'Sắp khởi động', dot: 'bg-amber-600', pill: 'bg-amber-50 text-amber-700 border-amber-100' },
  ended: { label: 'Đã tổng kết', dot: 'bg-slate-400', pill: 'bg-slate-50 text-slate-500 border-slate-200' },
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
  <article class="flex flex-col rounded-xl border border-[#E4ECF7] bg-white shadow-sm hover:shadow-md transition-colors group">
    <!-- Ảnh bìa: aspect-video, phẳng sạch -->
    <div class="aspect-video relative overflow-hidden bg-[#0B1F4B]">
      <img v-if="bannerSrc()" :src="bannerSrc()" :alt="competition.title" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
      <div v-else class="w-full h-full flex items-center justify-center text-sm text-slate-400">Ảnh bìa chưa có</div>
    </div>

    <div class="p-5 sm:p-6">
      <div class="mb-3">
        <span :class="statusClass(competition.status)">
          <span class="w-1.5 h-1.5 rounded-full" :class="statusConfig[String(competition.status || '').toLowerCase()]?.dot || statusConfig.ended.dot"></span>
          {{ statusConfig[String(competition.status || '').toLowerCase()]?.label || competition.status }}
        </span>
      </div>
      <router-link
        :to="{ name: 'competition-detail', params: { id: competition.id } }"
        class="text-base font-bold text-[#0B1F4B] leading-tight mb-2 block group-hover:text-[#1E56D9] transition-colors"
      >
        {{ competition.title }}
      </router-link>
      <p v-if="competition.description" class="text-sm text-[#4B5B7A] leading-relaxed line-clamp-2 mb-4">{{ competition.description }}</p>

      <!-- Ngày mốc và số đội thật, căn hàng ngăn nắp -->
      <dl class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div class="rounded-lg border border-[#E4ECF7] bg-[#F8FAFC] p-3">
          <dt class="text-[10px] uppercase tracking-wider text-slate-400 mb-1">Hồ sơ sơ khảo</dt>
          <dd class="text-sm font-semibold text-[#0B1F4B]">{{ formatDate(competition.milestones?.proposal) }}</dd>
        </div>
        <div class="rounded-lg border border-[#E4ECF7] bg-[#F8FAFC] p-3">
          <dt class="text-[10px] uppercase tracking-wider text-slate-400 mb-1">Chung kết</dt>
          <dd class="text-sm font-semibold text-[#0B1F4B]">{{ formatDate(competition.milestones?.final) }}</dd>
        </div>
        <div class="rounded-lg border border-[#E4ECF7] bg-[#F8FAFC] p-3">
          <dt class="text-[10px] uppercase tracking-wider text-slate-400 mb-1">Đội đã tham gia</dt>
          <dd class="text-sm font-bold text-[#0B1F4B]">{{ competition.teamCount ?? 0 }} đội</dd>
        </div>
        <div class="rounded-lg border border-[#E4ECF7] bg-[#F8FAFC] p-3">
          <dt class="text-[10px] uppercase tracking-wider text-slate-400 mb-1">Cấp tổ chức</dt>
          <dd class="text-sm font-bold text-[#0B1F4B]">{{ levelConfig[competition.level] || competition.level }}</dd>
        </div>
      </dl>
    </div>

    <!-- Hành động: màu xanh navy chuẩn mực -->
    <div class="mt-auto border-t border-[#E4ECF7] bg-[#F8FAFC]/50 p-5 sm:p-6">
      <div class="grid grid-cols-2 gap-3">
        <router-link
          :to="{ name: 'competition-detail', params: { id: competition.id } }"
          class="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[#0B1F4B] bg-white text-[#0B1F4B] text-xs sm:text-sm font-medium transition-colors hover:bg-[#0B1F4B] hover:text-white active:scale-95"
        >
          Xem chi tiết thể lệ
        </router-link>
        <button
          v-if="isOpen(competition.status)"
          @click="handleSubmit"
          :disabled="!authStore.isAuthenticated"
          class="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-transparent bg-[#0B1F4B] text-white text-xs sm:text-sm font-medium shadow-sm shadow-[#0B1F4B]/25 hover:bg-[#1E56D9] transition-colors disabled:opacity-60 disabled:cursor-not-allowed active:scale-95"
        >
          Nộp hồ sơ ngay
        </button>
      </div>
    </div>
  </article>
</template>
