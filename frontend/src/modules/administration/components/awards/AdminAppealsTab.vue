<template>
  <section
    class="overflow-hidden rounded-lg border border-slate-200/70 bg-white shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]"
  >
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
      <h2
        class="relative whitespace-nowrap pl-3 text-[14px] font-semibold tracking-tight text-slate-900 before:absolute before:bottom-0.5 before:left-0 before:top-0.5 before:w-1 before:rounded-full before:bg-[#1E56D9]"
      >
        Danh sách phúc khảo
      </h2>
    </div>

    <div class="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-3">
      <input
        :value="filters.keyword"
        type="text"
        placeholder="Tìm mã dự án, sinh viên, lý do"
        aria-label="Tìm phúc khảo"
        class="w-72 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
        @input="emit('update-filter', { key: 'keyword', value: $event.target.value })"
      />

      <select
        :value="filters.status"
        aria-label="Lọc theo trạng thái phúc khảo"
        class="w-44 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
        @change="emit('update-filter', { key: 'status', value: $event.target.value })"
      >
        <option value="">Tất cả trạng thái</option>
        <option value="PENDING">Chờ xử lý</option>
        <option value="APPROVED">Đã duyệt</option>
        <option value="REJECTED">Đã từ chối</option>
      </select>

      <button
        v-if="hasFilters"
        type="button"
        class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9]"
        @click="emit('reset-filters')"
      >
        Đặt lại
      </button>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="gov-table-head">
            <th class="whitespace-nowrap px-4 py-2.5">Mã dự án</th>
            <th class="whitespace-nowrap px-4 py-2.5">Tiêu đề dự án</th>
            <th class="whitespace-nowrap px-4 py-2.5">Người nộp phúc khảo</th>
            <th class="whitespace-nowrap px-4 py-2.5">Lý do</th>
            <th class="whitespace-nowrap px-4 py-2.5">Trạng thái</th>
            <th class="whitespace-nowrap px-4 py-2.5">Ngày nộp</th>
            <th class="whitespace-nowrap px-4 py-2.5">Ngày cập nhật</th>
          </tr>
        </thead>

        <tbody>
          <tr
            v-for="appeal in rows"
            :key="appeal.id"
            class="border-b border-slate-100 last:border-0 hover:bg-[#F8FAFC]"
          >
            <td class="px-4 py-3 align-middle">
              <p class="font-mono text-xs font-semibold text-[#1E56D9]">{{ appeal.projectCode }}</p>
            </td>

            <td class="min-w-[200px] px-4 py-3 align-middle">
              <p class="font-medium text-slate-800 line-clamp-1">{{ appeal.projectTitle }}</p>
            </td>

            <td class="whitespace-nowrap px-4 py-3 align-middle">
              <p class="font-medium text-slate-800">{{ appeal.applicantName }}</p>
              <p class="text-xs text-slate-400">{{ appeal.applicantEmail }}</p>
            </td>

            <td class="min-w-[180px] px-4 py-3 align-middle">
              <p class="text-xs text-slate-600 line-clamp-2">{{ appeal.reason }}</p>
            </td>

            <td class="px-4 py-3 align-middle">
              <AdminStatusBadge :label="getStatusMeta(appeal.status).label" :tone="getStatusMeta(appeal.status).tone" />
            </td>

            <td class="whitespace-nowrap px-4 py-3 align-middle text-xs text-slate-500">{{ appeal.createdAt }}</td>
            <td class="whitespace-nowrap px-4 py-3 align-middle text-xs text-slate-500">{{ appeal.updatedAt }}</td>
          </tr>

          <tr v-if="!rows.length">
            <td colspan="7" class="px-4 py-8 text-center text-sm text-slate-400">
              Không có phúc khảo phù hợp
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <AdminPagination
      :page="page"
      :page-size="pageSize"
      :total="filteredCount"
      unit="phúc khảo"
      @update:page="emit('update:page', $event)"
      @update:page-size="emit('update:pageSize', $event)"
    />
  </section>
</template>

<script setup>
import AdminPagination from '@/modules/administration/common/components/ui/AdminPagination.vue';
import AdminStatusBadge from '@/modules/administration/common/components/ui/AdminStatusBadge.vue';

const APPEAL_STATUS = {
  PENDING: { label: 'Chờ xử lý', tone: 'amber' },
  APPROVED: { label: 'Đã duyệt', tone: 'green' },
  REJECTED: { label: 'Đã từ chối', tone: 'rose' },
};

defineProps({
  rows: {
    type: Array,
    default: () => [],
  },
  filteredCount: {
    type: Number,
    default: 0,
  },
  filters: {
    type: Object,
    required: true,
  },
  hasFilters: {
    type: Boolean,
    default: false,
  },
  page: {
    type: Number,
    default: 1,
  },
  pageSize: {
    type: Number,
    default: 5,
  },
});

const emit = defineEmits([
  'update-filter',
  'reset-filters',
  'update:page',
  'update:pageSize',
]);

function getStatusMeta(status) {
  return APPEAL_STATUS[status] || { label: status || '—', tone: 'slate' };
}
</script>