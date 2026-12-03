<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { competitionsService } from '@/modules/competitions/services/competitionsService';
import { useAuthStore } from '@/stores/authStore';
import { siteContentService } from '@/modules/public/services/siteContentService';
import { resolveMediaUrl } from '@/utils/media';
import SponsorAvatar from '@/components/common/SponsorAvatar.vue';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const sponsors = ref([]);
const sponsorError = ref(false);
const tierLabels = { DIAMOND: 'Kim cương', GOLD: 'Vàng', SILVER: 'Bạc', BRONZE: 'Đồng', MEDIA: 'Truyền thông', IN_KIND: 'Hiện vật', SCHOLARSHIP: 'Học bổng' };
const competition = ref(null);
const loading = ref(true);
const loadError = ref(false);

const statusLabel = (s) => ({
  upcoming: 'Sắp diễn ra', open: 'Đang mở', ongoing: 'Đang diễn ra',
  judging: 'Đang đánh giá', completed: 'Đã kết thúc', ended: 'Đã kết thúc', archived: 'Đã lưu trữ',
}[String(s || '').toLowerCase()] || 'Đang cập nhật');

const statusPill = (s) => {
  const k = String(s || '').toLowerCase();
  if (k === 'open' || k === 'ongoing' || k === 'judging') return 'text-emerald-700 border-emerald-200';
  if (k === 'upcoming') return 'text-sky-700 border-sky-200';
  return 'text-slate-600 border-slate-200';
};

const statusDot = (s) => {
  const k = String(s || '').toLowerCase();
  if (k === 'open' || k === 'ongoing' || k === 'judging') return 'bg-emerald-600';
  if (k === 'upcoming') return 'bg-sky-600';
  return 'bg-slate-400';
};

const levelLabel = (l) => ({ faculty: 'Cấp Khoa', university: 'Cấp Trường', ministry: 'Cấp Bộ' }[l] || 'Cấp Trường');

const formatDate = (d) => {
  if (!d) return 'Đang cập nhật';
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? 'Đang cập nhật' : dt.toLocaleDateString('vi-VN');
};

const bannerSrc = computed(() => resolveMediaUrl(competition.value?.bannerUrl) || '');
const bannerFailed = ref(false);
const onBannerError = () => { bannerFailed.value = true; };
watch(() => route.params.id, () => { bannerFailed.value = false; });

const isOpen = computed(() => ['open', 'ongoing', 'judging'].includes(String(competition.value?.status || '').toLowerCase()));
const hasVoting = computed(() => !!competition.value?.votingOpenAt);
const isCompleted = computed(() => ['completed', 'ended', 'archived'].includes(String(competition.value?.status || '').toLowerCase()));

const extract = (data) => data?.data?.competition ?? data?.data ?? data ?? null;

const fetchDetail = async (id) => {
  loading.value = true;
  loadError.value = false;
  competition.value = null;
  if (!id) { loading.value = false; return; }
  try {
    const res = await competitionsService.getById(id);
    competition.value = extract(res);
    if (!competition.value) loadError.value = true;
  } catch (e) {
    loadError.value = true;
  } finally {
    loading.value = false;
  }
};

const goRegister = () => {
  const id = competition.value?.id;
  if (!id) return;
  if (!authStore.isAuthenticated) {
    router.push({ path: '/auth/login', query: { redirect: `/student/projects?registerCompetitionId=${id}` } });
    return;
  }
  router.push({ path: '/student/projects', query: { registerCompetitionId: id } });
};

watch(() => route.params.id, async (id, _, onCleanup) => {
  let active = true;
  onCleanup(() => { active = false; });
  sponsors.value = [];
  sponsorError.value = false;
  if (!id) return;
  try {
    const rows = await siteContentService.getSponsors(id);
    if (active) sponsors.value = rows;
  } catch {
    if (active) sponsorError.value = true;
  }
}, { immediate: true });
watch(() => route.params.id, (id) => fetchDetail(id));
onMounted(() => fetchDetail(route.params.id));
</script>

<template>
  <PublicPageHeader
    kicker="CHI TIẾT CUỘC THI"
    :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Cuộc thi', to: '/competitions' }, { label: competition?.title || 'Cuộc thi' }]"
    :title="competition?.title || 'Đang tải thông tin cuộc thi...'"
    :description="competition?.shortDescription || (competition?.description ? competition.description.slice(0, 220) : 'Thông tin chi tiết về cuộc thi, thể lệ và các mốc thực thi.')"
  />

  <section class="bg-[var(--sess-bg-page)] pt-6 pb-14 md:pt-8 md:pb-16">
    <main class="sess-container">
      <router-link to="/competitions" class="mb-5 inline-flex items-center text-sm font-medium text-slate-600 hover:text-[var(--sess-navy-900)] transition-colors">← Quay lại danh sách cuộc thi</router-link>

      <div v-if="loading" class="sess-card py-14 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Đang tải thông tin cuộc thi...</p>
      </div>

      <div v-else-if="loadError || !competition" class="sess-card py-14 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Không tìm thấy cuộc thi hoặc thông tin đang được cập nhật.</p>
        <router-link to="/competitions" class="mt-4 inline-block text-sm font-medium text-[var(--sess-gold-500)] hover:underline">Quay lại danh sách cuộc thi</router-link>
      </div>

      <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        <!-- Nội dung chính -->
        <div class="lg:col-span-8 space-y-8">
          <!-- Ảnh bìa -->
          <div class="sess-card overflow-hidden">
            <div class="max-h-[300px] rounded-xl overflow-hidden border border-slate-200/90 relative">
              <img v-if="bannerSrc && !bannerFailed" :src="bannerSrc" :alt="competition.title" class="w-full h-full object-cover max-h-[300px]" @error="onBannerError" />
              <div v-else class="h-44 rounded-lg bg-[#F1F5F9] flex items-center justify-center">
                <span class="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">SESS · CTUT</span>
              </div>
            </div>
          </div>

          <!-- Thông tin & hành động -->
          <div class="sess-card p-6 sm:p-8">
            <div class="mb-4 flex items-center gap-2">
              <span :class="['inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider border', statusPill(competition.status)]">
                <span class="w-1.5 h-1.5 rounded-full" :class="statusDot(competition.status)"></span>
                {{ statusLabel(competition.status) }}
              </span>
              <span class="ml-auto inline-flex items-center gap-1 rounded-md bg-[var(--sess-surface-muted)] px-2.5 py-1 text-[10px] font-semibold text-[var(--sess-ink-muted)] border border-[var(--sess-border)]">
                {{ levelLabel(competition.level) }}
              </span>
            </div>
            <h2 class="text-2xl font-bold leading-tight text-[var(--sess-navy-900)] mb-4">{{ competition.title }}</h2>

            <div class="mb-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div class="sess-well p-3">
                <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Đội tham gia</dt>
                <dd class="text-sm font-bold text-[var(--sess-navy-900)]">{{ competition.teamCount ?? 0 }} đội</dd>
              </div>
              <div class="sess-well p-3">
                <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Quỹ giải thưởng</dt>
                <dd class="text-sm font-bold text-[var(--sess-navy-900)]">{{ competition.totalPrizeText || 'Theo thể lệ' }}</dd>
              </div>
              <div class="sess-well p-3">
                <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Mở đăng ký</dt>
                <dd class="text-sm font-bold text-[var(--sess-navy-900)]">{{ formatDate(competition.registrationOpenAt) }}</dd>
              </div>
              <div class="sess-well p-3">
                <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Công bố kết quả</dt>
                <dd class="text-sm font-bold text-[var(--sess-navy-900)]">{{ formatDate(competition.resultAnnouncedAt) }}</dd>
              </div>
            </div>

            <div class="flex flex-col sm:flex-row gap-3">
              <button v-if="isOpen" type="button" @click="goRegister" class="sess-btn-primary">
                Đăng ký tham gia
              </button>
              <router-link v-if="hasVoting" to="/voting" class="sess-btn-secondary">
                Xem bình chọn
              </router-link>
              <router-link v-if="isCompleted" :to="{ path: '/results', query: { competitionId: competition.id } }" class="sess-btn-secondary">
                Xem kết quả & Vinh danh
              </router-link>
            </div>
          </div>

          <!-- Mô tả & Thể lệ -->
          <div v-if="competition.description || competition.rules" class="sess-card p-6 sm:p-8">
            <div class="mb-6">
              <h3 class="text-lg font-bold text-[var(--sess-navy-900)] mb-2">Mô tả & Thể lệ</h3>
              <p class="text-sm text-[var(--sess-ink-muted)]">Nội dung chính của cuộc thi, quy trình thi đấu và quy định tham gia.</p>
            </div>
            <p v-if="competition.description" class="whitespace-pre-line text-sm leading-relaxed text-[var(--sess-ink-muted)] mb-6">{{ competition.description }}</p>
            <div v-if="competition.rules" class="sess-well p-5">
              <p class="whitespace-pre-line text-sm leading-relaxed text-[var(--sess-ink-muted)]">{{ competition.rules }}</p>
            </div>
          </div>

          <section v-if="competition.rounds?.length" class="sess-card p-6 sm:p-8">
            <h3 class="mb-4 text-lg font-bold text-[var(--sess-navy-900)]">Vòng thi</h3>
            <ol class="divide-y divide-[var(--sess-border)]">
              <li v-for="round in competition.rounds" :key="round._id" class="py-3">
                <p class="font-semibold text-[var(--sess-navy-900)]">Vòng {{ round.roundNumber }} · {{ round.roundName }}</p>
                <p class="text-sm text-[var(--sess-ink-muted)]">
                  Nhận hồ sơ: {{ formatDate(round.submissionOpenAt) }} · Hạn nộp: {{ formatDate(round.submissionCloseAt) }}
                </p>
              </li>
            </ol>
          </section>

          <!-- Cơ cấu giải thưởng -->
          <div v-if="competition.prizes?.length" class="sess-card p-6 sm:p-8">
            <div class="mb-6">
              <h3 class="text-lg font-bold text-[var(--sess-navy-900)] mb-2">Cơ cấu giải thưởng</h3>
              <p class="text-sm text-[var(--sess-ink-muted)]">Các giải thưởng dành cho các nhóm dự án đạt giải cuộc thi.</p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div v-for="(prize, idx) in competition.prizes" :key="idx" class="sess-well p-4">
                <div class="text-sm font-bold text-[var(--sess-navy-900)] mb-1">{{ prize.name || prize.rank || `Giải ${idx + 1}` }}</div>
                <div v-if="prize.cashAmount" class="text-sm font-semibold text-[var(--sess-gold-500)]">{{ Number(prize.cashAmount).toLocaleString('vi-VN') }} VNĐ</div>
                <p v-if="prize.description" class="mt-2 text-xs text-[var(--sess-ink-muted)]">{{ prize.description }}</p>
              </div>
            </div>
          </div>

          <p class="mt-6 text-sm text-[var(--sess-ink-muted)]">Hiện có <span class="font-semibold text-[var(--sess-navy-900)]">{{ competition.teamCount ?? 0 }}</span> đội đã đăng ký tham gia.</p>
        </div>

        <!-- Cột thông tin mốc thời gian bên phải -->
        <aside class="lg:col-span-4">
          <div class="sess-card p-6 sm:p-8 sticky lg:top-24">
            <h3 class="text-lg font-bold text-[var(--sess-navy-900)] mb-6">Mốc thời gian</h3>
            <dl class="space-y-5 divide-y divide-[var(--sess-border)]/60">
              <div class="py-3">
                <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Mở đăng ký</dt>
                <dd class="text-sm font-semibold text-[var(--sess-navy-900)]">{{ formatDate(competition.registrationOpenAt) }}</dd>
              </div>
              <div class="py-3">
                <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Đóng đăng ký</dt>
                <dd class="text-sm font-semibold text-[var(--sess-navy-900)]">{{ formatDate(competition.registrationCloseAt) }}</dd>
              </div>
              <div class="py-3">
                <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Công bố kết quả</dt>
                <dd class="text-sm font-semibold text-[var(--sess-navy-900)]">{{ formatDate(competition.resultAnnouncedAt) }}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </main>
  </section>
  <section v-if="sponsors.length" class="mx-auto max-w-7xl px-4 py-8">
    <h2 class="mb-4 text-xl font-bold text-slate-900">Đơn vị tài trợ và đồng hành</h2>
    <ul class="flex flex-wrap gap-4">
      <li v-for="sponsor in sponsors" :key="sponsor._id" class="flex items-center gap-3 rounded border border-slate-200 p-3">
        <SponsorAvatar :sponsor="sponsor" />
        <div>
          <a v-if="/^https?:\/\//i.test(sponsor.website)" :href="sponsor.website" target="_blank" rel="noopener noreferrer" class="font-semibold hover:underline">{{ sponsor.name }}</a>
          <span v-else class="font-semibold">{{ sponsor.name }}</span>
          <p v-if="tierLabels[sponsor.highestTier]" class="text-xs text-slate-600">{{ tierLabels[sponsor.highestTier] }}</p>
        </div>
      </li>
    </ul>
  </section>
  <p v-else-if="sponsorError" class="mx-auto max-w-7xl px-4 text-sm text-slate-600">Không tải được danh sách đơn vị tài trợ.</p>
</template>
