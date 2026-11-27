<template>
  <div class="flex flex-wrap items-center justify-end gap-2">
    <button type="button" class="btn-ghost text-xs" @click="$emit('view-public')">
      Xem trang công khai ↗
    </button>
    <button type="button" class="btn-outline text-xs" @click="$emit('reset')" :disabled="isSubmitting">
      Khôi phục mặc định CTUT
    </button>
    <button type="button" class="btn-primary text-xs" @click="$emit('save')" :disabled="isSubmitting">
      {{ isSubmitting ? 'Đang lưu...' : 'Lưu thay đổi' }}
    </button>
    <span v-if="lastUpdated" class="text-xs text-slate-400 ml-2">
      Cập nhật: {{ formatTime(lastUpdated) }}
    </span>
  </div>
</template>

<script setup>
defineProps({
  lastUpdated: { type: [String, Date, null], default: null },
  isSubmitting: { type: Boolean, default: false },
});

defineEmits(['save', 'reset', 'view-public']);

function formatTime(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (isNaN(d.getTime())) return '—';
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
</script>