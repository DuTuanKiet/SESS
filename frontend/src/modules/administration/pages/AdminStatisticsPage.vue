<template>
  <section class="space-y-4">
    <header class="gov-panel space-y-3 p-4">
      <h1 class="text-xl font-bold text-[#0B2545]">Thống kê, đối soát và vinh danh</h1>
      <p class="text-sm text-slate-600">So sánh hoạt động cuộc thi, người tham gia và tình hình tài trợ theo năm báo cáo.</p>
      <div class="flex flex-wrap items-end gap-3">
        <label class="grid gap-1 text-sm">Năm báo cáo
          <select v-model.number="year" class="rounded border px-2 py-1">
            <option v-for="value in years" :key="value">{{ value }}</option>
          </select>
        </label>
        <label class="grid gap-1 text-sm">Năm so sánh
          <select v-model.number="compareYear" class="rounded border px-2 py-1">
            <option v-for="value in years" :key="value">{{ value }}</option>
          </select>
        </label>
        <button class="gov-btn-secondary" :disabled="store.loading" @click="refresh">Làm mới</button>
        <button class="gov-btn-primary" :disabled="exporting" @click="exportExcel">
          {{ exporting ? 'Đang xuất…' : 'Xuất Excel báo cáo' }}
        </button>
      </div>
    </header>
    <AdminSubTabs :tabs="tabs" v-model:active-key="activeTab" />
    <p v-if="exportError" role="alert" class="text-red-700">{{ exportError }}</p>
    <p v-if="store.loading" role="status">Đang tải thống kê…</p>
    <p v-else-if="store.error" role="alert" class="text-red-700">{{ store.error }}</p>
    <template v-else-if="activeTab === 'overview' && store.overview">
    <div class="gov-metric-strip grid! gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <div v-for="[key, label, money] in metrics" :key="key" class="gov-panel p-3">
        <p>{{ label }}</p>
        <p class="text-xl font-semibold">{{ format(store.overview[key]?.current, money) }}</p>
        <p class="text-sm">Năm {{ compareYear }}: {{ format(store.overview[key]?.previous, money) }}</p>
        <p v-if="store.overview[key]" class="mt-2 border-t border-slate-100 pt-2 text-sm text-slate-600">
          {{ format(store.overview[key].diff, money) }} · {{ growthLabel(store.overview[key]) }}
        </p>
      </div>
      <p class="text-sm text-slate-600 sm:col-span-2 lg:col-span-3">
        Còn phải thu: {{ format(store.overview.outstandingCash?.current, true) }} ·
        Hiện vật quy đổi: {{ format(store.overview.inKindValue?.current, true) }} · Kiêm nhiệm: {{ format(store.overview.dualRoleCount) }}
      </p>
    </div>
    <section class="gov-panel space-y-4 p-4">
      <h2 class="font-semibold text-[#0B2545]">So sánh cuộc thi và người tham gia</h2>
      <div class="flex gap-4 text-xs text-slate-700">
        <span>■ {{ year }}</span><span class="text-slate-500">■ {{ compareYear }}</span>
      </div>
      <p v-if="!activityScale" class="text-sm text-slate-600">Chưa có hoạt động được ghi nhận trong hai năm.</p>
      <div v-else class="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
        <div class="flex h-36 flex-col justify-between text-xs text-slate-500" aria-hidden="true">
          <span>{{ format(activityScale) }}</span><span>{{ format(activityScale / 2) }}</span><span>0</span>
        </div>
        <div class="grid grid-cols-4 gap-2">
          <div v-for="[key, label] in activityMetrics" :key="key" class="min-w-0 text-center">
            <div class="flex h-36 items-end justify-center gap-1 border-b border-l border-slate-300 px-1">
              <div v-for="[period, caption] in [['current', year], ['previous', compareYear]]" :key="period"
                class="relative w-1/3 max-w-10 rounded-t" :class="period === 'current' ? 'bg-[#0B2545]' : 'bg-slate-400'"
                :style="{ height: (Math.max(0, store.overview[key]?.[period] ?? 0) / activityScale * 100) + '%' }"
                :title="`${label} · ${caption}: ${format(store.overview[key]?.[period])}`">
                <span class="absolute inset-x-0 bottom-full text-xs text-slate-800">{{ format(store.overview[key]?.[period]) }}</span>
              </div>
            </div>
            <p class="mt-1 text-xs">{{ label }}</p>
          </div>
        </div>
      </div>
    </section>
    <div class="grid gap-4 lg:grid-cols-2">
      <section class="gov-panel space-y-3 p-4">
        <h2 class="font-semibold text-[#0B2545]">Trạng thái dự án theo mùa {{ year }}</h2>
        <p v-if="!statusChart.total" class="text-sm text-slate-600">Chưa ghi nhận dự án trong các cuộc thi của năm này.</p>
        <div v-else class="flex flex-wrap items-center gap-4">
          <div class="grid h-32 w-32 shrink-0 place-items-center rounded-full" :style="{ background: statusChart.background }" aria-hidden="true">
            <span class="grid h-20 w-20 place-items-center rounded-full bg-white text-lg font-semibold text-[#0B2545]">{{ statusChart.total }}</span>
          </div>
          <ul class="space-y-1 text-sm">
            <li v-for="segment in statusChart.segments" :key="segment.status" class="flex items-center gap-2">
              <span class="h-3 w-3 rounded-sm" :style="{ backgroundColor: segment.color }" aria-hidden="true"></span>
              {{ segment.label }} · {{ format(segment.count) }} dự án
            </li>
          </ul>
        </div>
      </section>
      <section class="gov-panel space-y-3 p-4">
        <h2 class="font-semibold text-[#0B2545]">Đối soát tiền tài trợ theo năm (VNĐ)</h2>
        <p v-if="!fundingScale" class="text-sm text-slate-600">Chưa có giá trị tài trợ dương trong hai năm chọn.</p>
        <div v-for="[key, label] in fundingMetrics" v-else :key="key" class="space-y-1">
          <p class="text-sm font-medium">{{ label }}</p>
          <div v-for="[period, caption] in [['current', year], ['previous', compareYear]]" :key="period"
            class="grid grid-cols-[3rem_minmax(1rem,1fr)_auto] items-center gap-2 text-xs">
            <span>{{ caption }}</span>
            <div class="h-2 rounded bg-slate-100" aria-hidden="true">
              <div class="h-full rounded" :class="period === 'current' ? 'bg-[#0B2545]' : 'bg-slate-400'"
                :style="{ width: ((store.overview[key]?.[period] ?? 0) / fundingScale * 100) + '%' }" />
            </div>
            <span>{{ format(store.overview[key]?.[period], true) }}</span>
          </div>
        </div>
      </section>
    </div>
    <section class="gov-panel p-4">
      <h2 class="mb-3 font-semibold text-[#0B2545]">Đối chiếu năm {{ year }} và {{ compareYear }}</h2>
      <div class="overflow-x-auto">
      <table class="min-w-full text-left text-sm">
        <thead>
          <tr class="border-b text-slate-600">
            <th scope="col" class="p-2">Chỉ tiêu</th>
            <th scope="col" class="p-2">{{ compareYear }}</th>
            <th scope="col" class="p-2">{{ year }}</th>
            <th scope="col" class="p-2">Chênh lệch</th>
            <th scope="col" class="p-2">Biến động</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="[key, label, money] in metrics" :key="key" class="border-b border-slate-100">
            <th scope="row" class="p-2 font-medium">{{ label }}</th>
            <td class="p-2">{{ format(store.overview[key]?.previous, money) }}</td>
            <td class="p-2">{{ format(store.overview[key]?.current, money) }}</td>
            <td class="p-2">{{ format(store.overview[key]?.diff, money) }}</td>
            <td class="p-2">{{ store.overview[key] ? growthLabel(store.overview[key]) : '—' }}</td>
          </tr>
        </tbody>
      </table>
      </div>
    </section>
    </template>
    <p v-else-if="!store.rows.length" class="gov-panel p-4">Không có dữ liệu trong năm đã chọn.</p>
    <div v-else class="gov-panel overflow-x-auto p-4">
      <div class="mb-4 flex flex-wrap items-end gap-3" aria-label="Bộ lọc bảng thống kê">
        <label v-if="statusOptions.length" class="grid gap-1 text-sm">Trạng thái
          <select v-model="statusFilter" class="rounded border px-2 py-1">
            <option value="">Tất cả</option>
            <option v-for="value in statusOptions" :key="value" :value="value">{{ reportStatusLabel(value) }}</option>
          </select>
        </label>
        <label v-if="['mentors', 'judges', 'students'].includes(activeTab)" class="grid gap-1 text-sm">Khoa
          <select v-model="facultyFilter" class="rounded border px-2 py-1">
            <option value="">Tất cả</option>
            <option v-for="value in facultyOptions" :key="value">{{ value }}</option>
          </select>
        </label>
        <label v-if="['mentors', 'students'].includes(activeTab)" class="flex items-center gap-2 text-sm">
          <input v-model="awardOnly" type="checkbox" /> Chỉ dự án đạt giải
        </label>
      </div>
      <section v-if="activeTab === 'competitions'" class="mb-4 space-y-2" aria-label="Số dự án theo cuộc thi">
        <h2 class="font-semibold text-[#0B2545]">Số dự án theo cuộc thi · {{ year }}</h2>
        <div v-for="entry in filteredRows" :key="entry._id" class="grid grid-cols-[minmax(8rem,2fr)_3fr_auto] items-center gap-2 text-sm">
          <span>{{ entry.name }}</span>
          <div class="h-2 rounded bg-slate-100" aria-hidden="true"><div class="h-full rounded bg-[#0B2545]"
            :style="{ width: (competitionScale ? entry.projectCount / competitionScale * 100 : 0) + '%' }" /></div>
          <span>{{ format(entry.projectCount) }} dự án</span>
        </div>
      </section>
      <p v-if="activeTab === 'sponsors'" class="mb-3 text-sm text-slate-600">
        Theo năm ghi trên đợt tài trợ. Khoản còn phải thu tính trên từng đợt, bỏ qua đợt đã hủy.
      </p>
      <table class="min-w-full text-left text-sm">
        <thead><tr><th v-for="[key, label] in columns[activeTab]" :key="key" class="border-b px-3 py-2">{{ label }}</th></tr></thead>
        <tbody>
          <tr v-if="!filteredRows.length"><td :colspan="columns[activeTab].length" class="p-3">Không có dữ liệu phù hợp bộ lọc.</td></tr>
          <tr v-for="row in filteredRows" :key="row._id">
            <td v-for="[key, , money] in columns[activeTab]" :key="key" class="border-b px-3 py-2">
              {{ key === 'status' || key === 'disbursementStatus' ? reportStatusLabel(row[key]) : format(row[key], money) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <section v-if="activeTab === 'sponsors' && !store.loading && !store.error" class="gov-panel overflow-x-auto p-4">
      <h2 class="mb-2 font-semibold text-[#0B2545]">Xếp hạng thực nhận lũy kế đến năm {{ year }}</h2>
      <p class="mb-3 text-sm text-slate-600">Sắp theo tiền thực nhận, bỏ qua đợt đã hủy. Cấp tri ân: Chưa thiết lập.</p>
      <p v-if="!store.sponsorRanking.length" class="text-sm">Chưa ghi nhận đợt tài trợ.</p>
      <table v-else class="min-w-full text-left text-sm">
        <thead><tr><th class="p-2">Hạng</th><th class="p-2">Đơn vị</th><th class="p-2">Số năm đồng hành</th>
          <th class="p-2">Cam kết</th><th class="p-2">Thực nhận</th><th class="p-2">Hạng tài trợ cao nhất</th></tr></thead>
        <tbody><tr v-for="(row, index) in store.sponsorRanking" :key="row._id" class="border-b border-slate-100">
          <td class="p-2">{{ index + 1 }}</td><td class="p-2">{{ row.sponsorName }}</td><td class="p-2">{{ row.years }}</td>
          <td class="p-2">{{ format(row.committedCash, true) }}</td><td class="p-2">{{ format(row.receivedCash, true) }}</td>
          <td class="p-2">{{ tierLabels[row.highestTier] || 'Chưa ghi nhận hạng' }}</td>
        </tr></tbody>
      </table>
    </section>
  </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import AdminSubTabs from '../common/components/ui/AdminSubTabs.vue';
import { useAdminStatisticsStore } from '../stores/useAdminStatisticsStore';
import { statisticsService } from '../services/statisticsService';
import { PROJECT_STATUS } from '../constants/adminConstants';

const store = useAdminStatisticsStore();
const tierLabels = { BRONZE: 'Đồng', SILVER: 'Bạc', GOLD: 'Vàng', DIAMOND: 'Kim cương' };
const competitionScale = computed(() => Math.max(0, ...store.rows.map((row) => row.projectCount ?? 0)));
const fundingMetrics = [
  ['committedCash', 'Cam kết'], ['receivedCash', 'Thực nhận'], ['outstandingCash', 'Còn phải thu'],
];
const fundingScale = computed(() => Math.max(0, ...fundingMetrics.flatMap(([key]) => [
  store.overview?.[key]?.current ?? 0, store.overview?.[key]?.previous ?? 0,
])));
const statusColors = ['#0B2545', '#25708D', '#58958C', '#7563A8', '#BC8545', '#A25259', '#536F89', '#6C793E', '#936C8B', '#7B858E'];
const statusChart = computed(() => {
  const rows = store.overview?.projectStatus || [];
  const total = rows.reduce((count, row) => count + row.count, 0);
  let offset = 0;
  const segments = rows.map((row, index) => {
    const start = offset;
    offset += row.count;
    const color = statusColors[index % statusColors.length];
    return { ...row, color, label: PROJECT_STATUS[row.status]?.label || 'Chưa xác định',
      stop: `${color} ${start / total * 100}% ${offset / total * 100}%` };
  });
  return { total, segments, background: total ? `conic-gradient(${segments.map((segment) => segment.stop).join(', ')})` : '' };
});
const route = useRoute();
const tabs = [
  { key: 'overview', label: 'Tổng quan YoY' },
  { key: 'competitions', label: 'Cuộc thi' },
  { key: 'mentors', label: 'Cố vấn' },
  { key: 'judges', label: 'Giám khảo' },
  { key: 'students', label: 'Sinh viên' },
  { key: 'sponsors', label: 'Nhà tài trợ' },
];
const columns = {
  competitions: [['code', 'Mã'], ['name', 'Cuộc thi'], ['season', 'Mùa'], ['status', 'Trạng thái'], ['projectCount', 'Số dự án']],
  mentors: [['mentorName', 'Cố vấn'], ['faculty', 'Khoa'], ['projectName', 'Dự án'], ['status', 'Trạng thái']],
  judges: [['judgeName', 'Giám khảo'], ['faculty', 'Khoa'], ['projectName', 'Dự án'], ['roundName', 'Vòng chấm'], ['totalScore', 'Điểm']],
  students: [['ownerName', 'Chủ đề tài'], ['faculty', 'Khoa'], ['code', 'Mã đề tài'], ['title', 'Đề tài'], ['status', 'Trạng thái']],
  sponsors: [['sponsorName', 'Nhà tài trợ'], ['competitionName', 'Cuộc thi'], ['committedCash', 'Cam kết', true], ['receivedCash', 'Thực nhận', true], ['outstandingCash', 'Còn phải thu', true], ['inKindValue', 'Hiện vật', true], ['disbursementStatus', 'Trạng thái']],
};
const metrics = [
  ['competitions', 'Cuộc thi'], ['students', 'Sinh viên tham gia'], ['mentors', 'Cố vấn'],
  ['judges', 'Giám khảo'], ['committedCash', 'Tiền mặt cam kết', true], ['receivedCash', 'Tiền mặt thực nhận', true],
];
const activityMetrics = metrics.slice(0, 4);
const activityScale = computed(() => Math.ceil(Math.max(0, ...activityMetrics.flatMap(([key]) => [
  store.overview?.[key]?.current ?? 0, store.overview?.[key]?.previous ?? 0,
])) / 2) * 2);
const activeTab = ref('overview');
const statusFilter = ref('');
const facultyFilter = ref('');
const awardOnly = ref(false);
const rowStatus = (row) => row.status || row.disbursementStatus;
const statusOptions = computed(() => [...new Set(store.rows.map(rowStatus).filter(Boolean))]);
const facultyOptions = computed(() => [...new Set(store.rows.map((row) => row.faculty).filter(Boolean))].sort());
const filteredRows = computed(() => store.rows.filter((row) =>
  (!statusFilter.value || rowStatus(row) === statusFilter.value) &&
  (!facultyFilter.value || row.faculty === facultyFilter.value) &&
  (!awardOnly.value || row.hasAward)
));
const statusLabelsByTab = {
  competitions: { UPCOMING: 'Sắp diễn ra', OPEN: 'Đang mở', CLOSED: 'Đã đóng', COMPLETED: 'Hoàn thành', DRAFT: 'Bản nháp' },
  mentors: { ASSIGNED: 'Đã phân công', COMPLETED: 'Đã hoàn thành' },
  sponsors: { COMMITTED: 'Đã cam kết', PARTIAL: 'Nhận một phần', COMPLETED: 'Đã nhận đủ', CANCELLED: 'Đã hủy' },
};
const reportStatusLabel = (value) => statusLabelsByTab[activeTab.value]?.[value] ||
  (activeTab.value === 'students' ? PROJECT_STATUS[value]?.label : '') || 'Chưa xác định';
const year = ref(new Date().getFullYear());
const compareYear = ref(year.value - 1);
const years = Array.from({ length: 5 }, (_, index) => year.value - index);
const exporting = ref(false);
const exportError = ref('');
const numericFormat = new Intl.NumberFormat('vi-VN');
const currencyFormat = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const percentFormat = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 1 });
function growthLabel(metric) {
  if (metric.isNewGrowth) return 'Phát sinh mới';
  return metric.diff === 0 ? 'Không biến động' : percentFormat.format(metric.growthPercent / 100);
}
function format(value, money) {
  if (value == null || value === '') return 'Chưa cập nhật';
  if (typeof value !== 'number') return value;
  return (money ? currencyFormat : numericFormat).format(value);
}
const refresh = () => store.fetchReport(activeTab.value, year.value, compareYear.value);
watch(() => route.query.tab, (tab) => {
  if (tabs.some((item) => item.key === tab)) activeTab.value = tab;
}, { immediate: true });
watch([activeTab, year, compareYear], refresh, { immediate: true });
watch([activeTab, year], () => {
  statusFilter.value = '';
  facultyFilter.value = '';
  awardOnly.value = false;
});

async function exportExcel() {
  exporting.value = true;
  exportError.value = '';
  const selectedYear = year.value;
  const selectedCompareYear = compareYear.value;
  try {
    const res = await statisticsService.export(selectedYear, selectedCompareYear);
    const url = URL.createObjectURL(res.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Bao_Cao_Thong_Ke_SESS_' + selectedYear + '_vs_' + selectedCompareYear + '.xlsx';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    exportError.value = 'Không xuất được báo cáo thống kê.';
  } finally {
    exporting.value = false;
  }
}
</script>
