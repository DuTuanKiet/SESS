<template>
  <header class="mb-10 text-center sm:mb-12">
    <p v-if="badge" class="mb-3 inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-700 ring-1 ring-inset ring-indigo-200/70">
      {{ badge }}
    </p>
    <h1 class="text-3xl font-bold tracking-tight text-[#0B1F4B] sm:text-4xl">{{ title }}</h1>
    <p v-if="lead" class="mx-auto mt-3 max-w-[560px] text-sm leading-relaxed text-slate-500">{{ lead }}</p>
  </header>
</template>

<script setup>
defineProps({
  badge: { type: String, required: false },
  title: { type: String, required: true },
  lead: { type: String, required: false },
})
</script>
