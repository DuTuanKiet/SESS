<script setup>
/**
 * Trang chọn cuộc bình chọn (/voting) hỗ trợ nhiều cuộc thi diễn ra đồng thời.
 * Người dùng chọn cuộc bình chọn tại đây trước khi vào giao diện bình chọn chi tiết.
 */
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { votingService } from '@/modules/voting/services/votingService';
import { Search, X } from 'lucide-vue-next';
import { CAMPAIGN_STATUS } from '@/modules/voting/constants/votingConstants';

const router = useRouter();

const campaigns = ref([]);
const campaignsLoading = ref(false);
const campaignsError = ref(null);
const searchQuery = ref('');
const selectedStatus = ref('ALL');

const statusOptions = [
  { value: 'ALL', label: 'Tất cả' },
  { value: CAMPAIGN_STATUS.ACTIVE, label: 'Đang mở' },
  { value: CAMPAIGN_STATUS.DRAFT, label: 'Bản nháp' },
  { value: CAMPAIGN_STATUS.PAUSED, label: 'Tạm dừng' },
  { value: CAMPAIGN_STATUS.CLOSED, label: 'Đã kết thúc' },
];

const statusBadgeMap = {
  [CAMPAIGN_STATUS.ACTIVE]: {
    label: 'Đang mở bình chọn',
    classes: 'bg-[var(--sess-navy-900)]/5 text-[var(--sess-navy-900)] border-[var(--sess-navy-900)]/20',
  },
  [CAMPAIGN_STATUS.DRAFT]: {
    label: 'Bản nháp',
    classes: 'bg-[var(--sess-surface-muted)] text-[var(--sess-ink-muted)] border-[var(--sess-border)]',
  },
  [CAMPAIGN_STATUS.PAUSED]: {
    label: 'Tạm dừng',
    classes: 'bg-[var(--sess-surface-muted)] text-[var(--sess-ink-muted)] border-[var(--sess-border)]',
  },
  [CAMPAIGN_STATUS.CLOSED]: {
    label: 'Đã kết thúc',
    classes: 'bg-[var(--sess-surface-muted)] text-[var(--sess-ink-muted)] border-[var(--sess-border)]',
  },
};

const hasActiveFilters = computed(() => {
  return Boolean(searchQuery.value.trim()) || selectedStatus.value !== 'ALL';
});

const filteredCampaigns = computed(() => {
  const normalizedQuery = searchQuery.value.trim().toLowerCase();
  return campaigns.value.filter((campaign) => {
    const matchStatus =
      selectedStatus.value === 'ALL' || campaign.status === selectedStatus.value;
    const matchSearch =
      !normalizedQuery ||
      campaign.name.toLowerCase().includes(normalizedQuery) ||
      campaign.description.toLowerCase().includes(normalizedQuery) ||
      campaign.id.toLowerCase().includes(normalizedQuery);
    return matchStatus && matchSearch;
  });
});

async function loadCampaigns() {
  campaignsLoading.value = true;
  campaignsError.value = null;
  try {
    const res = await votingService.getPublicCampaigns({ page: 1, limit: 100 });
    campaigns.value = res?.data?.items ?? res?.data ?? [];
  } catch (error) {
    campaignsError.value = error.response?.data?.message || 'Không tải được danh sách cuộc bình chọn.';
    campaigns.value = [];
  } finally {
    campaignsLoading.value = false;
  }
}

onMounted(() => {
  loadCampaigns();
});

function getStatusBadge(status) {
  return (
    statusBadgeMap[status] || {
      label: 'Đang cập nhật',
      classes: 'bg-slate-100 text-slate-600 border-slate-200',
    }
  );
}

function formatDate(dateString) {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return '';
  const pad2 = (n) => String(n).padStart(2, '0');
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function getCampaignTotalVotes(campaign) {
  if (typeof campaign?.totalVotes === 'number') return campaign.totalVotes;
  if (!campaign?.projects?.length) return 0;
  return campaign.projects.reduce((sum, project) => sum + (project.voteCount || 0), 0);
}

function handleSelectCampaign(campaignId) {
  if (!campaignId) return;
  router.push({
    name: 'voting-detail',
    params: { campaignId },
  });
}

function handleResetFilters() {
  searchQuery.value = '';
  selectedStatus.value = 'ALL';
}
</script>

<template>
  <div class="min-h-[calc(100vh-4rem)] bg-[var(--sess-surface-muted)] text-[var(--sess-ink)] flex flex-col">
    <!-- Hero Banner giới thiệu Cổng Bình chọn (đồng bộ chiều cao với trang chi tiết để tránh giật layout) -->
    <section
      class="relative overflow-hidden border-b border-[var(--sess-navy-900)]/20 bg-gradient-to-br from-[var(--sess-navy-950)] via-[var(--sess-navy-900)] to-[var(--sess-navy-800)] min-h-[172px] sm:min-h-[184px] flex items-center py-7 sm:py-8 text-white"
    >
      <div class="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 hero-enter">
        <div class="mb-2.5 flex items-center min-h-[20px]">
          <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300/80">
            Cổng bình chọn trực tuyến - SESS
          </span>
        </div>

        <div class="w-full">
          <h1 class="text-xl sm:text-2xl lg:text-[28px] font-extrabold text-white tracking-tight leading-snug text-balance">
            Trao lá phiếu – Tiếp sức Ý tưởng SESS - CTUT
          </h1>
          <p class="mt-2 text-xs sm:text-sm text-slate-200/70 leading-relaxed max-w-4xl">
            Chọn cuộc thi đang mở bên dưới để khám phá các đề tài, sản phẩm khởi
            nghiệp sáng tạo và bình chọn cho đội thi bạn yêu thích.
          </p>
        </div>
      </div>
    </section>

    <!-- Thanh tìm kiếm & lọc trạng thái cuộc bình chọn -->
    <section class="border-b border-[var(--sess-border)] bg-[var(--sess-surface)] py-4">
      <div
        class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
      >
        <div class="relative flex-1 max-w-xl">
          <div
            class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[var(--sess-ink-muted)]"
          >
            <Search class="w-4 h-4" />
          </div>
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Tìm cuộc bình chọn theo tên hoặc mã cuộc thi..."
            class="w-full rounded-2xl border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] pl-11 pr-10 py-2.5 text-sm text-[var(--sess-ink)] placeholder:text-[var(--sess-ink-muted)] focus:border-[var(--sess-gold-500)] focus:bg-[var(--sess-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--sess-gold-500)]/20 transition shadow-2xs"
          />
          <button
            v-if="searchQuery.trim().length > 0"
            type="button"
            class="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[var(--sess-ink-muted)] hover:text-[var(--sess-ink)] cursor-pointer"
            title="Xóa tìm kiếm"
            aria-label="Xóa từ khóa tìm kiếm"
            @click="searchQuery = ''"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <button
            v-for="option in statusOptions"
            :key="option.value"
            type="button"
            class="rounded-full px-3.5 py-1.5 text-xs font-semibold border transition cursor-pointer"
            :class="
              selectedStatus === option.value
                ? 'bg-[var(--sess-navy-900)] text-white border-[var(--sess-navy-900)] shadow-2xs'
                : 'bg-[var(--sess-surface)] text-[var(--sess-ink-muted)] border-[var(--sess-border)] hover:border-[var(--sess-navy-900)] hover:text-[var(--sess-navy-900)]'
            "
            @click="selectedStatus = option.value"
          >
            {{ option.label }}
          </button>
        </div>
      </div>
    </section>

    <!-- Danh sách cuộc bình chọn -->
    <main class="flex-1 py-8">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          v-if="campaignsLoading"
          class="rounded-3xl border border-dashed border-[var(--sess-border)] p-12 text-center bg-[var(--sess-surface)] my-4"
        >
          <div class="text-xs sm:text-sm text-[var(--sess-ink-muted)]">Đang tải danh sách cuộc bình chọn...</div>
        </div>

        <div
          v-else-if="campaignsError"
          class="rounded-3xl border border-rose-200 bg-rose-50 p-12 text-center bg-[var(--sess-surface)] my-4"
        >
          <div class="text-base font-bold text-rose-800">Không tải được danh sách cuộc bình chọn</div>
          <p class="mt-1 text-xs sm:text-sm text-rose-600">{{ campaignsError }}</p>
          <button
            type="button"
            class="mt-4 rounded-xl bg-[var(--sess-navy-900)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--sess-navy-800)] transition cursor-pointer shadow-xs"
            @click="loadCampaigns"
          >
            Thử lại
          </button>
        </div>

        <div
          v-else-if="filteredCampaigns.length > 0"
          class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          <article
            v-for="campaign in filteredCampaigns"
            :key="campaign.id"
            class="group rounded-2xl bg-[var(--sess-surface)] border border-[var(--sess-border)] hover:border-[var(--sess-navy-900)]/30 hover:shadow-lg transition-all duration-200 p-5 sm:p-6 flex flex-col justify-between shadow-2xs hover:-translate-y-0.5"
          >
            <div>
              <div class="flex items-center justify-between gap-2">
                <span
                  class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
                  :class="getStatusBadge(campaign.status).classes"
                >
                  {{ getStatusBadge(campaign.status).label }}
                </span>
                <span class="text-[11px] font-bold text-[var(--sess-ink-muted)] uppercase tracking-wider">
                  {{ campaign.competitionCode || campaign.competition?.code || campaign.slug }}
                </span>
              </div>

              <h2
                class="mt-3 text-base sm:text-lg font-extrabold text-[var(--sess-navy-900)] leading-snug group-hover:text-[var(--sess-gold-500)] transition-colors"
              >
                {{ campaign.name }}
              </h2>

              <p class="mt-2 text-xs sm:text-sm text-[var(--sess-ink-muted)] leading-relaxed line-clamp-2">
                {{ campaign.description }}
              </p>

              <div class="mt-4 pt-4 border-t border-[var(--sess-border)] space-y-2 text-xs text-[var(--sess-ink-muted)]">
                <div>
                  Thời gian:
                  <strong class="text-[var(--sess-navy-900)]">
                    {{ formatDate(campaign.startDate) }} – {{ formatDate(campaign.endDate) }}
                  </strong>
                </div>

                <div class="flex items-center justify-between gap-3">
                  <div>
                    <strong class="text-[var(--sess-navy-900)]">{{ campaign.projects.length }}</strong> đề tài
                  </div>

                  <div>
                    <strong class="text-[var(--sess-gold-500)]">
                      {{ getCampaignTotalVotes(campaign).toLocaleString('vi-VN') }}
                    </strong>
                    lượt bình chọn
                  </div>
                </div>
              </div>
            </div>

              <button
                type="button"
                class="mt-5 w-full inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition cursor-pointer shadow-xs"
                :class="
                  campaign.status === CAMPAIGN_STATUS.CLOSED
                    ? 'bg-[var(--sess-surface-muted)] text-[var(--sess-ink-muted)] hover:bg-[var(--sess-border)]'
                    : 'bg-[var(--sess-navy-900)] text-white hover:bg-[var(--sess-navy-800)]'
                "
                @click="handleSelectCampaign(campaign.id)"
              >
                {{
                  campaign.status === CAMPAIGN_STATUS.CLOSED
                    ? 'Xem kết quả'
                    : 'Tham gia bình chọn'
                }}
              </button>
          </article>
        </div>

        <!-- Trạng thái trống khi chưa có dữ liệu hoặc không khớp bộ lọc -->
        <div
          v-else
          class="rounded-3xl border border-dashed border-[var(--sess-border)] p-12 text-center bg-[var(--sess-surface)] my-4"
        >
          <div class="text-base font-bold text-[var(--sess-navy-900)] mb-2">
            {{ campaigns.length === 0 ? 'Hiện chưa có cuộc bình chọn nào' : 'Không tìm thấy cuộc bình chọn phù hợp' }}
          </div>
          <p class="mt-1 text-xs sm:text-sm text-[var(--sess-ink-muted)]">
            {{ campaigns.length === 0
              ? 'Các cuộc bình chọn sẽ xuất hiện tại đây khi Ban tổ chức công bố.'
              : 'Vui lòng thử từ khóa khác hoặc đặt lại bộ lọc trạng thái.' }}
          </p>
          <button
            v-if="hasActiveFilters"
            type="button"
            class="mt-4 rounded-xl bg-[var(--sess-navy-900)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--sess-navy-800)] transition cursor-pointer shadow-xs"
            @click="handleResetFilters"
          >
            Xem tất cả cuộc bình chọn
          </button>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
@keyframes heroEnter {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.hero-enter {
  animation: heroEnter 240ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
</style>
