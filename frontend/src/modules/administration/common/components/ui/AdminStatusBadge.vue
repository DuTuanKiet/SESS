<template>
  <span class="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[12px] font-medium text-slate-700">
    <span class="h-1.5 w-1.5 shrink-0 rounded-full" :style="{ backgroundColor: dotColor }"></span>
    {{ label }}
  </span>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  label: {
    type: String,
    required: true,
  },
  tone: {
    type: String,
    default: 'slate',
  },
});

const DOT_COLORS = {
  green: '#047857',
  emerald: '#047857',
  amber: '#B45309',
  rose: '#B91C1C',
  red: '#B91C1C',
  blue: '#1E56D9',
  slate: '#64748B',
};

const dotColor = computed(() => DOT_COLORS[props.tone] || DOT_COLORS.slate);
</script>