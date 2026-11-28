<script setup>
/**
 * Trang bình chọn chi tiết của một cuộc thi (/voting/:campaignId).
 * Giữ nguyên giao diện từ StaticFE/Vote.html và tích hợp phân quyền qua useAuthStore + Toast toàn cục.
 */
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/authStore';
import { useToastStore } from '@/stores/toast';
import { useRecaptcha } from '@/composables/useRecaptcha';
import { votingService } from '@/modules/voting/services/votingService';
import {
  ALL_CATEGORY_LABEL,
  CAMPAIGN_STATUS,
} from '@/modules/voting/constants/votingConstants';
import VotingCategoryBar from '@/modules/voting/components/VotingCategoryBar.vue';
import VotingProjectCard from '@/modules/voting/components/VotingProjectCard.vue';
import VotingProjectModal from '@/modules/voting/components/VotingProjectModal.vue';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';

// Map category codes to Vietnamese display names
const CATEGORY_LABEL_MAP = {
  AGRI: 'Nông nghiệp',
  ECOM: 'Thương mại điện tử',
  IT_AI: 'Công nghệ thông tin & AI',
  EDU: 'Giáo dục',
  ENV_TOUR: 'Môi trường & Du lịch',
  FIN: 'Tài chính',
  HEALTH: 'Y tế & Sức khỏe',
  ENERGY: 'Năng lượng',
  OTHER: 'Khác',
};

function getCategoryLabel(code) {
  return CATEGORY_LABEL_MAP[code] || code;
}

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const toastStore = useToastStore();
const { isRecaptchaConfigured, executeRecaptcha } = useRecaptcha();

const campaign = ref(null);
const searchQuery = ref('');
const selectedCategory = ref(ALL_CATEGORY_LABEL);
const selectedProjectId = ref(null);
const votedProjectIds = ref([]);
const campaignLoading = ref(false);
const voteLoading = ref(false);
const leaderboard = ref([]);

const isCampaignOpen = computed(() => campaign.value?.status === CAMPAIGN_STATUS.ACTIVE);

const isAuthenticated = computed(() => {
  return Boolean(authStore.isAuthenticated && authStore.user && authStore.accessToken);
});
const isStudent = computed(() => Boolean(authStore.isStudent));

function syncModalFromQuery() {
  if (!campaign.value) {
    selectedProjectId.value = null;
    return;
  }
  const queryId = route.query?.projectId || route.query?.id || route.query?.code;
  if (!queryId) {
    selectedProjectId.value = null;
    return;
  }
  const normalized = String(queryId).trim().toLowerCase();
  const matched = campaign.value.projects.find(
    (project) =>
      project.code.toLowerCase() === normalized ||
      project.id.toLowerCase() === normalized
  );
  selectedProjectId.value = matched ? matched.id : null;
}

async function loadCampaignData() {
  campaignLoading.value = true;
  try {
    const [detailRes, votedRes, leaderboardRes] = await Promise.all([
      votingService.getCampaignDetail(route.params.campaignId),
      votingService.getVotedStatus({ campaignId: route.params.campaignId }),
      votingService.getLeaderboard({ campaignId: route.params.campaignId }),
    ]);
    campaign.value = detailRes?.data ?? null;
    votedProjectIds.value = votedRes?.data?.votedProjectIds ?? [];
    leaderboard.value = leaderboardRes?.data ?? [];
    syncModalFromQuery();
  } catch (error) {
    toastStore.add({
      type: 'error',
      message: error.response?.data?.message || 'Không tải được chi tiết cuộc bình chọn.',
    });
  } finally {
    campaignLoading.value = false;
  }
}

watch(
  () => route.params.campaignId,
  () => {
    searchQuery.value = '';
    selectedCategory.value = ALL_CATEGORY_LABEL;
    votedProjectIds.value = [];
    leaderboard.value = [];
    syncModalFromQuery();
    loadCampaignData();
  },
  { immediate: true }
);

watch(
  () => route.query?.id,
  () => {
    syncModalFromQuery();
  }
);

watch(
  () => route.query?.projectId,
  () => {
    syncModalFromQuery();
  }
);

const filteredProjects = computed(() => {
  if (!campaign.value) return [];
  const query = searchQuery.value.trim().toLowerCase();
  return campaign.value.projects.filter((project) => {
    const matchCategory =
      selectedCategory.value === ALL_CATEGORY_LABEL ||
      project.category === selectedCategory.value;
    const matchSearch =
      !query ||
      project.title.toLowerCase().includes(query) ||
      project.code.toLowerCase().includes(query) ||
      project.leader.toLowerCase().includes(query);
    return matchCategory && matchSearch;
  });
});

const selectedProject = computed(() => {
  if (!campaign.value || !selectedProjectId.value) return null;
  return (
    campaign.value.projects.find((project) => project.id === selectedProjectId.value) ||
    null
  );
});

function isProjectVotedByMe(projectId) {
  return votedProjectIds.value.includes(projectId);
}

function getComputedVoteCount(project) {
  if (project?.voteCount === null) return null;
  return Number(project?.voteCount || 0);
}

function handleSelectCategory(categoryName) {
  selectedCategory.value = categoryName;
}

function handleResetFilters() {
  selectedCategory.value = ALL_CATEGORY_LABEL;
  searchQuery.value = '';
}

function handleOpenProjectModal(projectId) {
  if (!campaign.value) return;
  const project = campaign.value.projects.find((item) => item.id === projectId);
  if (!project) return;

  selectedProjectId.value = project.id;
  router.replace({
    query: {
      ...route.query,
      id: project.code,
    },
  });
}

function handleCloseProjectModal() {
  selectedProjectId.value = null;
  if (!route.query?.id) return;
  const nextQuery = { ...route.query };
  delete nextQuery.id;
  router.replace({ query: nextQuery });
}

/**
 * Xử lý bình chọn theo điều kiện trạng thái chiến dịch và phân quyền tài khoản.
 * Chưa kết nối API máy chủ nên không ghi nhận phiếu bầu cục bộ.
 */
async function handleVoteAction(projectId) {
  if (!isCampaignOpen.value) {
    toastStore.add({
      type: 'warning',
      message: 'Cuộc bình chọn hiện chưa mở hoặc đã kết thúc.',
    });
    return;
  }

  if (!isAuthenticated.value) {
    toastStore.add({
      type: 'info',
      message: 'Vui lòng đăng nhập bằng tài khoản sinh viên để tham gia bình chọn.',
    });
    router.push({
      path: '/auth/login',
      query: { redirect: route.fullPath },
    });
    return;
  }

  if (!isStudent.value) {
    toastStore.add({
      type: 'warning',
      message: 'Chỉ tài khoản Sinh viên mới có quyền bình chọn cho đề tài.',
    });
    return;
  }

  const project = campaign.value?.projects.find((item) => item.id === projectId);
  if (!project) return;

  voteLoading.value = true;
  try {
    let recaptchaToken = null;
    if (isRecaptchaConfigured) {
      recaptchaToken = await executeRecaptcha('voting');
    }

    await votingService.castVote({
      projectId,
      option: 'PROJECT',
      comment: '',
      ...(recaptchaToken ? { recaptchaToken } : {}),
    });

    toastStore.add({ type: 'success', message: 'Bình chọn thành công. Cảm ơn bạn đã tham gia.' });

    const projectIndex = campaign.value?.projects.findIndex((p) => p.id === projectId);
    if (projectIndex !== undefined && projectIndex !== -1) {
      campaign.value.projects[projectIndex].voteCount =
        Number(campaign.value.projects[projectIndex].voteCount || 0) + 1;
    }
    if (!votedProjectIds.value.includes(projectId)) {
      votedProjectIds.value.push(projectId);
    }

    handleCloseProjectModal();
  } catch (error) {
    const status = error.response?.status;
    const code = error.response?.data?.code;
    let message = 'Có lỗi xảy ra khi bình chọn. Vui lòng thử lại.';
    if (status === 409) {
      if (code === 'ALREADY_VOTED') {
        message = 'Bạn đã bình chọn cho dự án này rồi.';
      } else if (code === 'VOTE_LIMIT_EXCEEDED') {
        message = 'Bạn đã sử dụng hết lượt bình chọn cho cuộc bình chọn này.';
      } else {
        message = 'Cuộc bình chọn hiện không mở hoặc đã kết thúc.';
      }
      toastStore.add({ type: 'warning', message });
    } else if (status === 429) {
      message = 'Bạn thao tác quá nhanh. Vui lòng thử lại sau vài phút.';
      toastStore.add({ type: 'warning', message });
    } else {
      message = error.response?.data?.message || message;
      toastStore.add({ type: 'error', message });
    }
  } finally {
    voteLoading.value = false;
  }
}
</script>

<template>
  <section class="bg-[var(--sess-bg-page)] min-h-screen">
    <template v-if="campaignLoading && !campaign">
      <PublicPageHeader
        kicker="BÌNH CHỌN"
        :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Bình chọn', to: '/voting' }, { label: 'Đang tải...' }]"
        title="Đang tải..."
        description="Vui lòng chờ trong khi chúng tôi tải chi tiết cuộc bình chọn."
      />
      <main class="public-container pt-8 pb-14 md:pt-10 md:pb-16">
        <div class="sess-card py-14 text-center">
          <p class="text-xs sm:text-sm text-[var(--sess-ink-muted)]">Đang tải chi tiết cuộc bình chọn...</p>
        </div>
      </main>
    </template>

    <template v-else-if="!campaign && !campaignLoading">
      <PublicPageHeader
        kicker="BÌNH CHỌN"
        :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Bình chọn', to: '/voting' }, { label: 'Không tìm thấy cuộc bình chọn' }]"
        title="Không tìm thấy cuộc bình chọn"
        description="Cuộc bình chọn bạn đang tìm không tồn tại hoặc đã bị gỡ khỏi hệ thống."
      />
      <main class="public-container pt-8 pb-14 md:pt-10 md:pb-16">
        <div class="sess-card py-14 text-center max-w-md mx-auto">
          <h1 class="text-lg font-extrabold text-[var(--sess-navy-900)]">Không tìm thấy cuộc bình chọn</h1>
          <p class="mt-2 text-xs sm:text-sm text-[var(--sess-ink-muted)] leading-relaxed">
            Cuộc bình chọn bạn đang tìm không tồn tại hoặc đã bị gỡ khỏi hệ thống.
          </p>
          <router-link
            to="/voting"
            class="mt-5 sess-btn-primary"
          >
            Quay lại danh sách cuộc bình chọn
          </router-link>
        </div>
      </main>
    </template>

    <template v-else>
      <PublicPageHeader
        kicker="BÌNH CHỌN"
        :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Bình chọn', to: '/voting' }, { label: campaign.name }]"
        :title="campaign.name"
        :description="campaign.description"
      />

      <main class="public-container pt-8 pb-14 md:pt-10 md:pb-16">
        <!-- Khu vực tìm kiếm đề tài -->
        <div class="mb-8 lg:mb-10 sess-card p-6">
          <div class="text-xs sm:text-sm font-semibold text-[var(--sess-ink-muted)] mb-2 pl-1">
            Tìm theo mã, tên hoặc tác giả...
          </div>

          <div class="relative w-full">
              <input
                v-model="searchQuery"
                type="text"
                placeholder="Tìm theo tên hoặc mã cuộc bình chọn..."
                class="w-full px-3.5 py-2.5 text-sm bg-[var(--sess-surface-muted)] border border-[var(--sess-border)] rounded-lg focus:border-[var(--sess-gold-500)] focus:bg-[var(--sess-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--sess-gold-500)]/20 transition shadow-2xs"
              />
              <button
              v-if="searchQuery.trim().length > 0"
              type="button"
              title="Xóa tìm kiếm"
              aria-label="Xóa từ khóa tìm kiếm"
              class="absolute inset-y-0 right-0 pr-4 flex items-center text-[var(--sess-ink-muted)] hover:text-[var(--sess-ink)] cursor-pointer"
              @click="searchQuery = ''"
            >
              ×
            </button>
          </div>
        </div>

        <!-- Thanh danh mục lọc sticky -->
        <VotingCategoryBar
          :categories="campaign.categories"
          :selected-category="selectedCategory"
          :all-label="ALL_CATEGORY_LABEL"
          :search-query="searchQuery"
          @select="handleSelectCategory"
          @reset="handleResetFilters"
        />

        <!-- Lưới đề tài bình chọn 4 cột -->
        <div class="mt-8 lg:mt-10">
          <div
            v-if="filteredProjects.length > 0"
            class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch"
          >
            <VotingProjectCard
              v-for="project in filteredProjects"
              :key="project.id"
              :project="project"
              :vote-count="getComputedVoteCount(project)"
              :is-voted="isProjectVotedByMe(project.id)"
              @open="handleOpenProjectModal"
            />
          </div>

          <!-- Trạng thái trống khi không có đề tài khớp bộ lọc -->
          <div
            v-else
            class="sess-card py-14 text-center"
          >
            <div class="text-base font-bold text-[var(--sess-navy-900)] mb-2">Không tìm thấy đề tài phù hợp</div>
            <p class="mt-1 text-xs sm:text-sm text-[var(--sess-ink-muted)]">
              Vui lòng thử tìm với từ khóa khác hoặc chọn "{{ ALL_CATEGORY_LABEL }}" trên thanh lọc.
            </p>
          </div>
        </div>

        <!-- Modal chi tiết đề tài & Lightbox -->
        <VotingProjectModal
          :project="selectedProject"
          :vote-count="selectedProject ? getComputedVoteCount(selectedProject) : 0"
          :is-voted="selectedProject ? isProjectVotedByMe(selectedProject.id) : false"
          :is-authenticated="isAuthenticated"
          :is-student="isStudent"
          :is-campaign-open="isCampaignOpen"
          @close="handleCloseProjectModal"
          @vote="handleVoteAction"
        />
      </main>
    </template>
  </section>
</template>

<style scoped>
/* No additional styles needed */
</style>
