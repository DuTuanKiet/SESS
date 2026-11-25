<template>
  <section class="bg-[#F5F7FA] py-8 md:py-10 min-h-[55vh]">
    <PublicPageHeader
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Cuộc thi' }]"
      kicker="CUỘC THI KHỞI NGHIỆP"
      title="Cuộc thi Khởi nghiệp Sinh viên"
      description="Tổng hợp các cuộc thi khởi nghiệp dành cho sinh viên CTUT: cấp Khoa, cấp Trường và cấp Bộ. Xem lịch trình, thể lệ và đăng ký tham gia các cuộc thi đang mở."
    />

    <main class="sess-container">
      <CompetitionFilterBar
        v-model:active-status="activeStatus"
        v-model:active-level="activeLevel"
        v-model:search-query="searchQuery"
      />

      <div class="mt-10 lg:mt-12">
        <CompetitionStatsOverview :stats="statsArray" />
      </div>

      <div v-if="loading" class="mt-10 lg:mt-12 sess-card py-14 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Đang tải thông tin cuộc thi...</p>
      </div>

      <div v-else-if="loadError" class="mt-10 lg:mt-12 sess-card py-14 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Hiện chưa thể tải thông tin cuộc thi. Vui lòng thử lại sau.</p>
      </div>

      <div v-else-if="competitions.length === 0" class="mt-10 lg:mt-12 sess-card py-14 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Chưa có cuộc thi công khai nào. Thông tin sẽ được cập nhật khi ban tổ chức công bố.</p>
      </div>

      <div v-else class="mt-10 lg:mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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

import PublicPageHeader from '@/components/common/PublicPageHeader.vue';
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
