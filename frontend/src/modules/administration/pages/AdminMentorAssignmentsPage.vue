<template>
  <div class="space-y-5">
    <!-- Thanh tiêu đề trang điều phối cố vấn -->
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div class="min-w-0">
        <h1 class="text-[20px] font-bold tracking-tight text-[#0B2545]">Điều phối cố vấn</h1>
        <p class="mt-1 text-xs text-slate-500">
          Chọn dự án chưa có cố vấn ở cột trái và phân công cố vấn còn chỉ tiêu hướng dẫn (tối đa 2 dự án/cố vấn).
        </p>
      </div>

      <div class="flex items-center gap-2">
        <button type="button" class="gov-btn-secondary" @click="importModal.isOpen = true">Nhập từ Excel</button>
        <button type="button" class="gov-btn-secondary" @click="exportExcel">Xuất Excel {{ exportButtonLabel }}</button>
        <button
          type="button"
          :disabled="mentorStore.isLoading"
          class="gov-btn-secondary"
          @click="handleRefresh"
        >
          {{ mentorStore.isLoading ? 'Đang đồng bộ...' : 'Làm mới' }}
        </button>
      </div>
    </div>

    <div
      v-if="mentorStore.errorMessage"
      class="gov-panel border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
      role="alert"
    >
      {{ mentorStore.errorMessage }}
    </div>

    <!-- Tab điều hướng các khu vực chức năng - dùng AdminSubTabs -->
    <AdminSubTabs
      :tabs="tabs"
      :active-key="activeTab"
      aria-label="Chức năng điều phối cố vấn"
      @update:active-key="activeTab = $event"
    />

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

    <div v-else-if="activeTab === 'assigned'">
      <AdminAssignedProjectsPanel
        :rows="mentorStore.paginatedAssignedProjects"
        :filtered-count="mentorStore.filteredAssignedProjects.length"
        :filters="mentorStore.assignedFilters"
        :has-filters="mentorStore.hasAssignedFilters"
        :is-loading="mentorStore.isLoading"
        :page="mentorStore.assignedPagination.page"
        :page-size="mentorStore.assignedPagination.pageSize"
        @update-filter="setAssignedFilter"
        @reset-filters="mentorStore.resetAssignedFilters()"
        @update:page="mentorStore.setAssignedPage"
        @update:page-size="mentorStore.setAssignedPageSize"
        @view-project="openProjectDetail"
        @reassign="openReassignModal"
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

    <AdminExcelImportModal
      :is-open="importModal.isOpen"
      template-api="/admin/assignments/import-template"
      preview-api="/admin/assignments/import/preview"
      commit-api="/admin/assignments/import/commit"
      :columns="[
        { key: 'projectCode', label: 'Mã dự án' },
        { key: 'email', label: 'Email Giảng viên/Giám khảo' },
        { key: 'role', label: 'Vai trò phân công' },
      ]"
      @close="importModal.isOpen = false"
      @committed="onImportCommitted"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, watch, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useToastStore } from '@/stores/toast';
import { useAdminMentorAssignmentsStore } from '@/modules/administration/stores/useAdminMentorAssignmentsStore';
import AdminSubTabs from '@/modules/administration/common/components/ui/AdminSubTabs.vue';
import AdminUnassignedProjectsPanel from '@/modules/administration/components/mentors/AdminUnassignedProjectsPanel.vue';
import AdminAssignedProjectsPanel from '@/modules/administration/components/mentors/AdminAssignedProjectsPanel.vue';
import AdminMentorsQuotaTable from '@/modules/administration/components/mentors/AdminMentorsQuotaTable.vue';
import AdminAssignMentorModal from '@/modules/administration/components/mentors/AdminAssignMentorModal.vue';
import AdminReassignMentorModal from '@/modules/administration/components/mentors/AdminReassignMentorModal.vue';
import AdminMentorHistoryModal from '@/modules/administration/components/mentors/AdminMentorHistoryModal.vue';
import AdminCancellationRequestsPanel from '@/modules/administration/components/mentors/AdminCancellationRequestsPanel.vue';
import AdminHonorHistoriesPanel from '@/modules/administration/components/mentors/AdminHonorHistoriesPanel.vue';
import AdminExcelImportModal from '@/modules/administration/common/components/AdminExcelImportModal.vue';
import { downloadAdminExcel, adminService } from '@/modules/administration/composables/useAdminExcelExport';

// Trang điều phối cố vấn chuyển đổi từ StaticFE, điều phối dữ liệu qua Pinia store sẵn sàng cho Live API
const route = useRoute();
const toastStore = useToastStore();
const mentorStore = useAdminMentorAssignmentsStore();

const activeTab = ref('assignments');

const tabs = [
  { key: 'assignments', label: 'Phân công cố vấn' },
  { key: 'assigned', label: 'Dự án đã phân công' },
  { key: 'cancellation', label: 'Đơn xin hủy phân công' },
  { key: 'honor', label: 'Lịch sử vinh danh' },
];

const exportButtonLabel = computed(() => {
  switch (activeTab.value) {
    case 'assignments':
      return 'Phân công cố vấn';
    case 'assigned':
      return 'Dự án đã phân công';
    case 'cancellation':
      return 'Đơn xin hủy phân công';
    case 'honor':
      return 'Lịch sử vinh danh';
    default:
      return '';
  }
});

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

const importModal = reactive({ isOpen: false });

async function onImportCommitted() {
  importModal.isOpen = false;
  await mentorStore.loadMentorAssignments({ silent: true });
}

async function exportExcel() {
  try {
    const params =
      activeTab.value === 'assigned'
        ? {
            keyword: mentorStore.assignedFilters?.keyword || undefined,
            tab: 'assigned',
          }
        : {
            keyword: mentorStore.unassignedFilters?.keyword || undefined,
            faculty: mentorStore.unassignedFilters?.faculty || undefined,
            status: mentorStore.unassignedFilters?.status || undefined,
          };
    await downloadAdminExcel(
      () => adminService.exportMentorsExcel(params),
      `Phan_cong_co_van_${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  } catch (err) {
    toastStore.add({ message: err?.response?.data?.message || err.message || 'Xuất ra Excel thất bại.', type: 'error' });
  }
}

const availableReassignMentors = computed(() =>
  mentorStore.getAvailableReassignMentors(reassignModal.currentMentor?.id || '')
);

function handleRefresh() {
  mentorStore.loadMentorAssignments({ silent: false });
}

function handleUnassignedFilterUpdate({ key, value }) {
  mentorStore.setUnassignedFilter(key, value);
}

function setAssignedFilter({ key, value }) {
  mentorStore.setAssignedFilter(key, value);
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

function openProjectDetail(project) {
  if (!project) return;
  const code = project?.code || project?.id || '';
  const title = project?.title || project?.name || 'Dự án';
  toastStore.add({
    message: `Xem chi tiết dự án ${code} — ${title}`,
    type: 'info',
  });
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
