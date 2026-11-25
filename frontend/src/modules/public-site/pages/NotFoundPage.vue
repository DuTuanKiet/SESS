<template>
  <section class="relative w-full overflow-hidden min-h-screen flex items-center justify-center">
    <PublicPageHeader
      kicker="404"
      title="Không tìm thấy trang"
      description="Trang bạn đang tìm không tồn tại hoặc đã được di chuyển."
    />

    <main class="sess-container py-12 lg:py-16 text-center">
      <router-link to="/" class="mt-8 sess-btn-primary">Về trang chủ</router-link>
    </main>
  </section>
</template>

<script setup>
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';
</script>
