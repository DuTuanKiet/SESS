<template>
  <section class="relative w-full overflow-hidden bg-[var(--sess-bg-page)] min-h-screen flex items-center justify-center py-10 md:py-12">
    <PublicPageHeader
      kicker="404"
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Không tìm thấy trang' }]"
      title="Không tìm thấy trang"
      description="Trang bạn đang tìm không tồn tại hoặc đã được di chuyển."
    />

    <main class="sess-container text-center">
      <div class="sess-card p-8 md:p-12 max-w-md mx-auto">
        <div class="text-8xl font-extrabold text-[var(--sess-navy-900)] leading-none mb-4">404</div>
        <h2 class="text-xl font-bold text-[var(--sess-navy-900)] mb-2">Trang không tồn tại</h2>
        <p class="text-sm text-[var(--sess-ink-muted)] mb-6">Trang bạn đang tìm không tồn tại hoặc đã được di chuyển đến vị trí khác.</p>
        <router-link to="/" class="sess-btn-primary">Về trang chủ</router-link>
      </div>
    </main>
  </section>
</template>

<script setup>
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';
</script>
