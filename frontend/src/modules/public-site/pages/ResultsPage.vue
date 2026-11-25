<template>
  <section class="bg-[var(--sess-bg-page)] min-h-[55vh]">
    <PublicPageHeader
      kicker="KẾT QUẢ & VINH DANH"
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Cuộc thi', to: '/competitions' }, { label: 'Kết quả & Vinh danh' }]"
      title="Công bố danh sách dự án đạt giải"
      description="Tất cả kết quả dưới đây được công bố chính thức từ hệ thống SESS-CTUT: điểm hội đồng đánh giá và số lượt bình chọn thật từ cơ sở dữ liệu cuộc thi."
    />

    <main class="sess-container pt-8 pb-14 md:pt-10 md:pb-16">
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
        <!-- Bộ lọc mùa giải / cuộc thi (nếu có nhiều cuộc thi công khai) -->
        <div v-if="competitions.length > 1" class="mb-10 lg:mb-12 sess-card p-6">
          <div class="flex items-center gap-4 max-w-md">
            <span class="shrink-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)]">Mùa giải</span>
            <div class="flex-1 relative">
              <select
                v-model="selectedCompetitionId"
                @change="onChangeCompetition"
                class="w-full appearance-none bg-[var(--sess-surface)] border border-[var(--sess-border)] rounded-lg px-4 py-2.5 pr-10 text-sm text-[var(--sess-navy-900)] focus:outline-none focus:border-[var(--sess-gold-500)] focus:ring-2 focus:ring-[var(--sess-gold-500)]/20"
              >
                <option v-for="c in competitions" :key="c.id" :value="c.id">
                  {{ c.name }}{{ c.code ? ' (' + c.code + ')' : '' }}
                </option>
              </select>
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
          <!-- Mùa giải & tổng hợp -->
          <header class="mb-2">
            <span class="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] mb-3">TỔNG QUAN CUỘC THI</span>
            <h2 class="sess-section-title max-w-[42ch]">
              {{ selected.name }}
            </h2>
            <div class="mt-4 w-14 h-[3px] bg-[var(--sess-gold-500)]"></div>
          </header>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="sess-card p-5">
              <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)]">Mùa giải</dt>
              <dd class="mt-1.5 text-base font-bold text-[var(--sess-navy-900)]">{{ selected.name }}</dd>
            </div>
            <div class="sess-card p-5">
              <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)]">Tổng dự án tham gia</dt>
              <dd class="mt-1.5 text-base font-bold text-[var(--sess-navy-900)]">{{ summary.totalProjects }} dự án</dd>
            </div>
            <div class="sess-card p-5">
              <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)]">Tổng lượt bình chọn thật</dt>
              <dd class="mt-1.5 text-base font-bold text-[var(--sess-gold-500)]">{{ summary.totalVotes }} lượt</dd>
            </div>
          </div>

          <!-- 01 / Dự án chiến thắng & đạt giải -->
          <section aria-labelledby="winners-title">
            <header class="mb-8 lg:mb-10">
              <span class="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] mb-3">01 / DỰ ÁN CHIẾN THẮNG & ĐẠT GIẢI</span>
              <h2 id="winners-title" class="sess-section-title max-w-[42ch]">
                Danh sách dự án được vinh danh
              </h2>
              <div class="mt-4 w-14 h-[3px] bg-[var(--sess-gold-500)]"></div>
            </header>

            <!-- Giải nhất: thẻ với vạch phân cấp navy-vàng -->
            <div v-if="featuredWinner" class="mb-8 lg:mb-10 sess-card overflow-hidden border-t-[3px] border-[var(--sess-navy-900)]">
              <div class="bg-[var(--sess-navy-900)] p-6 sm:p-8 text-white">
                <div class="flex items-start gap-4 sm:gap-6 mb-5">
                  <span class="shrink-0 block w-14 h-14 rounded-2xl bg-[var(--sess-gold-500)] flex items-center justify-center text-4xl font-extrabold text-white leading-none">01</span>
                  <div class="flex-1 min-w-0">
                    <p class="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-300 mb-1">{{ awardLabel(featuredWinner) }}</p>
                    <h3 class="text-2xl sm:text-3xl font-bold leading-tight mb-1">{{ featuredWinner.projectName }}</h3>
                    <p class="text-sm text-slate-200/90 leading-relaxed">
                      {{ featuredWinner.projectCode ? 'Mã dự án: ' + featuredWinner.projectCode : '' }} ·
                      {{ featuredWinner.category || 'Lĩnh vực đang cập nhật' }}
                    </p>
                  </div>
                </div>
                <dl class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div class="sess-well p-3">
                    <dt class="text-[10px] uppercase tracking-wider text-slate-300/60 mb-1">Nhóm thực hiện</dt>
                    <dd class="text-sm font-medium text-white">{{ featuredWinner.teamName || 'Đang cập nhật' }}</dd>
                  </div>
                  <div v-if="featuredWinner.finalScore > 0" class="sess-well p-3">
                    <dt class="text-[10px] uppercase tracking-wider text-slate-300/60 mb-1">Điểm hội đồng</dt>
                    <dd class="text-sm font-medium text-white">{{ featuredWinner.finalScore }}</dd>
                  </div>
                  <div class="sess-well p-3">
                    <dt class="text-[10px] uppercase tracking-wider text-slate-300/60 mb-1">Lượt bình chọn thật</dt>
                    <dd class="text-sm font-medium text-white">{{ featuredWinner.voteCount }} lượt</dd>
                  </div>
                </dl>
              </div>
            </div>

            <!-- Các giải còn lại: 02, 03 … -->
            <div v-if="otherWinners.length" class="sess-card overflow-hidden divide-y divide-[var(--sess-border)]">
              <div
                v-for="(w, idx) in otherWinners"
                :key="w.projectId"
                class="grid grid-cols-1 sm:grid-cols-4 gap-4 sm:gap-6 items-center px-6 py-5"
                :class="[
                  'border-t-[3px]',
                  idx === 0 ? 'border-t-[var(--sess-gold-500)]' : 'border-t-slate-400',
                  idx % 2 === 1 ? 'bg-[var(--sess-surface-muted)]' : ''
                ]"
              >
                <span class="text-3xl font-extrabold text-[var(--sess-navy-900)] leading-none shrink-0">{{ pad(idx + 2) }}</span>
                <div class="min-w-0">
                  <p class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] mb-1">{{ awardLabel(w) }}</p>
                  <p class="font-semibold text-[var(--sess-navy-900)] leading-tight">{{ w.projectName }}</p>
                  <p class="text-[12px] text-[var(--sess-ink-muted)]">{{ w.category || '—' }} · {{ w.teamName || '—' }}</p>
                </div>
                <div class="text-right">
                  <p class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)] mb-1">Lượt bình chọn</p>
                  <p class="font-bold text-[var(--sess-navy-900)]">{{ w.voteCount }} lượt</p>
                </div>
                <div class="sess-well sm:col-span-4 sm:grid sm:grid-cols-3 sm:gap-3 sm:px-4 sm:py-3.5 mt-2 sm:mt-0">
                  <div>
                    <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Điểm hội đồng</dt>
                    <dd class="text-sm font-semibold text-[var(--sess-navy-900)]">{{ w.finalScore || '—' }}</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Lượt bình chọn</dt>
                    <dd class="text-sm font-semibold text-[var(--sess-navy-900)]">{{ w.voteCount }} lượt</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Nhóm</dt>
                    <dd class="text-sm font-semibold text-[var(--sess-navy-900)]">{{ w.teamName || '—' }}</dd>
                  </div>
                </div>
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
                  <tr class="bg-[var(--sess-navy-900)] text-white">
                    <th class="px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-left w-[12%]">Hạng</th>
                    <th class="px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-left w-[34%]">Tên dự án</th>
                    <th class="px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-left w-[24%]">Lĩnh vực</th>
                    <th class="px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-right w-[16%]">Tổng lượt bình chọn</th>
                    <th class="px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-center w-[14%]">Tỷ lệ dẫn đầu</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[var(--sess-border)]">
                  <tr
                    v-for="(p, idx) in leaderboard"
                    :key="p.projectId"
                    :class="idx % 2 === 1 ? 'bg-[var(--sess-surface-muted)]' : ''"
                    class="text-sm text-[var(--sess-ink-muted)]"
                  >
                    <td class="px-5 py-3.5 font-mono font-bold text-[var(--sess-navy-900)]">{{ pad(idx + 1) }}</td>
                    <td class="px-5 py-3.5 font-medium text-[var(--sess-navy-900)]">{{ p.projectName }}</td>
                    <td class="px-5 py-3.5 text-[var(--sess-ink-muted)]">{{ p.category || '—' }}</td>
                    <td class="px-5 py-3.5 font-semibold text-[var(--sess-navy-900)]">{{ p.voteCount }} lượt</td>
                    <td class="px-5 py-3.5">
                      <div class="w-full bg-[var(--sess-border)] rounded-full h-1.5">
                        <div class="bg-[var(--sess-gold-500)] h-1.5 rounded-full" :style="{ width: p.percent + '%' }"></div>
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
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';
import httpClient from '@/services/http/httpClient';

const pad = (n) => String(n).padStart(2, '0');

const rankOrder = (r) => {
  const s = String(r || '').toLowerCase();
  const m = s.match(/\d+/);
  if (m) return parseInt(m[0], 10);
  if (s.includes('nhất') || s.includes('first')) return 1;
  if (s.includes('nhì') || s.includes('second')) return 2;
  if (s.includes('ba') || s.includes('third')) return 3;
  return 999;
};

const awardLabel = (w) => (w.award || w.rank || 'Giải thưởng').toUpperCase();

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