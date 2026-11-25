<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Trophy, Users, Calendar, Gift, Layers, CheckCircle2, PenLine, Vote } from 'lucide-vue-next';
import { competitionsService } from '@/modules/competitions/services/competitionsService';
import { useAuthStore } from '@/stores/authStore';
import { resolveMediaUrl } from '@/utils/media';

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

const statusClass = (s) => {
  const k = String(s || '').toLowerCase();
  if (k === 'open' || k === 'ongoing' || k === 'judging') return 'bg-emerald-50 text-emerald-700 ring-emerald-200/70';
  if (k === 'upcoming') return 'bg-indigo-50 text-indigo-700 ring-indigo-200/70';
  return 'bg-slate-100 text-slate-600 ring-slate-200/70';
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
  <section class="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
    <router-link to="/competitions" class="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#1E56D9] hover:text-[#1d4ed8]">
      <ArrowLeft class="h-4 w-4" /> Quay lại danh sách
    </router-link>

    <div v-if="loading" class="rounded-2xl border border-[#E4ECF7] bg-white p-10 text-center shadow-sm">
      <p class="text-sm text-[#4B5B7A]">Đang tải thông tin cuộc thi...</p>
    </div>

    <div v-else-if="loadError || !competition" class="rounded-2xl border border-[#E4ECF7] bg-white p-10 text-center shadow-sm">
      <p class="text-sm text-[#4B5B7A]">Không tìm thấy cuộc thi hoặc thông tin đang được cập nhật.</p>
      <router-link to="/competitions" class="mt-4 inline-block text-sm font-medium text-[#1E56D9] hover:underline">Xem danh sách cuộc thi</router-link>
    </div>

    <div v-else class="space-y-6">
      <!-- Banner -->
      <div class="overflow-hidden rounded-2xl border border-[#E4ECF7] bg-[#F8FBFF] shadow-sm">
        <div v-if="bannerSrc && !bannerFailed" class="h-56 w-full sm:h-72 lg:h-80">
          <img :src="bannerSrc" :alt="competition.title" class="h-full w-full object-cover" @error="onBannerError" />
        </div>
        <div v-else class="flex h-40 w-full items-center justify-center bg-gradient-to-br from-[#0B1F4B] via-[#1034A6] to-[#1E56D9] sm:h-56">
          <Trophy class="h-16 w-16 text-white/70" />
        </div>
      </div>

      <!-- Header -->
      <div class="rounded-2xl border border-[#E4ECF7] bg-white p-6 shadow-sm sm:p-8">
        <div class="mb-3 flex flex-wrap items-center gap-2">
          <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset" :class="statusClass(competition.status)">
            {{ statusLabel(competition.status) }}
          </span>
          <span class="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1E56D9] ring-1 ring-inset ring-blue-200/70">
            <Layers class="h-3.5 w-3.5" /> {{ levelLabel(competition.level) }}
          </span>
        </div>
        <h1 class="text-2xl font-bold leading-tight text-[#0B1F4B] sm:text-3xl">{{ competition.title }}</h1>
        <div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div class="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
            <div class="text-[10px] uppercase tracking-wider text-slate-400">Đội tham gia</div>
            <div class="text-sm font-bold text-[#0B1F4B]">{{ competition.teamCount ?? 0 }}</div>
          </div>
          <div class="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
            <div class="text-[10px] uppercase tracking-wider text-slate-400">Quỹ giải thưởng</div>
            <div class="text-sm font-bold text-[#0B1F4B]">{{ competition.totalPrizeText || '—' }}</div>
          </div>
          <div class="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
            <div class="text-[10px] uppercase tracking-wider text-slate-400">Mở đăng ký</div>
            <div class="text-sm font-bold text-[#0B1F4B]">{{ formatDate(competition.registrationOpenAt) }}</div>
          </div>
          <div class="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
            <div class="text-[10px] uppercase tracking-wider text-slate-400">Công bố kết quả</div>
            <div class="text-sm font-bold text-[#0B1F4B]">{{ formatDate(competition.resultAnnouncedAt) }}</div>
          </div>
        </div>
        <div class="mt-5 flex flex-col gap-3 sm:flex-row">
          <button v-if="isOpen" type="button" @click="goRegister" class="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1F4B] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E56D9] active:scale-95">
            <PenLine class="h-4 w-4" /> Đăng ký tham gia
          </button>
          <router-link v-if="hasVoting" to="/voting" class="inline-flex items-center justify-center gap-2 rounded-xl border border-[#0B1F4B] bg-white px-5 py-2.5 text-sm font-semibold text-[#0B1F4B] transition hover:bg-[#0B1F4B] hover:text-white active:scale-95">
            <Vote class="h-4 w-4" /> Xem bình chọn
          </router-link>
        </div>
      </div>

      <!-- Mốc thời gian -->
      <div class="rounded-2xl border border-[#E4ECF7] bg-white p-6 shadow-sm sm:p-8">
        <h2 class="mb-4 flex items-center gap-2 text-lg font-bold text-[#0B1F4B]"><Calendar class="h-5 w-5 text-[#1E56D9]" /> Mốc thời gian</h2>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div class="rounded-xl border border-[#E4ECF7] bg-[#F8FBFF] p-4">
            <div class="text-[10px] uppercase tracking-wider text-slate-400">Hồ sơ sơ khảo</div>
            <div class="mt-1 text-sm font-semibold text-[#0B1F4B]">{{ formatDate(competition.registrationOpenAt) }}</div>
          </div>
          <div class="rounded-xl border border-[#E4ECF7] bg-[#F8FBFF] p-4">
            <div class="text-[10px] uppercase tracking-wider text-slate-400">Đóng đăng ký</div>
            <div class="mt-1 text-sm font-semibold text-[#0B1F4B]">{{ formatDate(competition.registrationCloseAt) }}</div>
          </div>
          <div class="rounded-xl border border-[#E4ECF7] bg-[#F8FBFF] p-4">
            <div class="text-[10px] uppercase tracking-wider text-slate-400">Chung kết</div>
            <div class="mt-1 text-sm font-semibold text-[#0B1F4B]">{{ formatDate(competition.resultAnnouncedAt) }}</div>
          </div>
        </div>
      </div>

      <!-- Mô tả & Thể lệ -->
      <div v-if="competition.description || competition.rules" class="rounded-2xl border border-[#E4ECF7] bg-white p-6 shadow-sm sm:p-8">
        <h2 class="mb-4 flex items-center gap-2 text-lg font-bold text-[#0B1F4B]"><CheckCircle2 class="h-5 w-5 text-[#1E56D9]" /> Mô tả &amp; Thể lệ</h2>
        <p v-if="competition.description" class="whitespace-pre-line text-sm leading-relaxed text-[#4B5B7A]">{{ competition.description }}</p>
        <div v-if="competition.rules" class="mt-4 rounded-xl border border-[#E4ECF7] bg-[#F8FBFF] p-5">
          <p class="whitespace-pre-line text-sm leading-relaxed text-[#4B5B7A]">{{ competition.rules }}</p>
        </div>
      </div>

      <!-- Danh mục -->
      <div v-if="competition.categories?.length" class="rounded-2xl border border-[#E4ECF7] bg-white p-6 shadow-sm sm:p-8">
        <h2 class="mb-4 flex items-center gap-2 text-lg font-bold text-[#0B1F4B]"><Layers class="h-5 w-5 text-[#1E56D9]" /> Danh mục dự thi</h2>
        <div class="flex flex-wrap gap-2">
          <span v-for="cat in competition.categories" :key="cat" class="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-medium text-[#1E56D9]">{{ cat }}</span>
        </div>
      </div>

      <!-- Cơ cấu giải thưởng -->
      <div v-if="competition.prizes?.length" class="rounded-2xl border border-[#E4ECF7] bg-white p-6 shadow-sm sm:p-8">
        <h2 class="mb-4 flex items-center gap-2 text-lg font-bold text-[#0B1F4B]"><Gift class="h-5 w-5 text-[#1E56D9]" /> Cơ cấu giải thưởng</h2>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div v-for="(prize, idx) in competition.prizes" :key="idx" class="rounded-xl border border-[#E4ECF7] bg-[#F8FBFF] p-4">
            <div class="flex items-center gap-2 text-sm font-bold text-[#0B1F4B]">
              <Trophy class="h-4 w-4 text-amber-500" /> {{ prize.name || prize.rank || `Giải ${idx + 1}` }}
            </div>
            <div v-if="prize.cashAmount" class="mt-1 text-sm font-semibold text-[#1E56D9]">{{ Number(prize.cashAmount).toLocaleString('vi-VN') }} VNĐ</div>
            <p v-if="prize.description" class="mt-1 text-xs text-[#4B5B7A]">{{ prize.description }}</p>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-2 rounded-2xl border border-[#E4ECF7] bg-white p-4 text-sm text-[#4B5B7A] shadow-sm">
        <Users class="h-4 w-4 text-[#1E56D9]" />
        Hiện có <span class="font-semibold text-[#0B1F4B]">{{ competition.teamCount ?? 0 }}</span> đội đã đăng ký tham gia.
      </div>
    </div>
  </section>
</template>