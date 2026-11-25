<template>
  <section class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
    <div class="flex items-center gap-2 mb-8">
      <router-link to="/news" class="inline-flex items-center gap-1.5 text-[#1E56D9] hover:text-[#1d4ed8] font-medium text-sm">
        <ArrowLeft class="w-4 h-4" />
        Quay lại danh sách
      </router-link>
    </div>
    <div v-if="loading" class="rounded-2xl border border-[#E4ECF7] bg-white p-8 text-center shadow-sm">
      <p class="text-sm text-[#4B5B7A]">Đang tải nội dung...</p>
    </div>

    <div v-else-if="loadError || !article" class="rounded-2xl border border-[#E4ECF7] bg-white p-8 text-center shadow-sm">
      <p class="text-sm text-[#4B5B7A]">Không tìm thấy tin tức hoặc nội dung đang được cập nhật.</p>
      <router-link to="/news" class="mt-4 inline-block text-sm font-medium text-[#1E56D9] hover:underline">Xem tin tức khác</router-link>
    </div>

    <div v-else class="rounded-2xl border border-[#E4ECF7] bg-white p-6 sm:p-8 shadow-sm">
      <div class="flex items-center gap-2 mb-3">
        <span class="inline-flex px-2 py-0.5 rounded bg-[#EFF6FF] text-[#1E56D9] text-[10px] font-medium">
          {{ article.category || 'Thông báo' }}
        </span>
        <span class="text-[11px] text-[#6B7280]">{{ formatDate(article.publishedAt || article.createdAt) }}</span>
      </div>
      <h1 class="text-2xl sm:text-3xl font-bold text-[#0B1F4B] leading-tight mb-4">{{ article.title }}</h1>
      <div v-if="heroSrc && !heroFailed" class="mb-6 overflow-hidden rounded-xl bg-[#F1F7FF]">
        <img :src="heroSrc" :alt="article.title" class="w-full max-h-96 object-cover" @error="heroFailed = true" />
      </div>
      <div v-else class="mb-6 flex h-40 w-full items-center justify-center rounded-xl bg-gradient-to-br from-[#0B1F4B] via-[#1034A6] to-[#1E56D9]">
        <Newspaper class="h-12 w-12 text-white/70" />
      </div>
      <p v-if="article.summary" class="text-base text-[#4B5B7A] font-medium leading-relaxed mb-4">{{ article.summary }}</p>
      <div class="rounded-xl border border-[#E4ECF7] bg-[#F8FBFF] p-6 shadow-sm">
        <p class="text-sm text-[#4B5B7A] leading-relaxed whitespace-pre-line">{{ article.content }}</p>
      </div>
    </div>

    <!-- Tin tức khác -->
    <div v-if="!loading && relatedList.length" class="mt-12">
      <div class="mb-5 flex items-center gap-3">
        <div class="w-10 h-10 rounded-lg bg-[#F1F7FF] flex items-center justify-center">
          <Newspaper class="w-5 h-5 text-[#1E56D9]" />
        </div>
        <h2 class="text-lg sm:text-xl font-bold text-[#0B1F4B]">Tin tức khác</h2>
      </div>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <article v-for="item in relatedList" :key="item._id || item.id" class="flex items-start gap-3 rounded-xl border border-[#E4ECF7] bg-white p-4 shadow-sm transition hover:shadow-md">
          <div class="h-16 w-20 flex-shrink-0 overflow-hidden rounded-lg bg-[#F1F7FF]">
            <img v-if="resolveMediaUrl(item.thumbnailUrl)" :src="resolveMediaUrl(item.thumbnailUrl)" :alt="item.title" class="h-full w-full object-cover" />
            <div v-else class="flex h-full w-full items-center justify-center"><Newspaper class="h-6 w-6 text-[#9BB4E8]" /></div>
          </div>
          <div class="min-w-0 flex-1">
            <span class="text-[10px] font-medium text-[#1E56D9]">{{ item.category || 'Thông báo' }}</span>
            <router-link :to="{ name: 'news-detail', params: { id: item.slug || item._id || item.id } }" class="block">
              <h3 class="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-[#0B1F4B] hover:text-[#1E56D9] transition-colors">{{ item.title }}</h3>
            </router-link>
            <span class="mt-1 block text-[11px] text-[#6B7280]">{{ formatDate(item.publishedAt || item.createdAt) }}</span>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { ArrowLeft, Newspaper } from 'lucide-vue-next';
import { newsService } from '@/services/newsService';
import { resolveMediaUrl } from '@/utils/media';

const route = useRoute();
const article = ref(null);
const relatedList = ref([]);
const loading = ref(true);
const loadError = ref(false);
const heroFailed = ref(false);

const heroSrc = computed(() => resolveMediaUrl(article.value?.thumbnailUrl) || '');

const formatDate = (date) => {
  if (!date) return '';
  try {
    return new Date(date).toLocaleDateString('vi-VN');
  } catch {
    return '';
  }
};

const extractList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.news)) return data.news;
  return [];
};

const fetchRelated = async () => {
  try {
    const res = await newsService.getNews({ limit: 5, page: 1 });
    const currentKey = article.value?.slug || article.value?._id || article.value?.id;
    relatedList.value = extractList(res)
      .filter((n) => (n.slug || n._id || n.id) !== currentKey)
      .slice(0, 2);
  } catch {
    relatedList.value = [];
  }
};

const fetchDetail = async (id) => {
  if (!id) {
    article.value = null;
    loading.value = false;
    return;
  }
  loading.value = true;
  loadError.value = false;
  heroFailed.value = false;
  relatedList.value = [];
  try {
    const res = await newsService.getNewsById(id);
    article.value = res?.data ?? res ?? null;
    if (article.value) fetchRelated();
  } catch (error) {
    article.value = null;
    loadError.value = true;
  } finally {
    loading.value = false;
  }
};

watch(() => route.params.id, (id) => fetchDetail(id));
onMounted(() => fetchDetail(route.params.id));
</script>