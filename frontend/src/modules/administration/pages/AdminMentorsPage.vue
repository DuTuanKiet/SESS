<template>
  <div class="space-y-5">
    <!-- Tiêu đề trang Giảng viên cố vấn -->
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="min-w-0">
        <h1 class="text-[20px] font-bold tracking-tight text-[#0B2545]">Giảng viên cố vấn</h1>
        <p class="mt-1 text-sm text-slate-500">
          Quản lý danh sách giảng viên cố vấn tham gia hướng dẫn dự án: xem danh sách, kích hoạt / khóa tài khoản cố vấn.
        </p>
      </div>

      <button
        type="button"
        :disabled="loading"
        class="gov-btn-secondary"
        @click="handleRefresh"
      >
        {{ loading ? 'Đang tải...' : 'Làm mới' }}
      </button>
    </div>

    <div v-if="errorMessage" class="gov-panel border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700" role="alert">
      {{ errorMessage }}
    </div>

    <!-- Dải chỉ số -->
    <div class="gov-metric-strip">
      <div>
        <div class="metric-label">Tổng cố vấn</div>
        <div class="metric-value">{{ stats.totalMentors }}</div>
        <div class="metric-subtext">{{ stats.activeMentors }} đang hoạt động · {{ stats.suspendedMentors }} đã khóa</div>
      </div>
      <div>
        <div class="metric-label">Đang hướng dẫn</div>
        <div class="metric-value">{{ stats.mentoringCount }}</div>
        <div class="metric-subtext">cố vấn có ít nhất một dự án đang phụ trách</div>
      </div>
    </div>

    <!-- Bộ lọc & Tìm kiếm -->
    <section class="gov-panel">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/60 px-5 py-3.5">
        <h2 class="text-[14px] font-semibold tracking-tight text-[#0B1F3A]">Danh sách giảng viên cố vấn</h2>

        <div class="flex flex-wrap items-center gap-2">
          <input
            v-model="filters.search"
            type="text"
            placeholder="Tìm kiếm họ tên, email, đơn vị..."
            aria-label="Tìm kiếm giảng viên cố vấn"
            class="gov-input w-72 text-sm"
          />

          <select
            v-model="filters.status"
            aria-label="Lọc theo trạng thái"
            class="gov-input w-48 text-sm"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang hoạt động</option>
            <option value="SUSPENDED">Đã khóa</option>
          </select>

          <button
            v-if="filters.search || filters.status"
            type="button"
            class="gov-btn-secondary"
            @click="resetFilters"
          >
            Đặt lại
          </button>
        </div>
      </div>

      <div v-if="loading" class="px-5 py-10 text-center text-xs text-slate-400">
        Đang tải danh sách giảng viên cố vấn...
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="gov-table-head">
              <th class="whitespace-nowrap px-4 py-2.5">Họ tên</th>
              <th class="whitespace-nowrap px-4 py-2.5">Email</th>
              <th class="whitespace-nowrap px-4 py-2.5">Đơn vị / Khoa</th>
              <th class="whitespace-nowrap px-4 py-2.5">Trạng thái</th>
              <th class="whitespace-nowrap px-4 py-2.5 text-right">Số dự án</th>
              <th class="whitespace-nowrap px-4 py-2.5 text-right">Thao tác</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="item in paginatedItems"
              :key="item._id || item.id"
              class="border-b border-slate-100 last:border-0 hover:bg-[#F8FAFC]"
            >
              <td class="whitespace-nowrap px-4 py-3 align-middle max-w-xs">
                <p class="text-xs font-medium text-slate-800 truncate">{{ item.fullName || item.name || '—' }}</p>
                <p v-if="item.title" class="mt-0.5 text-[11px] text-slate-400">{{ item.title }}</p>
              </td>

              <td class="whitespace-nowrap px-4 py-3 align-middle font-mono text-xs text-slate-500 truncate max-w-md">
                {{ item.email || '—' }}
              </td>

              <td class="px-4 py-3 align-middle max-w-xs">
                <p class="text-xs text-slate-600 truncate">{{ item.faculty || item.unit || '—' }}</p>
              </td>

              <td class="px-4 py-3 align-middle">
                <span class="gov-status-dot" :class="statusDotClass(item.status)">
                  {{ statusLabel(item.status) }}
                </span>
              </td>

              <td class="whitespace-nowrap px-4 py-3 align-middle font-mono text-xs text-slate-500 text-right">
                {{ item.projectCount || 0 }}
              </td>

              <td class="px-4 py-3 text-right align-middle">
                <div class="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    class="gov-btn-secondary text-xs px-2.5 py-1.5"
                    :disabled="isSubmitting"
                    @click="toggleMentorStatus(item)"
                  >
                    {{ item.status === 'ACTIVE' ? 'Khóa tài khoản' : 'Kích hoạt' }}
                  </button>
                </div>
              </td>
            </tr>

            <tr v-if="!paginatedItems.length">
              <td colspan="6" class="px-4 py-8 text-center text-sm text-slate-400">
                Không có giảng viên cố vấn phù hợp với bộ lọc hiện tại
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <AdminPagination
        v-if="totalPages > 1"
        :page="pagination.page"
        :page-size="pagination.limit"
        :total="pagination.total"
        unit="giảng viên"
        @update:page="setPage"
        @update:page-size="setPageSize"
      />
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useToastStore } from '@/stores/toast';
import { adminService } from '@/modules/administration/services/adminService';
import AdminPagination from '@/modules/administration/common/components/ui/AdminPagination.vue';

const toastStore = useToastStore();

const loading = ref(false);
const errorMessage = ref('');
const isSubmitting = ref(false);

const filters = ref({ search: '', status: '' });
const page = ref(1);
const limit = ref(20);
const total = ref(0);

const items = ref([]);
const paginatedItems = computed(() => items.value);
const pagination = computed(() => ({ page: page.value, limit: limit.value, total: total.value }));
const totalPages = computed(() => Math.ceil(total.value / limit.value) || 1);

const stats = ref({ totalMentors: 0, activeMentors: 0, suspendedMentors: 0, mentoringCount: 0 });

function normalizeList(res) {
  const data = res || {};
  const list = Array.isArray(data.data) ? data.data : Array.isArray(data) ? data : [];
  const pagination = data.pagination || {};
  return { list, page: pagination.page || 1, limit: pagination.limit || 20, total: pagination.total || list.length };
}

async function loadMentors() {
  loading.value = true;
  errorMessage.value = '';
  try {
    const res = await adminService.listMentors({
      page: page.value,
      limit: limit.value,
      search: filters.value.search || undefined,
      status: filters.value.status || undefined,
    });
    const { list, page: p, limit: l, total: t } = normalizeList(res);
    items.value = list;
    page.value = p;
    limit.value = l;
    total.value = t;
    stats.value = {
      totalMentors: t,
      activeMentors: list.filter((i) => i.status === 'ACTIVE').length,
      suspendedMentors: list.filter((i) => i.status === 'SUSPENDED').length,
      mentoringCount: list.filter((i) => (i.projectCount || 0) > 0).length,
    };
  } catch (err) {
    errorMessage.value = err.message || 'Không tải được danh sách giảng viên cố vấn.';
    toastStore.add({ message: errorMessage.value, type: 'error' });
  } finally {
    loading.value = false;
  }
}

async function handleRefresh() {
  page.value = 1;
  await loadMentors();
}

function resetFilters() {
  filters.value = { search: '', status: '' };
  page.value = 1;
  loadMentors();
}

function setPage(p) {
  page.value = p;
  loadMentors();
}

function setPageSize(s) {
  limit.value = s;
  page.value = 1;
  loadMentors();
}

function statusLabel(status) {
  const map = { ACTIVE: 'Đang hoạt động', SUSPENDED: 'Đã khóa' };
  return map[status] || status;
}

function statusDotClass(status) {
  return status === 'ACTIVE' ? 'gov-status-active' : 'gov-status-suspended';
}

async function toggleMentorStatus(item) {
  if (!item) return;
  const targetStatus = item.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
  isSubmitting.value = true;
  try {
    await adminService.updateMentorStatus(item._id || item.id, { status: targetStatus });
    toastStore.add({
      message: `Đã ${targetStatus === 'ACTIVE' ? 'kích hoạt' : 'khóa'} tài khoản cố vấn ${item.fullName || item.name || ''}.`,
      type: 'success',
    });
    await loadMentors();
  } catch (err) {
    toastStore.add({ message: err.message || 'Cập nhật trạng thái không thành công.', type: 'error' });
  } finally {
    isSubmitting.value = false;
  }
}

onMounted(() => {
  loadMentors();
});
</script>
