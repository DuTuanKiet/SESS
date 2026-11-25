<script setup>
const props = defineProps({
  stats: {
    type: Array,
    default: () => [],
  },
});
</script>

<template>
  <div class="bg-white rounded-xl border border-slate-200/90 grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-slate-200/80">
    <div v-for="(stat, idx) in props.stats" :key="idx" class="px-4 py-4 sm:px-6 sm:py-5">
      <div class="text-2xl font-bold tabular-nums text-[var(--sess-navy-900)] leading-tight">
        {{ stat.value }}
      </div>
      <div class="mt-1 text-xs sm:text-sm text-[var(--sess-ink-muted)] font-medium leading-tight truncate">
        {{ stat.label }}
      </div>
    </div>
  </div>
</template>
