<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { competitionsService } from '@/modules/competitions/services/competitionsService';
import { useAuthStore } from '@/stores/authStore';
import { resolveMediaUrl } from '@/utils/media';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const competition = ref(null);
const loading = ref(true);
const loadError = ref(false);

const statusLabel = (s) => ({
  upcoming: 'Sắp diễn ra', open: 'Đang mở', ongoing: 'Đang diễn ra',
  judging: 'Đang đánh giá', completed: 'Đã kết thúc', ended: 'Đã kết thúc', archived: 'Đã lưu trữ',
}[String(s || '').toLowerCase()] || 'Đang cập nhật');

const statusPill = (s) => {
  const k = String(s || '').toLowerCase();
  if (k === 'open' || k === 'ongoing' || k === 'judging') return 'bg-[var(--sess-navy-900)]/5 text-[var(--sess-navy-900)] border-[var(--sess-navy-900)]/20';
  if (k === 'upcoming') return 'bg-[var(--sess-navy-900)]/5 text-[var(--sess-navy-900)] border-[var(--sess-navy-900)]/20';
  return 'bg-[var(--sess-surface-muted)] text-[var(--sess-ink-muted)] border-[var(--sess-border)]';
};

const statusDot = (s) => {
  const k = String(s || '').toLowerCase();
  if (k === 'open' || k === 'ongoing' || k === 'judging') return 'bg-[var(--sess-gold-500)]';
  if (k === 'upcoming') return 'bg-[var(--sess-gold-500)]';
  return 'bg-[var(--sess-ink-muted)]';
};

const levelLabel = (l) => ({ faculty: 'Cấp Khoa', university: 'Cấp Trường', ministry: 'Cấp Bộ' }[l] || 'Cấp Trường');

const formatDate = (d) => {
  if (!d) return '—';
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? '—' : dt.toLocaleDateString('vi-VN');
};

const bannerSrc = computed(() => resolveMediaUrl(competition.value?.bannerUrl) || '');
const bannerFailed = ref(false);
const onBannerError = () => { bannerFailed.value = true; };
watch(() => route.params.id, () => { bannerFailed.value = false; });

const isOpen = computed(() => ['open', 'ongoing'].includes(String(competition.value?.status || '').toLowerCase()));
const hasVoting = computed(() => !!competition.value?.votingOpenAt);
const isCompleted = computed(() => ['completed', 'ended'].includes(String(competition.value?.status || '').toLowerCase()));

const extract = (data) => data?.data ?? data ?? null;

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

watch(() => route.params.id, (id) => fetchDetail(id));
onMounted(() => fetchDetail(route.params.id));
</script>

<template>
  <section class="relative w-full overflow-hidden">
    <PublicPageHeader
      v-if="competition"
      kicker="CHI TIẾT CUỘC THI"
      :title="competition.title"
      :description="competition.shortDescription || (competition.description ? competition.description.slice(0, 220) : 'Thông tin chi tiết về cuộc thi, thể lệ và các mốc thực thi.')"
    />

    <main v-if="competition" class="sess-container py-12 lg:py-16">
      <router-link to="/competitions" class="mb-8 inline-flex items-center gap-1 text-sm font-medium text-[var(--sess-gold-500)] hover:underline">Quay lại danh sách</router-link>

      <div v-if="loading" class="rounded-xl border border-[var(--sess-border)] bg-[var(--sess-surface)] p-12 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Đang tải thông tin cuộc thi...</p>
      </div>

      <div v-else-if="loadError" class="rounded-xl border border-[var(--sess-border)] bg-[var(--sess-surface)] p-12 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Không tìm thấy cuộc thi hoặc thông tin đang được cập nhật.</p>
        <router-link to="/competitions" class="mt-4 inline-block text-sm font-medium text-[var(--sess-gold-500)] hover:underline">Xem danh sách cuộc thi</router-link>
      </div>

      <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        <!-- Nội dung chính -->
        <div class="lg:col-span-8 space-y-10">
          <!-- Ảnh bìa -->
          <div class="relative rounded-xl border border-[var(--sess-border)] overflow-hidden shadow-sm">
            <div class="aspect-video bg-[var(--sess-navy-900)]">
              <img v-if="bannerSrc && !bannerFailed" :src="bannerSrc" :alt="competition.title" class="w-full h-full object-cover" @error="onBannerError" />
              <div v-else class="w-full h-full flex items-center justify-center text-sm text-[var(--sess-ink-muted)]">Ảnh bìa chưa có</div>
            </div>
          </div>

          <!-- Thông tin & hành động -->
          <div class="rounded-xl border border-[var(--sess-border)] bg-[var(--sess-surface)] p-6 sm:p-8 shadow-sm">
            <div class="mb-4 flex items-center gap-2">
              <span :class="statusPill(competition.status)" class="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider border">
                <span class="w-1.5 h-1.5 rounded-full" :class="statusDot(competition.status)"></span>
                {{ statusLabel(competition.status) }}
              </span>
              <span class="ml-auto inline-flex items-center gap-1 rounded-md bg-[var(--sess-surface-muted)] px-2.5 py-1 text-[10px] font-semibold text-[var(--sess-ink-muted)] border border-[var(--sess-border)]">
                {{ levelLabel(competition.level) }}
              </span>
            </div>
            <h2 class="text-2xl font-bold leading-tight text-[var(--sess-navy-900)] mb-4">{{ competition.title }}</h2>

            <div class="mb-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div class="rounded-lg border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] p-3">
                <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Đội tham gia</dt>
                <dd class="text-sm font-bold text-[var(--sess-navy-900)]">{{ competition.teamCount ?? 0 }} đội</dd>
              </div>
              <div class="rounded-lg border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] p-3">
                <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Quỹ giải thưởng</dt>
                <dd class="text-sm font-bold text-[var(--sess-navy-900)]">{{ competition.totalPrizeText || 'Theo thể lệ' }}</dd>
              </div>
              <div class="rounded-lg border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] p-3">
                <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Mở đăng ký</dt>
                <dd class="text-sm font-bold text-[var(--sess-navy-900)]">{{ formatDate(competition.registrationOpenAt) }}</dd>
              </div>
              <div class="rounded-lg border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] p-3">
                <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Công bố kết quả</dt>
                <dd class="text-sm font-bold text-[var(--sess-navy-900)]">{{ formatDate(competition.resultAnnouncedAt) }}</dd>
              </div>
            </div>

            <div class="flex flex-col sm:flex-row gap-3">
              <button v-if="isOpen" type="button" @click="goRegister" class="sess-btn-primary">
                Đăng ký tham gia
              </button>
              <router-link v-if="hasVoting" to="/voting" class="sess-btn-outline">
                Xem bình chọn
              </router-link>
              <router-link v-if="isCompleted" :to="{ path: '/results', query: { competitionId: competition.value.id } }" class="sess-btn-outline">
                Xem kết quả & Vinh danh
              </router-link>
            </div>
          </div>

          <!-- Mô tả & Thể lệ -->
          <div v-if="competition.description || competition.rules" class="rounded-xl border border-[var(--sess-border)] bg-[var(--sess-surface)] p-6 sm:p-8 shadow-sm">
            <div class="mb-6">
              <h3 class="text-lg font-bold text-[var(--sess-navy-900)] mb-2">Mô tả & Thể lệ</h3>
              <p class="text-sm text-[var(--sess-ink-muted)]">Nội dung chính của cuộc thi, quy trình thi đấu và quy định tham gia.</p>
            </div>
            <p v-if="competition.description" class="whitespace-pre-line text-sm leading-relaxed text-[var(--sess-ink-muted)] mb-6">{{ competition.description }}</p>
            <div v-if="competition.rules" class="rounded-lg border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] p-5">
              <p class="whitespace-pre-line text-sm leading-relaxed text-[var(--sess-ink-muted)]">{{ competition.rules }}</p>
            </div>
          </div>

          <!-- Cơ cấu giải thưởng -->
          <div v-if="competition.prizes?.length" class="rounded-xl border border-[var(--sess-border)] bg-[var(--sess-surface)] p-6 sm:p-8 shadow-sm">
            <div class="mb-6">
              <h3 class="text-lg font-bold text-[var(--sess-navy-900)] mb-2">Cơ cấu giải thưởng</h3>
              <p class="text-sm text-[var(--sess-ink-muted)]">Các giải thưởng dành cho các nhóm dự án đạt giải cuộc thi.</p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div v-for="(prize, idx) in competition.prizes" :key="idx" class="rounded-lg border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] p-4">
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
          <div class="rounded-xl border border-[var(--sess-border)] bg-[var(--sess-surface)] p-6 sm:p-8 shadow-sm sticky lg:top-24">
            <h3 class="text-lg font-bold text-[var(--sess-navy-900)] mb-6">Mốc thời gian</h3>
            <dl class="space-y-5">
              <div>
                <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Hồ sơ sơ khảo</dt>
                <dd class="text-sm font-semibold text-[var(--sess-navy-900)]">{{ formatDate(competition.registrationOpenAt) }}</dd>
              </div>
              <div>
                <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Đóng đăng ký</dt>
                <dd class="text-sm font-semibold text-[var(--sess-navy-900)]">{{ formatDate(competition.registrationCloseAt) }}</dd>
              </div>
              <div>
                <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Chung kết</dt>
                <dd class="text-sm font-semibold text-[var(--sess-navy-900)]">{{ formatDate(competition.resultAnnouncedAt) }}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </main>
  </section>
</template>
