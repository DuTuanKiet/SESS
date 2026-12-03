<template>
  <section class="bg-[var(--sess-bg-page)] min-h-[55vh]">
    <PublicPageHeader
      v-if="!loading && !loadError && article"
      :kicker="article.category || 'Thông báo'"
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Tin tức', to: '/news' }, { label: article.title }]"
      :title="article.title"
      :description="article.summary"
    />

    <main class="sess-container pt-8 pb-14 md:pt-10 md:pb-16">
      <div v-if="loading" class="sess-card py-14 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Đang tải tin tức...</p>
      </div>
      <div v-else-if="loadError" class="sess-card py-14 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Hiện chưa thể tải tin tức. Vui lòng thử lại sau.</p>
      </div>
      <div v-else-if="!article" class="sess-card py-14 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Không tìm thấy bài viết.</p>
      </div>

      <article v-else class="sess-card p-6 md:p-9 max-w-3xl mx-auto">
        <img v-if="resolveMediaUrl(article.thumbnailUrl)" :src="resolveMediaUrl(article.thumbnailUrl)" :alt="article.title" class="w-full mb-6 rounded-xl overflow-hidden max-h-[380px] object-cover" />
        <div class="pb-4 mb-6 border-b border-slate-200/80">
          <div class="text-[11px] font-semibold tracking-[0.08em] text-slate-400 mb-2 flex items-center gap-1.5">
            {{ article.category || 'Danh mục' }} · {{ formatDate(article.publishedAt || article.createdAt) }} · Ban Tổ chức SESS-CTUT
            <span v-if="article.isPinned" class="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#1E56D9]">Đã ghim</span>
          </div>
        </div>
        <div class="prose prose-slate max-w-none text-[15px] leading-7 text-slate-700 space-y-4" v-html="sanitizeRichText(article.content || article.body)" />
        <router-link to="/news" class="mt-8 inline-flex items-center text-[13px] font-medium text-slate-600 hover:text-[var(--sess-navy-900)] transition-colors">← Quay lại danh sách Tin tức</router-link>
      </article>
    </main>
  </section>
</template>

<script setup>
import { sanitizeRichText } from '@/utils/richText';
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';
import { newsService, usePublicNewsRefresh } from '@/services/newsService';
import { resolveMediaUrl } from '@/utils/media';

const route = useRoute();
const article = ref(null);
const loading = ref(true);
const loadError = ref(false);

const formatDate = (date) => {
  if (!date) return '';
  try { return new Date(date).toLocaleDateString('vi-VN'); } catch { return ''; }
};

const extractArticle = (data) => {
  if (data?.data) return data.data;
  if (data?.item) return data.item;
  return data;
};

let requestId = 0;
async function fetchArticle() {
  const request = ++requestId;
  const id = route.params.id;
  if (!id) return;
  if (!article.value) loading.value = true;
  try {
    const response = await newsService.getNewsById(id);
    if (request !== requestId) return;
    article.value = extractArticle(response);
    loadError.value = false;
  } catch {
    if (request !== requestId) return;
    loadError.value = true;
    article.value = null;
  } finally {
    if (request === requestId) loading.value = false;
  }
}

watch(() => route.params.id, () => {
  article.value = null;
  void fetchArticle();
});
usePublicNewsRefresh(fetchArticle);
</script>
