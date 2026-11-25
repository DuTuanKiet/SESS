<template>
  <header class="relative bg-[var(--sess-navy-900)] border-t border-white/[0.07] py-9 md:py-11">
    <div class="relative sess-container">
      <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div class="max-w-3xl">
          <nav v-if="breadcrumbs.length > 0" aria-label="Breadcrumb" class="mb-2">
            <ol class="flex items-center gap-2 text-xs text-slate-400">
              <li v-for="(crumb, idx) in breadcrumbs" :key="crumb.label + idx" class="flex items-center gap-2">
                <router-link v-if="crumb.to && idx < breadcrumbs.length - 1" :to="crumb.to" class="hover:text-slate-200 transition-colors">{{ crumb.label }}</router-link>
                <span v-else class="text-slate-200 font-medium">{{ crumb.label }}</span>
                <span v-if="idx < breadcrumbs.length - 1" aria-hidden="true">/</span>
              </li>
            </ol>
          </nav>
          <p v-if="kicker" class="sess-kicker text-amber-300/90 mb-3">{{ kicker }}</p>
          <h1 class="text-2xl sm:text-3xl md:text-[32px] font-bold tracking-[-0.02em] leading-tight text-white max-w-3xl">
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