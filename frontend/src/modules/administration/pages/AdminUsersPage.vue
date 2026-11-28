<template>
  <div class="space-y-5">
    <!-- Thanh tiêu đề -->
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div class="min-w-0">
        <h1 class="text-[20px] font-bold tracking-tight text-[#0B2545]">Quản lý tài khoản & Danh sách đủ điều kiện</h1>
        <p class="mt-1 text-sm text-slate-500">
          Cấp tài khoản, phân quyền và quản lý danh sách Sinh viên, Giảng viên cố vấn, Ban Giám khảo tham gia cuộc thi.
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

    <div
      v-if="usersStore.errorMessage"
      class="gov-panel border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
      role="alert"
    >
      {{ usersStore.errorMessage }}
    </div>

    <!-- Dải chỉ số thống kê .gov-metric-strip: 4 khoang đồng nhất màu #0B1F3A -->
    <div class="gov-metric-strip">
      <div>
        <div class="metric-label">Tài khoản hệ thống</div>
        <div class="metric-value">{{ kpi.activeUsers }}<span class="text-base font-semibold text-slate-400">/{{ kpi.manageableTotal }}</span></div>
        <div class="metric-subtext">{{ kpi.activeUsers }} đang hoạt động · {{ kpi.suspendedUsers || 0 }} chờ kích hoạt</div>
      </div>
      <div>
        <div class="metric-label">Sinh viên đủ điều kiện</div>
        <div class="metric-value">{{ kpi.linkedStudents }}<span class="text-base font-semibold text-slate-400">/{{ kpi.studentWhitelistTotal }}</span></div>
        <div class="metric-subtext">{{ kpi.linkedStudents }} đã cấp tài khoản · {{ kpi.unlinkedStudents }} chưa cấp</div>
      </div>
      <div>
        <div class="metric-label">Giảng viên cố vấn</div>
        <div class="metric-value">{{ kpi.mentorCount || 0 }}<span class="text-base font-semibold text-slate-400">/{{ kpi.mentorTotal || 0 }}</span></div>
        <div class="metric-subtext">{{ kpi.mentorCount || 0 }} giảng viên · {{ kpi.activeMentorProjects || 0 }} đang hướng dẫn dự án</div>
      </div>
      <div>
        <div class="metric-label">Ban Giám khảo</div>
        <div class="metric-value">{{ kpi.linkedJudges }}<span class="text-base font-semibold text-slate-400">/{{ kpi.judgeWhitelistTotal }}</span></div>
        <div class="metric-subtext">{{ kpi.linkedJudges }} thành viên · {{ kpi.ndaAcceptedCount }} đã ký cam kết bảo mật</div>
      </div>
    </div>

    <!-- Thanh chuyển 4 tab ngang hàng -->
    <AdminSubTabs
      :tabs="subTabs"
      :active-key="usersStore.activeTab"
      aria-label="Phân mục quản lý tài khoản và danh sách duyệt"
      @update:active-key="usersStore.setActiveTab"
    />

    <AdminSmoothTabTransition>
      <AdminAccountsTab
        v-if="usersStore.activeTab === 'users-accounts'"
        key="users-accounts"
        :rows="usersStore.paginatedAccounts"
        :total-count="usersStore.manageableUsers.length"
        :filtered-count="usersStore.filteredAccounts.length"
        :filters="usersStore.accountFilters"
        :has-filters="usersStore.hasAccountFilters"
        :unit-options="usersStore.userFilterUnits"
        :selected-ids="usersStore.selectedIds.users"
        :page="usersStore.pagination.users.page"
        :page-size="usersStore.pagination.users.pageSize"
        @update-filter="(patch) => handleFilterUpdate(usersStore.accountFilters, patch)"
        @reset-filters="usersStore.resetDirectoryFilters('users')"
        @toggle-select-row="({ id, checked }) => usersStore.toggleSelectRow('users', id, checked)"
        @toggle-select-all="(checked) => usersStore.toggleSelectAllOnPage('users', checked)"
        @clear-selection="usersStore.clearSelection('users')"
        @bulk-status="(status) => openStatusConfirm(usersStore.selectedIds.users, status)"
        @view-detail="(id) => openUserDetail(id)"
        @create-user="openCreateUser()"
        @open-import="openImportModal()"
        @export-excel="usersStore.exportUsersExcelBackend"
        @update:page="(p) => usersStore.setPage('users', p)"
        @update:page-size="(s) => usersStore.setPageSize('users', s)"
      />

      <AdminStudentWhitelistTab
        v-else-if="usersStore.activeTab === 'users-students'"
        key="users-students"
        :rows="usersStore.paginatedStudents"
        :total-count="usersStore.studentWhitelist.length"
        :filtered-count="usersStore.filteredStudents.length"
        :filters="usersStore.studentFilters"
        :has-filters="usersStore.hasStudentFilters"
        :faculty-options="usersStore.studentFilterFaculties"
        :user-by-email-map="usersStore.userByEmailMap"
        :selected-ids="usersStore.selectedIds.students"
        :page="usersStore.pagination.students.page"
        :page-size="usersStore.pagination.students.pageSize"
        @update-filter="(patch) => handleFilterUpdate(usersStore.studentFilters, patch)"
        @reset-filters="usersStore.resetDirectoryFilters('students')"
        @toggle-select-row="
          ({ id, checked }) => usersStore.toggleSelectRow('students', id, checked)
        "
        @toggle-select-all="(checked) => usersStore.toggleSelectAllOnPage('students', checked)"
        @clear-selection="usersStore.clearSelection('students')"
        @bulk-provision="handleBulkProvision('students')"
        @bulk-delete="openWhitelistDelete('students', usersStore.selectedIds.students)"
        @quick-provision="(id) => handleQuickProvision('students', id)"
        @view-user="(id) => openUserDetail(id)"
        @add-student="openStudentWhitelistModal(null)"
        @edit-student="(id) => openStudentWhitelistModal(id)"
        @delete-student="(id) => openWhitelistDelete('students', [id])"
        @open-import="openImportModal()"
        @export-excel="usersStore.exportStudentsExcelBackend"
        @update:page="(p) => usersStore.setPage('students', p)"
        @update:page-size="(s) => usersStore.setPageSize('students', s)"
      />

      <AdminMentorsTab
        v-else-if="usersStore.activeTab === 'users-mentors'"
        key="users-mentors"
        :rows="usersStore.paginatedMentors"
        :total-count="usersStore.mentors.length"
        :filtered-count="usersStore.filteredMentors.length"
        :filters="usersStore.mentorFilters"
        :has-filters="usersStore.hasMentorFilters"
        :faculty-options="usersStore.mentorFilterFaculties"
        :selected-ids="usersStore.selectedIds.mentors"
        :page="usersStore.pagination.mentors.page"
        :page-size="usersStore.pagination.mentors.pageSize"
        @update-filter="(patch) => handleFilterUpdate(usersStore.mentorFilters, patch)"
        @reset-filters="usersStore.resetDirectoryFilters('mentors')"
        @toggle-select-row="({ id, checked }) => usersStore.toggleSelectRow('mentors', id, checked)"
        @toggle-select-all="(checked) => usersStore.toggleSelectAllOnPage('mentors', checked)"
        @clear-selection="usersStore.clearSelection('mentors')"
        @bulk-status="(status) => openMentorStatusConfirm(usersStore.selectedIds.mentors, status)"
        @view-detail="(id) => openMentorDetail(id)"
        @add-mentor="openMentorFormModal(null)"
        @open-import="openImportModal()"
        @export-excel="usersStore.exportMentorsExcelBackend"
        @update:page="(p) => usersStore.setPage('mentors', p)"
        @update:page-size="(s) => usersStore.setPageSize('mentors', s)"
      />

      <AdminJudgeWhitelistTab
        v-else
        key="users-judges"
        :rows="usersStore.paginatedJudges"
        :total-count="usersStore.judges.length"
        :filtered-count="usersStore.filteredJudges.length"
        :filters="usersStore.judgeFilters"
        :has-filters="usersStore.hasJudgeFilters"
        :unit-options="usersStore.judgeFilterUnits"
        :user-by-email-map="usersStore.userByEmailMap"
        :selected-ids="usersStore.selectedIds.judges"
        :page="usersStore.pagination.judges.page"
        :page-size="usersStore.pagination.judges.pageSize"
        @update-filter="(patch) => handleFilterUpdate(usersStore.judgeFilters, patch)"
        @reset-filters="usersStore.resetDirectoryFilters('judges')"
        @toggle-select-row="({ id, checked }) => usersStore.toggleSelectRow('judges', id, checked)"
        @toggle-select-all="(checked) => usersStore.toggleSelectAllOnPage('judges', checked)"
        @clear-selection="usersStore.clearSelection('judges')"
        @bulk-provision="handleBulkProvision('judges')"
        @bulk-delete="openWhitelistDelete('judges', usersStore.selectedIds.judges)"
        @quick-provision="(id) => handleQuickProvision('judges', id)"
        @view-user="(id) => openUserDetail(id)"
        @add-judge="openJudgeWhitelistModal(null)"
        @edit-judge="(id) => openJudgeWhitelistModal(id)"
        @delete-judge="(id) => openWhitelistDelete('judges', [id])"
        @open-import="openImportModal()"
        @export-excel="usersStore.exportJudgesExcelBackend"
        @update:page="(p) => usersStore.setPage('judges', p)"
        @update:page-size="(s) => usersStore.setPageSize('judges', s)"
      />
    </AdminSmoothTabTransition>

    <!-- Hệ thống Modals quản trị tài khoản, whitelist, mentor và trình nhập Excel/CSV -->
    <AdminUserFormModal
      :is-open="userFormModal.isOpen"
      :user="userFormModal.user"
      :prefill="userFormModal.prefill"
      :unit-options="usersStore.unitOptions"
      :student-whitelist="usersStore.studentWhitelist"
      :judge-whitelist="usersStore.judges"
      :is-submitting="usersStore.isSubmitting"
      @close="closeUserFormModal"
      @submit="handleUserFormSubmit"
    />

    <AdminUserDetailModal
      :is-open="Boolean(viewingUserId)"
      :detail-data="detailModalContext"
      @close="viewingUserId = ''"
      @edit="handleDetailEdit"
      @reset-password="handleDetailResetPassword"
      @toggle-status="handleDetailToggleStatus"
    />

    <AdminUserResetPasswordModal
      :is-open="Boolean(resetPasswordTarget)"
      :user="resetPasswordTarget"
      :is-submitting="usersStore.isSubmitting"
      @close="resetPasswordTarget = null"
      @submit="handleResetPasswordSubmit"
    />

    <AdminUserStatusConfirmModal
      :is-open="statusConfirmModal.isOpen"
      :targets="statusConfirmModal.targets"
      :forced-status="statusConfirmModal.forcedStatus"
      :skipped-protected="statusConfirmModal.skippedProtected"
      :is-submitting="usersStore.isSubmitting"
      @close="closeStatusConfirmModal"
      @submit="handleStatusConfirmSubmit"
    />

    <AdminStudentWhitelistModal
      :is-open="studentModal.isOpen"
      :student="studentModal.student"
      :faculty-options="usersStore.activeFaculties"
      :is-submitting="usersStore.isSubmitting"
      @close="closeStudentModal"
      @submit="handleStudentModalSubmit"
    />

    <AdminJudgeWhitelistModal
      :is-open="judgeModal.isOpen"
      :judge="judgeModal.judge"
      :unit-options="usersStore.unitOptions"
      :is-submitting="usersStore.isSubmitting"
      @close="closeJudgeModal"
      @submit="handleJudgeModalSubmit"
    />

    <AdminMentorFormModal
      :is-open="mentorFormModal.isOpen"
      :mentor="mentorFormModal.mentor"
      :faculty-options="usersStore.activeFaculties"
      :is-submitting="usersStore.isSubmitting"
      @close="closeMentorFormModal"
      @submit="handleMentorFormSubmit"
    />

    <AdminMentorDetailModal
      :is-open="Boolean(viewingMentorId)"
      :mentor="viewingMentorDetail"
      @close="viewingMentorId = ''"
      @edit="handleMentorDetailEdit"
      @toggle-status="handleMentorDetailToggleStatus"
    />

    <AdminMentorStatusConfirmModal
      :is-open="mentorStatusConfirmModal.isOpen"
      :targets="mentorStatusConfirmModal.targets"
      :forced-status="mentorStatusConfirmModal.forcedStatus"
      :is-submitting="usersStore.isSubmitting"
      @close="closeMentorStatusConfirmModal"
      @submit="handleMentorStatusConfirmSubmit"
    />

    <AdminWhitelistDeleteModal
      :is-open="deleteModal.isOpen"
      :kind="deleteModal.kind"
      :targets="deleteModalTargets"
      :linked-count="deleteModalLinkedCount"
      :is-submitting="usersStore.isSubmitting"
      @close="closeWhitelistDeleteModal"
      @confirm="handleWhitelistDeleteConfirm"
    />

    <BulkUserImportModal
      :is-open="importModal.isOpen"
      :existing-users="usersStore.users"
      :student-whitelist="usersStore.studentWhitelist"
      :judge-whitelist="usersStore.judges"
      :mentor-whitelist="usersStore.mentors"
      :import-mode="importMode"
      :completed-result="importModal.completedResult"
      :is-submitting="usersStore.isSubmitting"
      @close="closeImportModal"
      @submit="handleImportSubmit"
      @export-credentials="(fmt) => usersStore.exportDirectory('users', 'credentials', fmt)"
      @export-errors="(ctx) => usersStore.exportDirectory('users', 'errors', 'xlsx', ctx)"
      @export-template="handleExportTemplate"
    />

    <AdminBulkCredentialsModal
      :is-open="bulkCredentialsModal.isOpen"
      :issued="bulkCredentialsModal.issued"
      @close="bulkCredentialsModal.isOpen = false"
      @export="(fmt) => usersStore.exportDirectory('users', 'credentials', fmt)"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useToastStore } from '@/stores/toast';
import { useAdminUsersStore } from '@/modules/administration/stores/useAdminUsersStore';
import AdminSubTabs from '@/modules/administration/common/components/ui/AdminSubTabs.vue';
import AdminSmoothTabTransition from '@/modules/administration/common/components/ui/AdminSmoothTabTransition.vue';
import AdminAccountsTab from '@/modules/administration/components/users/AdminAccountsTab.vue';
import AdminStudentWhitelistTab from '@/modules/administration/components/users/AdminStudentWhitelistTab.vue';
import AdminMentorsTab from '@/modules/administration/components/users/AdminMentorsTab.vue';
import AdminJudgeWhitelistTab from '@/modules/administration/components/users/AdminJudgeWhitelistTab.vue';
import AdminUserFormModal from '@/modules/administration/components/users/AdminUserFormModal.vue';
import AdminUserDetailModal from '@/modules/administration/components/users/AdminUserDetailModal.vue';
import AdminUserResetPasswordModal from '@/modules/administration/components/users/AdminUserResetPasswordModal.vue';
import AdminUserStatusConfirmModal from '@/modules/administration/components/users/AdminUserStatusConfirmModal.vue';
import AdminStudentWhitelistModal from '@/modules/administration/components/users/AdminStudentWhitelistModal.vue';
import AdminJudgeWhitelistModal from '@/modules/administration/components/users/AdminJudgeWhitelistModal.vue';
import AdminMentorFormModal from '@/modules/administration/components/users/AdminMentorFormModal.vue';
import AdminMentorDetailModal from '@/modules/administration/components/users/AdminMentorDetailModal.vue';
import AdminMentorStatusConfirmModal from '@/modules/administration/components/users/AdminMentorStatusConfirmModal.vue';
import AdminWhitelistDeleteModal from '@/modules/administration/components/users/AdminWhitelistDeleteModal.vue';
import BulkUserImportModal from '@/modules/administration/components/users/BulkUserImportModal.vue';
import AdminBulkCredentialsModal from '@/modules/administration/components/users/AdminBulkCredentialsModal.vue';

// Trang Quản lý tài khoản & Danh sách duyệt chuyển đổi từ StaticFE, điều phối 4 tab & modal qua Pinia store
const route = useRoute();
const toastStore = useToastStore();
const usersStore = useAdminUsersStore();

const subTabs = [
  { key: 'users-accounts', label: 'Tất cả tài khoản' },
  { key: 'users-students', label: 'Sinh viên đủ điều kiện' },
  { key: 'users-mentors', label: 'Giảng viên cố vấn' },
  { key: 'users-judges', label: 'Ban Giám khảo' },
];

const exportButtonLabel = computed(() => {
  switch (usersStore.activeTab) {
    case 'users-accounts':
      return 'Tài khoản';
    case 'users-students':
      return 'Sinh viên';
    case 'users-mentors':
      return 'GV cố vấn';
    case 'users-judges':
      return 'Giám khảo';
    default:
      return '';
  }
});

const importMode = computed(() => {
  switch (usersStore.activeTab) {
    case 'users-students':
      return 'STUDENT_WHITELIST';
    case 'users-mentors':
      return 'MENTOR';
    case 'users-judges':
      return 'JUDGE_WHITELIST';
    default:
      return 'ALL_USERS';
  }
});

const kpi = computed(() => usersStore.kpiStats);

async function exportExcel() {
  try {
    switch (usersStore.activeTab) {
      case 'users-accounts':
        await usersStore.exportUsersExcelBackend();
        break;
      case 'users-students':
        await usersStore.exportStudentsExcelBackend();
        break;
      case 'users-mentors':
        await usersStore.exportMentorsExcelBackend();
        break;
      case 'users-judges':
        await usersStore.exportJudgesExcelBackend();
        break;
    }
  } catch (err) {
    // Error already handled in store
  }
}

const userFormModal = reactive({
  isOpen: false,
  user: null,
  prefill: null,
});

const mentorFormModal = reactive({
  isOpen: false,
  mentor: null,
});

const viewingUserId = ref('');
const viewingMentorId = ref('');
const resetPasswordTarget = ref(null);

const statusConfirmModal = reactive({
  isOpen: false,
  targets: [],
  forcedStatus: '',
  skippedProtected: false,
  returnToDetailId: '',
});

const mentorStatusConfirmModal = reactive({
  isOpen: false,
  targets: [],
  forcedStatus: '',
});

const studentModal = reactive({
  isOpen: false,
  student: null,
});

const judgeModal = reactive({
  isOpen: false,
  judge: null,
});

const deleteModal = reactive({
  isOpen: false,
  kind: 'students',
  ids: [],
});

const importModal = reactive({
  isOpen: false,
  completedResult: null,
});

const bulkCredentialsModal = reactive({
  isOpen: false,
  issued: [],
});

const detailModalContext = computed(() =>
  viewingUserId.value ? usersStore.getUserDetailContext(viewingUserId.value) : null
);

const viewingMentorDetail = computed(() =>
  viewingMentorId.value ? usersStore.getMentorDetailContext(viewingMentorId.value) : null
);

const deleteModalTargets = computed(() => {
  const idSet = new Set(deleteModal.ids);
  let source;
  if (deleteModal.kind === 'students') source = usersStore.studentWhitelist;
  else if (deleteModal.kind === 'judges') source = usersStore.judges;
  else if (deleteModal.kind === 'mentors') source = usersStore.mentors;
  else source = usersStore.users;
  return source.filter((item) => idSet.has(item.id));
});

const deleteModalLinkedCount = computed(
  () =>
    deleteModalTargets.value.filter((item) =>
      usersStore.userByEmailMap.has(String(item.email || '').toLowerCase())
    ).length
);

function handleFilterUpdate(targetFilters, { key, value }) {
  if (key in targetFilters) {
    targetFilters[key] = value;
  }
}

function openCreateUser(prefill = null) {
  userFormModal.user = null;
  userFormModal.prefill = prefill;
  userFormModal.isOpen = true;
}

function openEditUser(userId) {
  const target = usersStore.findUserByIdOrEmail(userId);
  if (!target || usersStore.isProtectedAdmin(target)) {
    toastStore.add({
      message: 'Tài khoản Quản trị viên được bảo vệ, không thể chỉnh sửa tại màn hình này.',
      type: 'warning',
    });
    return;
  }
  userFormModal.user = target;
  userFormModal.prefill = null;
  userFormModal.isOpen = true;
}

function closeUserFormModal() {
  userFormModal.isOpen = false;
  userFormModal.user = null;
  userFormModal.prefill = null;
}

async function handleUserFormSubmit(payload) {
  const isSuccess = userFormModal.user
    ? await usersStore.updateUser(userFormModal.user.id, payload)
    : await usersStore.createUser(payload);
  if (isSuccess) {
    closeUserFormModal();
  }
}

function openUserDetail(userId) {
  viewingUserId.value = String(userId || '');
}

function handleDetailEdit(userId) {
  viewingUserId.value = '';
  openEditUser(userId);
}

function openResetPassword(userId) {
  const target = usersStore.findUserByIdOrEmail(userId);
  if (!target || usersStore.isProtectedAdmin(target)) {
    toastStore.add({
      message: 'Không thể cấp lại mật khẩu tài khoản Quản trị viên tại màn hình này.',
      type: 'warning',
    });
    return;
  }
  resetPasswordTarget.value = target;
}

function handleDetailResetPassword(userId) {
  viewingUserId.value = '';
  openResetPassword(userId);
}

async function handleResetPasswordSubmit(payload) {
  if (!resetPasswordTarget.value) return;
  const isSuccess = await usersStore.resetUserPassword(resetPasswordTarget.value.id, payload);
  if (isSuccess) {
    resetPasswordTarget.value = null;
  }
}

function openStatusConfirm(ids, forcedStatus = '', returnToDetailId = '') {
  if (!ids?.length) return;
  const idSet = new Set(ids);
  const rawTargets = usersStore.users.filter((u) => idSet.has(u.id));
  const safeTargets = rawTargets.filter((u) => !usersStore.isProtectedAdmin(u));
  statusConfirmModal.targets = safeTargets;
  statusConfirmModal.forcedStatus = forcedStatus;
  statusConfirmModal.skippedProtected = rawTargets.some((u) => usersStore.isProtectedAdmin(u));
  statusConfirmModal.returnToDetailId = returnToDetailId;
  statusConfirmModal.isOpen = true;
}

function closeStatusConfirmModal() {
  statusConfirmModal.isOpen = false;
  statusConfirmModal.targets = [];
  statusConfirmModal.forcedStatus = '';
  statusConfirmModal.skippedProtected = false;
  statusConfirmModal.returnToDetailId = '';
}

function handleDetailToggleStatus(userId) {
  viewingUserId.value = '';
  openStatusConfirm([userId], '', userId);
}

async function handleStatusConfirmSubmit({ forcedStatus, reason, hasEligible }) {
  if (!hasEligible) {
    closeStatusConfirmModal();
    return;
  }
  const returnId = statusConfirmModal.returnToDetailId;
  const ids = statusConfirmModal.targets.map((u) => u.id);
  await usersStore.toggleUsersStatus(ids, { forcedStatus, reason });
  closeStatusConfirmModal();
  if (returnId) {
    viewingUserId.value = returnId;
  }
}

function handleQuickProvision(kind, id) {
  const result = usersStore.getQuickProvisionPrefill(kind, id);
  if (!result) return;
  if (result.existingUser) {
    openUserDetail(result.existingUser.id);
    return;
  }
  openCreateUser(result.prefill);
}

async function handleBulkProvision(kind) {
  const issued = await usersStore.bulkProvisionFromWhitelist(kind);
  if (!issued?.length) return;
  bulkCredentialsModal.issued = issued;
  bulkCredentialsModal.isOpen = true;
}

function openStudentWhitelistModal(studentId) {
  studentModal.student = studentId
    ? usersStore.studentWhitelist.find((s) => s.id === studentId) || null
    : null;
  studentModal.isOpen = true;
}

function closeStudentModal() {
  studentModal.isOpen = false;
  studentModal.student = null;
}

async function handleStudentModalSubmit(payload) {
  const isSuccess = await usersStore.saveStudentWhitelist(studentModal.student?.id || null, payload);
  if (isSuccess) {
    closeStudentModal();
  }
}

function openJudgeWhitelistModal(judgeId) {
  judgeModal.judge = judgeId
    ? usersStore.judges.find((j) => j.id === judgeId) || null
    : null;
  judgeModal.isOpen = true;
}

function closeJudgeModal() {
  judgeModal.isOpen = false;
  judgeModal.judge = null;
}

async function handleJudgeModalSubmit(payload) {
  const isSuccess = await usersStore.saveJudgeWhitelist(judgeModal.judge?.id || null, payload);
  if (isSuccess) {
    closeJudgeModal();
  }
}

function openMentorFormModal(mentorId) {
  mentorFormModal.mentor = mentorId
    ? usersStore.mentors.find((m) => m.id === mentorId) || null
    : null;
  mentorFormModal.isOpen = true;
}

function closeMentorFormModal() {
  mentorFormModal.isOpen = false;
  mentorFormModal.mentor = null;
}

async function handleMentorFormSubmit(payload) {
  const isSuccess = mentorFormModal.mentor
    ? await usersStore.updateMentor(mentorFormModal.mentor.id, payload)
    : await usersStore.createMentor(payload);
  if (isSuccess) {
    closeMentorFormModal();
  }
}

function openMentorDetail(mentorId) {
  viewingMentorId.value = String(mentorId || '');
}

function handleMentorDetailEdit(mentorId) {
  viewingMentorId.value = '';
  openMentorFormModal(mentorId);
}

function handleMentorDetailToggleStatus(mentorId) {
  viewingMentorId.value = '';
  openMentorStatusConfirm([mentorId], '');
}

function openMentorStatusConfirm(ids, forcedStatus = '') {
  if (!ids?.length) return;
  const idSet = new Set(ids);
  const rawTargets = usersStore.mentors.filter((m) => idSet.has(m.id));
  mentorStatusConfirmModal.targets = rawTargets;
  mentorStatusConfirmModal.forcedStatus = forcedStatus;
  mentorStatusConfirmModal.isOpen = true;
}

function closeMentorStatusConfirmModal() {
  mentorStatusConfirmModal.isOpen = false;
  mentorStatusConfirmModal.targets = [];
  mentorStatusConfirmModal.forcedStatus = '';
}

async function handleMentorStatusConfirmSubmit({ forcedStatus, reason, hasEligible }) {
  if (!hasEligible) {
    closeMentorStatusConfirmModal();
    return;
  }
  const ids = mentorStatusConfirmModal.targets.map((m) => m.id);
  await usersStore.toggleMentorsStatus(ids, { forcedStatus, reason });
  closeMentorStatusConfirmModal();
}

function openWhitelistDelete(kind, ids) {
  if (!ids?.length) return;
  deleteModal.kind = kind;
  deleteModal.ids = [...ids];
  deleteModal.isOpen = true;
}

function closeWhitelistDeleteModal() {
  deleteModal.isOpen = false;
  deleteModal.ids = [];
}

async function handleWhitelistDeleteConfirm() {
  const isSuccess = await usersStore.deleteWhitelistItems(deleteModal.kind, deleteModal.ids);
  if (isSuccess) {
    closeWhitelistDeleteModal();
  }
}

function openImportModal() {
  importModal.completedResult = null;
  importModal.isOpen = true;
}

function closeImportModal() {
  importModal.isOpen = false;
  importModal.completedResult = null;
}

function handleExportTemplate({ format, type }) {
  if (type === 'students') {
    usersStore.downloadStudentWhitelistImportTemplate();
  } else if (type === 'judges') {
    usersStore.downloadJudgeWhitelistImportTemplate();
  } else if (type === 'mentor') {
    usersStore.downloadImportTemplateExcel('MENTOR');
  } else {
    usersStore.exportDirectory('users', 'template', format);
  }
}

async function handleImportSubmit(importConfig) {
  const result = await usersStore.executeImport(importConfig);
  if (!result) return;
  if (importConfig.kind === 'users') {
    importModal.completedResult = result;
    return;
  }
  closeImportModal();
}

function syncTabFromQuery(tabQuery) {
  const normalized = String(tabQuery || '').trim();
  if (normalized) {
    usersStore.setActiveTab(normalized);
  }
}

watch(
  () => route.query?.tab,
  (nextTab) => {
    syncTabFromQuery(nextTab);
  }
);

onMounted(async () => {
  await usersStore.loadDirectory({ silent: true });
  syncTabFromQuery(route.query?.tab);
});
</script>
