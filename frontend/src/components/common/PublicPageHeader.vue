<template>
  <header class="relative bg-[var(--sess-navy-900)] border-t border-white/[0.08] py-8 md:py-10">
    <div class="relative sess-container">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div class="max-w-3xl">
          <nav v-if="breadcrumbs.length > 0" aria-label="Breadcrumb" class="mb-2 flex items-center gap-1">
            <ol class="flex items-center gap-1 text-[11px]">
              <li v-for="(crumb, idx) in breadcrumbs" :key="crumb.label + idx" class="flex items-center gap-1">
                <router-link v-if="crumb.to && idx < breadcrumbs.length - 1" :to="crumb.to" class="text-slate-400 hover:text-white transition-colors">
                  {{ crumb.label }}
                </router-link>
                <span v-else class="text-slate-200 font-medium">{{ crumb.label }}</span>
                <span v-if="idx < breadcrumbs.length - 1" aria-hidden="true" class="mx-1 text-slate-600/60">/</span>
              </li>
            </ol>
          </nav>
          <div v-if="kicker" class="flex items-center mb-3">
            <span class="w-5 h-[1.5px] bg-sky-400/70 inline-block mr-2 align-middle" aria-hidden="true"></span>
            <span class="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300/90">{{ kicker }}</span>
          </div>
          <h1 class="text-2xl sm:text-[28px] md:text-[32px] font-bold tracking-[-0.02em] leading-snug text-white">
            {{ title }}
          </h1>
          <p v-if="description" class="mt-2.5 text-sm md:text-[15px] leading-relaxed text-slate-300 max-w-2xl">
            {{ description }}
          </p>
        </div>

        <div class="flex items-center justify-end gap-4 w-full lg:w-auto">
          <slot name="meta" />
          <slot name="actions" />
        </div>
      </div>
    </div>
  </header>
</template>

<script setup>
defineProps({
  kicker: { type: String, required: false, default: '' },
  title: { type: String, required: true },
  description: { type: String, required: false, default: '' },
  breadcrumbs: {
    type: Array,
    required: false,
    default: () => [{ label: 'Trang chủ', to: '/' }]
  }
})
</script>
