<template>
  <aside v-if="items.length && !dismissed" aria-label="Tin công khai đã ghim" class="mx-auto mb-4 flex max-w-[1440px] items-start gap-3 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-slate-900">
    <ul class="flex-1 space-y-1">
      <li v-for="item in items" :key="item._id">
        <RouterLink :to="{ name: 'news-detail', params: { id: item.slug || item._id } }" class="font-semibold text-blue-800 hover:underline">
          {{ item.title }}
        </RouterLink>
      </li>
    </ul>
    <button type="button" class="shrink-0 text-slate-700 hover:underline" @click="dismiss">Ẩn trong phiên</button>
  </aside>
</template>

<script setup>
import { ref } from 'vue';
import { newsService, usePublicNewsRefresh } from '@/services/newsService';

const storageKey = 'sess-pinned-news-dismissed';
const items = ref([]);
const dismissed = ref(false);

function dismiss() {
  dismissed.value = true;
  try { sessionStorage.setItem(storageKey, '1'); } catch { /* Storage may be unavailable. */ }
}

let requestId = 0;
usePublicNewsRefresh(async () => {
  try { dismissed.value = sessionStorage.getItem(storageKey) === '1'; } catch { /* Render without persistence. */ }
  if (dismissed.value) return;
  const request = ++requestId;
  try {
    const response = await newsService.getNews({ pinned: true, limit: 2 });
    if (request !== requestId) return;
    items.value = (response.data ?? []).filter((item) => item.isPinned).slice(0, 2);
  } catch {
    // A public news request must not interrupt work in the protected layout.
  }
});
</script>
