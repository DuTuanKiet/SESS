<template>
  <section class="gov-panel">
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
      <div>
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="relative whitespace-nowrap pl-3 text-[14px] font-semibold tracking-tight text-slate-900 before:absolute before:bottom-0.5 before:left-0 before:top-0.5 before:w-1 before:rounded-full before:bg-[#0B1F3A]">
            Danh sách Giảng viên cố vấn
          </h2>
        </div>
        <p class="mt-0.5 text-xs text-slate-400">
          Quản lý hồ sơ, chuyên môn và trạng thái tài khoản giảng viên cố vấn
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="gov-btn-secondary"
          @click="emit('export-template')"
        >
          Tải biểu mẫu Excel
        </button>
        <button
          type="button"
          class="gov-btn-secondary"
          @click="emit('export-excel')"
        >
          Xuất bảng Excel
        </button>
        <button
          type="button"
          class="gov-btn-secondary border-[#C7D7F5] bg-[#F1F7FF] text-[#1E56D9] hover:border-[#1E56D9] hover:bg-[#E4EEFF]"
          @click="emit('open-import')"
        >
          Nhập từ Excel
        </button>
        <button
          type="button"
          class="gov-btn-primary"
          @click="emit('add-mentor')"
        >
          + Thêm giảng viên
        </button>
      </div>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3">
      <div class="flex flex-wrap items-center gap-2">
        <input
          :value="filters.keyword"
          type="text"
          placeholder="Tìm họ tên, mã giảng viên, email, khoa..."
          class="w-64 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15"
          @input="emit('update-filter', { key: 'keyword', value: $event.target.value })"
        />

        <select
          :value="filters.faculty"
          aria-label="Lọc theo khoa hoặc đơn vị"
          class="w-48 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15"
          @change="emit('update-filter', { key: 'faculty', value: $event.target.value })"
        >
          <option value="">Tất cả khoa / đơn vị</option>
          <option v-for="fac in facultyOptions" :key="fac" :value="fac">
            {{ fac }}
          </option>
        </select>

        <select
          :value="filters.status"
          aria-label="Lọc theo trạng thái tài khoản"
          class="w-44 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15"
          @change="emit('update-filter', { key: 'status', value: $event.target.value })"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ACTIVE">Hoạt động</option>
          <option value="INACTIVE">Tạm khóa</option>
        </select>

        <button
          v-if="hasFilters"
          type="button"
          class="gov-btn-secondary"
          @click="emit('reset-filters')"
        >
          Đặt lại
        </button>
      </div>

      <span class="whitespace-nowrap text-xs text-slate-400">
        {{
          hasFilters
            ? `Tìm thấy ${filteredCount}/${totalCount} giảng viên`
            : `Tổng ${totalCount} giảng viên`
        }}
      </span>
    </div>

    <div
      v-if="selectedIds.length"
      class="flex flex-wrap items-center justify-between gap-2 border-b border-[#C7D7F5] bg-[#F1F7FF] px-5 py-2.5 text-xs text-[#0B1F4B]"
    >
      <div class="flex flex-wrap items-center gap-2">
        <span class="font-semibold">Đã chọn {{ selectedIds.length }} mục</span>
        <button
          type="button"
          class="cursor-pointer text-[11px] font-semibold text-[#1E56D9] hover:underline"
          @click="emit('clear-selection')"
        >
          Bỏ chọn
        </button>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="gov-btn-primary"
          @click="emit('bulk-status', 'ACTIVE')"
        >
          Mở khóa đã chọn
        </button>
        <button
          type="button"
          class="gov-btn-danger"
          @click="emit('bulk-status', 'INACTIVE')"
        >
          Tạm khóa đã chọn
        </button>
      </div>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="gov-table-head text-left">
            <th class="w-10 whitespace-nowrap px-4 py-2.5">
              <input
                type="checkbox"
                aria-label="Chọn tất cả giảng viên trên trang"
                :checked="isAllOnPageSelected"
                :indeterminate.prop="isSomeOnPageSelected && !isAllOnPageSelected"
                class="h-3.5 w-3.5 cursor-pointer accent-[#0B1F3A]"
                @change="emit('toggle-select-all', $event.target.checked)"
              />
            </th>
            <th class="whitespace-nowrap px-4 py-2.5">Họ tên</th>
            <th class="whitespace-nowrap px-4 py-2.5">Mã giảng viên</th>
            <th class="whitespace-nowrap px-4 py-2.5">Email</th>
            <th class="whitespace-nowrap px-4 py-2.5">Khoa / Đơn vị</th>
            <th class="whitespace-nowrap px-4 py-2.5">Chuyên môn</th>
            <th class="whitespace-nowrap px-4 py-2.5">Dự án đang hướng dẫn</th>
            <th class="whitespace-nowrap px-4 py-2.5">Trạng thái</th>
            <th class="whitespace-nowrap px-4 py-2.5 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="mentor in rows"
            :key="mentor.id"
            class="border-b border-slate-100 last:border-0 hover:bg-slate-50"
            :class="{ 'bg-[#F1F7FF]/60': selectedSet.has(mentor.id) }"
          >
            <td class="w-10 px-4 py-3 align-middle">
              <input
                type="checkbox"
                :checked="selectedSet.has(mentor.id)"
                :aria-label="`Chọn giảng viên ${mentor.fullName || mentor.name}`"
                class="h-3.5 w-3.5 cursor-pointer accent-[#0B1F3A]"
                @change="emit('toggle-select-row', { id: mentor.id, checked: $event.target.checked })"
              />
            </td>
            <td class="px-4 py-3 align-middle">
              <div class="flex items-center gap-3">
                <AdminAvatarBadge :name="mentor.fullName || mentor.name" :tone="getMentorTone(mentor)" />
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="font-semibold text-slate-900">{{ mentor.fullName || mentor.name }}</span>
                  </div>
                </div>
              </div>
            </td>
            <td class="whitespace-nowrap px-4 py-3 align-middle font-mono text-xs font-semibold text-slate-700">
              {{ mentor.staffCode || mentor.code || 'Chưa có mã' }}
            </td>
            <td class="whitespace-nowrap px-4 py-3 align-middle text-xs text-slate-700">
              {{ mentor.email }}
            </td>
            <td class="whitespace-nowrap px-4 py-3 align-middle text-xs font-medium text-slate-700">
              {{ mentor.faculty || mentor.unit || 'Chưa cập nhật' }}
            </td>
            <td class="px-4 py-3 align-middle text-xs">
              <div class="flex flex-wrap gap-1">
                <span
                  v-for="field in (mentor.expertise || mentor.fields || [])"
                  :key="field"
                  class="gov-tag"
                >
                  {{ field }}
                </span>
                <span v-if="!(mentor.expertise?.length || mentor.fields?.length)" class="text-slate-400 italic">
                  Chưa cập nhật
                </span>
              </div>
            </td>
            <td class="whitespace-nowrap px-4 py-3 align-middle text-xs font-mono text-slate-700 tabular-nums">
              {{ mentor.activeProjectsCount || mentor.activeProjects || 0 }} / {{ mentor.maxProjects || 2 }}
            </td>
            <td class="whitespace-nowrap px-4 py-3 align-middle">
              <span
                class="gov-status-dot"
                :class="mentor.status === 'ACTIVE' ? 'gov-status-active' : 'gov-status-suspended'"
              >
                {{ mentor.status === 'ACTIVE' ? 'Hoạt động' : 'Tạm khóa' }}
              </span>
            </td>
            <td class="whitespace-nowrap px-4 py-3 text-right align-middle">
              <button
                type="button"
                class="gov-btn-secondary"
                @click="emit('view-detail', mentor.id)"
              >
                Xem chi tiết / Sửa
              </button>
            </td>
          </tr>

          <tr v-if="!rows.length">
            <td colspan="9" class="px-4 py-10 text-center text-sm text-slate-400">
              Không tìm thấy giảng viên phù hợp với điều kiện lọc.
              <button
                v-if="hasFilters"
                type="button"
                class="ml-2 cursor-pointer font-semibold text-[#0B1F3A] hover:underline"
                @click="emit('reset-filters')"
              >
                Xem tất cả giảng viên
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <AdminPagination
      :page="page"
      :page-size="pageSize"
      :total="filteredCount"
      unit="giảng viên"
      @update:page="emit('update:page', $event)"
      @update:page-size="emit('update:pageSize', $event)"
    />
  </section>
</template>

<script setup>
import { computed } from 'vue';
import AdminAvatarBadge from '@/modules/administration/common/components/ui/AdminAvatarBadge.vue';
import AdminPagination from '@/modules/administration/common/components/ui/AdminPagination.vue';

const props = defineProps({
  rows: {
    type: Array,
    default: () => [],
  },
  totalCount: {
    type: Number,
    default: 0,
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
  facultyOptions: {
    type: Array,
    default: () => [],
  },
  selectedIds: {
    type: Array,
    default: () => [],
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
  'toggle-select-row',
  'toggle-select-all',
  'clear-selection',
  'bulk-status',
  'view-detail',
  'add-mentor',
  'open-import',
  'export-template',
  'export-excel',
  'update:page',
  'update:pageSize',
]);

const selectedSet = computed(() => new Set(props.selectedIds));
const isAllOnPageSelected = computed(
  () => props.rows.length > 0 && props.rows.every((row) => selectedSet.value.has(row.id))
);
const isSomeOnPageSelected = computed(() =>
  props.rows.some((row) => selectedSet.value.has(row.id))
);

function getMentorTone(mentor) {
  return mentor.status === 'ACTIVE' ? 'green' : 'slate';
}
</script>