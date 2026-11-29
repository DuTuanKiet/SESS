<template>
  <AdminModal
    :is-open="isOpen"
    title="Nhập nhanh từ tệp Excel"
    subtitle="Tải biểu mẫu, xem trước và kiểm tra dữ liệu trước khi lưu"
    max-width="xl"
    :close-disabled="isSubmitting"
    @close="handleClose"
  >
    <div class="space-y-4">
      <!-- Bước 1: Tải biểu mẫu + chọn tệp -->
      <div v-if="step === 1" class="space-y-4">
        <div class="flex items-center justify-between rounded-md border border-slate-100 bg-[#F8FAFC] px-4 py-3">
          <div>
            <p class="text-sm font-semibold text-[#0B2545]">Bước 1 · Chọn tệp dữ liệu</p>
            <p class="text-xs text-slate-500">Tải biểu mẫu chuẩn, điền dữ liệu rồi tải lên tại đây.</p>
          </div>
          <button type="button" class="gov-btn-secondary" :disabled="loadingTemplate" @click="downloadTemplate">
            Tải biểu mẫu Excel chuẩn
          </button>
        </div>

        <div
          class="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-200 bg-slate-50/50 p-8 text-center transition hover:border-[#0B2545]/40"
          @dragover.prevent
          @drop.prevent="onDrop"
        >
          <p class="text-sm font-semibold text-slate-700">Kéo thả tệp .xlsx vào đây, hoặc</p>
          <label class="mt-2 cursor-pointer text-sm font-medium text-[#0B2545] underline">
            Chọn từ máy tính
            <input ref="fileInput" type="file" accept=".xlsx,.xls,.csv" class="hidden" @change="onFileChange" />
          </label>
          <p class="mt-2 text-xs text-slate-400">Hỗ trợ .xlsx, .xls, .csv (tối đa 5MB)</p>
          <p v-if="selectedFile" class="mt-3 text-xs font-medium text-[#0B2545]">Đã chọn: {{ selectedFile.name }}</p>
        </div>
        <p v-if="errorMessage" class="rounded-md bg-red-50 px-3 py-2 text-xs text-red-600">{{ errorMessage }}</p>
      </div>

      <!-- Bước 2: Xem trước & kiểm tra -->
      <div v-else-if="step === 2" class="space-y-3">
        <div class="flex flex-wrap items-center gap-3">
          <span class="rounded-md bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">Tổng số dòng: {{ rows.length }}</span>
          <span class="rounded-md bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">Hợp lệ: {{ validCount }}</span>
          <span class="rounded-md bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">Cần chỉnh sửa: {{ invalidCount }}</span>
          <label class="ml-auto flex items-center gap-2 text-xs text-slate-600">
            <input v-model="onlyValid" type="checkbox" class="rounded border-slate-300" />
            Chỉ nhập các dòng hợp lệ
          </label>
        </div>

        <div class="max-h-80 overflow-auto rounded-md border border-slate-200">
          <table class="min-w-full divide-y divide-slate-200 text-xs">
            <thead class="bg-[#0B2545] text-white">
              <tr>
                <th class="px-3 py-2 text-left font-semibold">Dòng</th>
                <th v-for="col in columns" :key="col.key" class="px-3 py-2 text-left font-semibold">{{ col.label }}</th>
                <th class="px-3 py-2 text-left font-semibold">Tình trạng</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="row in displayRows" :key="row.rowNumber" :class="row.valid ? '' : 'bg-red-50'">
                <td class="px-3 py-2 text-slate-500">{{ row.rowNumber }}</td>
                <td v-for="col in columns" :key="col.key" class="px-3 py-2 text-slate-700">{{ row.data[col.key] }}</td>
                <td class="px-3 py-2">
                  <span v-if="row.valid" class="font-medium text-emerald-600">Hợp lệ</span>
                  <span v-else class="text-red-600">{{ row.errors.join(' · ') }}</span>
                </td>
              </tr>
              <tr v-if="!displayRows.length">
                <td :colspan="columns.length + 2" class="px-3 py-6 text-center text-slate-400">Không có dòng để hiển thị.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-if="errorMessage" class="rounded-md bg-red-50 px-3 py-2 text-xs text-red-600">{{ errorMessage }}</p>
      </div>

      <!-- Bước 3: Hoàn tất -->
      <div v-else class="space-y-3 text-center">
        <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-2xl text-emerald-600">✓</div>
        <p class="text-sm font-semibold text-[#0B2545]">Hoàn tất nhập dữ liệu</p>
        <p class="text-xs text-slate-500">{{ successMessage }}</p>
      </div>
    </div>

    <template #footer>
      <button type="button" class="gov-btn-secondary" :disabled="isSubmitting" @click="handleClose">
        {{ step === 3 ? 'Đóng' : 'Hủy' }}
      </button>
      <button v-if="step === 1" type="button" class="gov-btn-primary" :disabled="!selectedFile || isSubmitting" @click="doPreview">
        Xem trước dữ liệu
      </button>
      <button v-else-if="step === 2" type="button" class="gov-btn-primary" :disabled="isSubmitting || (!onlyValid && invalidCount > 0) || validCount === 0" @click="doCommit">
        Xác nhận nhập dữ liệu
      </button>
    </template>
  </AdminModal>
</template>

<script setup>
import { ref, computed } from 'vue';
import AdminModal from '@/modules/administration/common/components/ui/AdminModal.vue';
import httpClient from '@/services/http/httpClient';

const props = defineProps({
  isOpen: { type: Boolean, default: false },
  templateApi: { type: String, required: true },
  previewApi: { type: String, required: true },
  commitApi: { type: String, required: true },
  columns: { type: Array, default: () => [] },
  extraCommitData: { type: Object, default: () => ({}) },
});

const emit = defineEmits(['close', 'committed']);

const step = ref(1);
const selectedFile = ref(null);
const fileInput = ref(null);
const rows = ref([]);
const onlyValid = ref(false);
const isSubmitting = ref(false);
const loadingTemplate = ref(false);
const errorMessage = ref('');
const successMessage = ref('');

const validCount = computed(() => rows.value.filter((r) => r.valid).length);
const invalidCount = computed(() => rows.value.filter((r) => !r.valid).length);
const displayRows = computed(() => (onlyValid.value ? rows.value.filter((r) => r.valid) : rows.value));

function reset() {
  step.value = 1;
  selectedFile.value = null;
  rows.value = [];
  onlyValid.value = false;
  errorMessage.value = '';
  successMessage.value = '';
  if (fileInput.value) fileInput.value.value = '';
}

function handleClose() {
  if (isSubmitting.value) return;
  reset();
  emit('close');
}

function onFileChange(e) {
  selectedFile.value = e.target.files?.[0] || null;
  errorMessage.value = '';
}

function onDrop(e) {
  selectedFile.value = e.dataTransfer?.files?.[0] || null;
  errorMessage.value = '';
}

async function downloadTemplate() {
  loadingTemplate.value = true;
  errorMessage.value = '';
  try {
    const res = await httpClient.get(props.templateApi, { responseType: 'blob' });
    const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'Mau_nhap_du_lieu.xlsx';
    link.click();
    URL.revokeObjectURL(link.href);
  } catch (err) {
    errorMessage.value = err?.response?.data?.message || 'Tải biểu mẫu thất bại.';
  } finally {
    loadingTemplate.value = false;
  }
}

async function doPreview() {
  if (!selectedFile.value) return;
  isSubmitting.value = true;
  errorMessage.value = '';
  try {
    const formData = new FormData();
    formData.append('file', selectedFile.value);
    const res = await httpClient.post(props.previewApi, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    rows.value = res.data?.data?.rows || [];
    step.value = 2;
  } catch (err) {
    errorMessage.value = err?.response?.data?.message || 'Không đọc được tệp. Vui lòng kiểm tra định dạng.';
  } finally {
    isSubmitting.value = false;
  }
}

async function doCommit() {
  isSubmitting.value = true;
  errorMessage.value = '';
  try {
    const payloadRows = displayRows.value.map((r) => ({ rowNumber: r.rowNumber, data: r.data, assignRole: r.assignRole }));
    const res = await httpClient.post(props.commitApi, { rows: payloadRows, ...props.extraCommitData });
    successMessage.value = res.data?.message || 'Nhập dữ liệu thành công.';
    step.value = 3;
    emit('committed', res.data?.data);
  } catch (err) {
    errorMessage.value = err?.response?.data?.message || 'Nhập dữ liệu thất bại.';
  } finally {
    isSubmitting.value = false;
  }
}
</script>