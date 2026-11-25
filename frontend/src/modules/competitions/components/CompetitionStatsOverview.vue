<script setup>
const props = defineProps({
  stats: {
    type: Array,
    default: () => [],
  },
});
</script>

<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
    <div
      v-for="(stat, idx) in props.stats"
      :key="idx"
      class="rounded-xl border border-[var(--sess-border)] bg-[var(--sess-surface)] p-5 sm:p-6 shadow-sm"
    >
      <div class="text-2xl sm:text-3xl font-extrabold text-[var(--sess-navy-900)] leading-tight mb-1">
        {{ stat.value }}
      </div>
      <div class="text-xs sm:text-sm text-[var(--sess-ink-muted)] font-medium uppercase tracking-wider leading-tight">
        {{ stat.label }}
      </div>
      <div class="text-[10px] text-[var(--sess-ink-muted)] uppercase tracking-wider mt-0.5">
        {{ stat.sub }}
      </div>
    </div>
  </div>
</template>
