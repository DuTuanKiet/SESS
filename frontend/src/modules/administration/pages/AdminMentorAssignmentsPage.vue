<template>
  <div class="space-y-5">
    <!-- Thanh tiêu đề trang điều phối cố vấn -->
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div class="min-w-0">
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Điều phối cố vấn</h1>
        <p class="mt-1 text-xs text-slate-500">
          Chọn dự án chưa có cố vấn ở cột trái và phân công cố vấn còn chỉ tiêu hướng dẫn (tối đa 2 dự án/cố vấn).
        </p>
      </div>

      <button
        type="button"
        :disabled="mentorStore.isLoading"
        class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9] disabled:cursor-not-allowed disabled:opacity-40"
        @click="handleRefresh"
      >
        {{ mentorStore.isLoading ? 'Đang đồng bộ...' : 'Làm mới' }}
      </button>
    </div>

    <div
      v-if="mentorStore.errorMessage"
      class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
      role="alert"
    >
      {{ mentorStore.errorMessage }}
    </div>

    <!-- Tab điều hướng các khu vực chức năng -->
    <div
      class="flex flex-wrap gap-2 border-b border-slate-200 px-1 pb-1"
      role="tablist"
      aria-label="Chức năng điều phối cố vấn"
    >
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        role="tab"
        :aria-selected="activeTab === tab.key"
        :class="[
          'cursor-pointer whitespace-nowrap rounded-t-lg px-4 py-2 text-sm font-medium transition',
          activeTab === tab.key
            ? 'bg-white text-[#1E56D9] border-b-2 border-[#1E56D9] shadow-sm'
            : 'text-slate-500 hover:text-slate-800 border-b-2 border-transparent',
        ]"
        @click="activeTab = tab.key"
      >
        {{ tab.label }}
      </button>
    </div>

    <!-- Nội dung theo tab đang chọn -->
    <div v-if="activeTab === 'assignments'">
      <!-- Bố cục 2 cột: Dự án chờ phân công (trái) & Bảng cố vấn/chỉ tiêu (phải) -->
      <div class="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <div class="min-w-0 xl:col-span-5">
          <AdminUnassignedProjectsPanel
            :rows="mentorStore.paginatedUnassignedProjects"
            :filtered-count="mentorStore.filteredUnassignedProjects.length"
            :selected-project-id="mentorStore.selectedProjectId"
            :filters="mentorStore.unassignedFilters"
            :has-filters="mentorStore.hasUnassignedFilters"
            :is-loading="mentorStore.isLoading"
            :page="mentorStore.unassignedPagination.page"
            :page-size="mentorStore.unassignedPagination.pageSize"
            @update-filter="handleUnassignedFilterUpdate"
            @reset-filters="mentorStore.resetUnassignedFilters()"
            @toggle-select="mentorStore.toggleSelectProject"
            @update:page="mentorStore.setUnassignedPage"
            @update:page-size="mentorStore.setUnassignedPageSize"
          />
        </div>

        <div class="min-w-0 xl:col-span-7">
          <AdminMentorsQuotaTable
            :rows="mentorStore.paginatedMentors"
            :filtered-count="mentorStore.filteredMentors.length"
            :availability="mentorStore.availability"
            :selected-project="mentorStore.selectedProject"
            :is-loading="mentorStore.isLoading"
            :page="mentorStore.mentorsPagination.page"
            :page-size="mentorStore.mentorsPagination.pageSize"
            @update:availability="mentorStore.setAvailability"
            @clear-selected-project="mentorStore.clearSelectedProject()"
            @assign="openAssignModal"
            @reassign="openReassignModal"
            @view-history="openHistoryModal"
            @update:page="mentorStore.setMentorsPage"
            @update:page-size="mentorStore.setMentorsPageSize"
          />
        </div>
      </div>
    </div>

    <div v-else-if="activeTab === 'cancellation'">
      <AdminCancellationRequestsPanel
        :is-loading="mentorStore.isLoadingCancellation"
        :page="mentorStore.cancellationPagination.page"
        :page-size="mentorStore.cancellationPagination.pageSize"
        @update:page="mentorStore.setCancellationPage"
        @update:page-size="mentorStore.setCancellationPageSize"
        @review="handleReviewCancellation"
        @load="loadCancellationRequests"
      />
    </div>

    <div v-else-if="activeTab === 'honor'">
      <AdminHonorHistoriesPanel
        :is-loading="mentorStore.isLoadingHonor"
        :page="mentorStore.honorPagination.page"
        :page-size="mentorStore.honorPagination.pageSize"
        @update:page="mentorStore.setHonorPage"
        @update:page-size="mentorStore.setHonorPageSize"
        @create="handleCreateHonor"
        @load="loadHonorHistories"
      />
    </div>

    <AdminAssignMentorModal
      :is-open="assignModal.isOpen"
      :project="mentorStore.selectedProject"
      :mentor="assignModal.mentor"
      :is-submitting="mentorStore.isSubmitting"
      @close="closeAssignModal"
      @submit="handleAssignSubmit"
    />

    <AdminReassignMentorModal
      :is-open="reassignModal.isOpen"
      :project="reassignModal.project"
      :current-mentor="reassignModal.currentMentor"
      :available-mentors="availableReassignMentors"
      :is-submitting="mentorStore.isSubmitting"
      @close="closeReassignModal"
      @submit="handleReassignSubmit"
    />

    <AdminMentorHistoryModal
      :is-open="historyModal.isOpen"
      :project="historyModal.project"
      :entries="historyModal.entries"
      :is-loading="mentorStore.isLoadingHistory"
      @close="closeHistoryModal"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, watch, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useAdminMentorAssignmentsStore } from '@/modules/administration/stores/useAdminMentorAssignmentsStore';
import AdminUnassignedProjectsPanel from '@/modules/administration/components/mentors/AdminUnassignedProjectsPanel.vue';
import AdminMentorsQuotaTable from '@/modules/administration/components/mentors/AdminMentorsQuotaTable.vue';
import AdminAssignMentorModal from '@/modules/administration/components/mentors/AdminAssignMentorModal.vue';
import AdminReassignMentorModal from '@/modules/administration/components/mentors/AdminReassignMentorModal.vue';
import AdminMentorHistoryModal from '@/modules/administration/components/mentors/AdminMentorHistoryModal.vue';
import AdminCancellationRequestsPanel from '@/modules/administration/components/mentors/AdminCancellationRequestsPanel.vue';
import AdminHonorHistoriesPanel from '@/modules/administration/components/mentors/AdminHonorHistoriesPanel.vue';

// Trang điều phối cố vấn chuyển đổi từ StaticFE, điều phối dữ liệu qua Pinia store sẵn sàng cho Live API
const route = useRoute();
const mentorStore = useAdminMentorAssignmentsStore();

const activeTab = ref('assignments');

const tabs = [
  { key: 'assignments', label: 'Phân công cố vấn' },
  { key: 'cancellation', label: 'Đơn xin hủy phân công' },
  { key: 'honor', label: 'Lịch sử vinh danh' },
];

const assignModal = reactive({
  isOpen: false,
  mentor: null,
});

const reassignModal = reactive({
  isOpen: false,
  project: null,
  currentMentor: null,
});

const historyModal = reactive({
  isOpen: false,
  project: null,
  entries: [],
});

const availableReassignMentors = computed(() =>
  mentorStore.getAvailableReassignMentors(reassignModal.currentMentor?.id || '')
);

function handleRefresh() {
  mentorStore.loadMentorAssignments({ silent: false });
}

function handleUnassignedFilterUpdate({ key, value }) {
  mentorStore.setUnassignedFilter(key, value);
}

function openAssignModal(mentor) {
  if (!mentorStore.selectedProject || !mentor) return;
  assignModal.mentor = mentor;
  assignModal.isOpen = true;
}

function closeAssignModal() {
  assignModal.isOpen = false;
  assignModal.mentor = null;
}

async function handleAssignSubmit(payload) {
  const isSuccess = await mentorStore.assignMentor(payload);
  if (isSuccess) {
    closeAssignModal();
  }
}

function openReassignModal({ project, mentor }) {
  if (!project || !mentor) return;
  reassignModal.project = project;
  reassignModal.currentMentor = mentor;
  reassignModal.isOpen = true;
}

function closeReassignModal() {
  reassignModal.isOpen = false;
  reassignModal.project = null;
  reassignModal.currentMentor = null;
}

async function handleReassignSubmit(payload) {
  const isSuccess = await mentorStore.reassignMentor(payload);
  if (isSuccess) {
    closeReassignModal();
  }
}

async function openHistoryModal(project) {
  if (!project) return;
  historyModal.project = project;
  historyModal.entries = [];
  historyModal.isOpen = true;
  historyModal.entries = await mentorStore.fetchProjectAssignmentHistory(project);
}

function closeHistoryModal() {
  historyModal.isOpen = false;
  historyModal.project = null;
  historyModal.entries = [];
}

async function loadCancellationRequests() {
  await mentorStore.loadCancellationRequests({ silent: true });
}

async function handleReviewCancellation({ requestId, status, reviewNote }) {
  await mentorStore.reviewCancellationRequest(requestId, { status, reviewNote });
  await loadCancellationRequests();
}

async function loadHonorHistories() {
  await mentorStore.loadHonorHistories({ silent: true });
}

async function handleCreateHonor(payload) {
  const isSuccess = await mentorStore.createHonorHistory(payload);
  if (isSuccess) {
    await loadHonorHistories();
  }
}

watch(
  () => route.query?.projectId,
  (nextProjectId) => {
    if (nextProjectId) {
      mentorStore.preselectProject(nextProjectId);
    }
  }
);

onMounted(async () => {
  await mentorStore.loadMentorAssignments({ silent: true });
  if (route.query?.projectId) {
    mentorStore.preselectProject(route.query.projectId);
  }
});
</script>
