<template>
  <AdminModal
    :is-open="isOpen && Boolean(log)"
    title="Chi tiết bản ghi nhật ký thao tác"
    :subtitle="modalSubtitle"
    max-width="3xl"
    @close="emit('close')"
  >
    <div v-if="log" class="space-y-4">
      <!-- Thẻ thông tin tổng quan 4 ô -->
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-lg border border-slate-200 bg-white p-3">
          <p class="text-[10.5px] font-semibold uppercase leading-4 tracking-wider text-slate-400">
            Thời gian ghi nhận
          </p>
          <p class="mt-1.5 flex min-h-6 items-center font-mono text-xs font-semibold leading-4 text-slate-800">
            {{ formattedTimestamp }}
          </p>
        </div>

        <div class="rounded-lg border border-slate-200 bg-white p-3 min-w-0">
          <p class="text-[10.5px] font-semibold uppercase leading-4 tracking-wider text-slate-400">
            Người thực hiện
          </p>
          <div class="mt-1.5 flex min-h-6 items-center gap-2">
            <p class="text-xs font-semibold leading-4 text-slate-800 truncate">{{ log.actorEmail || '—' }}</p>
            <span class="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200">
              {{ formattedActorRole }}
            </span>
          </div>
        </div>

        <div class="rounded-lg border border-slate-200 bg-white p-3">
          <p class="text-[10.5px] font-semibold uppercase leading-4 tracking-wider text-slate-400">
            Hành động
          </p>
          <div class="mt-1.5 flex min-h-6 items-center">
            <AdminStatusBadge :label="actionMeta.label" :tone="actionMeta.tone" />
          </div>
        </div>

        <div class="rounded-lg border border-slate-200 bg-white p-3">
          <p class="text-[10.5px] font-semibold uppercase leading-4 tracking-wider text-slate-400">
            Nguồn truy cập
          </p>
          <p class="mt-1.5 flex min-h-6 items-center font-mono text-xs font-semibold leading-4 text-slate-800">
            {{ formattedIpAddress }}
          </p>
        </div>
      </div>

      <!-- Khối Tóm tắt nổi bật -->
      <div class="rounded-lg border border-blue-100 bg-blue-50 p-3.5">
        <p class="text-xs leading-relaxed text-slate-700">
          <strong class="font-semibold text-slate-900">Tóm tắt:</strong>
          {{ humanSummary }}
        </p>
      </div>

      <!-- Khối Chi tiết dữ liệu thay đổi -->
      <div v-if="hasDataChanges" class="space-y-3">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Chi tiết dữ liệu thay đổi
        </p>

        <!-- TRƯỜNG HỢP XÓA: before có dữ liệu, after rỗng/null -->
        <div v-if="isDeleteCase" class="rounded-md border border-rose-200 bg-rose-50 p-3.5">
          <p class="mb-2 text-[11px] font-semibold uppercase tracking-wider text-rose-700">
            Thông tin bản ghi trước khi bị xóa
          </p>
          <dl class="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs leading-relaxed">
            <template v-for="field in readableDiff" :key="field.key">
              <dt class="font-medium text-slate-600">{{ field.label }}:</dt>
              <dd class="text-slate-800 font-mono">{{ field.beforeText }}</dd>
            </template>
          </dl>
          <div class="mt-3 rounded border border-rose-300 bg-rose-50/50 p-2 text-[11px] text-rose-800">
            Trạng thái sau thao tác: Bản ghi đã được xóa khỏi hệ thống.
          </div>
        </div>

        <!-- TRƯỜNG HỢP TẠO MỚI: before rỗng/null, after có dữ liệu -->
        <div v-else-if="isCreateCase" class="rounded-md border border-emerald-200 bg-emerald-50 p-3.5">
          <p class="mb-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
            Thông tin mới được tạo
          </p>
          <dl class="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs leading-relaxed">
            <template v-for="field in readableDiff" :key="field.key">
              <dt class="font-medium text-slate-600">{{ field.label }}:</dt>
              <dd class="text-slate-800 font-mono">{{ field.afterText }}</dd>
            </template>
          </dl>
        </div>

        <!-- TRƯỜNG HỢP CẬP NHẬT: cả before và after đều có dữ liệu -->
        <div v-else-if="isUpdateCase" class="overflow-x-auto rounded-md border border-slate-200">
          <table class="w-full text-xs">
            <thead>
              <tr class="bg-slate-50 border-b border-slate-200">
                <th class="px-3 py-2 text-left font-semibold text-slate-600 whitespace-nowrap">Thông tin</th>
                <th class="px-3 py-2 text-left font-semibold text-slate-600 whitespace-nowrap">Trước thay đổi</th>
                <th class="px-3 py-2 text-left font-semibold text-slate-600 whitespace-nowrap">Sau thay đổi</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="field in readableDiff"
                :key="field.key"
                :class="field.changed ? 'bg-amber-50/50' : 'bg-white'"
              >
                <td class="px-3 py-2 border-b border-slate-100 font-medium text-slate-600 whitespace-nowrap">
                  {{ field.label }}
                </td>
                <td class="px-3 py-2 border-b border-slate-100 font-mono text-slate-700">{{ field.beforeText }}</td>
                <td class="px-3 py-2 border-b border-slate-100 font-mono text-slate-700">{{ field.afterText }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- TRƯỜNG HỢP CHỈ CÓ THÔNG TIN SỰ KIỆN (VD: Đăng nhập) -->
        <div v-else-if="isEventOnlyCase" class="rounded-md border border-slate-200 bg-slate-50 p-3.5">
          <p class="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Thông tin sự kiện
          </p>
          <dl class="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs leading-relaxed">
            <template v-for="field in readableDiff" :key="field.key">
              <dt class="font-medium text-slate-600">{{ field.label }}:</dt>
              <dd class="text-slate-800 font-mono">{{ field.afterText || field.beforeText }}</dd>
            </template>
          </dl>
        </div>
      </div>

      <!-- Mục thu gọn: Thông tin kỹ thuật -->
      <div class="border-t border-slate-200 pt-3">
        <button
          type="button"
          class="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700"
          @click="showTechnical = !showTechnical"
        >
          <svg
            class="h-3.5 w-3.5 transition-transform"
            :class="{ 'rotate-90': showTechnical }"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
          </svg>
          {{ showTechnical ? 'Ẩn thông tin kỹ thuật' : 'Xem thông tin kỹ thuật (Mã bản ghi & JSON)' }}
        </button>

        <div v-if="showTechnical" class="mt-3 space-y-3 text-xs">
          <div class="rounded-md border border-slate-200 bg-slate-50 p-3">
            <p class="mb-1 font-semibold text-slate-600">Mã đối tượng (ObjectId)</p>
            <p class="font-mono text-slate-700 break-all">{{ log.targetId || '—' }}</p>
          </div>
          <div class="rounded-md border border-slate-200 bg-slate-50 p-3">
            <p class="mb-1 font-semibold text-slate-600">Mã hành động gốc</p>
            <p class="font-mono text-slate-700">{{ log.action }}</p>
          </div>
          <div class="rounded-md border border-slate-200 bg-slate-50 p-3">
            <p class="mb-1 font-semibold text-slate-600">Giá trị trước (JSON thô)</p>
            <pre class="no-scrollbar overflow-x-auto font-mono text-[10px] leading-relaxed text-slate-700">{{ oldValuesJson }}</pre>
          </div>
          <div class="rounded-md border border-slate-200 bg-slate-50 p-3">
            <p class="mb-1 font-semibold text-slate-600">Giá trị sau (JSON thô)</p>
            <pre class="no-scrollbar overflow-x-auto font-mono text-[10px] leading-relaxed text-slate-700">{{ newValuesJson }}</pre>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <button
        type="button"
        class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9]"
        @click="emit('close')"
      >
        Đóng
      </button>
    </template>
  </AdminModal>
</template>

<script setup>
import { ref, computed } from 'vue';
import { formatAuditJson } from '@/modules/administration/utils/auditLogHelpers';
import {
  formatAuditAction,
  formatEntityType,
  formatRole,
  formatAuditDateTime,
  formatAuditIp,
  extractReadableTargetName,
  buildHumanSummary,
  buildReadableFieldDiff,
} from '@/modules/administration/utils/auditLogFormatter';
import AdminModal from '@/modules/administration/common/components/ui/AdminModal.vue';
import AdminStatusBadge from '@/modules/administration/common/components/ui/AdminStatusBadge.vue';

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false,
  },
  log: {
    type: Object,
    default: null,
  },
});

const emit = defineEmits(['close']);

const showTechnical = ref(false);

const modalSubtitle = computed(() =>
  props.log ? `${formatEntityType(props.log.targetEntity)} · ${extractReadableTargetName(props.log)}` : ''
);

const actionMeta = computed(() => {
  const action = props.log?.action;
  return formatAuditAction(action);
});

const formattedTimestamp = computed(() => formatAuditDateTime(props.log?.timestamp));
const formattedActorRole = computed(() => formatRole(props.log?.actorRole));
const formattedIpAddress = computed(() => formatAuditIp(props.log?.ipAddress));
const humanSummary = computed(() => buildHumanSummary(props.log));

const oldValuesJson = computed(() => formatAuditJson(props.log?.oldValues));
const newValuesJson = computed(() => formatAuditJson(props.log?.newValues));

const readableDiff = computed(() => {
  const before = props.log?.oldValues || {};
  const after = props.log?.newValues || {};
  return buildReadableFieldDiff(before, after);
});

const hasDataChanges = computed(() => {
  const before = props.log?.oldValues;
  const after = props.log?.newValues;
  return (before && Object.keys(before).length > 0) || (after && Object.keys(after).length > 0);
});

const isDeleteCase = computed(() => {
  const before = props.log?.oldValues;
  const after = props.log?.newValues;
  return before && Object.keys(before).length > 0 && (!after || Object.keys(after).length === 0);
});

const isCreateCase = computed(() => {
  const before = props.log?.oldValues;
  const after = props.log?.newValues;
  return (!before || Object.keys(before).length === 0) && after && Object.keys(after).length > 0;
});

const isUpdateCase = computed(() => {
  const before = props.log?.oldValues;
  const after = props.log?.newValues;
  return before && Object.keys(before).length > 0 && after && Object.keys(after).length > 0;
});

const isEventOnlyCase = computed(() => {
  const before = props.log?.oldValues;
  const after = props.log?.newValues;
  return (!before || Object.keys(before).length === 0) && (!after || Object.keys(after).length === 0);
});
</script>