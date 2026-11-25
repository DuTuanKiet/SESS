<template>
  <section class="py-10 lg:py-12 bg-[#F5F7FA]">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="overflow-hidden" @mouseenter="pause" @mouseleave="resume">
        <div
          class="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          :style="{ transform: `translateX(-${activeSlide * 100}%)` }"
        >
          <!-- Slide 1: Top 3 Podium -->
          <div class="w-full shrink-0">
            <div class="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 relative">
              <!-- Mode Toggle (when both live and past data exist) -->
              <div v-if="hasBothModes" class="absolute top-4 right-4 z-10 flex gap-1 bg-white/90 backdrop-blur-sm rounded-lg border border-slate-200 p-1">
                <button
                  type="button"
                  class="px-3 py-1.5 text-[11px] font-semibold rounded-md transition-colors"
                  :class="leaderboardMode === 'live' ? 'bg-[var(--sess-navy-900)] text-white' : 'text-[var(--sess-ink-muted)] hover:bg-slate-100'"
                  @click="switchMode('live')"
                  aria-label="Xem bảng xếp hạng đang bình chọn"
                >
                  Đang bình chọn
                </button>
                <button
                  type="button"
                  class="px-3 py-1.5 text-[11px] font-semibold rounded-md transition-colors"
                  :class="leaderboardMode === 'past' ? 'bg-[var(--sess-navy-900)] text-white' : 'text-[var(--sess-ink-muted)] hover:bg-slate-100'"
                  @click="switchMode('past')"
                  aria-label="Xem kết quả mùa giải trước"
                >
                  Mùa giải trước
                </button>
              </div>

              <div class="flex items-center justify-between mb-6">
                <div>
                  <span class="text-[11px] font-semibold uppercase tracking-[0.14em]" :class="modeKickerClass">
                    {{ modeKicker }}
                  </span>
                  <h3 class="text-lg sm:text-xl font-bold text-[var(--sess-navy-900)] mt-1">{{ currentCompetitionName }}</h3>
                  <p class="text-xs text-[var(--sess-ink-muted)] mt-1">{{ modeDescription }}</p>
                </div>
                <router-link :to="modeCtaRoute" class="text-xs font-medium text-[var(--sess-accent)] hover:underline">{{ modeCtaLabel }}</router-link>
              </div>

              <!-- Podium with data -->
              <div v-if="currentTop3.length" class="grid grid-cols-1 md:grid-cols-3 items-end gap-6 md:gap-8 max-w-4xl mx-auto pt-6 pb-2">
                <!-- Rank 2 (Left) -->
                <div class="flex flex-col items-center">
                  <div class="relative">
                    <img
                      v-if="resolveMediaUrl(currentTop3[1]?.projectImage || currentTop3[1]?.posterUrl)"
                      :src="resolveMediaUrl(currentTop3[1]?.projectImage || currentTop3[1]?.posterUrl)"
                      class="w-24 h-24 md:w-28 md:h-28 rounded-full object-cover ring-4 ring-slate-200 shadow-sm"
                      :alt="currentTop3[1]?.projectName"
                    />
                    <div
                      v-else
                      class="w-24 h-24 md:w-28 md:h-28 rounded-full bg-[var(--sess-navy-900)] flex items-center justify-center text-white font-bold"
                    >
                      {{ initials(currentTop3[1]?.projectName) }}
                    </div>
                    <!-- Rank badge -->
                    <span class="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-slate-500 text-white text-[10px] font-bold rounded">Hạng 02</span>
                  </div>
                  <p class="font-bold text-slate-900 text-sm md:text-[15px] text-center line-clamp-2 mt-1">{{ currentTop3[1]?.projectName }}</p>
                  <p class="text-xs text-[var(--sess-ink-muted)] text-center">{{ currentTop3[1]?.category || '—' }} · {{ currentTop3[1]?.teamName || '—' }}</p>
                  <p class="text-xs font-semibold text-[var(--sess-navy-900)] mt-1">{{ formatMetric(currentTop3[1], true) }}</p>
                </div>

                <!-- Rank 1 (Center - Largest) -->
                <div class="flex flex-col items-center md:-translate-y-4">
                  <div class="relative">
                    <img
                      v-if="resolveMediaUrl(currentTop3[0]?.projectImage || currentTop3[0]?.posterUrl)"
                      :src="resolveMediaUrl(currentTop3[0]?.projectImage || currentTop3[0]?.posterUrl)"
                      class="w-32 h-32 md:w-36 md:h-36 rounded-full object-cover ring-4 ring-[var(--sess-gold-500)]/70 shadow-md"
                      :alt="currentTop3[0]?.projectName"
                    />
                    <div
                      v-else
                      class="w-32 h-32 md:w-36 md:h-36 rounded-full bg-[var(--sess-navy-900)] flex items-center justify-center text-white font-bold text-lg"
                    >
                      {{ initials(currentTop3[0]?.projectName) }}
                    </div>
                    <span class="absolute -bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded bg-[var(--sess-navy-900)] text-white text-[11px] font-semibold">
                      {{ rank1Label }}
                    </span>
                    <!-- Live indicator dot -->
                    <span
                      v-if="leaderboardMode === 'live'"
                      class="absolute -top-2 right-2 w-2 h-2 rounded-full bg-emerald-500 border-2 border-white"
                      title="Đang mở bình chọn"
                    ></span>
                  </div>
                  <p class="font-bold text-[var(--sess-navy-900)] text-base md:text-lg text-center line-clamp-2 mt-1">{{ currentTop3[0]?.projectName }}</p>
                  <p class="text-xs text-[var(--sess-ink-muted)] text-center">{{ currentTop3[0]?.category || '—' }} · {{ currentTop3[0]?.teamName || '—' }}</p>
                  <p class="text-xs font-semibold text-[var(--sess-navy-900)] mt-1">{{ formatMetric(currentTop3[0], true) }}</p>
                </div>

                <!-- Rank 3 (Right) -->
                <div class="flex flex-col items-center">
                  <div class="relative">
                    <img
                      v-if="resolveMediaUrl(currentTop3[2]?.projectImage || currentTop3[2]?.posterUrl)"
                      :src="resolveMediaUrl(currentTop3[2]?.projectImage || currentTop3[2]?.posterUrl)"
                      class="w-24 h-24 md:w-28 md:h-28 rounded-full object-cover ring-4 ring-amber-700/25 shadow-sm"
                      :alt="currentTop3[2]?.projectName"
                    />
                    <div
                      v-else
                      class="w-24 h-24 md:w-28 md:h-28 rounded-full bg-slate-600 flex items-center justify-center text-white font-bold"
                    >
                      {{ initials(currentTop3[2]?.projectName) }}
                    </div>
                    <span class="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-amber-700 text-white text-[10px] font-bold rounded">Hạng 03</span>
                  </div>
                  <p class="font-bold text-slate-900 text-sm md:text-[15px] text-center line-clamp-2 mt-1">{{ currentTop3[2]?.projectName }}</p>
                  <p class="text-xs text-[var(--sess-ink-muted)] text-center">{{ currentTop3[2]?.category || '—' }} · {{ currentTop3[2]?.teamName || '—' }}</p>
                  <p class="text-xs font-semibold text-[var(--sess-navy-900)] mt-1">{{ formatMetric(currentTop3[2], true) }}</p>
                </div>
              </div>

              <!-- Empty state podium -->
              <div v-else class="grid grid-cols-1 md:grid-cols-3 items-end gap-6 md:gap-8 max-w-4xl mx-auto pt-6 pb-2">
                <div class="flex flex-col items-center"><div class="w-24 h-24 md:w-28 md:h-28 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 font-bold">02</div></div>
                <div class="flex flex-col items-center md:-translate-y-4"><div class="w-32 h-32 md:w-36 md:h-36 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 font-bold">01</div></div>
                <div class="flex flex-col items-center"><div class="w-24 h-24 md:w-28 md:h-28 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 font-bold">03</div></div>
              </div>

              <p v-if="!currentTop3.length" class="text-center text-xs text-[var(--sess-ink-muted)] mt-4">{{ emptyStateMessage }}</p>
              <div v-if="!currentTop3.length" class="flex justify-center gap-3 mt-4">
                <router-link to="/voting" class="sess-btn-primary">Tham gia bình chọn</router-link>
                <router-link to="/results" class="sess-btn-secondary">Xem kết quả</router-link>
              </div>

              <!-- Main CTA Button for Live Voting Mode -->
              <div v-if="leaderboardMode === 'live' && liveVotingCampaign && currentTop3.length" class="mt-6 text-center">
                <router-link
                  :to="`/voting/${liveVotingCampaign.slug || liveVotingCampaign.id}`"
                  class="sess-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm"
                >
                  Tham gia bình chọn ngay
                </router-link>
                <p class="mt-2 text-[11px] text-[var(--sess-ink-muted)]">Bạn đang xem Top 3 dẫn đầu cuộc bình chọn <strong>{{ liveVotingCampaign.name }}</strong></p>
              </div>
            </div>
          </div>

          <!-- Slide 2: Upcoming/Open Competition Banner -->
          <div class="w-full shrink-0">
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
                <img
                  v-if="openComp && resolveMediaUrl(openComp.coverImage || openComp.bannerUrl)"
                  :src="resolveMediaUrl(openComp.coverImage || openComp.bannerUrl)"
                  class="w-full h-full object-cover"
                  :alt="openComp.name"
                />
                <div v-else class="w-full h-full flex flex-col gap-2 p-4 bg-white/[0.04] border border-white/10">
                  <div class="text-xs font-semibold text-white/80">3 bước đăng ký</div>
                  <div class="text-xs text-slate-200/90">1. Tạo tài khoản sinh viên</div>
                  <div class="text-xs text-slate-200/90">2. Đăng ký dự án & đội thi</div>
                  <div class="text-xs text-slate-200/90">3. Nộp hồ sơ & tham gia đánh giá</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="flex items-center justify-between mt-4">
        <button class="text-slate-500 hover:text-[var(--sess-navy-900)]" @click="prev" aria-label="Slide trước">←</button>
        <div class="flex gap-6 text-xs text-[var(--sess-ink-muted)]">
          <button @click="go(0)" :class="activeSlide===0?'font-bold text-[var(--sess-navy-900)]':''" class="transition-colors">01 · Bảng xếp hạng Top 3</button>
          <button @click="go(1)" :class="activeSlide===1?'font-bold text-[var(--sess-navy-900)]':''" class="transition-colors">02 · Cuộc thi & Đăng ký</button>
        </div>
        <button class="text-slate-500 hover:text-[var(--sess-navy-900)]" @click="next" aria-label="Slide tiếp">→</button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import httpClient from '@/services/http/httpClient';
import { votingService } from '@/modules/voting/services/votingService';
import { resolveMediaUrl } from '@/utils/media';

const router = useRouter();

const activeSlide = ref(0);
let timer = null;

// Slide 1 data
const liveVotingCampaign = ref(null);
const liveVotingLeaderboard = ref([]);
const liveVotingLoading = ref(false);
const liveVotingError = ref(null);

const pastResultsData = ref(null);
const pastResultsLoading = ref(false);
const pastResultsError = ref(null);

// Slide 2 data
const openComp = ref(null);
const openCompLoading = ref(false);
const openCompError = ref(null);

// Mode: 'live' | 'past'
const leaderboardMode = ref('live');

const hasLiveData = computed(() => liveVotingCampaign.value && liveVotingLeaderboard.value.length > 0);
const hasPastData = computed(() => pastResultsData.value && (pastResultsData.value.winners?.length > 0 || pastResultsData.value.votingLeaderboard?.length > 0));
const hasBothModes = computed(() => hasLiveData.value && hasPastData.value);

const currentTop3 = computed(() => {
  if (leaderboardMode.value === 'live') {
    return liveVotingLeaderboard.value.slice(0, 3);
  }
  const winners = pastResultsData.value?.winners || [];
  const leaderboard = pastResultsData.value?.votingLeaderboard || [];
  const sortedWinners = [...winners].sort((a, b) => (a.rank || '').localeCompare(b.rank || ''));
  return (sortedWinners.length ? sortedWinners : leaderboard).slice(0, 3);
});

const currentCompetitionName = computed(() => {
  if (leaderboardMode.value === 'live') {
    return liveVotingCampaign.value?.name || 'Cuộc thi SESS-CTUT';
  }
  return pastResultsData.value?.selected?.name || pastResultsData.value?.competition?.name || 'Cuộc thi SESS-CTUT';
});

const modeKicker = computed(() => {
  if (leaderboardMode.value === 'live') return 'BẢNG XẾP HẠNG ĐANG BÌNH CHỌN';
  return 'KẾT QUẢ & VINH DANH';
});

const modeKickerClass = computed(() => {
  if (leaderboardMode.value === 'live') return 'text-emerald-600';
  return 'text-[var(--sess-gold-500)]';
});

const modeDescription = computed(() => {
  if (leaderboardMode.value === 'live') {
    return liveVotingCampaign.value
      ? `Top 03 dự án đang dẫn đầu lượt bình chọn cộng đồng — ${liveVotingCampaign.value.name}`
      : 'Top 03 dự án đang dẫn đầu lượt bình chọn cộng đồng';
  }
  return 'Top 03 dự án đạt giải chính thức theo đánh giá Hội đồng & Bình chọn';
});

const modeCtaRoute = computed(() => {
  if (leaderboardMode.value === 'live' && liveVotingCampaign.value) {
    return `/voting/${liveVotingCampaign.value.slug || liveVotingCampaign.value.id}`;
  }
  return '/results';
});

const modeCtaLabel = computed(() => {
  if (leaderboardMode.value === 'live') return 'Tham gia bình chọn →';
  return 'Xem bảng kết quả chi tiết →';
});

const rank1Label = computed(() => {
  if (leaderboardMode.value === 'live') return 'Hạng 01 · Đang dẫn đầu';
  return 'Hạng 01 · Giải Nhất';
});

const emptyStateMessage = computed(() => {
  if (leaderboardMode.value === 'live') {
    return 'Hiện không có cuộc bình chọn nào đang mở. Top 03 sẽ hiển thị tại đây khi có chiến dịch ACTIVE.';
  }
  return 'Top 03 dự án xuất sắc nhất mùa giải sẽ hiển thị tại đây ngay khi Ban Tổ chức công bố kết quả chính thức.';
});

const initials = (name) => (name || '').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'DA';

const fmtDate = (d) => {
  try { return new Date(d).toLocaleDateString('vi-VN'); } catch { return ''; }
};

const formatMetric = (project, showRealtime) => {
  if (!project) return '';
  // For live voting: show voteCount only if showRealtimeResults !== false (default true)
  // For past results: show both finalScore and voteCount if available
  if (leaderboardMode.value === 'live') {
    const showRealtime = project.showRealtimeResults !== false;
    if (showRealtime && project.voteCount != null) {
      return `${project.voteCount.toLocaleString('vi-VN')} lượt bình chọn`;
    }
    return 'Số phiếu ẩn';
  }
  // Past results mode
  const parts = [];
  if (project.finalScore != null && project.finalScore > 0) parts.push(`Điểm: ${project.finalScore}`);
  if (project.voteCount != null) parts.push(`${project.voteCount.toLocaleString('vi-VN')} lượt`);
  return parts.join(' · ') || '—';
};

const go = (i) => { activeSlide.value = i; };
const next = () => { activeSlide.value = (activeSlide.value + 1) % 2; };
const prev = () => { activeSlide.value = (activeSlide.value === 0 ? 1 : 0); };

const pause = () => { if (timer) { clearInterval(timer); timer = null; } };
const resume = () => { if (!timer) timer = setInterval(() => { activeSlide.value = (activeSlide.value + 1) % 2; }, 6000); };

const switchMode = (mode) => {
  leaderboardMode.value = mode;
  // Reset timer when user manually switches mode
  pause();
  resume();
};

// Load Live Voting Data (ACTIVE campaign + leaderboard)
async function loadLiveVotingData() {
  liveVotingLoading.value = true;
  liveVotingError.value = null;
  try {
    // Get public campaigns, find the latest ACTIVE one
    const res = await votingService.getPublicCampaigns({ page: 1, limit: 20 });
    const campaigns = res?.data?.items ?? res?.data ?? [];
    const activeCampaign = campaigns.find(c => c.status === 'ACTIVE');
    if (!activeCampaign) {
      liveVotingCampaign.value = null;
      liveVotingLeaderboard.value = [];
      return;
    }
    liveVotingCampaign.value = activeCampaign;

    // Get leaderboard for this campaign
    const lbRes = await votingService.getLeaderboard({ campaignId: activeCampaign.id });
    const leaderboard = lbRes?.data ?? [];
    // Sort by voteCount descending
    liveVotingLeaderboard.value = [...leaderboard].sort((a, b) => (b.voteCount || 0) - (a.voteCount || 0));
  } catch (error) {
    liveVotingError.value = error.response?.data?.message || 'Không tải được dữ liệu bình chọn trực tiếp.';
    liveVotingCampaign.value = null;
    liveVotingLeaderboard.value = [];
  } finally {
    liveVotingLoading.value = false;
  }
}

// Load Past Results Data
async function loadPastResultsData() {
  pastResultsLoading.value = true;
  pastResultsError.value = null;
  try {
    const res = await httpClient.get('/public/results');
    const data = res.data?.data || res.data || {};
    // Check if results are published
    if (data.isResultsPublished && (data.winners?.length > 0 || data.votingLeaderboard?.length > 0)) {
      pastResultsData.value = data;
    } else {
      pastResultsData.value = null;
    }
  } catch (error) {
    pastResultsError.value = error.response?.data?.message || 'Không tải được kết quả mùa giải trước.';
    pastResultsData.value = null;
  } finally {
    pastResultsLoading.value = false;
  }
}

// Load Upcoming/Open Competition for Slide 2
async function loadOpenCompetition() {
  openCompLoading.value = true;
  openCompError.value = null;
  try {
    const res = await httpClient.get('/competitions');
    const list = Array.isArray(res.data) ? res.data : (res.data?.data || res.data?.items || []);
    // Prefer OPEN, then UPCOMING
    const found = list.find(c => c.status === 'OPEN') || list.find(c => c.status === 'UPCOMING');
    openComp.value = found || null;
  } catch (error) {
    openCompError.value = error.response?.data?.message || 'Không tải được thông tin cuộc thi.';
    openComp.value = null;
  } finally {
    openCompLoading.value = false;
  }
}

// Determine initial mode after both loads complete
function determineInitialMode() {
  if (hasLiveData.value) {
    leaderboardMode.value = 'live';
  } else if (hasPastData.value) {
    leaderboardMode.value = 'past';
  }
}

onMounted(async () => {
  // Load all three data sources in parallel
  await Promise.allSettled([
    loadLiveVotingData(),
    loadPastResultsData(),
    loadOpenCompetition(),
  ]);
  // Determine initial mode based on available data
  determineInitialMode();
  // Start auto-slide timer
  timer = setInterval(() => { activeSlide.value = (activeSlide.value + 1) % 2; }, 6000);
});

onUnmounted(() => { if (timer) clearInterval(timer); });
</script>

<style scoped>
/* No additional styles needed */
</style>