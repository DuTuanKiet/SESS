<template>
  <section class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
    <div class="mb-10">
      <p class="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#1E56D9] mb-2">Tin tức</p>
      <h1 class="text-3xl sm:text-4xl font-bold text-[#0B1F4B] leading-tight">Tin tức và thông báo</h1>
      <div class="mt-3 w-12 h-[3px] bg-[#1E56D9]"></div>
      <p class="mt-4 text-sm text-[#4B5B7A] leading-relaxed max-w-[560px]">Cập nhật mới nhất về cuộc thi.</p>
    </div>

    <div v-if="loading" class="py-16 text-center text-sm text-[#4B5B7A]">Đang tải tin tức...</div>
    <div v-else-if="loadError" class="py-16 text-center text-sm text-[#4B5B7A]">Hiện chưa thể tải tin tức. Vui lòng thử lại sau.</div>
    <div v-else-if="newsList.length === 0" class="py-16 text-center text-sm text-[#4B5B7A] border border-dashed border-slate-200">Chưa có tin tức.</div>

    <div v-else>
      <article v-if="newsList[0]" class="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12 pb-12 border-b border-slate-200">
        <router-link :to="{ name: 'news-detail', params: { id: newsList[0].slug || newsList[0]._id || newsList[0].id } }" class="block overflow-hidden">
          <img v-if="resolveMediaUrl(newsList[0].thumbnailUrl)" :src="resolveMediaUrl(newsList[0].thumbnailUrl)" :alt="newsList[0].title" class="w-full aspect-[4/3] object-cover" />
        </router-link>
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#1E56D9] mb-2">{{ newsList[0].category || 'Thông báo' }} · {{ formatDate(newsList[0].publishedAt || newsList[0].createdAt) }}</p>
          <router-link :to="{ name: 'news-detail', params: { id: newsList[0].slug || newsList[0]._id || newsList[0].id } }" class="block">
            <h2 class="text-2xl font-bold text-[#0B1F4B] leading-snug mb-3 hover:text-[#1E56D9]">{{ newsList[0].title }}</h2>
          </router-link>
          <p v-if="newsList[0].summary" class="text-sm text-[#4B5B7A] leading-relaxed">{{ newsList[0].summary }}</p>
        </div>
      </article>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8">
        <article v-for="item in newsList.slice(1)" :key="item._id || item.id">
          <router-link :to="{ name: 'news-detail', params: { id: item.slug || item._id || item.id } }" class="block overflow-hidden mb-3">
            <img v-if="resolveMediaUrl(item.thumbnailUrl)" :src="resolveMediaUrl(item.thumbnailUrl)" :alt="item.title" class="w-full aspect-[16/9] object-cover" />
          </router-link>
          <p class="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#1E56D9] mb-1">{{ item.category || 'Thông báo' }} · {{ formatDate(item.publishedAt || item.createdAt) }}</p>
          <router-link :to="{ name: 'news-detail', params: { id: item.slug || item._id || item.id } }" class="block">
            <h3 class="text-base font-semibold text-[#0B1F4B] leading-snug hover:text-[#1E56D9]">{{ item.title }}</h3>
          </router-link>
          <p v-if="item.summary" class="mt-1 text-sm text-[#4B5B7A] leading-relaxed line-clamp-2">{{ item.summary }}</p>
        </article>
      </div>

      <div v-if="totalPages > 1" class="flex items-center justify-center gap-2 pt-8 mt-8 border-t border-slate-200">
        <button type="button" :disabled="page <= 1" @click="goToPage(page - 1)" class="px-4 py-2 text-sm font-medium border border-slate-200 text-[#1E56D9] hover:bg-[#F1F7FF] disabled:opacity-40 disabled:cursor-not-allowed">Trước</button>
        <span class="text-sm text-[#4B5B7A]">Trang {{ page }} / {{ totalPages }}</span>
        <button type="button" :disabled="page >= totalPages" @click="goToPage(page + 1)" class="px-4 py-2 text-sm font-medium border border-slate-200 text-[#1E56D9] hover:bg-[#F1F7FF] disabled:opacity-40 disabled:cursor-not-allowed">Sau</button>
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
  try { return new Date(date).toLocaleDateString('vi-VN'); } catch { return ''; }
};

const extractList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.news)) return data.news;
  return [];
};

const fetchNews = async () => {
  loading.value = true; loadError.value = false;
  try {
    const res = await newsService.getNews({ page: page.value, limit });
    newsList.value = extractList(res);
    const total = res?.pagination?.total;
    if (total !== undefined) totalPages.value = Math.max(1, Math.ceil(total / limit));
  } catch (error) { newsList.value = []; loadError.value = true; }
  finally { loading.value = false; }
};

const goToPage = (target) => { if (target < 1 || target > totalPages.value) return; page.value = target; fetchNews(); };
onMounted(fetchNews);
</script>
