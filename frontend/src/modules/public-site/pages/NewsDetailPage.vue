<template>
  <section class="relative w-full overflow-hidden bg-[var(--sess-bg-page)] py-10 md:py-12">
    <PublicPageHeader
      v-if="!loading && !loadError && article"
      :kicker="article.category || 'Thông báo'"
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Tin tức', to: '/news' }, { label: article.title }]"
      :title="article.title"
      :description="article.summary"
    />

    <main class="sess-container">
      <div v-if="loading" class="sess-card py-14 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Đang tải tin tức...</p>
      </div>
      <div v-else-if="loadError" class="sess-card py-14 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Hiện chưa thể tải tin tức. Vui lòng thử lại sau.</p>
      </div>
      <div v-else-if="!article" class="sess-card py-14 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Không tìm thấy bài viết.</p>
      </div>

      <article v-else class="max-w-3xl mx-auto">
        <img
          v-if="resolveMediaUrl(article.thumbnailUrl)"
          :src="resolveMediaUrl(article.thumbnailUrl)"
          :alt="article.title"
          class="w-full aspect-[16/9] object-cover rounded-xl mb-6"
        />
        <div class="text-[11px] font-semibold uppercase tracking-[0.15em] text-[var(--sess-gold-500)] mb-2">
          {{ article.category || 'Thông báo' }} · {{ formatDate(article.publishedAt || article.createdAt) }}
        </div>
        <h1 class="text-3xl sm:text-4xl font-extrabold text-[var(--sess-navy-900)] leading-snug mb-6">{{ article.title }}</h1>
        <div class="sess-card p-6 md:p-10">
          <div class="prose prose-slate max-w-none text-[var(--sess-ink-muted)] leading-relaxed" v-html="article.content || article.body || ''" />
        </div>
      </article>
    </main>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';
import { newsService } from '@/services/newsService';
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

const fetchArticle = async () => {
  loading.value = true; loadError.value = false;
  try {
    const res = await newsService.getNewsById(route.params.id);
    article.value = extractArticle(res);
  } catch (error) {
    loadError.value = true;
    article.value = null;
  } finally {
    loading.value = false;
  }
};

onMounted(fetchArticle);
</script>