<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <button class="gov-btn-secondary" @click="$emit('back')">← Quay lại danh sách</button>
      <button class="gov-btn-secondary" @click="exportDetail">Xuất Excel hồ sơ (4 sheet)</button>
    </div>
    <AdminSubTabs :tabs="tabs" v-model="activeTab" />
    <div v-if="activeTab==='Thông tin chung'">
      <div class="gov-panel p-4">
        <h2 class="font-bold">{{ detail?.sponsor?.name }}</h2>
        <p>MST: {{ detail?.sponsor?.taxCode }}</p>
        <p>Trạng thái: {{ detail?.sponsor?.partnershipStatus }}</p>
      </div>
    </div>
    <div v-else-if="activeTab==='Tài chính & Hiện vật'">
      <table class="w-full text-sm border">
        <thead><tr><th class="border px-2">Năm</th><th class="border px-2">Cuộc thi</th><th class="border px-2">Cam kết</th><th class="border px-2">Thực nhận</th></tr></thead>
        <tbody>
          <tr v-for="sc in (detail?.sponsorCompetitions||[])" :key="sc._id">
            <td class="border px-2">{{ sc.year }}</td>
            <td class="border px-2">{{ sc.competitionId?.name || sc.competitionId?.code }}</td>
            <td class="border px-2">{{ sc.committedCash }}</td>
            <td class="border px-2">{{ sc.receivedCash }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-else-if="activeTab==='Quyền lợi & Nghiệm thu'">
      <div v-for="d in (detail?.deliverables||[])" :key="d._id" class="border p-2 mb-1">{{ d.benefitName }} - {{ d.status }}</div>
    </div>
    <div v-else-if="activeTab==='Lịch sử đồng hành & Vinh danh'">
      <div class="gov-panel p-4">
        <p>Số năm: {{ detail?.yearsOfPartnership }}</p>
        <p>Tổng cam kết: {{ detail?.totalCommittedCash }}</p>
        <p>Tổng thực nhận: {{ detail?.totalReceivedCash }}</p>
        <p>Tổng hiện vật: {{ detail?.totalInKindValue }}</p>
      </div>
    </div>
    <div v-else>
      <div v-for="log in (detail?.contactLogs||[])" :key="log._id" class="border p-2 mb-1">{{ log.summary }}</div>
    </div>
  </div>
</template>
<script setup>
import { ref } from 'vue';
import { sponsorService } from '../../services/sponsorService';
import AdminSubTabs from '../../common/components/ui/AdminSubTabs.vue';

defineProps({ detail: Object });
const emit = defineEmits(['back']);
const activeTab = ref('Thông tin chung');
const tabs = ['Thông tin chung', 'Tài chính & Hiện vật', 'Quyền lợi & Nghiệm thu', 'Lịch sử đồng hành & Vinh danh', 'Lịch sử trao đổi'];

async function exportDetail() {
  // placeholder handled by parent
}
</script>
