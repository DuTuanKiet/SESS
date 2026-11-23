<template>
  <section class="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
    <div class="mb-10 text-center sm:mb-12">
      <p class="mb-3 inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-700 ring-1 ring-inset ring-indigo-200/70">Cuộc thi</p>
      <h1 class="text-3xl font-bold tracking-tight text-[#0f172a] sm:text-4xl">Cuộc thi khởi nghiệp sinh viên</h1>
      <p class="mx-auto mt-3 max-w-[560px] text-sm leading-relaxed text-slate-500">Thông tin tổng quan về cuộc thi, thể lệ tham gia và các mốc quan trọng.</p>
    </div>
    <div v-if="stats" class="mb-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
      <div class="rounded-2xl border border-slate-200/60 bg-white p-5 text-center shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)]">
        <p class="text-2xl font-bold text-[#0f172a]">{{ stats.total ?? 0 }}</p>
        <p class="mt-1 text-xs font-medium text-slate-500">Tổng số</p>
      </div>
      <div class="rounded-2xl border border-slate-200/60 bg-white p-5 text-center shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)]">
        <p class="text-2xl font-bold text-emerald-600">{{ stats.ongoing ?? 0 }}</p>
        <p class="mt-1 text-xs font-medium text-slate-500">Đang diễn ra</p>
      </div>
      <div class="rounded-2xl border border-slate-200/60 bg-white p-5 text-center shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)]">
        <p class="text-2xl font-bold text-indigo-600">{{ stats.upcoming ?? 0 }}</p>
        <p class="mt-1 text-xs font-medium text-slate-500">Sắp diễn ra</p>
      </div>
      <div class="rounded-2xl border border-slate-200/60 bg-white p-5 text-center shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)]">
        <p class="text-2xl font-bold text-slate-500">{{ stats.ended ?? 0 }}</p>
        <p class="mt-1 text-xs font-medium text-slate-500">Đã kết thúc</p>
      </div>
    </div>

    <div v-if="loading" class="rounded-2xl border border-slate-200/60 bg-white p-8 text-center shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)]">
      <p class="text-sm text-slate-500">Đang tải thông tin cuộc thi...</p>
    </div>

    <div v-else-if="loadError" class="rounded-2xl border border-slate-200/60 bg-white p-8 text-center shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)]">
      <p class="text-sm text-slate-600">Hiện chưa thể tải thông tin cuộc thi. Vui lòng thử lại sau.</p>
    </div>

    <div v-else-if="competitions.length === 0" class="rounded-2xl border border-slate-200/60 bg-white p-8 text-center shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)]">
      <p class="text-sm text-slate-600">Chưa có cuộc thi công khai nào. Thông tin sẽ được cập nhật khi ban tổ chức công bố.</p>
    </div>

    <div v-else class="grid grid-cols-1 gap-6 md:grid-cols-2">
      <article v-for="item in competitions" :key="item.id" class="flex flex-col rounded-2xl border border-slate-200/60 bg-white p-6 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)]">
        <div class="mb-3 flex items-center justify-between gap-2">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-700 ring-1 ring-inset ring-indigo-200/70">
            <Trophy class="h-3.5 w-3.5" />
            Cuộc thi
          </span>
          <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset" :class="statusClass(item.status)">
            {{ statusLabel(item.status) }}
          </span>
        </div>
        <h2 class="text-lg font-bold text-[#0f172a]">{{ item.title }}</h2>
        <p v-if="item.description" class="mt-2 text-sm leading-relaxed text-slate-600 line-clamp-3">{{ item.description }}</p>
        <div class="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-500">
          <span class="inline-flex items-center gap-1.5">
            <Users class="h-4 w-4" />
            {{ item.teamCount ?? 0 }} đội
          </span>
          <span v-if="item.milestones?.proposal" class="inline-flex items-center gap-1.5">
            <Calendar class="h-4 w-4" />
            {{ item.milestones.proposal }}
          </span>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { Trophy, Users, Calendar } from 'lucide-vue-next';
import { competitionsService } from '@/modules/competitions/services/competitionsService';

const competitions = ref([]);
const stats = ref(null);
const loading = ref(true);
const loadError = ref(false);

const statusLabel = (status) => {
  const map = {
    upcoming: 'Sắp diễn ra',
    ongoing: 'Đang diễn ra',
    open: 'Đang mở',
    judging: 'Đang đánh giá',
    ended: 'Đã kết thúc',
    completed: 'Đã kết thúc',
    archived: 'Đã lưu trữ',
  };
  return map[String(status || '').toLowerCase()] || 'Đang cập nhật';
};

const statusClass = (status) => {
  const s = String(status || '').toLowerCase();
  if (s === 'ongoing' || s === 'open' || s === 'judging') return 'bg-emerald-50 text-emerald-700 ring-emerald-200/70';
  if (s === 'upcoming') return 'bg-indigo-50 text-indigo-700 ring-indigo-200/70';
  return 'bg-slate-100 text-slate-600 ring-slate-200/70';
};

const extractList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.competitions)) return data.competitions;
  return [];
};

onMounted(async () => {
  try {
    const [listRes, statsRes] = await Promise.allSettled([
      competitionsService.list(),
      competitionsService.getStats(),
    ]);
    competitions.value = listRes.status === 'fulfilled' ? extractList(listRes.value) : [];
    stats.value = statsRes.status === 'fulfilled' ? (statsRes.value?.data ?? statsRes.value ?? null) : null;
    loadError.value = listRes.status === 'rejected';
  } catch (error) {
    competitions.value = [];
    loadError.value = true;
  } finally {
    loading.value = false;
  }
});
</script>
