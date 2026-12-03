<template>
  <div class="space-y-4">
    <header class="gov-panel flex flex-wrap items-center justify-between gap-3 p-4">
      <div>
        <h1 class="text-xl font-bold text-[#0B2545]">Quản lý Nhà tài trợ</h1>
        <p class="text-sm text-slate-600">Quản lý hồ sơ đối tác và theo dõi tài trợ cho các cuộc thi.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button class="gov-btn-secondary" @click="showImport = true">Nhập từ Excel</button>
        <button class="gov-btn-secondary" @click="exportList">Xuất Excel danh sách</button>
        <button class="gov-btn-primary" @click="openForm()">+ Thêm nhà tài trợ</button>
      </div>
    </header>
    <div class="grid gap-3 xl:grid-cols-[3fr_4fr]">
      <section v-for="group in metricGroups" :key="group.name" class="gov-panel space-y-2 p-3">
        <h2 class="text-sm font-semibold text-[#0B2545]">{{ group.name }}</h2>
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3" :class="{ 'sm:grid-cols-4': group.items.length === 4 }">
          <div v-for="[label, value] in group.items" :key="label" class="rounded border border-slate-200 p-2">
            <div class="text-xs text-slate-500">{{ label }}</div>
            <div class="font-semibold text-[#0B2545]">{{ loading || error ? '—' : value }}</div>
          </div>
        </div>
      </section>
    </div>
    <div class="gov-panel flex flex-wrap items-end gap-3 p-4">
      <label class="grid min-w-48 flex-1 gap-1 text-sm">
        Tìm nhà tài trợ
        <input v-model.trim="search" type="search" class="rounded border border-slate-300 px-3 py-2" placeholder="Tên, tên viết tắt hoặc mã số thuế" />
      </label>
      <label class="grid gap-1 text-sm">
        Trạng thái hợp tác
        <select v-model="statusFilter" class="rounded border border-slate-300 px-3 py-2">
          <option value="">Tất cả</option>
          <option v-for="[value, label] in statusOptions" :key="value" :value="value">{{ label }}</option>
        </select>
      </label>
      <label class="grid gap-1 text-sm">
        Loại hình
        <select v-model="typeFilter" class="rounded border border-slate-300 px-3 py-2">
          <option value="">Tất cả</option>
          <option v-for="[value, label] in typeOptions" :key="value" :value="value">{{ label }}</option>
        </select>
      </label>
      <label class="grid gap-1 text-sm">
        Cuộc thi
        <select id="sponsor-competition-filter" v-model="competitionFilter" :disabled="competitionsLoading" class="rounded border border-slate-300 px-3 py-2">
          <option value="">Tất cả</option>
          <option v-for="competition in competitions" :key="competition._id" :value="competition._id">{{ competition.name }}</option>
        </select>
      </label>
      <div class="flex gap-2 whitespace-nowrap">
        <button class="gov-btn-secondary" type="button" @click="resetFilters">Xóa bộ lọc</button>
        <button class="gov-btn-secondary" type="button" :disabled="loading" @click="refresh">Làm mới</button>
      </div>
    </div>
    <p v-if="competitionsError" role="alert" class="text-sm text-red-700">{{ competitionsError }}</p>
    <p v-if="error" role="alert" class="text-sm text-red-700">{{ error }}</p>
    <div v-if="loading" role="status" class="gov-panel p-4 text-sm text-slate-600">Đang tải nhà tài trợ…</div>
    <div v-if="!loading && !error" class="gov-panel overflow-x-auto">
    <table class="w-full min-w-[64rem] text-left text-sm">
      <thead><tr><th v-for="heading in headings" :key="heading" scope="col" class="border-b px-3 py-2">{{ heading }}</th></tr></thead>
      <tbody>
        <tr v-if="!items.length">
          <td :colspan="headings.length" class="px-3 py-6 text-center text-slate-600">
            {{ search || statusFilter || typeFilter || competitionFilter ? 'Không có hồ sơ phù hợp với bộ lọc.' : 'Chưa có hồ sơ nhà tài trợ.' }}
          </td>
        </tr>
        <tr v-for="(s, index) in items" :key="s._id">
          <td class="border px-2">{{ (page - 1) * pageSize + index + 1 }}</td>
          <td class="border px-2"><div class="flex items-center gap-2 py-1"><SponsorAvatar :sponsor="s" />{{ s.name }}</div></td>
          <td class="border px-2">{{ s.taxCode || '—' }}</td>
          <td class="border px-2">{{ typeOptions.find(([value]) => value === s.type)?.[1] || '—' }}</td>
          <td class="border px-2">{{ s.industry || '—' }}</td>
          <td class="border px-2">{{ statusOptions.find(([value]) => value === s.partnershipStatus)?.[1] || '—' }}</td>
          <td class="border px-2">{{ s.competitionCount ?? 0 }}</td>
          <td class="border px-2">{{ money(s.totalCommittedCash) }}</td>
          <td class="border px-2">{{ money(s.totalReceivedCash) }}</td>
          <td class="border px-2">
            <button class="gov-btn-secondary mr-1" @click="openDetail(s._id)">Chi tiết</button>
            <button class="gov-btn-secondary mr-1" @click="editItem(s)">Sửa</button>
            <button class="gov-btn-secondary" @click="remove(s._id)">Xóa</button>
          </td>
        </tr>
      </tbody>
    </table>
    </div>
    <nav v-if="!loading && !error && total > pageSize" aria-label="Trang nhà tài trợ" class="flex flex-wrap items-center justify-end gap-3">
      <span class="text-sm">Trang {{ page }}/{{ pageCount }} · {{ total }} hồ sơ</span>
      <button class="gov-btn-secondary" type="button" :disabled="page <= 1" @click="goToPage(page - 1)">Trang trước</button>
      <button class="gov-btn-secondary" type="button" :disabled="page >= pageCount" @click="goToPage(page + 1)">Trang sau</button>
    </nav>
    <AdminExcelImportModal
      v-if="showImport"
      :is-open="showImport"
      template-api="/admin/sponsors/import-template"
      preview-api="/admin/sponsors/import/preview"
      commit-api="/admin/sponsors/import/commit"
      :columns="importColumns"
      @close="showImport = false"
      @committed="refresh"
    />
    <AdminSponsorDetailView v-if="selectedSponsorId" :detail="store.detail" :sponsor-id="selectedSponsorId"
      :competitions="competitions" @back="selectedSponsorId=null" @updated="refreshSponsor" />
    <form v-if="showForm" class="gov-panel space-y-4 p-4" aria-label="Hồ sơ nhà tài trợ" @submit.prevent="save">
      <h2 class="font-semibold">{{ editingId ? 'Sửa nhà tài trợ' : 'Thêm nhà tài trợ' }}</h2>
      <div class="grid gap-3 sm:grid-cols-2">
        <label v-for="[key, label, type] in fields" :key="key" class="grid gap-1 text-sm">
          {{ label }}
          <input :id="'sponsor-' + key" v-model="form[key]" :type="type || 'text'" :required="key === 'name'"
            class="rounded border border-slate-300 px-2 py-1" />
        </label>
        <label v-for="[key, label, options] in choices" :key="key" class="grid gap-1 text-sm">
          {{ label }}
          <select :id="'sponsor-' + key" v-model="form[key]" class="rounded border border-slate-300 px-2 py-1">
            <option v-for="[value, caption] in options" :key="value" :value="value">{{ caption }}</option>
          </select>
        </label>
        <label class="grid gap-1 text-sm sm:col-span-2">
          Ghi chú
          <textarea v-model="form.notes" rows="3" class="rounded border border-slate-300 px-2 py-1" />
        </label>
      </div>
      <div class="flex gap-2">
        <button type="submit" class="gov-btn-primary" :disabled="saving || !form.name.trim()">Lưu</button>
        <button type="button" class="gov-btn-secondary" :disabled="saving" @click="showForm=false">Hủy</button>
      </div>
    </form>
  </div>
</template>
<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { adminService } from '../services/adminService';
import SponsorAvatar from '@/components/common/SponsorAvatar.vue';
import { sponsorService } from '../services/sponsorService';
import { useAdminSponsorsStore } from '../stores/useAdminSponsorsStore';
import AdminExcelImportModal from '../common/components/AdminExcelImportModal.vue';
import AdminSponsorDetailView from '../components/sponsors/AdminSponsorDetailView.vue';

const store = useAdminSponsorsStore();
const items = computed(() => store.items);
const search = ref('');
const statusFilter = ref('');
const typeFilter = ref('');
const competitionFilter = ref('');
const competitions = ref([]);
const competitionsLoading = ref(false);
const competitionsError = ref('');
const page = ref(1);
const pageSize = 20;
const total = computed(() => store.meta?.total || 0);
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)));
const summary = computed(() => store.meta?.summary || {});
const loading = computed(() => store.listLoading);
const selectedSponsorId = ref(null);
const error = ref('');
const saving = ref(false);
const editingId = ref(null);
const showForm = ref(false);
const showImport = ref(false);
const importColumns = [
  { key: 'name', label: 'Tên đơn vị' },
  { key: 'taxCode', label: 'MST' },
  { key: 'partnershipStatus', label: 'Trạng thái' },
];
const fields = [
  ['name', 'Tên đơn vị'], ['shortName', 'Tên viết tắt'], ['taxCode', 'Mã số thuế'],
  ['industry', 'Lĩnh vực'], ['address', 'Địa chỉ'], ['website', 'Website', 'url'],
  ['legalRepName', 'Người đại diện pháp luật'], ['legalRepPosition', 'Chức vụ người đại diện'],
  ['legalRepPhone', 'Điện thoại người đại diện', 'tel'], ['legalRepEmail', 'Email người đại diện', 'email'],
  ['contactPersonName', 'Đầu mối liên hệ'], ['contactPersonPosition', 'Chức vụ đầu mối'],
  ['contactPersonPhone', 'Điện thoại đầu mối', 'tel'], ['contactPersonEmail', 'Email đầu mối', 'email'],
];
const choices = [
  ['type', 'Loại hình', [['ENTERPRISE', 'Doanh nghiệp'], ['INVESTMENT_FUND', 'Quỹ đầu tư'], ['ALUMNI', 'Cựu sinh viên'],
    ['SOCIAL_ORG', 'Tổ chức xã hội'], ['INTERNAL_UNIT', 'Đơn vị nội bộ'], ['INDIVIDUAL', 'Cá nhân']]],
  ['partnershipStatus', 'Trạng thái', [['ACTIVE', 'Đang hợp tác'], ['PENDING', 'Chờ xác nhận'],
    ['INACTIVE', 'Không hoạt động'], ['TERMINATED', 'Đã chấm dứt']]],
];
const form = ref({ name: '' });

const currency = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const money = (value) => value == null ? 'Chưa cập nhật' : currency.format(value);
const headings = ['STT', 'Đơn vị', 'MST', 'Loại hình', 'Lĩnh vực', 'Trạng thái', 'Cuộc thi', 'Cam kết', 'Thực nhận', 'Thao tác'];
const metricGroups = computed(() => [
  { name: 'Tổng quan hợp tác', items: [
    ['Nhà tài trợ trong bộ lọc', total.value], ['Đang hợp tác', summary.value.active ?? 0],
    ['Cuộc thi đồng hành', summary.value.competitionCount ?? 0],
  ] },
  { name: 'Tài chính', items: [
    ['Tiền mặt cam kết', 'totalCommittedCash'], ['Tiền mặt thực nhận', 'totalReceivedCash'],
    ['Còn phải thu', 'totalOutstandingCash'], ['Hiện vật quy đổi', 'totalInKindValue'],
  ].map(([label, key]) => [label, money(summary.value.fundingCount ? summary.value[key] : null)]) },
]);
const statusOptions = choices.find(([key]) => key === 'partnershipStatus')[2];
const typeOptions = choices.find(([key]) => key === 'type')[2];

async function runRequest(action) {
  error.value = '';
  try {
    await action();
  } catch (cause) {
    error.value = cause?.response?.data?.message || 'Không thực hiện được thao tác nhà tài trợ.';
  }
}

async function loadPage() {
  const request = { page: page.value, limit: pageSize, search: search.value, type: typeFilter.value,
    status: statusFilter.value, competitionId: competitionFilter.value };
  const applied = await store.fetchList(request);
  if (applied && request.page > pageCount.value) {
    page.value = pageCount.value;
    await store.fetchList({ ...request, page: page.value });
  }
}
const refresh = () => runRequest(loadPage);
function goToPage(target) {
  page.value = target;
  return refresh();
}
function resetFilters() {
  search.value = '';
  statusFilter.value = '';
  typeFilter.value = '';
  competitionFilter.value = '';
}
watch([search, typeFilter, statusFilter, competitionFilter], (_values, old, onCleanup) => {
  page.value = 1;
  if (!old?.length) return refresh();
  const timer = setTimeout(refresh, 250);
  onCleanup(() => clearTimeout(timer));
}, { immediate: true });

onMounted(async () => {
  competitionsLoading.value = true;
  try {
    const result = await adminService.listCompetitions({ limit: 100 });
    const data = result?.data;
    competitions.value = Array.isArray(data) ? data : (data?.items ?? data?.competitions ?? []);
  } catch {
    competitionsError.value = 'Không tải được danh sách cuộc thi để lọc.';
  } finally {
    competitionsLoading.value = false;
  }
});

function openDetail(id) {
  selectedSponsorId.value = id;
  return runRequest(() => store.fetchDetail(id));
}

async function refreshSponsor(id) {
  await runRequest(async () => {
    if (selectedSponsorId.value === id) await store.fetchDetail(id);
    await loadPage();
  });
}

function openForm(item = null) {
  editingId.value = item?._id ?? null;
  form.value = {
    ...Object.fromEntries(fields.map(([key]) => [key, item?.[key] ?? ''])),
    ...Object.fromEntries(choices.map(([key, , options]) => [key, item?.[key] ?? options[0][0]])),
    notes: item?.notes ?? '',
  };
  showForm.value = true;
}

const editItem = openForm;

async function remove(id) {
  if (!window.confirm('Xóa nhà tài trợ này?')) return;
  await runRequest(async () => {
    await sponsorService.delete(id);
    if (selectedSponsorId.value === id) selectedSponsorId.value = null;
    await loadPage();
  });
}

async function save() {
  if (saving.value || !form.value.name.trim()) return;
  saving.value = true;
  await runRequest(async () => {
    const payload = Object.fromEntries(Object.entries(form.value).map(([key, value]) => [key, value.trim()]));
    if (editingId.value) await sponsorService.update(editingId.value, payload);
    else await sponsorService.create(payload);
    showForm.value = false;
    await loadPage();
  });
  saving.value = false;
}

async function exportList() {
  await runRequest(async () => {
    const res = await sponsorService.exportList();
    const url = URL.createObjectURL(res.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sponsors.xlsx';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}
</script>
