<template>
  <span class="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-50 font-semibold text-[#0B2545]"
    :class="large ? 'h-24 w-24 text-xl' : 'h-11 w-11 text-xs'" aria-hidden="true">
    <img v-if="url && failed !== url" :src="url" alt="" loading="lazy" class="h-full w-full object-contain p-1.5" @error="failed = url" />
    <span v-else>{{ initials }}</span>
  </span>
</template>

<script setup>
import { computed, ref } from 'vue';
import { resolveMediaUrl } from '@/utils/media';

const props = defineProps({ sponsor: Object, large: Boolean });
const failed = ref('');
const url = computed(() => resolveMediaUrl(props.sponsor?.logoUrl));
const initials = computed(() => {
  const text = props.sponsor?.shortName?.trim();
  if (text) return Array.from(text).filter((character) => /[\p{L}\p{N}]/u.test(character)).slice(0, 3).join('').toUpperCase() || 'NT';
  return (props.sponsor?.name || '').trim().split(/\s+/).slice(0, 3).map((word) => word[0]).join('').toUpperCase() || 'NT';
});
</script>
