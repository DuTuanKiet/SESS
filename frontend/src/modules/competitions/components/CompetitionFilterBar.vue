<script setup>
import { ref } from 'vue';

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
    ? 'text-[#0B1F4B] border-b-[#0B1F4B]'
    : 'text-slate-500 hover:text-slate-700 hover:border-b-[#E4ECF7]/50',
];
</script>

<template>
  <div class="rounded-xl border border-[#E4ECF7] bg-white p-6 sm:p-8 shadow-sm">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
      <!-- Tabs trạng thái: gạch chân tinh tế -->
      <div class="lg:col-span-5 space-y-6">
        <div>
          <label class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-3">Trạng thái</label>
          <div class="flex flex-wrap gap-4 border-b-2 border-b-[#E4ECF7] pb-2">
            <button
              v-for="opt in statusOptions"
              :key="opt.value"
              :class="tabClass(activeStatus, opt.value)"
              @click="$emit('update:activeStatus', opt.value)"
            >
              {{ opt.label }}
            </button>
            <button
              class="px-3 py-2 text-sm font-medium text-slate-500 border-b-2 border-b-transparent pb-[2px] hover:text-slate-700 hover:border-b-[#E4ECF7]/50 transition-colors"
              @click="$emit('update:activeStatus', '')"
            >
              Tất cả
            </button>
          </div>
        </div>
      </div>

      <!-- Tabs cấp độ -->
      <div class="lg:col-span-5 space-y-6">
        <div>
          <label class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-3">Cấp thi đua</label>
          <div class="flex flex-wrap gap-4 border-b-2 border-b-[#E4ECF7] pb-2">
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
      <div class="lg:col-span-2">
        <label class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-3">Tìm kiếm nhanh</label>
        <div class="relative">
          <input
            :value="searchQuery"
            type="text"
            placeholder="Tên cuộc thi hoặc mã định danh"
            class="w-full pl-4 pr-3 py-3 text-sm bg-[#F8FAFC] border border-[#E4ECF7] rounded-lg focus:ring-2 focus-ring-[#1E56D9] focus:border-[#1E56D9] outline-none transition-colors"
            @input="$emit('update:searchQuery', $event.target.value)"
          />
        </div>
      </div>
    </div>

    <!-- Bộ lọc đang áp dụng -->
    <div v-if="activeStatus || activeLevel !== 'all' || searchQuery" class="mt-6 flex flex-wrap gap-2 pt-6 border-t border-[#E4ECF7]">
      <span class="inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-[11px] font-medium text-slate-700 bg-[#0B1F4B]/5 border border-[#0B1F4B]/20">
        <span v-if="activeStatus" class="font-semibold">{{ activeStatus }}</span>
        <span v-if="activeLevel !== 'all'" class="font-semibold">{{ activeLevel }}</span>
        <span v-if="searchQuery" class="text-slate-600 font-semibold">"{{ searchQuery }}"</span>
        <button
          @click="$emit('update:activeStatus', ''); $emit('update:activeLevel', 'all'); $emit('update:searchQuery', '')"
          class="ml-2 text-slate-400 hover:text-rose-600 p-1"
        >
          ×
        </button>
      </span>
    </div>
  </div>
</template>
