<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center gap-3">
      <select v-model="year" class="border rounded px-2 py-1">
        <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
      </select>
      <select v-model="compareYear" class="border rounded px-2 py-1">
        <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
      </select>
      <button @click="refresh" class="px-3 py-1 bg-blue-600 text-white rounded">Làm mới dữ liệu</button>
      <button @click="exportExcel" class="px-3 py-1 bg-green-600 text-white rounded">Xuất Excel báo cáo tổng hợp (6 sheet)</button>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
      <div v-for="(k, idx) in kpiList" :key="idx" class="border rounded p-3">
        <div class="text-sm text-gray-500">{{ k.label }}</div>
        <div class="text-xl font-bold">{{ fmt(k.current) }}</div>
        <div class="text-xs">Năm trước: {{ fmt(k.previous) }}</div>
        <div class="text-xs" :class="badgeClass(k)">{{ badgeText(k) }}</div>
      </div>
    </div>
    <div class="flex gap-2 border-b">
      <button v-for="t in tabs" :key="t" @click="activeTab=t" class="px-3 py-1" :class="activeTab===t?'border-b-2 border-blue-600':''">{{ t }}</button>
    </div>
    <div v-if="activeTab==='Tổng quan YoY'">
      <p class="text-sm text-slate-500">Dữ liệu tổng quan đã hiển thị ở các thẻ KPI phía trên.</p>
    </div>
    <div v-else-if="activeTab==='Cuộc thi'">
      <table class="w-full text-sm border"><thead><tr><th class="border px-2">Tên</th></tr></thead><tbody><tr v-for="(c,i) in (store.overview?.competitions||[])" :key="i"><td class="border px-2">{{ c }}</td></tr></tbody></table>
    </div>
    <div v-else>
      <p class="text-sm text-gray-500">Dữ liệu đang tải...</p>
    </div>
  </div>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue';
import { useAdminStatisticsStore } from '../stores/useAdminStatisticsStore';
import apiClient from '@/services/http/httpClient';

const store = useAdminStatisticsStore();
const year = ref(new Date().getFullYear());
const compareYear = ref(year.value - 1);
const activeTab = ref('Tổng quan YoY');
const tabs = ['Tổng quan YoY', 'Cuộc thi', 'Vinh danh Cố vấn', 'Giám khảo', 'Sinh viên', 'Đối soát Nhà tài trợ'];

const years = computed(() => {
  const y = new Date().getFullYear();
  return [y, y-1, y-2, y-3];
});

const fmtNumber = (v) => new Intl.NumberFormat('vi-VN').format(v || 0);
const fmtVnd = (v) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(v || 0);
const fmt = fmtNumber;

const kpiList = computed(() => {
  const o = store.overview || {};
  return [
    { label: 'Tổng Cuộc thi', current: o.competitions?.current, previous: o.competitions?.previous, isNewGrowth: o.competitions?.isNewGrowth },
    { label: 'Sinh viên tham gia', current: o.students?.current, previous: o.students?.previous, isNewGrowth: o.students?.isNewGrowth },
    { label: 'Cố vấn/GV hướng dẫn', current: o.mentorAssignments?.current, previous: o.mentorAssignments?.previous, isNewGrowth: o.mentorAssignments?.isNewGrowth },
    { label: 'Giám khảo chấm thi', current: o.evaluations?.current, previous: o.evaluations?.previous, isNewGrowth: o.evaluations?.isNewGrowth },
    { label: 'Tài trợ tiền mặt cam kết', current: o.committedCash?.current, previous: o.committedCash?.previous, isNewGrowth: o.committedCash?.isNewGrowth },
    { label: 'Tài trợ tiền mặt thực nhận', current: o.receivedCash?.current, previous: o.receivedCash?.previous, isNewGrowth: o.receivedCash?.isNewGrowth },
  ];
});

const badgeClass = (k) => {
  const diff = (k.current||0)-(k.previous||0);
  if (k.isNewGrowth) return 'text-gray-500';
  if (diff > 0) return 'text-green-600';
  if (diff < 0) return 'text-red-600';
  return 'text-gray-500';
};
const badgeText = (k) => {
  if (k.isNewGrowth) return 'Mới';
  const diff = (k.current||0)-(k.previous||0);
  const pct = k.previous ? ((diff/k.previous)*100).toFixed(1) : '0.0';
  return `${diff>=0?'+':''}${diff} (${pct}%)`;
};

const refresh = async () => {
  await store.fetchOverview(year.value, compareYear.value);
};
const exportExcel = async () => {
  const res = await apiClient.get('/admin/statistics/export-excel', { params: { year: year.value, compareYear: compareYear.value }, responseType: 'blob' });
  const url = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Bao_Cao_Thong_Ke_SESS_${year.value}_vs_${compareYear.value}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
};

onMounted(refresh);
</script>
