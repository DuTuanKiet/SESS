<template>
  <header class="relative bg-[var(--sess-navy-950)] pt-16 pb-12 lg:pt-24 lg:pb-16">
    <div class="absolute inset-0 bg-gradient-to-b from-[var(--sess-navy-950)] via-[var(--sess-navy-950)] to-[var(--sess-navy-900)]" />
    <div class="absolute left-0 right-0 bottom-0 h-[2px] bg-[var(--sess-gold-500)] w-10" />

    <div class="relative sess-container">
      <div class="max-w-[38ch]">
        <p v-if="kicker" class="sess-kicker text-slate-300/80 mb-4">
          {{ kicker }}
        </p>
        <h1 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.1] tracking-tight text-white max-w-[38ch]">
          {{ title }}
        </h1>
        <div class="mt-5 w-14 h-[3px] bg-[var(--sess-gold-500)]" />
        <p v-if="description" class="mt-5 text-sm sm:text-base text-slate-200/70 leading-relaxed max-w-[480px]">
          {{ description }}
        </p>
      </div>

      <div class="mt-8 lg:mt-0 lg:absolute lg:top-1/2 lg:right-0 lg:-translate-y-1/2 flex items-center justify-end gap-4">
        <slot name="meta" />
        <slot name="actions" />
      </div>

      <nav v-if="breadcrumbs.length > 0" class="mt-6 lg:hidden" aria-label="Breadcrumb">
        <ol class="flex items-center gap-2 text-sm text-slate-300/70">
          <li v-for="(crumb, idx) in breadcrumbs" :key="crumb.label + idx" class="flex items-center gap-2">
            <router-link v-if="crumb.to && idx < breadcrumbs.length - 1" :to="crumb.to" class="hover:text-[var(--sess-gold-500)] transition-colors">{{ crumb.label }}</router-link>
            <span v-else class="text-white font-medium">{{ crumb.label }}</span>
            <span v-if="idx < breadcrumbs.length - 1" class="text-slate-300/70" aria-hidden="true">/</span>
          </li>
        </ol>
      </nav>
    </div>

    <nav v-if="breadcrumbs.length > 0" class="hidden lg:block absolute bottom-0 left-0 right-0 pb-6" aria-label="Breadcrumb">
      <div class="sess-container">
        <ol class="flex items-center gap-2 text-sm text-slate-300/70">
          <li v-for="(crumb, idx) in breadcrumbs" :key="crumb.label + idx" class="flex items-center gap-2">
            <router-link v-if="crumb.to && idx < breadcrumbs.length - 1" :to="crumb.to" class="hover:text-[var(--sess-gold-500)] transition-colors">{{ crumb.label }}</router-link>
            <span v-else class="text-white font-medium">{{ crumb.label }}</span>
            <span v-if="idx < breadcrumbs.length - 1" class="text-slate-300/70" aria-hidden="true">/</span>
          </li>
        </ol>
      </div>
    </nav>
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