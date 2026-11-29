<template>
  <Teleport to="body">
    <div v-if="isOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm" @click.self="close">
      <div class="w-full max-w-md bg-white rounded-md shadow-xl overflow-hidden">
        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 class="text-lg font-semibold text-slate-900">Xác nhận thay đổi trạng thái</h3>
          <button type="button" class="text-slate-400 hover:text-slate-600 text-xl leading-none" @click="close">×</button>
        </div>

        <div class="p-5 space-y-4">
          <div class="text-sm text-slate-600">
            <p class="font-medium text-slate-900 mb-1">
              {{ forcedStatus === 'ACTIVE' ? 'Mở khóa' : 'Tạm khóa' }} {{ targets.length }} giảng viên cố vấn đã chọn?
            </p>
            <p v-if="forcedStatus === 'INACTIVE'" class="text-rose-600 text-xs">
              Giảng viên bị tạm khóa sẽ không thể được phân công cho dự án mới.
            </p>
          </div>

          <div v-if="targets.length <= 5" class="space-y-2 max-h-48 overflow-y-auto">
            <div
              v-for="mentor in targets"
              :key="mentor.id"
              class="flex items-center justify-between py-2 px-3 bg-slate-50 rounded-lg text-sm"
            >
              <span class="font-medium text-slate-900">{{ mentor.fullName || mentor.name }}</span>
              <span class="text-slate-500 font-mono">{{ mentor.staffCode || mentor.code }}</span>
            </div>
          </div>
          <div v-else class="text-sm text-slate-500 text-center py-2">
            Và {{ targets.length - 5 }} giảng viên khác...
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Lý do (tùy chọn)</label>
            <textarea
              v-model="reason"
              rows="3"
              class="input-field"
              placeholder="Nhập lý do thay đổi trạng thái..."
            />
          </div>

          <div class="flex justify-end gap-2 pt-2">
            <button type="button" class="gov-btn-secondary" @click="close">Hủy</button>
            <button
              type="button"
              :class="forcedStatus === 'ACTIVE' ? 'gov-btn-primary' : 'gov-btn-danger'"
              @click="confirm"
              :disabled="isSubmitting"
            >
              {{ isSubmitting ? 'Đang xử lý...' : (forcedStatus === 'ACTIVE' ? 'Mở khóa' : 'Tạm khóa') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref } from 'vue';

const props = defineProps({
  isOpen: Boolean,
  targets: { type: Array, default: () => [] },
  forcedStatus: { type: String, default: '' },
  isSubmitting: Boolean,
});

const emit = defineEmits(['close', 'submit']);

const reason = ref('');

function close() {
  reason.value = '';
  emit('close');
}

function confirm() {
  emit('submit', { forcedStatus: props.forcedStatus, reason: reason.value.trim(), hasEligible: props.targets.length > 0 });
  reason.value = '';
}
</script>