<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { competitionsService } from '../services/competitionsService';
import { resolveMediaUrl } from '@/utils/media';

const router = useRouter();
const items = ref([]);
const idx = ref(0);
const hovered = ref(false);
let timer = null;

const fmtDate = (d) => {
  if (!d) return '';
  try { const x = new Date(d); return `${String(x.getDate()).padStart(2,'0')}/${String(x.getMonth()+1).padStart(2,'0')}/${x.getFullYear()}`; } catch { return ''; }
};

const prizeText = (c) => c?.totalPrizeText || c?.prizes || 'Theo thể lệ';

onMounted(async () => {
  try {
    const data = await competitionsService.list({ limit: 20 });
    let list = Array.isArray(data) ? data : (data?.data || data?.items || []);
    const open = list.filter(c => ['OPEN','JUDGING','UPCOMING'].includes(String(c?.status||'').toUpperCase()));
    items.value = (open.length ? open : list).slice(0, 8);
  } catch { items.value = []; }
  startTimer();
});

function startTimer() {
  stopTimer();
  if (items.value.length >= 2) {
    timer = setInterval(() => { if (!hovered.value) next(); }, 5000);
  }
}
function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
onUnmounted(stopTimer);

const current = computed(() => items.value[idx.value] || null);
function next() { if (!items.value.length) return; idx.value = (idx.value + 1) % items.value.length; }
function prev() { if (!items.value.length) return; idx.value = (idx.value - 1 + items.value.length) % items.value.length; }
function go(i) { idx.value = i; }
function openDetail(c) { if (c?._id || c?.id) router.push(`/competitions/${c._id || c.id}`); }

const imgError = (e) => { e.target.style.display = 'none'; };
</script>

<template>
  <section class="relative bg-[#0B1F4B] overflow-hidden py-16 lg:py-24">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
      <div v-if="items.length === 0" class="rounded-2xl border border-white/20 bg-white/5 backdrop-blur-md p-10 text-center text-white">
        Hiện chưa có cuộc thi nào đang mở — Vui lòng quay lại sau
      </div>
      <div v-else class="relative" @mouseenter="hovered=true" @mouseleave="hovered=false">
        <div class="relative rounded-2xl border border-white/20 bg-white/5 backdrop-blur-md shadow-2xl overflow-hidden">
          <div class="aspect-video relative overflow-hidden bg-gradient-to-br from-[#1E56D9] to-[#0B1F4B]">
            <img v-if="resolveMediaUrl(current?.bannerUrl)" :src="resolveMediaUrl(current.bannerUrl)" alt="" class="w-full h-full object-cover" @error="imgError" />
            <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
            <div class="absolute bottom-6 left-6 right-6 text-white">
              <div class="flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span class="text-sm font-medium text-emerald-100">{{ current?.status || 'Đang diễn ra' }}</span>
              </div>
              <h3 class="text-xl font-bold mt-1">{{ current?.title || current?.name }}</h3>
              <p class="text-sm text-slate-300 mt-1">{{ fmtDate(current?.startDate) }} - {{ fmtDate(current?.endDate) }}</p>
            </div>
          </div>
          <div class="p-6">
            <div class="flex items-center justify-between text-xs text-slate-400 mb-3">
              <span>{{ current?.season || current?.code }}</span>
              <span class="text-[#1E56D9] font-medium">{{ prizeText(current) }}</span>
            </div>
            <div class="grid grid-cols-3 gap-4 border-t border-white/10 pt-4 text-white">
              <div><div class="text-[10px] text-slate-400 uppercase">Giải thưởng</div><div class="text-base font-bold">{{ prizeText(current) }}</div></div>
              <div><div class="text-[10px] text-slate-400 uppercase">Đội tham gia</div><div class="text-base font-bold">{{ current?.teamCount ?? 0 }}</div></div>
              <div><div class="text-[10px] text-slate-400 uppercase">Kết thúc</div><div class="text-base font-bold">{{ fmtDate(current?.endDate) }}</div></div>
            </div>
            <div class="mt-4">
              <button @click="openDetail(current)" class="px-4 py-2 bg-[#1E56D9] text-white rounded-lg">Xem chi tiết</button>
            </div>
          </div>
        </div>
        <button @click="prev" class="absolute left-2 top-1/2 -translate-y-1/2 bg-black/40 text-white rounded-full w-9 h-9">‹</button>
        <button @click="next" class="absolute right-2 top-1/2 -translate-y-1/2 bg-black/40 text-white rounded-full w-9 h-9">›</button>
        <div class="flex justify-center gap-2 mt-3">
          <button v-for="(c,i) in items" :key="i" @click="go(i)" :class="['w-2.5 h-2.5 rounded-full', i===idx?'bg-white':'bg-white/40']"></button>
        </div>
      </div>
    </div>
  </section>
</template>
"