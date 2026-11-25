<template>
  <section class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
    <div class="text-center mb-12">
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F1F7FF] text-[#1E56D9] text-xs font-semibold uppercase tracking-wider mb-4">
        Tin tức
      </div>
      <h1 class="text-3xl sm:text-4xl font-bold text-[#0B1F4B] leading-tight mb-4">Tin tức và thông báo</h1>
      <div class="w-12 h-[3px] bg-[#1E56D9] rounded-full mx-auto"></div>
      <p class="mt-5 text-sm text-[#4B5B7A] leading-relaxed max-w-[560px] mx-auto">Cập nhật mới nhất về cuộc thi.</p>
    </div>

    <div v-if="loading" class="rounded-xl border border-[#E4ECF7] bg-white p-8 text-center shadow-sm">
      <p class="text-sm text-[#4B5B7A]">Đang tải tin tức...</p>
    </div>

    <div v-else-if="loadError" class="rounded-xl border border-[#E4ECF7] bg-white p-8 text-center shadow-sm">
      <p class="text-sm text-[#4B5B7A]">Hiện chưa thể tải tin tức. Vui lòng thử lại sau.</p>
    </div>

    <div v-else-if="newsList.length === 0" class="rounded-xl border border-[#E4ECF7] bg-white p-8 text-center shadow-sm">
      <p class="text-sm text-[#4B5B7A]">Chưa có tin tức.</p>
    </div>

    <div v-else class="space-y-6">
      <article v-for="item in newsList" :key="item._id || item.id" class="rounded-xl border border-[#E4ECF7] bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
        <div class="flex flex-col sm:flex-row sm:items-start gap-4">
          <div v-if="resolveMediaUrl(item.thumbnailUrl)" class="w-full sm:w-40 h-28 rounded-lg overflow-hidden bg-[#F1F7FF] flex-shrink-0">
            <img :src="resolveMediaUrl(item.thumbnailUrl)" :alt="item.title" class="w-full h-full object-cover" />
          </div>
          <div class="flex-1">
            <div class="flex items-center gap-2 mb-2">
              <span class="inline-flex px-2 py-0.5 rounded bg-[#EFF6FF] text-[#1E56D9] text-[10px] font-medium">
                {{ item.category || 'Thông báo' }}
              </span>
              <span class="text-[11px] text-[#6B7280]">{{ formatDate(item.publishedAt || item.createdAt) }}</span>
            </div>
            <router-link :to="{ name: 'news-detail', params: { id: item.slug || item._id || item.id } }" class="block">
              <h2 class="text-lg font-semibold text-[#0B1F4B] leading-snug mb-2 hover:text-[#1E56D9] transition-colors">{{ item.title }}</h2>
            </router-link>
            <p v-if="item.summary" class="text-sm text-[#4B5B7A] leading-relaxed line-clamp-2">{{ item.summary }}</p>
          </div>
        </div>
      </article>

      <div v-if="totalPages > 1" class="flex items-center justify-center gap-2 pt-2">
        <button type="button" :disabled="page <= 1" @click="goToPage(page - 1)" class="px-4 py-2 text-sm font-medium rounded-lg border border-[#E4ECF7] text-[#1E56D9] hover:bg-[#F1F7FF] disabled:opacity-40 disabled:cursor-not-allowed">
          Trước
        </button>
        <span class="text-sm text-[#4B5B7A]">Trang {{ page }} / {{ totalPages }}</span>
        <button type="button" :disabled="page >= totalPages" @click="goToPage(page + 1)" class="px-4 py-2 text-sm font-medium rounded-lg border border-[#E4ECF7] text-[#1E56D9] hover:bg-[#F1F7FF] disabled:opacity-40 disabled:cursor-not-allowed">
          Sau
        </button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { newsService } from '@/services/newsService';
import { resolveMediaUrl } from '@/utils/media';

const newsList = ref([]);
const loading = ref(true);
const loadError = ref(false);
const page = ref(1);
const limit = 10;
const totalPages = ref(1);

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

const fetchNews = async () => {
  loading.value = true;
  loadError.value = false;
  try {
    const res = await newsService.getNews({ page: page.value, limit });
    newsList.value = extractList(res);
    const total = res?.pagination?.total;
    if (total !== undefined) totalPages.value = Math.max(1, Math.ceil(total / limit));
  } catch (error) {
    newsList.value = [];
    loadError.value = true;
  } finally {
    loading.value = false;
  }
};

const goToPage = (target) => {
  if (target < 1 || target > totalPages.value) return;
  page.value = target;
  fetchNews();
};

onMounted(fetchNews);
</script>
