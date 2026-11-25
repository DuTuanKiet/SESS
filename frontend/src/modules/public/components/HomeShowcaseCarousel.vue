<template>
  <section class="py-10 lg:py-12 bg-[#F5F7FA]">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="overflow-hidden" @mouseenter="pause" @mouseleave="resume">
        <div class="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]" :style="{ transform: `translateX(-${activeSlide * 100}%)` }">
          <div class="w-full shrink-0">
            <!-- Slide 1 -->
            <div class="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8">
              <div class="flex items-center justify-between mb-6">
                <div>
                  <span class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)]">BẢNG XẾP HẠNG VINH DANH</span>
                  <h3 class="text-lg sm:text-xl font-bold text-[var(--sess-navy-900)] mt-1">{{ competitionName || 'Cuộc thi SESS-CTUT' }}</h3>
                  <p class="text-xs text-[var(--sess-ink-muted)] mt-1">Top 03 dự án dẫn đầu theo tổng điểm Hội đồng & Bình chọn cộng đồng</p>
                </div>
                <router-link to="/results" class="text-xs font-medium text-[var(--sess-accent)] hover:underline">Xem bảng kết quả chi tiết →</router-link>
              </div>
              <div v-if="top3.length" class="grid grid-cols-1 md:grid-cols-3 items-end gap-6 md:gap-8 max-w-4xl mx-auto pt-6 pb-2">
                <div class="flex flex-col items-center">
                  <img v-if="resolveMediaUrl(top3[1]?.projectImage || top3[1]?.posterUrl)" :src="resolveMediaUrl(top3[1]?.projectImage || top3[1]?.posterUrl)" class="w-24 h-24 md:w-28 md:h-28 rounded-full object-cover ring-4 ring-slate-200 shadow-sm" />
                  <div v-else class="w-24 h-24 md:w-28 md:h-28 rounded-full bg-[var(--sess-navy-900)] flex items-center justify-center text-white font-bold">{{ initials(top3[1]?.projectName) }}</div>
                  <span class="mt-3 text-[11px] font-semibold text-slate-500">Hạng 02</span>
                  <p class="font-bold text-slate-900 text-sm md:text-[15px] text-center line-clamp-2 mt-1">{{ top3[1]?.projectName }}</p>
                  <p class="text-xs text-[var(--sess-ink-muted)] text-center">{{ top3[1]?.category || '—' }} · {{ top3[1]?.teamName || '—' }}</p>
                  <p class="text-xs font-semibold text-[var(--sess-navy-900)] mt-1">{{ metric(top3[1]) }}</p>
                </div>
                <div class="flex flex-col items-center md:-translate-y-4">
                  <img v-if="resolveMediaUrl(top3[0]?.projectImage || top3[0]?.posterUrl)" :src="resolveMediaUrl(top3[0]?.projectImage || top3[0]?.posterUrl)" class="w-32 h-32 md:w-36 md:h-36 rounded-full object-cover ring-4 ring-[var(--sess-gold-500)]/70 shadow-md" />
                  <div v-else class="w-32 h-32 md:w-36 md:h-36 rounded-full bg-[var(--sess-navy-900)] flex items-center justify-center text-white font-bold text-lg">{{ initials(top3[0]?.projectName) }}</div>
                  <span class="mt-3 px-3 py-1 rounded bg-[var(--sess-navy-900)] text-white text-[11px] font-semibold">Hạng 01 · Giải Nhất</span>
                  <p class="font-bold text-[var(--sess-navy-900)] text-base md:text-lg text-center line-clamp-2 mt-1">{{ top3[0]?.projectName }}</p>
                  <p class="text-xs text-[var(--sess-ink-muted)] text-center">{{ top3[0]?.category || '—' }} · {{ top3[0]?.teamName || '—' }}</p>
                  <p class="text-xs font-semibold text-[var(--sess-navy-900)] mt-1">{{ metric(top3[0]) }}</p>
                </div>
                <div class="flex flex-col items-center">
                  <img v-if="resolveMediaUrl(top3[2]?.projectImage || top3[2]?.posterUrl)" :src="resolveMediaUrl(top3[2]?.projectImage || top3[2]?.posterUrl)" class="w-24 h-24 md:w-28 md:h-28 rounded-full object-cover ring-4 ring-amber-700/25 shadow-sm" />
                  <div v-else class="w-24 h-24 md:w-28 md:h-28 rounded-full bg-slate-600 flex items-center justify-center text-white font-bold">{{ initials(top3[2]?.projectName) }}</div>
                  <span class="mt-3 text-[11px] font-semibold text-slate-500">Hạng 03</span>
                  <p class="font-bold text-slate-900 text-sm md:text-[15px] text-center line-clamp-2 mt-1">{{ top3[2]?.projectName }}</p>
                  <p class="text-xs text-[var(--sess-ink-muted)] text-center">{{ top3[2]?.category || '—' }} · {{ top3[2]?.teamName || '—' }}</p>
                  <p class="text-xs font-semibold text-[var(--sess-navy-900)] mt-1">{{ metric(top3[2]) }}</p>
                </div>
              </div>
              <div v-else class="grid grid-cols-1 md:grid-cols-3 items-end gap-6 md:gap-8 max-w-4xl mx-auto pt-6 pb-2">
                <div class="flex flex-col items-center"><div class="w-24 h-24 md:w-28 md:h-28 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 font-bold">02</div></div>
                <div class="flex flex-col items-center md:-translate-y-4"><div class="w-32 h-32 md:w-36 md:h-36 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 font-bold">01</div></div>
                <div class="flex flex-col items-center"><div class="w-24 h-24 md:w-28 md:h-28 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 font-bold">03</div></div>
              </div>
              <p v-if="!top3.length" class="text-center text-xs text-[var(--sess-ink-muted)] mt-4">Top 03 dự án xuất sắc nhất mùa giải sẽ hiển thị tại đây ngay khi Ban Tổ chức công bố kết quả chính thức.</p>
              <div v-if="!top3.length" class="flex justify-center gap-3 mt-4">
                <router-link to="/voting" class="sess-btn-primary">Tham gia bình chọn</router-link>
                <router-link to="/results" class="sess-btn-secondary">Xem kết quả</router-link>
              </div>
            </div>
          </div>
          <div class="w-full shrink-0">
            <!-- Slide 2 -->
            <div class="bg-[var(--sess-navy-900)] text-white rounded-2xl overflow-hidden p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              <div v-if="openComp">
                <span class="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-300">{{ openComp.status === 'OPEN' ? 'ĐANG MỞ ĐĂNG KÝ' : 'SẮP DIỄN RA' }}</span>
                <h3 class="text-2xl sm:text-3xl font-bold mt-2">{{ openComp.name }}</h3>
                <p class="text-sm text-slate-200/90 mt-2">{{ openComp.description || 'Cuộc thi khởi nghiệp sinh viên CTUT.' }}</p>
                <div class="mt-4 space-y-1 text-sm text-slate-200/90">
                  <p v-if="openComp.registrationDeadline">Hạn đăng ký: {{ fmtDate(openComp.registrationDeadline) }}</p>
                  <p v-if="openComp.prizePool">Cơ cấu giải thưởng: {{ openComp.prizePool }}</p>
                  <p v-if="openComp.registeredTeams">Số đội đã đăng ký: {{ openComp.registeredTeams }}</p>
                </div>
                <div class="mt-5 flex gap-3">
                  <router-link to="/login" class="sess-btn-primary">Đăng ký tham gia ngay</router-link>
                  <router-link :to="`/competitions/${openComp.id || openComp._id}`" class="sess-btn-secondary border-white/30 text-white">Xem chi tiết cuộc thi</router-link>
                </div>
              </div>
              <div v-else>
                <span class="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-300">MÙA GIẢI MỚI</span>
                <h3 class="text-2xl sm:text-3xl font-bold mt-2">Chuẩn bị ý tưởng cho Mùa giải Khởi nghiệp Sinh viên CTUT</h3>
                <p class="text-sm text-slate-200/90 mt-2">Đồng hành cùng Cố vấn chuyên môn, đánh giá Rubric minh bạch, cơ hội dự thi cấp Trường & cấp Bộ.</p>
                <div class="mt-5 flex gap-3">
                  <router-link to="/register" class="sess-btn-primary">Đăng ký tài khoản sinh viên</router-link>
                  <router-link to="/rules" class="sess-btn-secondary border-white/30 text-white">Xem thể lệ tham gia</router-link>
                </div>
              </div>
              <div class="aspect-[16/10] rounded-xl overflow-hidden bg-white/5">
                <img v-if="openComp && resolveMediaUrl(openComp.coverImage || openComp.bannerUrl)" :src="resolveMediaUrl(openComp.coverImage || openComp.bannerUrl)" class="w-full h-full object-cover" />
                <div v-else class="w-full h-full flex flex-col gap-2 p-4 bg-white/[0.04] border border-white/10">
                  <div class="text-xs font-semibold text-white/80">3 bước đăng ký</div>
                  <div class="text-xs text-slate-200/90">1. Tạo tài khoản sinh viên</div>
                  <div class="text-xs text-slate-200/90">2. Đăng ký dự án &amp; đội thi</div>
                  <div class="text-xs text-slate-200/90">3. Nộp hồ sơ &amp; tham gia đánh giá</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="flex items-center justify-between mt-4">
        <button class="text-slate-500 hover:text-[var(--sess-navy-900)]" @click="prev">←</button>
        <div class="flex gap-6 text-xs text-[var(--sess-ink-muted)]">
          <button @click="go(0)" :class="activeSlide===0?'font-bold text-[var(--sess-navy-900)]':''">01 · Bảng xếp hạng Top 3</button>
          <button @click="go(1)" :class="activeSlide===1?'font-bold text-[var(--sess-navy-900)]':''">02 · Cuộc thi & Đăng ký</button>
        </div>
        <button class="text-slate-500 hover:text-[var(--sess-navy-900)]" @click="next">→</button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import httpClient from '@/services/http/httpClient';
import { resolveMediaUrl } from '@/utils/media';

const activeSlide = ref(0);
let timer = null;

const top3 = ref([]);
const competitionName = ref('');
const openComp = ref(null);

const initials = (name) => (name || '').trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase() || 'DA';
const metric = (p) => (p?.finalScore ? `Điểm: ${p.finalScore}` : `${p?.voteCount || 0} lượt bình chọn`);
const fmtDate = (d) => { try { return new Date(d).toLocaleDateString('vi-VN'); } catch { return ''; } };

const go = (i) => { activeSlide.value = i; };
const next = () => { activeSlide.value = (activeSlide.value + 1) % 2; };
const prev = () => { activeSlide.value = (activeSlide.value + 1) % 2 === 0 ? 1 : 0; };
const pause = () => { if (timer) { clearInterval(timer); timer = null; } };
const resume = () => { if (!timer) timer = setInterval(() => { activeSlide.value = (activeSlide.value + 1) % 2; }, 6000); };

onMounted(async () => {
  try {
    const res = await httpClient.get('/public/results');
    const data = res.data?.data || res.data || {};
    const winners = data.winners || [];
    const lb = data.votingLeaderboard || [];
    const sorted = [...winners].sort((a,b)=> (a.rank||'').localeCompare(b.rank||''));
    top3.value = (sorted.length ? sorted : lb).slice(0,3);
    competitionName.value = data.selected?.name || data.competition?.name || '';
  } catch {}
  try {
    const res = await httpClient.get('/competitions');
    const list = Array.isArray(res.data) ? res.data : (res.data?.data || res.data?.items || []);
    const found = list.find(c => c.status === 'OPEN') || list.find(c => c.status === 'UPCOMING');
    openComp.value = found || null;
  } catch {}
  timer = setInterval(() => { activeSlide.value = (activeSlide.value + 1) % 2; }, 6000);
});

onUnmounted(() => { if (timer) clearInterval(timer); });
</script>
