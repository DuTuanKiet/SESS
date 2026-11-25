<template>
  <section class="relative w-full overflow-hidden">
    <!-- Editorial Header: signature navy -->
    <header class="relative bg-[#0B1F4B] pt-16 pb-12 lg:pt-24 lg:pb-16">
      <div class="absolute inset-0 bg-gradient-to-b from-[#0B1F4B] via-[#0B1F4B] to-[#0F172A]"></div>
      <div class="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <span class="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300/80 mb-4">DANH SÁCH CUỘC THI</span>
        <h1 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.1] tracking-tight text-white max-w-[38ch]">
          Cuộc thi khởi nghiệp sinh viên
        </h1>
        <div class="mt-5 w-14 h-[3px] bg-[#1E56D9]"></div>
        <p class="mt-5 text-sm sm:text-base text-slate-200/70 leading-relaxed max-w-[480px]">
          Thông tin tổng quan về cuộc thi, thể lệ tham gia và các mốc quan trọng.
        </p>
      </div>
    </header>

    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <CompetitionFilterBar
        v-model:active-status="activeStatus"
        v-model:active-level="activeLevel"
        v-model:search-query="searchQuery"
      />

      <div class="mt-12 lg:mt-16">
        <CompetitionStatsOverview :stats="stats" />
      </div>

      <div v-if="loading" class="mt-12 lg:mt-16 rounded-xl border border-[#E4ECF7] bg-white p-10 text-center">
        <p class="text-sm text-[#4B5B7A]">Đang tải thông tin cuộc thi...</p>
      </div>

      <div v-else-if="loadError" class="mt-12 lg:mt-16 rounded-xl border border-[#E4ECF7] bg-white p-10 text-center">
        <p class="text-sm text-[#4B5B7A]">Hiện chưa thể tải thông tin cuộc thi. Vui lòng thử lại sau.</p>
      </div>

      <div v-else-if="competitions.length === 0" class="mt-12 lg:mt-16 rounded-xl border border-[#E4ECF7] bg-white p-10 text-center">
        <p class="text-sm text-[#4B5B7A]">Chưa có cuộc thi công khai nào. Thông tin sẽ được cập nhật khi ban tổ chức công bố.</p>
      </div>

      <div v-else class="mt-12 lg:mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        <CompetitionCard
          v-for="item in competitions"
          :key="item.id"
          :competition="item"
        />
      </div>
    </main>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';

import CompetitionFilterBar from '@/modules/competitions/components/CompetitionFilterBar.vue';
import CompetitionStatsOverview from '@/modules/competitions/components/CompetitionStatsOverview.vue';
import CompetitionCard from '@/modules/competitions/components/CompetitionCard.vue';
import { competitionsService } from '@/modules/competitions/services/competitionsService';

const activeStatus = ref('');
const activeLevel = ref('all');
const searchQuery = ref('');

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

const statsArray = computed(() => {
  const list = competitions.value;
  const s = stats.value || {};
  const ongoing = s.ongoing || list.filter((c) => c.status === 'ongoing').length;
  const total = s.total || list.length;
  const registered = list.reduce((sum, c) => sum + (c.teamCount || 0), 0);
  const levels = new Set(list.map((c) => c.level).filter(Boolean)).size;
  return [
    { label: 'Cuộc thi đang diễn ra', value: ongoing, sub: 'Đang nhận hồ sơ' },
    { label: 'Tổng số cuộc thi', value: total, sub: 'Đợt đánh giá đã công bố' },
    { label: 'Dự án đã đăng ký', value: registered, sub: 'Từ khắp toàn trường' },
    { label: 'Cấp độ tham gia', value: levels, sub: 'Trường / Bộ / Khoa' },
  ];
});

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
