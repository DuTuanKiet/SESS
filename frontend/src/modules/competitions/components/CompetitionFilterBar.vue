<script setup>
import { ref, computed } from 'vue';

const props = defineProps({
  statusOptions: {
    type: Array,
    default: () => [
      { value: 'ongoing', label: 'Đang diễn ra' },
      { value: 'upcoming', label: 'Sắp diễn ra' },
      { value: 'ended', label: 'Đã kết thúc' },
    ],
  },
  levelOptions: {
    type: Array,
    default: () => [
      { value: 'all', label: 'Tất cả' },
      { value: 'faculty', label: 'Cấp Khoa' },
      { value: 'university', label: 'Cấp Trường' },
      { value: 'ministry', label: 'Cấp Bộ' },
    ],
  },
  activeStatus: {
    type: String,
    default: '',
  },
  activeLevel: {
    type: String,
    default: 'all',
  },
  searchQuery: {
    type: String,
    default: '',
  },
});

const emit = defineEmits(['update:activeStatus', 'update:activeLevel', 'update:searchQuery']);

const tabClass = (active, value) => [
  'px-3 py-2 text-sm font-medium transition-colors border-b-2 border-b-transparent pb-[2px]',
  active === value
    ? 'text-[var(--sess-navy-900)] border-b-[var(--sess-navy-900)] font-semibold'
    : 'text-[var(--sess-ink-muted)] hover:text-[var(--sess-navy-900)] hover:border-b-[var(--sess-border)]/50',
];

const activeStatusLabel = computed(() => {
  if (!props.activeStatus) return 'Tất cả';
  return props.statusOptions.find((opt) => opt.value === props.activeStatus)?.label || props.activeStatus;
});

const activeLevelLabel = computed(() => {
  if (props.activeLevel === 'all') return 'Tất cả';
  return props.levelOptions.find((opt) => opt.value === props.activeLevel)?.label || props.activeLevel;
});
</script>

<template>
  <div class="sess-card p-6 sm:p-8">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
      <!-- Tabs trạng thái: gạch chân tinh tế -->
      <div class="lg:col-span-4 space-y-6">
        <div>
          <label class="block text-[11px] font-bold text-[var(--sess-ink-muted)] uppercase tracking-wider mb-3">Trạng thái</label>
          <div class="flex flex-wrap gap-4 border-b border-slate-200 pb-2">
            <button
              v-for="opt in statusOptions"
              :key="opt.value"
              :class="tabClass(activeStatus, opt.value)"
              @click="$emit('update:activeStatus', opt.value)"
            >
              {{ opt.label }}
            </button>
            <button
              class="px-3 py-2 text-sm font-medium text-[var(--sess-ink-muted)] border-b-2 border-b-transparent pb-[2px] hover:text-[var(--sess-navy-900)] hover:border-b-[var(--sess-border)]/50 transition-colors"
              @click="$emit('update:activeStatus', '')"
            >
              Tất cả
            </button>
          </div>
        </div>
      </div>

      <!-- Tabs cấp độ -->
      <div class="lg:col-span-4 space-y-6">
        <div>
          <label class="block text-[11px] font-bold text-[var(--sess-ink-muted)] uppercase tracking-wider mb-3">Cấp thi đua</label>
          <div class="flex flex-wrap gap-4 border-b border-slate-200 pb-2">
            <button
              v-for="opt in levelOptions"
              :key="opt.value"
              :class="tabClass(activeLevel, opt.value)"
              @click="$emit('update:activeLevel', opt.value)"
            >
              {{ opt.label }}
            </button>
          </div>
        </div>
      </div>

      <!-- Tìm kiếm -->
      <div class="lg:col-span-4">
        <label class="block text-[11px] font-bold text-[var(--sess-ink-muted)] uppercase tracking-wider mb-3">Tìm kiếm nhanh</label>
        <div class="relative">
          <input
            :value="searchQuery"
            type="text"
            placeholder="Tìm theo tên hoặc mã cuộc thi..."
            class="w-full min-w-[260px] lg:w-72 pl-4 pr-3 py-3 text-sm bg-[var(--sess-surface-muted)] border border-[var(--sess-border)] rounded-lg focus:ring-2 focus:ring-[var(--sess-gold-500)] focus:border-[var(--sess-gold-500)] outline-none transition-colors"
            @input="$emit('update:searchQuery', $event.target.value)"
          />
        </div>
      </div>
    </div>

    <!-- Bộ lọc đang áp dụng -->
    <div v-if="activeStatus || activeLevel !== 'all' || searchQuery" class="mt-6 flex flex-wrap gap-2 pt-6 border-t border-[var(--sess-border)]">
      <span class="inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-[11px] font-medium text-[var(--sess-navy-900)] bg-[var(--sess-navy-900)]/5 border border-[var(--sess-navy-900)]/20">
        <span v-if="activeStatus" class="font-semibold">{{ activeStatusLabel }}</span>
        <span v-if="activeLevel !== 'all'" class="font-semibold">{{ activeLevelLabel }}</span>
        <span v-if="searchQuery" class="text-[var(--sess-ink-muted)] font-semibold">"{{ searchQuery }}"</span>
        <button
          @click="$emit('update:activeStatus', ''); $emit('update:activeLevel', 'all'); $emit('update:searchQuery', '')"
          class="ml-2 text-[var(--sess-ink-muted)] hover:text-rose-600 p-1"
        >
          ×
        </button>
      </span>
    </div>
  </div>
</template>
