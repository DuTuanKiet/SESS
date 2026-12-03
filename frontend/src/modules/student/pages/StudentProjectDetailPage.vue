<template>
  <div class="font-sans min-h-[70vh]">
    <!-- 1. LOADING / LỖI TẢI LẠI (không bao giờ im lặng render form rỗng) -->
    <div v-if="isLoading" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col items-center justify-center min-h-[60vh]">
      <div class="w-full max-w-md text-center space-y-4">
        <div class="w-10 h-10 rounded-full border-4 border-[#1E56D9] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <h3 class="text-base font-bold text-[#0B1F4b]">Đang tải chi tiết đề tài...</h3>
        <p class="text-xs text-[#4B5B7a]">Vui lòng chờ giây lát hệ thống đang lấy thông tin từ máy chủ.</p>
      </div>
    </div>

    <div v-else-if="loadError" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col items-center justify-center min-h-[60vh]">
      <div class="w-full max-w-md text-center space-y-4">
        <div class="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
          <AlertCircle class="w-5 h-5" />
        </div>
        <h3 class="text-base font-bold text-[#0B1F4b]">Không thể tải thông tin đề tài</h3>
        <p class="text-xs text-[#4B5B7a] leading-relaxed">{{ loadError }}</p>
        <button
          type="button"
          @click="retryProjectDetails"
          class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-[#1E56D9] text-white hover:bg-[#1d4ed8] shadow-sm"
        >
          <RefreshCw class="w-3.5 h-3.5" />
          <span>Thử tải lại</span>
        </button>
      </div>
    </div>

    <div v-else>
      <!-- 1. HEADER ĐỀ TÀI (chỉ hiển thị sau khi tải thành công) -->
      <section class="bg-gradient-to-r from-[#E2ECFE] via-[#EDF4FF] to-[#DFEAFC] border-b border-blue-200/80 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.06)] py-8 lg:py-10">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        <!-- Dòng trên: Liên kết quay lại & Nút Đăng ký / Hủy -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex items-center gap-2 text-xs text-[#4B5B7a] flex-wrap">
            <router-link
              to="/student/projects"
              class="inline-flex items-center gap-1.5 font-semibold text-[#1E56D9] hover:text-[#0B1F4b] transition-colors"
            >
              <ArrowLeft class="w-4 h-4" />
              <span>Quay lại danh sách đề tài</span>
            </router-link>
            <span>/</span>
            <span class="font-semibold text-[#0B1F4b]">{{ project.code }}</span>
            <span>({{ project.level === 'UNIVERSITY' ? 'Cấp Trường' : 'Cấp Khoa' }})</span>
            <span>/</span>
            <span class="font-semibold text-[#0B1F4b]">
              <span>{{ projectCompetition.competitionTitle }}</span>
            </span>
          </div>

          <div class="flex items-center gap-2">
            <button
              v-if="isOwner && isProjectActive && !hasPendingCancellationRequest"
              type="button"
              @click="isCancellationModalOpen = true"
              class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer"
            >
              <Flag class="w-3.5 h-3.5" />
              <span>Yêu cầu hủy đề tài</span>
            </button>

            <button
              v-if="isOwner && (project.status === 'DRAFT' || project.status === 'NEED_REVISION' || project.canSubmitAdvancedRound) && !hasPendingCancellationRequest"
              type="button"
              @click="handleOpenSubmitChecklistModal"
              :disabled="isSubmitting"
              class="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-[#1E56D9] hover:bg-[#1d4ed8] text-white shadow-sm transition-all active:scale-95 cursor-pointer disabled:opacity-50"
            >
              <Send class="w-3.5 h-3.5" />
              <span>{{ project.canSubmitAdvancedRound ? 'Nộp hồ sơ vòng ' + project.currentRound : 'Nộp hồ sơ chính thức' }}</span>
            </button>
          </div>
        </div>

        <!-- Dòng dưới: Tiêu đề đề tài, trạng thái & lĩnh vực -->
        <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pt-1">
          <div class="space-y-2 max-w-3xl">
            <div class="flex items-center gap-2 flex-wrap text-xs">
              <span class="px-2.5 py-0.5 rounded-full font-bold bg-[#F1F7FF] text-[#1E56D9] border border-[#C7D7F5]">
                Vòng {{ projectCompetition.currentRound || 1 }}: {{ projectCompetition.currentRound === 3 ? 'Chung kết' : projectCompetition.currentRound === 2 ? 'Bán kết' : 'Vòng Loại' }}
              </span>
            </div>
            <h1 class="text-xl sm:text-2xl lg:text-3xl font-bold text-[#0B1F4b] leading-snug">
              {{ project.title }}
            </h1>
          </div>

          <div class="text-xs text-[#4B5B7a] bg-white px-4 py-2.5 rounded-xl border border-[#E4ECF7] shrink-0 self-start lg:self-auto">
            <span class="block text-[10px] uppercase tracking-wider text-slate-400">Lĩnh vực dự thi</span>
            <span class="font-bold text-[#0B1F4b]">{{ project.categoryName || project.category || project.field || 'Chưa phân loại' }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- KHU VỰC NỘI DUNG CHÍNH -->
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <!-- Thông báo đơn xin hủy đề tài đang chờ duyệt (nếu có) -->
      <div
        v-if="hasPendingCancellationRequest"
        class="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 space-y-1.5 text-xs"
      >
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-amber-200/80">
          <h4 class="text-sm font-bold text-amber-950">
            Đơn xin hủy đề tài đang chờ Ban Quản trị xét duyệt
          </h4>
          <span class="inline-block px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-amber-100 text-amber-800 self-start sm:self-auto">
            Đang xét duyệt
          </span>
        </div>
        <p class="text-amber-900 pt-0.5 leading-relaxed">
          Lý do gửi: <span class="italic">"{{ cancellationRequestInfo?.reason }}"</span>
          <span v-if="cancellationRequestInfo?.createdAt" class="text-amber-700 ml-2">
            ({{ formatDate(cancellationRequestInfo.createdAt) }})
          </span>
        </p>
      </div>

      <!-- 2. THANH CHUYỂN MỤC -->
      <div class="flex items-center gap-6 border border-slate-200/90 bg-white shadow-sm rounded-xl p-1.5 overflow-x-auto no-scrollbar">
        <button
          type="button"
          @click="activeTab = 'PROPOSAL'"
          class="py-3 text-sm font-semibold transition-colors relative shrink-0 cursor-pointer"
          :class="activeTab === 'PROPOSAL'
            ? 'text-[#1E56D9] border-b-2 border-[#1E56D9]'
            : 'text-[#4B5B7a] hover:text-[#0B1F4b]'"
        >
          <span>1. Thuyết minh ý tưởng</span>
        </button>

        <button
          type="button"
          @click="activeTab = 'MEMBERS'"
          class="py-3 text-sm font-semibold transition-colors relative shrink-0 cursor-pointer"
          :class="activeTab === 'MEMBERS'
            ? 'text-[#1E56D9] border-b-2 border-[#1E56D9]'
            : 'text-[#4B5B7a] hover:text-[#0B1F4b]'"
        >
          <span>2. Thành viên nhóm</span>
        </button>

        <button
          type="button"
          @click="activeTab = 'MILESTONES'"
          class="py-3 text-sm font-semibold transition-colors relative shrink-0 cursor-pointer"
          :class="activeTab === 'MILESTONES'
            ? 'text-[#1E56D9] border-b-2 border-[#1E56D9]'
            : 'text-[#4B5B7a] hover:text-[#0B1F4b]'"
        >
          <span>3. Tiến độ &amp; Cố vấn</span>
        </button>

        <button
          type="button"
          @click="activeTab = 'ROUNDS_SUBMISSION'"
          class="py-3 text-sm font-semibold transition-colors relative shrink-0 cursor-pointer"
          :class="activeTab === 'ROUNDS_SUBMISSION'
            ? 'text-[#1E56D9] border-b-2 border-[#1E56D9]'
            : 'text-[#4B5B7a] hover:text-[#0B1F4b]'"
        >
          <span>4. Nộp sản phẩm</span>
        </button>

        <button
          type="button"
          @click="activeTab = 'REVISIONS'"
          class="py-3 text-sm font-semibold transition-colors relative shrink-0 cursor-pointer"
          :class="activeTab === 'REVISIONS'
            ? 'text-[#1E56D9] border-b-2 border-[#1E56D9]'
            : 'text-[#4B5B7a] hover:text-[#0B1F4b]'"
        >
          <span>5. Lịch sử và biên nhận</span>
        </button>

        <button
          type="button"
          @click="activeTab = 'RESULTS_APPEALS'"
          class="py-3 text-sm font-semibold transition-colors relative shrink-0 cursor-pointer"
          :class="activeTab === 'RESULTS_APPEALS'
            ? 'text-[#1E56D9] border-b-2 border-[#1E56D9]'
            : 'text-[#4B5B7a] hover:text-[#0B1F4b]'"
        >
          <span>6. Kết quả &amp; Phúc khảo</span>
        </button>
      </div>

      <!-- COMPONENT TAB CON -->
      <ProjectProposalTab
        v-if="activeTab === 'PROPOSAL'"
        :projectId="projectId"
        :project="project"
        :members="members"
        :isOwner="isOwner"
        @saved="handleProposalSaved"
      />

      <ProjectMembersTab
        v-else-if="activeTab === 'MEMBERS'"
        :projectId="projectId"
        :project="project"
        :members="members"
        :isOwner="isOwner"
        :hasPendingLeaveRequest="hasPendingLeaveRequest"
        :leaveRequestInfo="leaveRequestInfo"
        @refresh-members="fetchMembers"
        @refresh-all="handleRefreshProjectAndMembers"
        @ownership-transferred="handleOwnershipTransferred"
      />

      <ProjectMilestonesTab
        v-else-if="activeTab === 'MILESTONES'"
        :projectId="projectId"
        :project="project"
        :milestones="milestones"
        @refresh-milestones="fetchMilestones"
      />

      <ProjectSubmissionRoundsTab
        v-else-if="activeTab === 'ROUNDS_SUBMISSION'"
        :projectId="projectId"
        :project="project"
        :isOwner="isOwner"
        :members="members"
        @refresh-project="fetchProjectDetails"
        @submission-updated="handleSubmissionUpdated"
      />

      <ProjectRevisionsTab
        v-else-if="activeTab === 'REVISIONS'"
        :project="project"
        :revisions="revisions"
      />

      <!-- Tab 6: KẾT QUẢ & PHÚC KHẢO -->
      <ResultsAppealsTab
        v-else-if="activeTab === 'RESULTS_APPEALS'"
        :project="project"
        :is-owner="isOwner"
        @submit-appeal="handleSubmitAppeal"
        @open-reward-claim="isRewardClaimOpen = true"
      />
    </div>
    <section v-if="activeTab === 'MILESTONES'" class="mt-6 rounded-lg border border-slate-200 bg-white p-5">
      <h2 class="mb-3 font-semibold text-slate-900">Góp ý của cố vấn</h2>
      <p v-if="feedbackError" role="alert" class="text-sm text-red-700">{{ feedbackError }}</p>
      <p v-else-if="feedbacks === null" role="status" class="text-sm text-slate-600">Đang tải góp ý…</p>
      <p v-else-if="feedbacks.length === 0" class="text-sm text-slate-600">Chưa có góp ý nào.</p>
      <ul v-else class="divide-y divide-slate-100">
        <li v-for="feedback in feedbacks" :key="feedback._id" class="py-3">
          <p class="text-sm font-medium text-slate-900">{{ feedback.mentor?.fullName || 'Cố vấn' }}</p>
          <p class="whitespace-pre-wrap break-words text-sm text-slate-700">{{ feedback.content }}</p>
        </li>
      </ul>
    </section>
  </div>

    <!-- 3. MODAL KIỂM TRA TRƯỚC KHI NỘP HỒ SƠ CHÍNH THỨC -->
    <PreSubmissionChecklistModal
      v-model:is-open="isSubmitChecklistModalOpen"
      :project="project"
      :is-submitting="isSubmitting"
      @confirm-submit="handleConfirmFinalSubmit"
    />

    <!-- 4. MODAL YÊU CẦU HỦY ĐỀ TÀI -->
    <ProjectCancellationModal
      v-model:is-open="isCancellationModalOpen"
      :project="project"
      @submitted="handleCancellationSubmitted"
    />

    <!-- 5. MODAL HỒ SƠ NHẬN GIẢI THƯỞNG -->
    <RewardClaimModal
      v-model:is-open="isRewardClaimOpen"
      :project="project"
      @submitted="handleRewardClaimSubmitted"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  ArrowLeft,
  Send,
  AlertCircle,
  RefreshCw,
  Flag,
} from 'lucide-vue-next';
import projectService from '@/services/projectService';
import { useToastStore } from '@/stores/toast';
import {
  getProjectCompetitionMeta,
  formatDateTimeVi,
} from '@/modules/student/utils/studentProjectHelpers';
import ProjectProposalTab from '@/modules/student/components/ProjectProposalTab.vue';
import ProjectMembersTab from '@/modules/student/components/ProjectMembersTab.vue';
import ProjectMilestonesTab from '@/modules/student/components/ProjectMilestonesTab.vue';
import ProjectSubmissionRoundsTab from '@/modules/student/components/ProjectSubmissionRoundsTab.vue';
import ProjectRevisionsTab from '@/modules/student/components/ProjectRevisionsTab.vue';
import PreSubmissionChecklistModal from '@/modules/student/components/PreSubmissionChecklistModal.vue';
import ProjectCancellationModal from '@/modules/student/components/ProjectCancellationModal.vue';
import ResultsAppealsTab from '@/modules/student/components/ResultsAppealsTab.vue';
import RewardClaimModal from '@/modules/student/components/RewardClaimModal.vue';

const route = useRoute();
const router = useRouter();
const toastStore = useToastStore();

const projectId = computed(() => route.params.id);
const activeTab = ref(route.query.tab ? String(route.query.tab).toUpperCase() : 'PROPOSAL');

const projectCompetition = computed(() => getProjectCompetitionMeta(project.value));

// Dữ liệu Đề tài
const project = ref({});
const milestones = ref([]);
const feedbacks = ref(null);
const feedbackError = ref('');

watch([projectId, activeTab], async ([id, tab], _, onCleanup) => {
  if (tab !== 'MILESTONES') return;
  let current = true;
  onCleanup(() => { current = false; });
  feedbacks.value = null;
  feedbackError.value = '';
  try {
    const items = await projectService.getProjectFeedbacks(id);
    if (current) feedbacks.value = items;
  } catch {
    if (current) feedbackError.value = 'Không thể tải góp ý của cố vấn.';
  }
}, { immediate: true });
const revisions = ref([]);
const members = ref([]);
const isOwner = ref(false);
const hasLostProjectAccess = ref(false);

// Trạng thái đơn xin rời nhóm của thành viên
const hasPendingLeaveRequest = ref(false);
const leaveRequestInfo = ref(null);

// Theo dõi đơn hủy đã được gửi để hiển thị trạng thái chỉ đọc cho sinh viên.
const hasPendingCancellationRequest = ref(false);
const cancellationRequestInfo = ref(null);

// Trạng thái Modal Nộp hồ sơ chính thức
const isSubmitting = ref(false);
const isSubmitChecklistModalOpen = ref(false);

// Loading / Lỗi tải chi tiết (không bao giờ im lặng render form rỗng)
const isLoading = ref(true);
const loadError = ref(null);

// Trạng thái Modal hủy đề tài
const isCancellationModalOpen = ref(false);

// Trạng thái Modal nhận giải thưởng
const isRewardClaimOpen = ref(false);

const isProjectActive = computed(() => project.value.status !== 'COMPLETED' && project.value.status !== 'REJECTED');

// --- Tải Dữ liệu ---
function handleProjectAccessError(error_) {
  const status = error_?.response?.status ?? error_?.status;
  if (![403, 404].includes(status)) return false;

  if (!hasLostProjectAccess.value) {
    hasLostProjectAccess.value = true;
    toastStore.add({
      message: 'Bạn không còn quyền truy cập đề tài này. Đang chuyển về danh sách đề tài.',
      type: 'info',
    });
    router.replace({ name: 'student-projects' });
  }
  return true;
}

async function fetchProjectDetails() {
  isLoading.value = true;
  loadError.value = null;
  try {
    const res = await projectService.getProjectById(projectId.value);
    if (res?.success && res.data?.project) {
      project.value = res.data.project;
      isOwner.value = res.data.membership?.role === 'OWNER';
      hasPendingLeaveRequest.value = Boolean(res.data.membership?.hasPendingLeaveRequest);
      leaveRequestInfo.value = res.data.membership?.leaveRequestInfo || null;

      // Cập nhật trạng thái đơn xin hủy đề tài (nếu có)
      if (res.data?.cancellationRequest) {
        hasPendingCancellationRequest.value = Boolean(res.data.cancellationRequest.hasPending);
        cancellationRequestInfo.value = res.data.cancellationRequest.requestInfo || null;
      }
    } else {
      throw new Error(res?.message || 'Không có dữ liệu đề tài.');
    }
  } catch (error_) {
    if (!handleProjectAccessError(error_)) {
      loadError.value = error_.message || 'Không thể tải thông tin đề tài.';
    }
  } finally {
    isLoading.value = false;
  }
}

function retryProjectDetails() {
  fetchProjectDetails();
}

async function fetchMilestones() {
  try {
    const res = await projectService.getMilestones(projectId.value);
    if (res?.success && res.data?.milestones) {
      milestones.value = res.data.milestones;
    }
  } catch (error) {
    handleProjectAccessError(error);
  }
}

async function fetchRevisions() {
  try {
    const res = await projectService.getProjectRevisions(projectId.value);
    if (res?.success && res.data?.revisions) {
      revisions.value = res.data.revisions;
    }
  } catch (error) {
    handleProjectAccessError(error);
  }
}

async function fetchMembers() {
  try {
    const response = await projectService.getProjectMembers(projectId.value);
    if (response?.success && Array.isArray(response.data?.members)) {
      members.value = response.data.members;
      return;
    }
    members.value = [];
    toastStore.add({ message: 'Không thể tải danh sách thành viên của đề tài.', type: 'error' });
  } catch (error) {
    members.value = [];
    if (!handleProjectAccessError(error)) {
      toastStore.add({ message: 'Không thể tải danh sách thành viên của đề tài.', type: 'error' });
    }
  }
}

function handleProposalSaved() {
  return fetchProjectDetails();
}

function handleOwnershipTransferred(updatedProject) {
  const nextOwnerId = updatedProject?.ownerId;
  if (nextOwnerId) {
    members.value = members.value.map((member) => {
      if (String(member.userId) === String(nextOwnerId)) return { ...member, role: 'OWNER' };
      if (member.role === 'OWNER') return { ...member, role: 'MEMBER' };
      return member;
    });
  }

  project.value = {
    ...project.value,
    ownerId: nextOwnerId ?? project.value.ownerId,
    userRole: 'MEMBER',
  };
  isOwner.value = false;
}

async function handleRefreshProjectAndMembers() {
  await fetchProjectDetails();
  await fetchMembers();
}

// Mở Modal Pre-submission Checklist
function handleOpenSubmitChecklistModal() {
  isSubmitChecklistModalOpen.value = true;
}

// Nộp bài chính thức / Nộp bài cuối cùng
async function handleConfirmFinalSubmit() {
  isSubmitting.value = true;
  try {
    const res = await projectService.submitProject(projectId.value);
    if (res?.success) {
      toastStore.add({ message: 'Nộp hồ sơ chính thức thành công!', type: 'success' });
      isSubmitChecklistModalOpen.value = false;
      if (res.data?.project) project.value = res.data.project;

      // Chuyển sang Tab Lịch sử & Biên nhận số để xem kết quả nộp
      activeTab.value = 'REVISIONS';
      await fetchRevisions();
    }
  } catch (error) {
    if (error.response?.data?.code === 'DUPLICATE_PROJECT_REGISTRATION') {
      isSubmitChecklistModalOpen.value = false;
      toastStore.add({
        message: 'Đội đã đăng ký đề tài trùng tên trong cuộc thi này. Bản nháp vẫn được lưu. Hãy xem danh sách đề tài hoặc liên hệ Ban tổ chức.',
        type: 'warning',
      });
      return;
    }
    const errorMsg = error.response?.data?.message || error.message || 'Lỗi nộp bài';
    toastStore.add({ message: errorMsg, type: 'error' });
  } finally {
    isSubmitting.value = false;
  }
}

// Helpers giao diện
function formatDate(d) {
  return formatDateTimeVi(d);
}

/** Tự động đồng bộ lại chi tiết dự án và lịch sử khi nộp sản phẩm thành công */
async function handleSubmissionUpdated() {
  await fetchProjectDetails();
  await fetchRevisions();
}

/** Tự động làm mới dữ liệu ngầm khi sinh viên click chuyển sang Tab Lịch sử và biên nhận */
watch(activeTab, (newTab) => {
  if (newTab === 'REVISIONS') {
    fetchProjectDetails();
    fetchRevisions();
  }
});

async function handleCancellationSubmitted() {
  toastStore.add({ message: 'Đã gửi yêu cầu hủy đề tài. Chờ Ban Quản trị xét duyệt.', type: 'success' });
  isCancellationModalOpen.value = false;
  await fetchProjectDetails();
}

async function handleRewardClaimSubmitted(payload) {
  toastStore.add({ message: 'Đã lưu hồ sơ nhận giải thưởng.', type: 'success' });
  isRewardClaimOpen.value = false;
  await fetchProjectDetails();
}

async function handleSubmitAppeal() {
  // Con kết quả đã gọi API và reload danh sách; trang chỉ lắng nghe sự kiện reload.
}

onMounted(() => {
  fetchProjectDetails();
  fetchMilestones();
  fetchRevisions();
  fetchMembers();
});
</script>
