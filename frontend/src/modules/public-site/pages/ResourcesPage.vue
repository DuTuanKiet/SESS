<template>
  <section class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
    <router-link to="/news" class="inline-block text-sm text-[#1E56D9] hover:underline mb-8">← Quay lại Tin tức</router-link>

    <div v-if="loading" class="py-16 text-center text-sm text-[#4B5B7A]">Đang tải nội dung...</div>
    <div v-else-if="loadError || !article" class="py-16 text-center text-sm text-[#4B5B7A]">
      Không tìm thấy tin tức hoặc nội dung đang được cập nhật.
      <router-link to="/news" class="mt-4 inline-block text-sm font-medium text-[#1E56D9] hover:underline">Xem tin tức khác</router-link>
    </div>

    <div v-else>
      <p class="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#1E56D9] mb-2">{{ article.category || 'Thông báo' }} · {{ formatDate(article.publishedAt || article.createdAt) }}</p>
      <h1 class="text-3xl sm:text-4xl font-bold text-[#0B1F4B] leading-tight mb-6">{{ article.title }}</h1>
      <img v-if="heroSrc && !heroFailed" :src="heroSrc" :alt="article.title" class="w-full max-h-[480px] object-cover mb-6" @error="heroFailed = true" />
      <p v-if="article.summary" class="text-base text-[#4B5B7A] font-medium leading-relaxed mb-6">{{ article.summary }}</p>
      <div class="text-base text-[#1F2937] leading-[1.8] whitespace-pre-line">{{ article.content }}</div>
    </div>

    <div v-if="!loading && relatedList.length" class="mt-12 pt-8 border-t border-slate-200">
      <h2 class="text-lg font-bold text-[#0B1F4B] mb-5">Tin tức khác</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <article v-for="item in relatedList" :key="item._id || item.id" class="border border-slate-200 p-4">
          <p class="text-[10px] font-medium text-[#1E56D9] mb-1">{{ item.category || 'Thông báo' }} · {{ formatDate(item.publishedAt || item.createdAt) }}</p>
          <router-link :to="{ name: 'news-detail', params: { id: item.slug || item._id || item.id } }" class="block">
            <h3 class="text-sm font-semibold text-[#0B1F4B] hover:text-[#1E56D9]">{{ item.title }}</h3>
          </router-link>
        </article>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { newsService } from '@/services/newsService';
import { resolveMediaUrl } from '@/utils/media';

const route = useRoute();
const article = ref(null);
const relatedList = ref([]);
const loading = ref(true);
const loadError = ref(false);
const heroFailed = ref(false);

const heroSrc = computed(() => resolveMediaUrl(article.value?.thumbnailUrl) || '');

const formatDate = (date) => { if (!date) return ''; try { return new Date(date).toLocaleDateString('vi-VN'); } catch { return ''; } };

const extractList = (data) => { if (Array.isArray(data)) return data; if (Array.isArray(data?.data)) return data.data; if (Array.isArray(data?.items)) return data.items; if (Array.isArray(data?.news)) return data.news; return []; };

const fetchRelated = async () => {
  try {
    const res = await newsService.getNews({ limit: 5, page: 1 });
    const currentKey = article.value?.slug || article.value?._id || article.value?.id;
    relatedList.value = extractList(res).filter((n) => (n.slug || n._id || n.id) !== currentKey).slice(0, 2);
  } catch { relatedList.value = []; }
};

const fetchDetail = async (id) => {
  if (!id) { article.value = null; loading.value = false; return; }
  loading.value = true; loadError.value = false; heroFailed.value = false; relatedList.value = [];
  try { const res = await newsService.getNewsById(id); article.value = res?.data ?? res ?? null; if (article.value) fetchRelated(); }
  catch { article.value = null; loadError.value = true; }
  finally { loading.value = false; }
};

watch(() => route.params.id, (id) => fetchDetail(id));
onMounted(() => fetchDetail(route.params.id));
</script>
