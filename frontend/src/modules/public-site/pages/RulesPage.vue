<template>
  <section class="bg-[var(--sess-bg-page)] min-h-screen">
    <PublicPageHeader
      kicker="THỂ LỆ CUỘC THI"
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Cuộc thi', to: '/competitions' }, { label: 'Thể lệ cuộc thi' }]"
      :title="content?.title || 'Thể lệ cuộc thi Khởi nghiệp Sinh viên'"
      :description="content?.subtitle || 'Quy trình và quy định tham gia cuộc thi, triển khai trên Hệ thống Hỗ trợ Sinh viên Khởi nghiệp (SESS) của Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT).'"
    >
      <template #meta>
        <div class="flex items-center gap-2 text-xs text-slate-400">Văn bản áp dụng: Quy chế SESS-CTUT · Hiệu lực năm học 2026</div>
      </template>
    </PublicPageHeader>

    <main class="sess-container pt-8 pb-14 md:pt-10 md:pb-16">
      <div class="grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
        <!-- Cột trái: Mục lục số (sticky trên Desktop) -->
        <aside class="lg:sticky lg:top-24">
          <section class="bg-white border-y border-slate-200/70 rounded-lg border border-slate-200/80 shadow-[0_2px_10px_rgba(11,37,69,0.05)] overflow-hidden">
            <div class="sess-card p-0 md:p-5">
              <h3 class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)] mb-3">Mục lục</h3>
              <nav class="space-y-1">
                <a
                  v-for="(item, idx) in toc"
                  :key="item.id"
                  :href="item.href"
                  :class="tocClasses(idx)"
                  @click="scrollTo(item.id)"
                >
                  <span class="w-5 shrink-0 font-mono text-xs text-slate-400 mt-0.5 leading-none">{{ pad(idx + 1) }}</span>
                  <span class="leading-[1.5] min-w-0">{{ item.label }}</span>
                </a>
              </nav>
            </div>
          </section>
        </aside>

        <!-- Cột phải: Các Điều khoản -->
        <div class="min-w-0 space-y-6">
          <article
            v-for="(article, idx) in articles"
            :key="article.id"
            :id="article.id"
            class="relative bg-white border border-slate-200/80 rounded-lg shadow-[0_2px_10px_rgba(11,37,69,0.05)] overflow-hidden border-l-4 border-[#0B2545] scroll-section"
          >
            <div class="border-b border-slate-100 pb-3.5 mb-4">
              <p class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C69B3C] mb-1">ĐIỀU {{ pad(idx + 1) }}</p>
              <h2 class="text-lg font-bold text-[#0B2545] tracking-tight">{{ article.label }}</h2>
            </div>
            <div class="space-y-5 text-[14.5px] leading-relaxed text-slate-700 p-6 md:p-7">
              <div
                v-for="(para, pIdx) in article.body"
                :key="pIdx"
                class="flex items-start gap-2.5"
              >
                <span class="w-5 shrink-0 font-mono text-xs text-slate-400 mt-0.5 leading-none">{{ idx + 1 }}.{{ pIdx + 1 }}</span>
                <div v-html="sanitizeRichText(para)" class="text-[14.5px] leading-relaxed text-slate-700 min-w-0" />
              </div>
              <p
                v-if="article.note"
                class="mt-2 pt-2 border-t border-slate-200/60 text-sm text-[var(--sess-ink-muted)] leading-relaxed"
              >
                {{ article.note }}
              </p>
            </div>
          </article>
        </div>
      </div>
    </main>
  </section>
</template>

<script setup>
import { sanitizeRichText } from '@/utils/richText';
import { ref, computed, onMounted } from 'vue';
import { useSiteContent } from '@/modules/public/composables/useSiteContent';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';

const { data: content } = useSiteContent('rules');

const pad = (n) => String(n).padStart(2, '0');
const activeIdx = ref(null);

const toc = computed(() =>
  (content.value?.sections || []).map((s) => ({ id: s.id, label: s.title, href: `#${s.id}` }))
);

const articles = computed(() =>
  (content.value?.sections || []).map((s) => ({
    id: s.id,
    label: s.title,
    body: Array.isArray(s.items) ? s.items : [],
    note: s.note,
  }))
);

const tocClasses = (idx) => [
  'flex items-start gap-2.5 px-3 py-2 rounded-lg text-[13.5px] leading-snug transition-colors',
  activeIdx.value === idx
    ? 'bg-[#EBF2FC] text-[#0B2545] font-semibold border-l-2 border-[#0B2545]'
    : 'text-[var(--sess-ink-muted)] hover:bg-[#F4F7FB] hover:text-[#0B2545] border-l-2 border-transparent',
];

const scrollTo = (id) => {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

onMounted(() => {
  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.boundingClientRect.top - a.boundingClientRect.top);
      activeIdx.value = visible.length ? toc.value.findIndex((item) => item.id === visible[0].target.id) : null;
    },
    { rootMargin: '-20% 0% -70% 0%', threshold: 0 },
  );
  articles.value.forEach((article) => observer.observe(document.getElementById(article.id)));
  return () => observer.disconnect();
});
</script>

<style scoped>
.scroll-section {
  scroll-margin-top: 100px;
}
</style>
