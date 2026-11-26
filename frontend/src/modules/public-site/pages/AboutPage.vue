<template>
  <section class="bg-[var(--sess-bg-page)] min-h-screen">
    <PublicPageHeader
      kicker="VỀ CHÚNG TÔI"
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Giới thiệu', to: '/about' }, { label: 'Về chúng tôi' }]"
      :title="content?.title || 'Hệ thống SESS tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ'"
      :description="content?.subtitle || 'Nền tảng số đồng hành sinh viên CTUT từ ý tưởng đến dự án khởi nghiệp thực tế — quy trình minh bạch, đánh giá công bằng, dữ liệu trung tâm.'"
    />

    <main class="sess-container pt-8 pb-14 md:pt-10 md:pb-16 space-y-6">
      <!-- Tổng quan SESS-CTUT -->
      <section class="sess-card p-6 md:p-8" aria-labelledby="overview-title">
        <header class="mb-6">
          <h2 id="overview-title" class="text-lg font-bold text-[var(--sess-navy-900)] tracking-tight">Tổng quan SESS-CTUT</h2>
          <p class="mt-1 text-sm text-[var(--sess-ink-muted)]">Hệ thống Hỗ trợ Sinh viên Khởi nghiệp của Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT).</p>
        </header>
        <div class="text-sm sm:text-base text-[var(--sess-ink-muted)] leading-relaxed space-y-4 mb-5">
          <p v-for="(p, idx) in content?.sections?.intro || []" :key="idx" v-html="p"></p>
        </div>
      </section>

      <!-- 4 vai trò vận hành: lưới 2×2 -->
      <section class="sess-card p-6 md:p-8" aria-labelledby="roles-title">
        <header class="mb-6 border-b border-slate-200 pb-4">
          <h2 id="roles-title" class="text-lg font-bold text-[var(--sess-navy-900)] tracking-tight">4 vai trò vận hành của hệ thống</h2>
          <p class="mt-1 text-sm text-[var(--sess-ink-muted)]">Mỗi bên tham gia có quyền và trách nhiệm rõ ràng trên SESS.</p>
        </header>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-0">
          <div
            v-for="role in content?.sections?.roles || []"
            :key="role.role"
            class="border-y border-y-[var(--sess-border)] border-r border-r-[var(--sess-border)] p-5 md:p-6 last:border-r-0"
          >
            <h3 class="text-sm font-semibold text-[var(--sess-navy-900)] mb-1">{{ role.title }}</h3>
            <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed">{{ role.desc }}</p>
          </div>
        </div>
      </section>

      <!-- Mục tiêu & Cam kết minh bạch -->
      <section class="sess-card p-6 md:p-8" aria-labelledby="goals-title">
        <header class="mb-6">
          <h2 id="goals-title" class="text-lg font-bold text-[var(--sess-navy-900)] tracking-tight">
            {{ content?.sections?.goalsTitle ?? 'Mục tiêu & Cam kết minh bạch' }}
          </h2>
          <p class="mt-1 text-sm text-[var(--sess-ink-muted)]">{{ content?.sections?.goalsDesc ?? 'Cam kết của CTUT đối với mọi nhóm dự án tham gia cuộc thi.' }}</p>
        </header>
        <div class="space-y-3 text-sm text-[var(--sess-ink-muted)] leading-relaxed">
          <p v-for="(p, idx) in content?.sections?.commitments || []" :key="idx">{{ p }}</p>
        </div>
      </section>
    </main>
  </section>
</template>

<script setup>
import { useSiteContent } from '@/modules/public/composables/useSiteContent';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';

const { data: content } = useSiteContent('about');
</script>
