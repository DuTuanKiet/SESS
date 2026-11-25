<script setup>
/**
 * Trang chọn cuộc bình chọn (/voting) hỗ trợ nhiều cuộc thi diễn ra đồng thời.
 * Người dùng chọn cuộc bình chọn tại đây trước khi vào giao diện bình chọn chi tiết.
 */
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { votingService } from '@/modules/voting/services/votingService';
import { CAMPAIGN_STATUS } from '@/modules/voting/constants/votingConstants';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';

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
      classes: 'bg-[var(--sess-surface-muted)] text-[var(--sess-ink-muted)] border-[var(--sess-border)]',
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

const tabClass = (active, value) => [
  'px-3 py-2 text-sm font-medium transition-colors border-b-2 border-b-transparent pb-[2px]',
  active === value
    ? 'text-[var(--sess-navy-900)] border-b-[var(--sess-navy-900)] font-semibold'
    : 'text-[var(--sess-ink-muted)] hover:text-[var(--sess-navy-900)] hover:border-b-[var(--sess-border)]/50',
];
</script>

<template>
  <section class="relative w-full overflow-hidden bg-[var(--sess-bg-page)] py-10 md:py-12">
    <PublicPageHeader
      kicker="CỔNG BÌNH CHỌN TRỰC TUYẾN"
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Bình chọn' }]"
      title="Trao lá phiếu – Tiếp sức Ý tưởng SESS - CTUT"
      description="Chọn cuộc thi đang mở bên dưới để khám phá các đề tài, sản phẩm khởi nghiệp sáng tạo và bình chọn cho đội thi bạn yêu thích."
    />

    <main class="sess-container">
      <!-- Thanh tìm kiếm & lọc trạng thái cuộc bình chọn -->
      <div class="mb-8 lg:mb-10 sess-card p-6">
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div class="relative flex-1 max-w-xl">
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Tìm cuộc bình chọn theo tên hoặc mã cuộc thi..."
              class="w-full pl-10 pr-10 py-2.5 text-sm bg-[var(--sess-surface-muted)] border border-[var(--sess-border)] rounded-lg focus:ring-2 focus:ring-[var(--sess-gold-500)] focus:border-[var(--sess-gold-500)] outline-none transition-colors"
            />
            <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--sess-ink-muted)]">Tìm kiếm</span>
            <button
              v-if="searchQuery.trim().length > 0"
              type="button"
              class="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[var(--sess-ink-muted)] hover:text-[var(--sess-ink)] cursor-pointer"
              title="Xóa tìm kiếm"
              aria-label="Xóa từ khóa tìm kiếm"
              @click="searchQuery = ''"
            >
              ×
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-1.5">
            <button
              v-for="option in statusOptions"
              :key="option.value"
              type="button"
              :class="tabClass(selectedStatus, option.value)"
              @click="selectedStatus = option.value"
            >
              {{ option.label }}
            </button>
          </div>
        </div>

        <!-- Bộ lọc đang áp dụng -->
        <div v-if="hasActiveFilters" class="mt-4 flex flex-wrap gap-2 pt-4 border-t border-[var(--sess-border)]">
          <span class="inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-[11px] font-medium text-[var(--sess-navy-900)] bg-[var(--sess-navy-900)]/5 border border-[var(--sess-navy-900)]/20">
            <span v-if="searchQuery.trim()" class="font-semibold">"{{ searchQuery.trim() }}"</span>
            <span v-if="selectedStatus !== 'ALL'" class="font-semibold">{{ selectedStatus }}</span>
            <button
              @click="handleResetFilters"
              class="ml-2 text-[var(--sess-ink-muted)] hover:text-[var(--sess-navy-900)] p-1"
            >
              ×
            </button>
          </span>
        </div>
      </div>

      <!-- Danh sách cuộc bình chọn -->
      <div v-if="campaignsLoading" class="sess-card py-14 text-center">
        <p class="text-xs sm:text-sm text-[var(--sess-ink-muted)]">Đang tải danh sách cuộc bình chọn...</p>
      </div>

      <div v-else-if="campaignsError" class="sess-card py-14 text-center">
        <div class="text-base font-bold text-[var(--sess-navy-900)]">Không tải được danh sách cuộc bình chọn</div>
        <p class="mt-1 text-xs sm:text-sm text-[var(--sess-ink-muted)]">{{ campaignsError }}</p>
        <button
          type="button"
          class="mt-4 sess-btn-primary"
          @click="loadCampaigns"
        >
          Thử lại
        </button>
      </div>

      <div v-else-if="filteredCampaigns.length > 0" class="mt-8 lg:mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <article
          v-for="campaign in filteredCampaigns"
          :key="campaign.id"
          class="sess-card flex flex-col justify-between p-5 sm:p-6"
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
              class="mt-5 w-full sess-btn-secondary text-xs sm:text-sm"
              @click="handleSelectCampaign(campaign.id)"
            >
              {{ campaign.status === CAMPAIGN_STATUS.CLOSED ? 'Xem kết quả' : 'Tham gia bình chọn' }}
            </button>
        </article>
      </div>

      <!-- Trạng thái trống khi chưa có dữ liệu hoặc không khớp bộ lọc -->
      <div v-else class="mt-8 lg:mt-10 sess-card py-14 text-center">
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
          class="mt-4 sess-btn-primary"
          @click="handleResetFilters"
        >
          Xem tất cả cuộc bình chọn
        </button>
      </div>
    </main>
  </section>
</template>

<style scoped>
/* No additional styles needed */
</style>
