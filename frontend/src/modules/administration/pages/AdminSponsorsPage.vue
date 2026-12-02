<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-bold">Quản lý Nhà tài trợ</h1>
        <p class="text-sm text-slate-500">Danh sách và chi tiết nhà tài trợ</p>
      </div>
      <div class="flex gap-2">
        <button class="gov-btn-secondary" @click="exportList">Xuất Excel danh sách</button>
        <button class="gov-btn-primary" @click="showForm = true">+ Thêm nhà tài trợ</button>
      </div>
    </div>
    <div class="gov-metric-strip grid grid-cols-5 gap-2">
      <div class="gov-panel p-3"><div class="text-xs text-slate-500">Tổng nhà tài trợ</div><div class="text-lg font-bold">{{ items.length }}</div></div>
      <div class="gov-panel p-3"><div class="text-xs text-slate-500">Đang hợp tác</div><div class="text-lg font-bold">{{ items.filter(i=>i.partnershipStatus==='ACTIVE').length }}</div></div>
      <div class="gov-panel p-3"><div class="text-xs text-slate-500">Tiền mặt cam kết</div><div class="text-lg font-bold">{{ totalCommitted }}</div></div>
      <div class="gov-panel p-3"><div class="text-xs text-slate-500">Tiền mặt thực nhận</div><div class="text-lg font-bold">{{ totalReceived }}</div></div>
      <div class="gov-panel p-3"><div class="text-xs text-slate-500">Hiện vật quy đổi</div><div class="text-lg font-bold">{{ totalInKind }}</div></div>
    </div>
    <div v-if="loading" class="text-sm text-slate-500">Đang tải...</div>
    <div v-else-if="!items.length" class="text-sm text-slate-500">Không có dữ liệu</div>
    <table v-else class="w-full text-sm border">
      <thead><tr><th class="border px-2">Tên</th><th class="border px-2">MST</th><th class="border px-2">Trạng thái</th><th class="border px-2">Thao tác</th></tr></thead>
      <tbody>
        <tr v-for="s in items" :key="s._id">
          <td class="border px-2">{{ s.name }}</td>
          <td class="border px-2">{{ s.taxCode }}</td>
          <td class="border px-2">{{ s.partnershipStatus }}</td>
          <td class="border px-2">
            <button class="gov-btn-secondary mr-1" @click="openDetail(s._id)">Chi tiết</button>
            <button class="gov-btn-secondary mr-1" @click="editItem(s)">Sửa</button>
            <button class="gov-btn-secondary" @click="remove(s._id)">Xóa</button>
          </td>
        </tr>
      </tbody>
    </table>
    <AdminSponsorDetailView v-if="selectedSponsorId" :detail="store.detail" @back="selectedSponsorId=null" />
    <div v-if="showForm" class="gov-panel p-4">
      <input v-model="form.name" placeholder="Tên" class="border px-2 py-1 mr-2" />
      <button class="gov-btn-primary" @click="save">Lưu</button>
      <button class="gov-btn-secondary" @click="showForm=false">Hủy</button>
    </div>
  </div>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue';
import { useAdminSponsorsStore } from '../stores/useAdminSponsorsStore';
import AdminSponsorDetailView from '../components/sponsors/AdminSponsorDetailView.vue';

const store = useAdminSponsorsStore();
const items = computed(() => store.items);
const loading = computed(() => store.loading);
const selectedSponsorId = ref(null);
const detail = ref(null);
const showForm = ref(false);
const form = ref({ name: '' });

const totalCommitted = computed(() => store.items.reduce((a,b)=>a+(b.committedCash||0),0));
const totalReceived = computed(() => store.items.reduce((a,b)=>a+(b.receivedCash||0),0));
const totalInKind = computed(() => store.items.reduce((a,b)=>a+(b.inKindValue||0),0));

onMounted(() => store.fetchList({}));

async function openDetail(id) { selectedSponsorId.value = id; await store.fetchDetail(id); }
function editItem(s) { form.value = { ...s }; showForm.value = true; }
async function remove(id) { try { await sponsorService.delete(id); await store.fetchList({}); } catch(e){ alert(e?.response?.data?.message || 'Lỗi'); } }
async function save() { await sponsorService.create(form.value); showForm.value=false; await store.fetchList({}); }
async function exportList() { const res = await sponsorService.exportList(); const url = URL.createObjectURL(res.data); const a=document.createElement('a'); a.href=url; a.download='sponsors.xlsx'; a.click(); URL.revokeObjectURL(url); }
</script>
