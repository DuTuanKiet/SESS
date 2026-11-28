<template>
  <section
    class="min-w-0 overflow-hidden rounded-lg border border-slate-200/70 bg-white shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]"
  >
    <div class="flex flex-nowrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
      <h2
        class="relative whitespace-nowrap pl-3 text-[14px] font-semibold tracking-tight text-slate-900 before:absolute before:bottom-0.5 before:left-0 before:top-0.5 before:w-1 before:rounded-full before:bg-[#1E56D9]"
      >
        Dự án đã phân công
      </h2>
      <span class="shrink-0 whitespace-nowrap text-xs text-slate-400">
        {{ filteredCount }} dự án
      </span>
    </div>

    <div class="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-3">
      <input
        :value="filters.keyword"
        type="text"
        placeholder="Tìm tên/mã dự án hoặc tên cố vấn"
        aria-label="Tìm dự án đã phân công"
        class="min-w-[140px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
        @input="emit('update-filter', { key: 'keyword', value: $event.target.value })"
      />
      <button
        v-if="hasFilters"
        type="button"
        class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 transition hover:border-[#1E56D9] hover:text-[#1E56D9]"
        @click="emit('reset-filters')"
      >
        Đặt lại
      </button>
    </div>

    <div v-if="isLoading" class="px-5 py-10 text-center text-xs text-slate-400">
      Đang tải danh sách dự án đã phân công...
    </div>

    <div v-else class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="gov-table-head">
            <th class="whitespace-nowrap px-4 py-2.5">Mã &amp; Tên dự án</th>
            <th class="whitespace-nowrap px-4 py-2.5">Trưởng nhóm</th>
            <th class="whitespace-nowrap px-4 py-2.5">Lĩnh vực</th>
            <th class="whitespace-nowrap px-4 py-2.5">Giảng viên cố vấn</th>
            <th class="whitespace-nowrap px-4 py-2.5">Trạng thái</th>
            <th class="whitespace-nowrap px-4 py-2.5 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in rows"
            :key="`assigned-${row.project?._id || row.id}`"
            class="border-b border-slate-100 last:border-0 hover:bg-[#F8FAFC]"
          >
            <td class="px-4 py-3 align-middle min-w-0">
              <p class="font-medium text-slate-800 truncate" :title="row.project?.title">
                {{ row.project?.code }} — {{ row.project?.title || row.project?.name || 'Dự án' }}
              </p>
              <p class="mt-0.5 text-xs text-slate-400 truncate" :title="row.project?.status">
                {{ row.project?.status }}
              </p>
            </td>

            <td class="px-4 py-3 align-middle min-w-0">
              <p class="font-medium text-slate-800 truncate" :title="leaderName(row)">
                {{ leaderName(row) }}
              </p>
              <p class="mt-0.5 text-xs text-slate-400 truncate">
                {{ row.project?.ownerId?.email || '' }}
              </p>
            </td>

            <td class="px-4 py-3 align-middle min-w-0">
              <span class="inline-flex items-center rounded-full border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 text-xs font-medium text-slate-600 truncate max-w-xs">
                {{ row.categoryName || row.project?.category || row.project?.field || '—' }}
              </span>
            </td>

            <td class="px-4 py-3 align-middle min-w-0">
              <p class="font-medium text-slate-800 truncate" :title="row.mentor?.fullName">
                {{ row.mentor?.fullName || 'Chưa có cố vấn' }}
              </p>
              <p class="mt-0.5 text-xs text-slate-400 truncate">{{ row.mentor?.email || '' }}</p>
            </td>

            <td class="px-4 py-3 align-middle min-w-0 truncate max-w-xs">
              <span
                class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold"
                :class="
                  row.status === 'ASSIGNED'
                    ? 'border-[#1E56D9]/30 bg-[#1E56D9]/10 text-[#1E56D9]'
                    : 'border-slate-200 bg-[#F8FAFC] text-slate-600'
                "
              >
                {{ statusLabel(row.status) }}
              </span>
            </td>

            <td class="px-4 py-3 text-right align-middle truncate max-w-xs">
              <button
                type="button"
                class="mr-2 cursor-pointer text-[11px] font-medium text-[#1E56D9] hover:underline"
                @click="emit('view-project', row.project)"
              >
                Xem chi tiết
              </button>
              <button
                type="button"
                class="cursor-pointer text-[11px] font-medium text-slate-600 hover:text-slate-800"
                @click="emit('reassign', { project: { projectId: row.project?._id || row.project?.id, code: row.project?.code, title: row.project?.title, status: row.project?.status }, mentor: row.mentor })"
              >
                Điều chuyển
              </button>
            </td>
          </tr>

          <tr v-if="!rows.length">
            <td colspan="6" class="px-4 py-10 text-center text-sm text-slate-400">
              Không có dự án nào đang được phân công cố vấn
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <AdminPagination
      :page="page"
      :page-size="pageSize"
      :total="filteredCount"
      unit="dự án"
      compact
      @update:page="emit('update:page', $event)"
      @update:page-size="emit('update:pageSize', $event)"
    />
  </section>
</template>

<script setup>
import AdminPagination from '@/modules/administration/common/components/ui/AdminPagination.vue';
import { ASSIGNMENT_STATUS_LABELS } from '@/modules/administration/utils/mentorAssignmentHelpers';

defineProps({
  rows: { type: Array, default: () => [] },
  filteredCount: { type: Number, default: 0 },
  filters: { type: Object, required: true },
  hasFilters: { type: Boolean, default: false },
  isLoading: { type: Boolean, default: false },
  page: { type: Number, default: 1 },
  pageSize: { type: Number, default: 10 },
});

const emit = defineEmits([
  'update-filter',
  'reset-filters',
  'update:page',
  'update:page-size',
  'view-project',
  'reassign',
]);

function leaderName(row) {
  const project = row.project || {};
  return (
    project.leaderInfo?.fullName ||
    (project.ownerId && typeof project.ownerId === 'object' ? project.ownerId.fullName : '') ||
    project.ownerName ||
    '—'
  );
}

function statusLabel(status) {
  const key = String(status || 'ASSIGNED').toUpperCase();
  return ASSIGNMENT_STATUS_LABELS[key] || 'Đang phụ trách';
}
</script>
