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
    </div>

    <div v-else class="rounded-2xl border border-[#E4ECF7] bg-white p-6 sm:p-8 shadow-sm">
      <div class="flex items-center gap-2 mb-3">
        <span class="inline-flex px-2 py-0.5 rounded bg-[#EFF6FF] text-[#1E56D9] text-[10px] font-medium">
          {{ article.category || 'Thông báo' }}
        </span>
        <span class="text-[11px] text-[#6B7280]">{{ formatDate(article.publishedAt || article.createdAt) }}</span>
      </div>
      <h1 class="text-2xl sm:text-3xl font-bold text-[#0B1F4B] leading-tight mb-4">{{ article.title }}</h1>
      <img v-if="article.thumbnailUrl" :src="article.thumbnailUrl" :alt="article.title" class="w-full max-h-96 object-cover rounded-xl mb-6" />
      <p v-if="article.summary" class="text-base text-[#4B5B7A] font-medium leading-relaxed mb-4">{{ article.summary }}</p>
      <div class="rounded-xl border border-[#E4ECF7] bg-[#F8FBFF] p-6 shadow-sm">
        <p class="text-sm text-[#4B5B7A] leading-relaxed whitespace-pre-line">{{ article.content }}</p>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { ArrowLeft } from 'lucide-vue-next';
import { newsService } from '@/services/newsService';

const route = useRoute();
const article = ref(null);
const loading = ref(true);
const loadError = ref(false);

const formatDate = (date) => {
  if (!date) return '';
  try {
    return new Date(date).toLocaleDateString('vi-VN');
  } catch {
    return '';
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
  try {
    const res = await newsService.getNewsById(id);
    article.value = res?.data ?? res ?? null;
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
