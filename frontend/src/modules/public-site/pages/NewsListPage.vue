<template>
  <section class="bg-[var(--sess-bg-page)] min-h-screen">
    <PublicPageHeader
      kicker="TIN TỨC"
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Tin tức' }]"
      title="Tin tức và thông báo"
      description="Cập nhật mới nhất về cuộc thi, hoạt động sinh viên và thông báo từ Ban Tổ Chức."
    />

    <main class="public-container pt-8 pb-14 md:pt-10 md:pb-16">
      <div v-if="loading" class="sess-card py-14 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Đang tải tin tức...</p>
      </div>
      <div v-else-if="loadError" class="sess-card py-14 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Hiện chưa thể tải tin tức. Vui lòng thử lại sau.</p>
      </div>
      <div v-else-if="newsList.length === 0" class="sess-card py-14 text-center">
        <h2 class="text-base font-bold text-[var(--sess-navy-900)] mb-2">Hiện chưa có bản tin hoặc thông báo mới</h2>
        <p class="text-sm text-[var(--sess-ink-muted)]">
          Các kế hoạch phát động, lịch tập huấn và thông báo từ Ban Tổ chức sẽ được đăng tải tại đây.
        </p>
      </div>

      <div v-else>
        <!-- Tin nổi bật -->
        <article v-if="newsList[0]" class="mb-10 lg:mb-12 sess-card sess-card-hover overflow-hidden">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-0">
              <router-link :to="{ name: 'news-detail', params: { id: newsList[0].slug || newsList[0]._id || newsList[0].id } }" class="block overflow-hidden lg:col-span-5 h-52 lg:h-full lg:min-h-[250px]">
                <img v-if="resolveMediaUrl(newsList[0].thumbnailUrl)" :src="resolveMediaUrl(newsList[0].thumbnailUrl)" :alt="newsList[0].title" class="w-full h-full object-cover" />
              <div v-else class="w-full h-full flex flex-col items-center justify-center px-6 text-center" style="background-image: linear-gradient(135deg,#13294B 0%,#1C3B6E 50%,#0F2342 100%),linear-gradient(90deg,rgba(255,255,255,0.06) 1px,transparent 1px),linear-gradient(rgba(255,255,255,0.06) 1px,transparent 1px); background-size: 100% 100%, 20px 20px, 20px 20px;">
                <p class="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D9C49A] mb-2">{{ newsList[0].category || 'Thông báo' }}</p>
                <span class="text-sm font-bold text-white leading-tight mb-1">{{ magazineDate(newsList[0].publishedAt || newsList[0].createdAt) }}</span>
                <span class="text-[11px] font-medium text-slate-300/90 uppercase tracking-[0.12em]">BẢN TIN SESS · CTUT</span>
              </div>
            </router-link>
              <div class="lg:col-span-7 p-6 md:p-7 flex flex-col justify-between">
                <div>
                  <p class="text-[11px] font-semibold uppercase tracking-[0.15em] text-[var(--sess-gold-500)] mb-2">{{ newsList[0].category || 'Thông báo' }} · {{ formatDate(newsList[0].publishedAt || newsList[0].createdAt) }}</p>
                  <router-link :to="{ name: 'news-detail', params: { id: newsList[0].slug || newsList[0]._id || newsList[0].id } }" class="block">
                    <h2 class="text-xl md:text-2xl font-bold text-[var(--sess-navy-900)] leading-snug mb-3 hover:text-[var(--sess-gold-500)]">
                    {{ newsList[0].title }}
                    <span v-if="newsList[0].isPinned" class="ml-2 inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#1E56D9]">Đã ghim</span>
                  </h2>
                  </router-link>
                  <p v-if="newsList[0].summary" class="line-clamp-3 text-sm text-[var(--sess-ink-muted)] leading-relaxed">{{ newsList[0].summary }}</p>
                </div>
                <router-link :to="{ name: 'news-detail', params: { id: newsList[0].slug || newsList[0]._id || newsList[0].id } }" class="mt-2 inline-flex items-center text-sm font-semibold text-[var(--sess-gold-500)] hover:underline">Đọc chi tiết →</router-link>
              </div>
          </div>
        </article>

        <!-- Danh sách tin khác -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">
          <article v-for="item in newsList.slice(1)" :key="item._id || item.id" class="sess-card sess-card-hover overflow-hidden flex flex-col">
              <router-link :to="{ name: 'news-detail', params: { id: item.slug || item._id || item.id } }" class="block overflow-hidden h-40">
                <img v-if="resolveMediaUrl(item.thumbnailUrl)" :src="resolveMediaUrl(item.thumbnailUrl)" :alt="item.title" class="w-full h-full object-cover" />
                <div v-else class="w-full h-full flex flex-col items-center justify-center px-6 text-center" style="background-image: linear-gradient(135deg,#13294B 0%,#1C3B6E 50%,#0F2342 100%),linear-gradient(90deg,rgba(255,255,255,0.06) 1px,transparent 1px),linear-gradient(rgba(255,255,255,0.06) 1px,transparent 1px); background-size: 100% 100%, 20px 20px, 20px 20px;">
                  <p class="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D9C49A] mb-2">{{ item.category || 'Thông báo' }}</p>
                  <span class="text-sm font-bold text-white leading-tight mb-1">{{ magazineDate(item.publishedAt || item.createdAt) }}</span>
                  <span class="text-[11px] font-medium text-slate-300/90 uppercase tracking-[0.12em]">BẢN TIN SESS · CTUT</span>
                </div>
              </router-link>
              <div class="p-5">
                <p class="text-[11px] font-semibold uppercase tracking-[0.15em] text-[var(--sess-gold-500)] mb-1">{{ item.category || 'Thông báo' }} · {{ formatDate(item.publishedAt || item.createdAt) }}</p>
                <router-link :to="{ name: 'news-detail', params: { id: item.slug || item._id || item.id } }" class="block">
                  <h3 class="text-base font-bold line-clamp-2 text-[var(--sess-navy-900)] leading-snug hover:text-[var(--sess-gold-500)]">
                    {{ item.title }}
                    <span v-if="item.isPinned" class="ml-2 inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#1E56D9]">Đã ghim</span>
                  </h3>
                </router-link>
                <p v-if="item.summary" class="mt-2 text-[13.5px] line-clamp-2 text-slate-600">{{ item.summary }}</p>
                <router-link :to="{ name: 'news-detail', params: { id: item.slug || item._id || item.id } }" class="mt-3 inline-flex items-center text-sm font-semibold text-[var(--sess-gold-500)] hover:underline">Đọc tiếp →</router-link>
              </div>
          </article>
        </div>

        <!-- Phân trang -->
        <div v-if="totalPages > 1" class="mt-10 lg:mt-12 flex items-center justify-center gap-2 pt-8 border-t border-[var(--sess-border)]">
          <button type="button" :disabled="page <= 1" @click="goToPage(page - 1)" class="sess-btn-secondary disabled:opacity-40 disabled:cursor-not-allowed">Trước</button>
          <span class="text-sm text-[var(--sess-ink-muted)]">Trang {{ page }} / {{ totalPages }}</span>
          <button type="button" :disabled="page >= totalPages" @click="goToPage(page + 1)" class="sess-btn-secondary disabled:opacity-40 disabled:cursor-not-allowed">Sau</button>
        </div>
      </div>
    </main>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';
import { newsService, usePublicNewsRefresh } from '@/services/newsService';
import { resolveMediaUrl } from '@/utils/media';

const newsList = ref([]);
const loading = ref(true);
const loadError = ref(false);
const page = ref(1);
const limit = 10;
const totalPages = ref(1);

const formatDate = (date) => { if (!date) return ''; try { return new Date(date).toLocaleDateString('vi-VN'); } catch { return ''; } };

const magazineDate = (date) => { if (!date) return '11 / 2026'; try { const d = new Date(date); return `${String(d.getMonth() + 1).padStart(2, '0')} / ${d.getFullYear()}`; } catch { return '11 / 2026'; } };

const extractList = (data) => { if (Array.isArray(data)) return data; if (Array.isArray(data?.data)) return data.data; if (Array.isArray(data?.items)) return data.items; if (Array.isArray(data?.news)) return data.news; return []; };

let requestId = 0;
async function fetchNews() {
  const request = ++requestId;
  if (!newsList.value.length) loading.value = true;
  try {
    const response = await newsService.getNews({ page: page.value, limit });
    if (request !== requestId) return;
    newsList.value = extractList(response);
    loadError.value = false;
    const total = response?.pagination?.total;
    if (total !== undefined) totalPages.value = Math.max(1, Math.ceil(total / limit));
    if (page.value > totalPages.value) goToPage(totalPages.value);
  } catch {
    if (request === requestId) loadError.value = true;
  } finally {
    if (request === requestId) loading.value = false;
  }
}

const goToPage = (target) => { if (target < 1 || target > totalPages.value) return; page.value = target; fetchNews(); };
usePublicNewsRefresh(fetchNews);
</script>
