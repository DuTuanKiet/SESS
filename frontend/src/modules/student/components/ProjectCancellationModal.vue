<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      @click.self="handleClose"
    >
      <div class="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <header class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div class="min-w-0 pr-4">
            <h3 class="text-base font-bold text-[#0B1F4b]">Yêu cầu hủy đề tài</h3>
            <p class="text-xs text-slate-500 mt-0.5 truncate">
              {{ project?.title }}<span v-if="project?.code"> · {{ project.code }}</span>
            </p>
          </div>
          <button type="button" @click="handleClose" class="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100" aria-label="Đóng">×</button>
        </header>

        <form @submit.prevent="handleSubmit" class="p-6 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
          <p class="p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] text-amber-800 leading-relaxed">
            Chỉ Trưởng nhóm có thể gửi yêu cầu hủy. Đơn sẽ được Ban Quản trị xét duyệt; đề tài vẫn duy trì trạng thái hiện tại cho đến khi có quyết định.
          </p>

          <p v-if="loadError" class="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700" role="alert">{{ loadError }}</p>
          <p v-if="isLoading" class="py-4 text-center text-slate-500" role="status">Đang xử lý yêu cầu...</p>

          <template v-else>
            <label class="block font-semibold text-slate-700">
              Lý do hủy đề tài <span class="text-rose-500">*</span>
            </label>
            <textarea
              v-model.trim="form.reason"
              rows="4"
              :minlength="20"
              required
              maxlength="4000"
              class="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#1E56D9] bg-white focus:outline-hidden"
              placeholder="Nêu rõ lý do hủy đề tài (tối thiểu 20 ký tự)..."
            ></textarea>
            <p class="text-[10px] text-slate-400 mt-1">{{ form.reason.length }}/20 ký tự tối thiểu</p>

            <label class="block font-semibold text-slate-700">
              File bằng chứng (tùy chọn)
            </label>
            <div class="mt-1 space-y-2">
              <div v-for="(file, idx) in form.evidenceFiles" :key="idx" class="flex items-center gap-2">
                <input
                  v-model="form.evidenceFiles[idx].url"
                  type="text"
                  placeholder="Link minh chứng (URL)..."
                  class="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 focus:border-[#1E56D9] bg-white focus:outline-hidden text-xs"
                />
                <button
                  type="button"
                  @click="removeEvidence(idx)"
                  class="text-rose-500 hover:text-rose-700" aria-label="Xóa bằng chứng"
                >
                  ×
                </button>
              </div>
              <button
                type="button"
                @click="addEvidence"
                class="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 border-dashed text-slate-500 hover:border-[#1E56D9] hover:text-[#1E56D9] text-xs cursor-pointer"
              >
                <span class="w-3.5 h-3.5">+</span>
                <span>Thêm liên kết bằng chứng</span>
              </button>
            </div>

            <label class="block font-semibold text-slate-700">
              Xác nhận
            </label>
            <label class="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/90 cursor-pointer">
              <input v-model="form.acknowledged" type="checkbox" required class="mt-0.5 rounded text-[#1E56D9]" />
              <span class="text-[11px] text-slate-600 leading-relaxed">
                Tôi xác nhận thông tin trên là chính xác và đồng ý chịu trách nhiệm về nội dung đã cung cấp.
              </span>
            </label>
          </template>

          <footer class="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button type="button" @click="handleClose" :disabled="isSubmitting" class="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium disabled:opacity-50">Đóng</button>
            <button
              type="submit"
              :disabled="!isFormValid || isSubmitting || Boolean(loadError)"
              class="px-5 py-2 rounded-xl bg-rose-600 text-white font-semibold hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {{ isSubmitting ? 'Đang gửi...' : 'Gửi đơn hủy đề tài' }}
            </button>
          </footer>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import projectService from '@/services/projectService';
import { useToastStore } from '@/stores/toast';

const props = defineProps({
  isOpen: { type: Boolean, default: false },
  project: { type: Object, default: null },
});

const emit = defineEmits(['update:isOpen', 'submitted']);
const toastStore = useToastStore();
const isLoading = ref(false);
const isSubmitting = ref(false);
const loadError = ref('');
const form = ref({
  reason: '',
  evidenceFiles: [],
  acknowledged: false,
});

const isFormValid = computed(() =>
  form.value.reason.trim().length >= 20 && form.value.acknowledged,
);

function resetForm() {
  form.value = { reason: '', evidenceFiles: [], acknowledged: false };
  loadError.value = '';
}

function addEvidence() {
  form.value.evidenceFiles.push({ url: '', fileName: '' });
}

function removeEvidence(index) {
  form.value.evidenceFiles.splice(index, 1);
}

function handleClose() {
  emit('update:isOpen', false);
}

function handleKeydown(event) {
  if (event.key === 'Escape' && props.isOpen) handleClose();
}

watch(() => props.isOpen, (isOpen) => {
  if (isOpen) {
    resetForm();
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
});

onMounted(() => window.addEventListener('keydown', handleKeydown));
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
  document.body.style.overflow = '';
});

async function handleSubmit() {
  if (!isFormValid.value || isSubmitting.value || loadError.value || !props.project?._id) return;
  isSubmitting.value = true;
  loadError.value = '';
  try {
    const evidenceFiles = form.value.evidenceFiles
      .map((f) => {
        const fileUrl = (f.url || '').trim();
        if (!fileUrl) return null;
        return { fileName: (f.fileName || '').trim() || fileUrl.split('/').pop() || 'file', fileUrl };
      })
      .filter(Boolean);
    const response = await projectService.requestProjectCancellation(props.project._id, {
      reason: form.value.reason.trim(),
      evidenceFiles,
    });
    if (response?.success) {
      emit('submitted', { projectId: props.project._id, request: response.data?.request });
      handleClose();
    }
  } catch (error) {
    loadError.value = error?.message || 'Không thể gửi yêu cầu hủy đề tài.';
    toastStore.add({ message: loadError.value, type: 'error' });
  } finally {
    isSubmitting.value = false;
  }
}
</script>
