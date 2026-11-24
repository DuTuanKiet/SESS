<script setup>
/**
 * Trang bình chọn chi tiết của một cuộc thi (/voting/:campaignId).
 * Giữ nguyên giao diện từ StaticFE/Vote.html và tích hợp phân quyền qua useAuthStore + Toast toàn cục.
 */
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Search, X } from 'lucide-vue-next';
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
  const queryId = route.query?.id || route.query?.code;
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
  <div class="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] text-[#0F172A] flex flex-col">
    <!-- Trạng thái tải chi tiết cuộc bình chọn -->
    <section
      v-if="campaignLoading && !campaign"
      class="flex-1 flex items-center justify-center px-4 py-16"
    >
      <div class="max-w-md w-full rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div class="text-xs sm:text-sm text-slate-500">Đang tải chi tiết cuộc bình chọn...</div>
      </div>
    </section>

    <!-- Trạng thái không tìm thấy cuộc bình chọn -->
    <section v-if="!campaign && !campaignLoading" class="flex-1 flex items-center justify-center px-4 py-16">
      <div class="max-w-md w-full rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div
          class="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center mx-auto text-[#1E56D9] mb-4"
        >
          <Search class="w-6 h-6" />
        </div>
        <h1 class="text-lg font-extrabold text-slate-900">Không tìm thấy cuộc bình chọn</h1>
        <p class="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed">
          Cuộc bình chọn bạn đang tìm không tồn tại hoặc đã bị gỡ khỏi hệ thống.
        </p>
        <router-link
          to="/voting"
          class="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1E56D9] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-blue-700 transition shadow-xs"
        >
          <ArrowLeft class="w-4 h-4" />
          <span>Quay lại danh sách cuộc bình chọn</span>
        </router-link>
      </div>
    </section>

    <template v-else>
      <!-- Banner cuộc bình chọn (đồng bộ chiều cao với trang danh sách để chuyển trang mượt, không giật) -->
      <section
        class="relative overflow-hidden border-b border-[#162B54] bg-gradient-to-br from-[#172E5C] via-[#1C3870] to-[#214384] min-h-[172px] sm:min-h-[184px] flex items-center py-7 sm:py-8 text-[#E8F0FE]"
      >
        <div
          class="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-sky-400/10 blur-3xl pointer-events-none"
        ></div>
        <div
          class="absolute left-1/4 -bottom-24 h-72 w-72 rounded-full bg-indigo-300/10 blur-3xl pointer-events-none"
        ></div>

        <div class="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 hero-enter">
          <div class="mb-2.5 flex items-center min-h-[20px]">
            <router-link
              to="/voting"
              class="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A5C4F3] hover:text-[#E8F0FE] transition"
            >
              <ArrowLeft class="w-3.5 h-3.5" />
              <span>Danh sách cuộc bình chọn</span>
            </router-link>
          </div>

          <div class="w-full">
            <h1 class="text-xl sm:text-2xl lg:text-[28px] font-extrabold text-[#E8F0FE] tracking-tight leading-snug text-balance">
              {{ campaign.name }}
            </h1>

            <p class="mt-2 text-xs sm:text-sm text-[#BDD0EE] leading-relaxed max-w-4xl">
              {{ campaign.description }}
            </p>
          </div>
        </div>
      </section>

      <!-- Khu vực tìm kiếm đề tài -->
      <section class="border-b border-slate-200/80 bg-white pt-6 pb-4">
        <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div class="text-xs sm:text-sm font-semibold text-slate-500 mb-2 pl-1">
            Tìm theo mã, tên hoặc tác giả...
          </div>

          <div class="relative w-full">
            <div
              class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400"
            >
              <Search class="w-4 h-4" />
            </div>
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Tìm theo mã, tên hoặc tác giả..."
              class="w-full rounded-2xl border border-slate-200 bg-slate-50/80 pl-11 pr-10 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#1E56D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 transition shadow-2xs"
            />
            <button
              v-if="searchQuery.trim().length > 0"
              type="button"
              title="Xóa tìm kiếm"
              aria-label="Xóa từ khóa tìm kiếm"
              class="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
              @click="searchQuery = ''"
            >
              <X class="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      <!-- Thanh danh mục lọc sticky -->
      <VotingCategoryBar
        :categories="campaign.categories"
        :selected-category="selectedCategory"
        @select="handleSelectCategory"
      />

      <!-- Lưới đề tài bình chọn 4 cột -->
      <main class="flex-1 py-8">
        <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div
            v-if="filteredProjects.length > 0"
            class="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 items-stretch"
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
            class="rounded-3xl border border-dashed border-slate-300 p-12 text-center bg-white my-8"
          >
            <div
              class="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center mx-auto text-[#1E56D9] mb-3"
            >
              <Search class="w-6 h-6" />
            </div>
            <div class="text-base font-bold text-slate-800">Không tìm thấy đề tài phù hợp</div>
            <p class="mt-1 text-xs sm:text-sm text-slate-500">
              Vui lòng thử tìm với từ khóa khác hoặc chuyển sang danh mục "{{ ALL_CATEGORY_LABEL }}".
            </p>
            <button
              type="button"
              class="mt-4 rounded-xl bg-[#1E56D9] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer shadow-xs"
              @click="handleResetFilters"
            >
              Xem tất cả đề tài
            </button>
          </div>
        </div>
      </main>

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
    </template>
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
