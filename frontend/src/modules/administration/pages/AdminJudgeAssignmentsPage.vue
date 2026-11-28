<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="min-w-0">
        <h1 class="text-[20px] font-bold tracking-tight text-[#0B2545]">Chấm điểm & Phúc khảo</h1>
        <p class="mt-1 text-sm text-slate-500">
          Quản lý hội đồng, phân công phiếu chấm, điều chuyển giám khảo và lưu lịch sử điều chỉnh điểm.
        </p>
      </div>
      <div class="flex items-center gap-2">
        <button
          type="button"
          class="gov-btn-secondary"
          @click="exportExcel"
        >
          <svg class="h-3.5 w-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M3 14h18M3 18h18M7 10v8M11 10v8M15 10v8"/></svg>
          Xuất Excel {{ exportButtonLabel }}
        </button>
      </div>
    </div>

    <AdminSubTabs
      :tabs="tabs"
      :active-key="activeTab"
      aria-label="Phân hệ Chấm điểm và Phúc khảo"
      @update:active-key="handleTabChange"
    />

    <AdminSmoothTabTransition>
      <component
        :is="activeTabComponent"
        :key="activeTab"
        @create-council="openModal('council-form')"
        @view-council="openModal('council-detail', { councilId: $event })"
        @edit-council="handleEditCouncil"
        @assign-round="handleAssignRound"
        @create-emergency="openModal('emergency')"
        @create-override="openModal('override')"
        @revoke="handleRevokeRequest"
        @view-project="openProject"
      />
    </AdminSmoothTabTransition>

    <!-- Giữ các modal gắn sẵn qua :is-open để AdminModal chạy đủ hiệu ứng chuyển cảnh enter/leave -->
    <AdminJudgingCouncilFormModal
      :is-open="modal.key === 'council-form'"
      :council-id="modal.payload.councilId || ''"
      @close="closeModal"
      @saved="closeModal"
    />
    <AdminJudgingCouncilDetailModal
      :is-open="modal.key === 'council-detail'"
      :council-id="lastCouncilDetailId"
      @close="closeModal"
      @edit-council="handleEditCouncil"
      @assign-round="handleAssignRound"
      @view-project="openProject"
    />
    <AdminJudgingAssignRoundModal
      :is-open="modal.key === 'assign-round'"
      :council-id="modal.payload.councilId || ''"
      @close="closeModal"
      @saved="closeModal"
    />
    <AdminJudgingEmergencyModal
      :is-open="modal.key === 'emergency'"
      @close="closeModal"
      @saved="closeModal"
    />
    <AdminJudgingOverrideModal
      :is-open="modal.key === 'override'"
      @close="closeModal"
      @saved="closeModal"
    />
    <AdminJudgingRevokeModal
      :is-open="modal.key === 'revoke'"
      :kind="modal.payload.kind"
      :record-id="modal.payload.recordId"
      @close="closeModal"
      @saved="closeModal"
    />
    <AdminProjectDetailModal
      :is-open="modal.key === 'project'"
      :project="selectedProject"
      :competition-code="selectedCompetition?.code || ''"
      @close="closeModal"
      @open-attachment="handleOpenAttachment"
      @download-deliverable="handleDownloadDeliverable"
      @trigger-action="handleProjectAction"
    />
  </div>
</template>

<script setup>
import { computed, ref, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useToastStore } from '@/stores/toast';
import AdminProjectDetailModal from '@/modules/administration/common/components/projects/AdminProjectDetailModal.vue';
import AdminSubTabs from '@/modules/administration/common/components/ui/AdminSubTabs.vue';
import AdminSmoothTabTransition from '@/modules/administration/common/components/ui/AdminSmoothTabTransition.vue';
import AdminJudgingAssignRoundModal from '@/modules/administration/components/judging/AdminJudgingAssignRoundModal.vue';
import AdminJudgingAssignmentsTab from '@/modules/administration/components/judging/AdminJudgingAssignmentsTab.vue';
import AdminJudgingCouncilDetailModal from '@/modules/administration/components/judging/AdminJudgingCouncilDetailModal.vue';
import AdminJudgingCouncilFormModal from '@/modules/administration/components/judging/AdminJudgingCouncilFormModal.vue';
import AdminJudgingCouncilsTab from '@/modules/administration/components/judging/AdminJudgingCouncilsTab.vue';
import AdminJudgingEmergenciesTab from '@/modules/administration/components/judging/AdminJudgingEmergenciesTab.vue';
import AdminJudgingEmergencyModal from '@/modules/administration/components/judging/AdminJudgingEmergencyModal.vue';
import AdminJudgingOverrideModal from '@/modules/administration/components/judging/AdminJudgingOverrideModal.vue';
import AdminJudgingOverridesTab from '@/modules/administration/components/judging/AdminJudgingOverridesTab.vue';
import AdminJudgingRevokeModal from '@/modules/administration/components/judging/AdminJudgingRevokeModal.vue';
import { useAdminJudgingStore } from '@/modules/administration/stores/useAdminJudgingStore';
import { downloadAdminExcel, adminService } from '@/modules/administration/composables/useAdminExcelExport';

const route = useRoute();
const router = useRouter();
const toastStore = useToastStore();
const judgingStore = useAdminJudgingStore();

const tabs = [
  { key: 'judging-councils', label: 'Hội đồng giám khảo' },
  { key: 'judging-assign', label: 'Phân công chấm vòng thi' },
  { key: 'judging-emergency', label: 'Điều chuyển khẩn cấp' },
  { key: 'judging-override', label: 'Điều chỉnh điểm' },
];
const defaultTab = 'judging-councils';
const activeTab = ref(defaultTab);

const exportButtonLabel = computed(() => {
  switch (activeTab.value) {
    case 'judging-councils':
      return 'Hội đồng giám khảo';
    case 'judging-assign':
      return 'Phân công chấm';
    case 'judging-emergency':
      return 'Điều chuyển khẩn cấp';
    case 'judging-override':
      return 'Điều chỉnh điểm';
    default:
      return 'Phân công giám khảo';
  }
});

const modal = ref({ key: '', payload: {} });
const lastCouncilDetailId = ref('');

const activeTabComponent = computed(() => {
  const components = {
    'judging-councils': AdminJudgingCouncilsTab,
    'judging-assign': AdminJudgingAssignmentsTab,
    'judging-emergency': AdminJudgingEmergenciesTab,
    'judging-override': AdminJudgingOverridesTab,
  };
  return components[activeTab.value] || AdminJudgingCouncilsTab;
});
const selectedProject = computed(() =>
  judgingStore.getProjectByIdOrCode(modal.value.payload.projectId)
);
const selectedCompetition = computed(() =>
  judgingStore.competitions.find((item) => item.id === selectedProject.value?.competitionId)
);

// Query giữ tab đang chọn khi mở trực tiếp từ Tổng quan và khi dùng Back/Forward.
watch(
  () => route.query.tab,
  (queryTab) => {
    activeTab.value = tabs.some((tab) => tab.key === queryTab) ? queryTab : defaultTab;
  },
  { immediate: true }
);

// Tải dữ liệu thật khi vào trang và lắng nghe lỗi từ BE để hiển thị cảnh báo rõ ràng.
  onMounted(() => {
    judgingStore.loadJudgingData();
  });

  watch(
    () => judgingStore.apiError,
    (err) => {
      if (err) {
        toastStore.add({ type: 'error', message: err.message || 'Lỗi tải dữ liệu từ máy chủ.' });
      }
    }
  );

  async function exportExcel() {
    try {
      const params = {};
      
      switch (activeTab.value) {
        case 'judging-councils':
          params.keyword = judgingStore.councilFilters?.keyword || undefined;
          params.status = judgingStore.councilFilters?.status || undefined;
          break;
        case 'judging-assign':
          params.councilId = judgingStore.assignmentFilters?.councilId || undefined;
          params.roundId = judgingStore.assignmentFilters?.roundId || undefined;
          params.keyword = judgingStore.assignmentFilters?.keyword || undefined;
          break;
        case 'judging-emergency':
          params.councilId = judgingStore.emergencyFilters?.councilId || undefined;
          params.keyword = judgingStore.emergencyFilters?.keyword || undefined;
          params.status = judgingStore.emergencyFilters?.status || undefined;
          break;
        case 'judging-override':
          params.councilId = judgingStore.overrideFilters?.councilId || undefined;
          params.keyword = judgingStore.overrideFilters?.keyword || undefined;
          params.status = judgingStore.overrideFilters?.status || undefined;
          break;
      }
      
      await downloadAdminExcel(() => adminService.exportJudgeAssignmentsExcel(params), `Phan_cong_giam_khao_${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch (err) {
      toastStore.add({ message: err?.response?.data?.message || err.message || 'Xuất phân công giám khảo ra Excel thất bại.', type: 'error' });
    }
  }

  function openModal(key, payload = {}) {
  if (key === 'council-detail') {
    lastCouncilDetailId.value = payload.councilId || '';
  }
  modal.value = { key, payload };
}

function closeModal() {
  // Giữ payload khi đóng để nội dung modal chi tiết không biến mất đột ngột trong lúc fade-out 150ms
  modal.value = { ...modal.value, key: '' };
}

async function handleTabChange(tabKey) {
  if (!tabs.some((tab) => tab.key === tabKey) || tabKey === activeTab.value) return;
  const query = { ...route.query };
  if (tabKey === defaultTab) delete query.tab;
  else query.tab = tabKey;
  await router.push({ query: Object.keys(query).length ? query : undefined });
}

function handleEditCouncil(councilId) {
  closeModal();
  openModal('council-form', { councilId });
}

async function handleAssignRound(councilId = '') {
  closeModal();
  const council = judgingStore.councils.find((item) => item.id === councilId);
  if (council) {
    judgingStore.setFilter(
      'assignmentsRoundKey',
      `${council.competitionId}:${council.roundNumber}`
    );
  }
  if (activeTab.value !== 'judging-assign') await handleTabChange('judging-assign');
  openModal('assign-round', { councilId });
}

function handleRevokeRequest(payload) {
  if (!payload?.kind || !payload?.recordId) return;
  openModal('revoke', payload);
}

function openProject(projectId) {
  if (!judgingStore.getProjectByIdOrCode(projectId)) return;
  openModal('project', { projectId });
}

function handleOpenAttachment(attachment) {
  if (!attachment) return;
  toastStore.add({ type: 'info', message: `Mở tệp thuyết minh: ${attachment.name}` });
}

function handleDownloadDeliverable(item) {
  if (!item) return;
  toastStore.add({ type: 'info', message: `Tải về: ${item.name}` });
}

function handleProjectAction({ action, project }) {
  if (!project || !action) return;
  closeModal();
  router.push({ path: '/admin/projects', query: { projectId: project.id, action } });
}
</script>
