<template>
  <section class="bg-[var(--sess-bg-page)] min-h-screen">
    <PublicPageHeader
      kicker="KẾT QUẢ & VINH DANH"
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Cuộc thi', to: '/competitions' }, { label: 'Kết quả & Vinh danh' }]"
      title="Công bố danh sách dự án đạt giải"
      description="Tất cả kết quả dưới đây được công bố chính thức từ hệ thống SESS-CTUT: điểm hội đồng đánh giá và số lượt bình chọn thật từ cơ sở dữ liệu cuộc thi."
    />

    <main class="public-container pt-8 pb-14 md:pt-10 md:pb-16">
      <!-- Loading -->
      <div v-if="loading" class="sess-card py-14 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Đang tải công bố kết quả từ hệ thống...</p>
      </div>

      <!-- Lỗi tải -->
      <div v-else-if="loadError" class="sess-card py-14 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Không tải được dữ liệu kết quả. Vui lòng tải lại trang hoặc liên hệ Ban Tổ Chức.</p>
      </div>

      <!-- Nội dung chính -->
      <div v-else-if="!loading && !loadError">
        <!-- Mùa giải + tổng hợp thống nhất (không lặp tên mùa giải) -->
        <div class="sess-card p-5 md:p-6 mb-10 lg:mb-12">
          <div v-if="competitions.length > 1" class="mb-5">
            <span class="shrink-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] block mb-3">
              Mùa giải
            </span>
            <select
              v-model="selectedCompetitionId"
              @change="onChangeCompetition"
              class="w-full sm:w-[440px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-[var(--sess-navy-900)] focus:ring-2 focus:ring-slate-900/10 outline-none"
            >
              <option v-for="c in competitions" :key="c.id" :value="c.id">
                {{ c.name }}{{ c.code ? ' (' + c.code + ')' : '' }}
              </option>
            </select>
          </div>
          <div class="border-t border-slate-100 pt-5 mt-5">
            <div class="sess-well grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80">
              <div>
                <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)]">Tổng dự án tham gia</dt>
                <dd class="mt-1.5 text-base font-bold text-[var(--sess-navy-900)]">{{ summary.totalProjects }} dự án</dd>
              </div>
              <div>
                <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)]">Dự án được vinh danh</dt>
                <dd class="mt-1.5 text-base font-bold text-[var(--sess-navy-900)]">{{ winners.length }} dự án</dd>
              </div>
              <div>
                <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)]">Tổng lượt bình chọn cộng đồng</dt>
                <dd class="mt-1.5 text-base font-bold text-[var(--sess-gold-500)]">{{ summary.totalVotes }} lượt</dd>
              </div>
            </div>
          </div>
        </div>

        <!-- Trường hợp 2: cuộc thi chưa công bố kết quả -->
        <div v-if="selected && !isResultsPublished" class="mb-10 lg:mb-12 sess-card p-6 sm:p-8 text-center">
          <h2 class="text-lg sm:text-xl font-bold text-[var(--sess-navy-900)] mb-2">Kết quả cuộc thi này chưa được công bố</h2>
          <p class="text-sm text-[var(--sess-ink-muted)] max-w-[420px] mx-auto mb-6">
            Cuộc thi <strong>{{ selected.name }}</strong> chưa có Ban Tổ Chức duyệt và công bố danh sách đạt giải chính thức.
          </p>
          <div v-if="announcedDate" class="mb-6">
            <span class="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)]">Dự kiến công bố</span>
            <p class="mt-1 text-base font-semibold text-[var(--sess-navy-900)]">{{ announcedDate }}</p>
          </div>
          <div class="flex flex-col sm:flex-row justify-center gap-3">
            <router-link to="/voting" class="sess-btn-primary">Tham gia bình chọn</router-link>
            <router-link to="/competitions" class="sess-btn-secondary">Xem cuộc thi</router-link>
          </div>
        </div>

        <!-- Không có cuộc thi công khai nào -->
        <div v-else-if="!selected" class="mb-10 lg:mb-12 sess-card p-6 sm:p-8 text-center">
          <h2 class="text-lg sm:text-xl font-bold text-[var(--sess-navy-900)] mb-2">Chưa có kết quả cuộc thi được công bố</h2>
          <p class="text-sm text-[var(--sess-ink-muted)] max-w-[420px] mx-auto mb-6">
            Danh sách dự án đạt giải và kết quả bình chọn sẽ được cập nhật chính thức ngay khi Ban Tổ chức hoàn tất tổng kết mùa giải.
          </p>
          <div class="flex flex-col sm:flex-row justify-center gap-3">
            <router-link to="/competitions" class="sess-btn-primary">Xem danh sách cuộc thi</router-link>
            <router-link to="/competitions" class="sess-btn-secondary">Tìm hiểu thể lệ</router-link>
          </div>
        </div>

        <!-- Trường hợp 1: đã công bố kết quả -->
        <div v-else class="space-y-10 lg:space-y-12">
          <!-- 01 / Dự án chiến thắng & đạt giải -->
          <section aria-labelledby="winners-title">
            <header class="mb-8 lg:mb-10">
              <span class="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] mb-3">01 / DỰ ÁN CHIẾN THẮNG & ĐẠT GIẢI</span>
              <h2 id="winners-title" class="sess-section-title max-w-[42ch]">
                Danh sách dự án được vinh danh
              </h2>
              <div class="mt-4 w-14 h-[3px] bg-[var(--sess-gold-500)]"></div>
            </header>

            <!-- Giải Nhất: thẻ flagship sáng sang trọng, không nền đen -->
            <div v-if="featuredWinner" class="mb-8 lg:mb-10">
              <div :id="`winner-${featuredWinner.projectId || featuredWinner._id || featuredWinner.id}`" class="rounded-2xl bg-gradient-to-br from-white via-[#FFFDF7] to-[#F7F1E3] border border-[#E5D3A8] border-t-[4px] border-t-[#C69B3C] shadow-[0_14px_34px_-16px_rgba(15,23,42,0.14)] p-6 md:p-8">
                <div class="flex items-start gap-4 sm:gap-6 mb-5">
                  <span class="bg-[#0F2342] text-white text-[11px] font-bold tracking-[0.12em] px-3 py-1 rounded-full">GIẢI NHẤT · HẠNG 01</span>
                  <div class="flex-1 min-w-0">
                    <h3 class="text-2xl md:text-[26px] font-bold text-[#0F2342] leading-tight mb-1">{{ featuredWinner.title }}</h3>
                    <p class="text-sm text-slate-700">
                      {{ featuredWinner.projectCode }} · {{ categoryVi(featuredWinner.category) }}
                    </p>
                  </div>
                </div>
                <dl class="sess-well bg-white/85 border border-[#E9DEC2] rounded-xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 p-4 md:p-5">
                  <div>
                    <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Nhóm thực hiện</dt>
                    <dd class="text-sm font-bold text-[#0F2342]">{{ featuredWinner.teamName || featuredWinner.leaderName || 'Đang cập nhật' }}</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Điểm hội đồng</dt>
                    <dd class="text-sm font-bold text-[#0F2342]">{{ featuredWinner.finalScore != null ? featuredWinner.finalScore : '—' }} / 10</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Lượt bình chọn</dt>
                    <dd class="text-sm font-bold text-[#0F2342]">{{ featuredWinner.voteCount }} lượt</dd>
                  </div>
                </dl>
              </div>
            </div>

            <!-- Giải Nhì & Giải Ba: lưới 2 cột -->
            <div v-if="otherWinners.length" class="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">
<div
                v-for="(w, idx) in otherWinners"
                :key="w.id"
                :id="`winner-${w.projectId || w._id || w.id}`"
                class="sess-card sess-card-hover p-6"

                :class="
                  idx === 0 ? 'border-t-[3px] border-t-slate-400' : 'border-t-[3px] border-t-amber-700/60'
                "
              >
                <p class="text-[11px] font-semibold uppercase tracking-[0.14em] mb-1">
                  {{ idx === 0 ? 'GIẢI NHÌ · HẠNG 02' : 'GIẢI BA · HẠNG 03' }}
                </p>
                <h3 class="text-base sm:text-lg font-bold text-[#0F2342] leading-tight mb-1">{{ w.title }}</h3>
                <p class="text-sm text-[var(--sess-ink-muted)] mb-1">
                  {{ categoryVi(w.category) }} · {{ w.teamName || w.leaderName || 'Đang cập nhật' }}
                </p>
                <dl class="sess-well mt-5 grid grid-cols-2 gap-3 px-4 py-3">
                  <div>
                    <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Điểm hội đồng</dt>
                    <dd class="text-sm font-semibold text-[var(--sess-navy-900)]">{{ w.finalScore != null ? w.finalScore : '—' }} / 10</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Lượt bình chọn</dt>
                    <dd class="text-sm font-semibold text-[var(--sess-navy-900)]">{{ w.voteCount }} lượt</dd>
                  </div>
                </dl>
              </div>
            </div>
          </section>

          <!-- 02 / Bảng xếp hạng bình chọn cộng đồng -->
          <section aria-labelledby="leaderboard-title">
            <header class="mb-8 lg:mb-10">
              <span class="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] mb-3">02 / BẢNG XẾP HẠNG BÌNH CHỌN CỘNG ĐỒNG</span>
              <h2 id="leaderboard-title" class="sess-section-title max-w-[42ch]">
                Tổng lượt bình chọn thực tế của cộng đồng
              </h2>
              <div class="mt-4 w-14 h-[3px] bg-[var(--sess-gold-500)]"></div>
            </header>

            <div class="sess-card overflow-hidden">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-[#F1F5F9] border-b border-slate-200">
                    <th class="px-5 py-3.5 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-600 text-left w-[12%]">Hạng</th>
                    <th class="px-5 py-3.5 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-600 text-left w-[34%]">Tên dự án</th>
                    <th class="px-5 py-3.5 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-600 text-left w-[24%]">Lĩnh vực</th>
                    <th class="px-5 py-3.5 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-600 text-right w-[16%]">Tổng lượt bình chọn</th>
                    <th class="px-5 py-3.5 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-600 text-center w-[14%]">Tỷ lệ dẫn đầu</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[var(--sess-border)]">
                  <tr
                    v-for="(p, idx) in leaderboard"
                    :key="p.projectId"
                    :class="idx % 2 === 1 ? 'bg-[#F8FAFC]' : ''"
                    class="text-sm text-[var(--sess-ink-muted)]"
                  >
                    <td class="px-5 py-3.5 font-mono font-bold text-[var(--sess-navy-900)]">{{ pad(idx + 1) }}</td>
                    <td class="px-5 py-3.5 font-medium text-[var(--sess-navy-900)]">{{ p.projectName }}</td>
                    <td class="px-5 py-3.5 text-[var(--sess-ink-muted)]">{{ p.category || 'Lĩnh vực đang cập nhật' }}</td>
                    <td class="px-5 py-3.5 font-semibold text-[var(--sess-navy-900)]">{{ p.voteCount }} lượt</td>
                    <td class="px-5 py-3.5">
                      <div class="w-full bg-[var(--sess-border)] rounded-full h-1.5">
                        <div
                          class="h-1.5 rounded-full"
                          :style="{ width: p.percent + '%', background: 'linear-gradient(90deg, var(--sess-navy-900), var(--sess-gold-500))' }"
                        ></div>
                      </div>
                      <p class="mt-1 text-[11px] text-[var(--sess-ink-muted)] text-right">{{ p.percent }}%</p>
                    </td>
                  </tr>
                  <tr v-if="leaderboard.length === 0">
                    <td colspan="5" class="px-5 py-10 text-center text-[var(--sess-ink-muted)]">Chưa có lượt bình chọn nào được ghi nhận.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </main>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';
import httpClient from '@/services/http/httpClient';

const pad = (n) => String(n).padStart(2, '0');

const CATEGORY_VI = {
  AGRI: 'Nông nghiệp công nghệ cao',
  TECH: 'Công nghệ thông tin',
  IT_AI: 'Công nghệ thông tin',
  ECOM: 'Thương mại điện tử',
  EDU: 'Giáo dục',
  ENV_TOUR: 'Môi trường & Du lịch',
};

const categoryVi = (code) => CATEGORY_VI[String(code || '').trim().toUpperCase()] || String(code || '').trim() || 'Lĩnh vực đang cập nhật';

const rankOrder = (r) => {
  const s = String(r || '').toLowerCase();
  const m = s.match(/\d+/);
  if (m) return parseInt(m[0], 10);
  if (s.includes('nhất') || s.includes('first')) return 1;
  if (s.includes('nhì') || s.includes('second')) return 2;
  if (s.includes('ba') || s.includes('third')) return 3;
  return 999;
};

const awardLabel = (w) => (w.awardName || w.rank || 'Giải thưởng').toUpperCase();

const route = useRoute();
const router = useRouter();

const loading = ref(true);
const loadError = ref(false);
const competitions = ref([]);
const selectedCompetitionId = ref(route.query.competitionId || null);

const selected = ref(null);
const isResultsPublished = ref(false);
const winners = ref([]);
const leaderboard = ref([]);
const summary = ref({ totalProjects: 0, totalVotes: 0 });

const fetchResults = async (competitionId) => {
  loading.value = true;
  loadError.value = false;
  try {
    const res = await httpClient.get('/public/results', { params: competitionId ? { competitionId } : {} });
    const data = res.data?.data || res.data || {};
    competitions.value = data.competitions || [];
    selected.value = data.selected || null;
    isResultsPublished.value = !!data.isResultsPublished;
    summary.value = data.summary || { totalProjects: 0, totalVotes: 0 };

    // Đồng bộ giá trị select với _id của mùa giải đang tải
    selectedCompetitionId.value = data.selected?.id || null;

    const sorted = [...(data.winners || [])].sort((a, b) => rankOrder(a.rank) - rankOrder(b.rank) || b.voteCount - a.voteCount);
    winners.value = sorted;

    const maxVote = Math.max(0, ...(data.votingLeaderboard || []).map((p) => p.voteCount));
    leaderboard.value = (data.votingLeaderboard || []).map((p) => ({
      ...p,
      percent: maxVote > 0 ? Math.round((p.voteCount / maxVote) * 100) : 0,
    }));
  } catch (e) {
    loadError.value = true;
  } finally {
    loading.value = false;
    const pid = route.query.projectId;
    if (pid) {
      nextTick(() => {
        const el = document.getElementById(`winner-${pid}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.classList.add('ring-2', 'ring-[#C69B3C]');
          setTimeout(() => el.classList.remove('ring-2', 'ring-[#C69B3C]'), 2500);
        }
      });
    }
  }
};

const announcedDate = computed(() => {
  if (!selected.value?.resultAnnouncedAt) return '';
  const d = new Date(selected.value.resultAnnouncedAt);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('vi-VN');
});

const featuredWinner = computed(() => winners.value[0]);
const otherWinners = computed(() => winners.value.slice(1));

const onChangeCompetition = () => {
  router.replace({ query: { ...route.query, competitionId: selectedCompetitionId.value } });
  fetchResults(selectedCompetitionId.value);
};

onMounted(() => fetchResults(selectedCompetitionId.value));

watch(() => route.query.competitionId, (id) => {
  selectedCompetitionId.value = id || null;
  fetchResults(id || null);
});
</script>
