<template>
  <!-- MODAL ĐĂNG KÝ ĐỀ TÀI MỚI THEO BIỂU MẪU PHỤ LỤC 1 -->
  <div
    v-if="isOpen"
    class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    @click.self="handleClose"
  >
    <div class="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-xl border border-[#E4ECF7]">
      <!-- Header Modal cố định -->
      <div class="flex items-center justify-between p-5 sm:p-6 border-b border-[#E4ECF7] shrink-0">
        <div>
          <h3 class="text-base sm:text-lg font-bold text-[#0B1F4B]">
            Đăng ký Đề tài Khởi nghiệp Mới
          </h3>
        </div>
        <button
          type="button"
          :disabled="isSubmitting"
          @click="handleClose"
          class="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50 transition-colors"
          title="Đóng"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Thân Form có cuộn nội bộ (ẩn thanh cuộn) -->
      <form @submit.prevent="handleCreateProject" class="flex-1 overflow-y-auto no-scrollbar p-5 sm:p-6 space-y-6">
        
        <!-- KHỐI 0: CUỘC THI THAM GIA (BẮT BUỘC) -->
        <div class="space-y-3 p-4 sm:p-5 rounded-2xl bg-[#F1F7FF] border border-[#C7D7F5]">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <h4 class="text-xs font-bold uppercase tracking-wider text-[#0B1F4B]">
                Cuộc thi khởi nghiệp tham gia <span class="text-rose-500">*</span>
              </h4>
            </div>
          </div>
          <div>
            <select
              v-model="selectedCompetitionId"
              required
              :disabled="competitionsLoading"
              class="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl bg-white border border-[#C7D7F5] focus:outline-hidden focus:border-[#1E56D9] cursor-pointer text-[#0B1F4B] disabled:opacity-60"
            >
              <option value="" disabled>-- Vui lòng chọn cuộc thi khởi nghiệp --</option>
              <option
                v-for="c in availableCompetitions"
                :key="c._id"
                :value="c._id"
              >
                {{ c.title }} ({{ c.level }} - {{ c.currentRound }})
              </option>
              <option v-if="competitionsLoading" value="" disabled>Đang tải danh sách cuộc thi...</option>
              <option v-else-if="availableCompetitions.length === 0" value="" disabled>Không có cuộc thi nào đang mở</option>
            </select>
          </div>

          <!-- Thông tin tóm tắt cuộc thi đã chọn -->
          <div v-if="selectedCompetition" class="bg-white p-3.5 rounded-xl border border-[#E4ECF7] text-xs space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-[#0B1F4B]">{{ selectedCompetition.title }}</span>
              <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-[#1E56D9] border border-blue-200 shrink-0">
                {{ selectedCompetition.level }}
              </span>
            </div>
            <p class="text-[11px] text-[#4B5B7A] leading-relaxed">
              {{ selectedCompetition.description }}
            </p>
            <div class="pt-1 border-t border-slate-100 flex flex-wrap items-center gap-3 text-[11px] font-medium">
              <span class="text-emerald-700 font-semibold"> Trạng thái: Đang nhận ý tưởng sơ khảo</span>
            </div>
          </div>
        </div>

        <!-- KHỐI 1: THÔNG TIN ĐỊNH DANH ĐỀ TÀI -->
        <div class="space-y-4">
          <div class="flex items-center gap-2 pb-1 border-b border-slate-100">
            <h4 class="text-xs font-bold uppercase tracking-wider text-[#0B1F4B]">
              Thông tin đề tài dự thi
            </h4>
          </div>

          <div>
            <label class="block text-xs font-semibold text-[#0B1F4B] mb-1">
              Tên sản phẩm / Ý tưởng dự án <span class="text-rose-500">*</span>
            </label>
            <input
              v-model="newProjectForm.title"
              type="text"
              required
              maxlength="200"
              placeholder="Ví dụ: Hệ thống AI Cảnh báo Sâu bệnh Lúa vùng Đồng bằng Sông Cửu Long..."
              class="w-full px-3.5 py-2 text-xs rounded-xl bg-[#F8FBFF] border border-[#E4ECF7] focus:bg-white focus:outline-hidden focus:border-[#1E56D9]"
            />
          </div>

<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-[#0B1F4B] mb-1">
                Lĩnh vực dự thi <span class="text-rose-500">*</span>
              </label>
              <select
                v-model="newProjectForm.category"
                required
                :disabled="categoriesLoading"
                class="w-full px-3.5 py-2 text-xs rounded-xl bg-[#F8FBFF] border border-[#E4ECF7] focus:bg-white focus:outline-hidden focus:border-[#1E56D9] cursor-pointer disabled:opacity-60"
              >
                <option value="">Chọn lĩnh vực phù hợp</option>
                <option v-for="cat in projectCategories" :key="cat" :value="cat">
                  {{ cat }}
                </option>
                <option v-if="categoriesLoading" value="" disabled>Đang tải danh mục...</option>
                <option v-else-if="projectCategories.length === 0" value="" disabled>Không có danh mục nào</option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-semibold text-[#0B1F4B] mb-1">
                Khoa chuyên môn
              </label>
              <input
                v-model="newProjectForm.faculty"
                type="text"
                maxlength="150"
                readonly
                placeholder="Chưa có khoa trong hồ sơ sinh viên"
                class="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-100 border border-[#E4ECF7] text-slate-500"
              />
            </div>
          </div>
        </div>

        <!-- KHỐI 2: PHẦN 1. THÔNG TIN CƠ BẢN (THEO PHỤ LỤC 1 - TÁCH THÀNH COMPONENT) -->
        <ProposalAdvisorLeaderSection
          :advisorInfo="newProjectForm.advisorInfo"
          :leaderInfo="newProjectForm.leaderInfo"
          :isEditing="true"
          :showAutoFillHint="true"
          :showNoteForOtherMembers="true"
          :leaderEditable="false"
          :showAcademicRank="false"
        />

        <!-- KHỐI 3: TÓM TẮT Ý TƯỞNG / DỰ ÁN (THEO PHỤ LỤC 1) -->
        <div class="space-y-4">
          <div class="flex items-center gap-2 pb-1 border-b border-slate-100">
            <h4 class="text-xs font-bold uppercase tracking-wider text-[#0B1F4B]">
              Tóm tắt ý tưởng / Dự án 
            </h4>
          </div>

          <div>
            <label class="block text-xs font-semibold text-[#0B1F4B] mb-1">
              1. Mục tiêu ý tưởng / Dự án <span class="text-rose-500">*</span>
            </label>
            <textarea
              v-model="newProjectForm.objectives"
              rows="3"
              required
              maxlength="2000"
              placeholder="Nêu rõ mục tiêu cốt lõi mà ý tưởng/dự án mong muốn đạt được (Ví dụ: Giảm chi phí, giải quyết vấn đề ô nhiễm, tối ưu quy trình...)"
              class="w-full px-3.5 py-2 text-xs rounded-xl bg-[#F8FBFF] border border-[#E4ECF7] focus:bg-white focus:outline-hidden focus:border-[#1E56D9]"
            ></textarea>
          </div>

          <div>
            <label class="block text-xs font-semibold text-[#0B1F4B] mb-1">
              2. Mô tả ngắn gọn sản phẩm/dịch vụ và giá trị của ý tưởng <span class="text-rose-500">*</span>
            </label>
            <textarea
              v-model="newProjectForm.abstract"
              rows="3"
              required
              maxlength="2000"
              placeholder="Mô tả tóm tắt tính năng chính của sản phẩm/dịch vụ và giá trị mang lại cho người dùng..."
              class="w-full px-3.5 py-2 text-xs rounded-xl bg-[#F8FBFF] border border-[#E4ECF7] focus:bg-white focus:outline-hidden focus:border-[#1E56D9]"
            ></textarea>
          </div>
        </div>

        <!-- Chân modal chứa nút bấm cố định -->
        <div class="pt-4 border-t border-[#E4ECF7] flex items-center justify-end gap-3">
          <button
            type="button"
            :disabled="isSubmitting"
            @click="handleClose"
            class="px-5 py-2.5 rounded-full text-xs font-medium text-[#4B5B7A] hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
          >
            Hủy bỏ
          </button>
          <button
            type="submit"
            :disabled="isSubmitting"
            class="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-semibold bg-[#1E56D9] hover:bg-[#1d4ed8] text-white cursor-pointer shadow-xs transition-all disabled:opacity-50"
          >
            <Loader2 v-if="isSubmitting" class="w-4 h-4 animate-spin" />
            <span>{{ isSubmitting ? 'Đang khởi tạo hồ sơ...' : 'Đăng ký đề tài' }}</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { X, Loader2, Trophy } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/authStore';
import projectService from '@/services/projectService';
import userService from '@/services/userService';
import { useToastStore } from '@/stores/toast';
import ProposalAdvisorLeaderSection from '@/modules/student/components/ProposalAdvisorLeaderSection.vue';
import { saveProjectCompetitionMeta } from '@/modules/student/utils/studentProjectHelpers';
import { competitionsService } from '@/modules/competitions/services/competitionsService';
import httpClient from '@/services/http/httpClient';

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false,
  },
  eligibility: {
    type: Object,
    default: () => ({ canRegister: true, reason: '' }),
  },
  preselectedCompetitionId: {
    type: [String, Number],
    default: null,
  },
});

const emit = defineEmits(['update:isOpen', 'close', 'created']);

const authStore = useAuthStore();
const toastStore = useToastStore();

const isSubmitting = ref(false);
const competitionsLoading = ref(false);
const categoriesLoading = ref(false);

/** Danh sách các cuộc thi đang mở nhận hồ sơ (tải từ Backend) */
const availableCompetitions = ref([]);

/** Danh sách lĩnh vực dự thi từ Catalog API (PROJECT_CATEGORY) */
const projectCategories = ref([]);

/** Tải danh sách cuộc thi đang mở */
async function loadOpenCompetitions() {
  competitionsLoading.value = true;
  try {
    const list = await competitionsService.getOpenCompetitions();
    availableCompetitions.value = list.map(c => ({
      _id: c._id || c.id,
      id: c._id || c.id,
      title: c.title,
      level: c.level,
      description: c.description,
      currentRound: c.currentRound || c.milestones?.proposal ? `Hạn nộp: ${c.milestones.proposal}` : 'Vòng 1: Sơ khảo',
      status: c.status,
    }));
    // Auto-select first competition if none selected
    if (availableCompetitions.value.length > 0 && !selectedCompetitionId.value) {
      selectedCompetitionId.value = availableCompetitions.value[0]._id;
    }
  } catch (error) {
    console.warn('Failed to load open competitions:', error);
    availableCompetitions.value = [];
  } finally {
    competitionsLoading.value = false;
  }
}

/** Tải danh sách lĩnh vực dự thi từ Catalog công khai */
async function loadProjectCategories() {
  categoriesLoading.value = true;
  try {
    const res = await httpClient.get('/public/catalogs/project-categories', { params: { isActive: true, limit: 50 } });
    let items = [];
    if (Array.isArray(res.data)) items = res.data;
    else if (Array.isArray(res.data?.data)) items = res.data.data;
    else if (Array.isArray(res.data?.items)) items = res.data.items;
    projectCategories.value = items.map(cat => cat.code || cat.name).filter(Boolean);
  } catch (error) {
    console.warn('Failed to load project categories:', error);
    // Fallback categories
    projectCategories.value = [
      'Công nghệ thông tin & AI',
      'Nông nghiệp công nghệ cao',
      'Tự động hóa & IoT',
      'Năng lượng & Môi trường',
      'Y tế & Chăm sóc sức khỏe',
    ];
  } finally {
    categoriesLoading.value = false;
  }
}

const selectedCompetitionId = ref(null);

const selectedCompetition = computed(() => {
  return availableCompetitions.value.find((c) => String(c._id) === String(selectedCompetitionId.value) || String(c.id) === String(selectedCompetitionId.value)) || null;
});

const newProjectForm = ref({
  title: '',
  category: '',
  faculty: '',
  competitionId: null,
  competitionTitle: '',
  advisorInfo: {
    hasAdvisor: true,
    fullName: '',
    department: '',
    phone: '',
    email: '',
    academicRank: '',
  },
  leaderInfo: {
    fullName: '',
    studentId: '',
    className: '',
    faculty: '',
    phone: '',
    email: '',
  },
  objectives: '',
  abstract: '',
});

/**
 * Khởi tạo dữ liệu mặc định từ thông tin tài khoản và hồ sơ UserProfile của sinh viên
 */
async function initializeForm() {
  // Ensure competitions and categories are loaded
  if (availableCompetitions.value.length === 0) {
    await loadOpenCompetitions();
  }
  if (projectCategories.value.length === 0) {
    await loadProjectCategories();
  }

  const user = authStore.user || {};
  let latestPhone = user.phoneNumber || user.phone || '';

  // Lấy thẳng số điện thoại mới nhất từ UserProfile (FR02)
  try {
    const profileRes = await userService.getMyProfileDetail();
    const profile = profileRes?.data?.profile;
    if (profile?.phone) {
      latestPhone = profile.phone;
    }
  } catch {
    // Fallback an toàn nếu có sự cố mạng
  }

  if (props.preselectedCompetitionId) {
    selectedCompetitionId.value = props.preselectedCompetitionId;
  } else if (!selectedCompetitionId.value && availableCompetitions.value.length > 0) {
    selectedCompetitionId.value = availableCompetitions.value[0]._id;
  }

  newProjectForm.value = {
    title: '',
    category: '',
    faculty: user.faculty || '',
    competitionId: selectedCompetitionId.value,
    competitionTitle: selectedCompetition.value?.title || '',
    advisorInfo: {
      hasAdvisor: true,
      fullName: '',
      department: '',
      phone: '',
      email: '',
      academicRank: '',
    },
    leaderInfo: {
      fullName: user.fullName || '',
      studentId: user.studentId || '',
      className: user.className || '',
      faculty: user.faculty || '',
      phone: latestPhone,
      email: user.email || '',
    },
    objectives: '',
    abstract: '',
  };
}

// Load data when modal opens
watch(
  () => props.isOpen,
  (val) => {
    if (val) {
      initializeForm();
    }
  },
  { immediate: true }
);

// Also load on mount in case modal is already open
onMounted(() => {
  if (props.isOpen) {
    initializeForm();
  }
});

/**
 * Đóng modal an toàn (chặn đóng khi đang gửi request)
 */
function handleClose() {
  if (isSubmitting.value) return;
  emit('update:isOpen', false);
  emit('close');
}

/**
 * Xử lý tạo mới đề tài khởi nghiệp
 */
async function handleCreateProject() {
  if (!props.eligibility?.canRegister) {
    toastStore.add({
      message: props.eligibility?.reason || 'Bạn đã tham gia đủ số lượng đề tài tối đa cho phép.',
      type: 'warning',
    });
    return;
  }

  if (!selectedCompetitionId.value) {
    toastStore.add({
      message: 'Vui lòng chọn cuộc thi khởi nghiệp mà bạn muốn đăng ký tham gia.',
      type: 'warning',
    });
    return;
  }

  const title = (newProjectForm.value.title || '').trim();
  const category = (newProjectForm.value.category || '').trim();
  const objectives = (newProjectForm.value.objectives || '').trim();
  const abstract = (newProjectForm.value.abstract || '').trim();

  if (!title) {
    toastStore.add({ message: 'Vui lòng nhập tên sản phẩm / ý tưởng dự án.', type: 'warning' });
    return;
  }
  if (!category) {
    toastStore.add({ message: 'Vui lòng chọn lĩnh vực dự thi.', type: 'warning' });
    return;
  }
  if (!objectives) {
    toastStore.add({ message: 'Vui lòng nhập mục tiêu ý tưởng / dự án.', type: 'warning' });
    return;
  }
  if (!abstract) {
    toastStore.add({ message: 'Vui lòng nhập mô tả ngắn gọn sản phẩm / dịch vụ.', type: 'warning' });
    return;
  }

  const advisor = newProjectForm.value.advisorInfo || {};
  const advisorName = (advisor.fullName || '').trim();
  const advisorDepartment = (advisor.department || '').trim();
  const advisorEmail = (advisor.email || '').trim();

  if (!advisorName) {
    toastStore.add({ message: 'Vui lòng nhập họ và tên của giảng viên hướng dẫn.', type: 'warning' });
    return;
  }
  if (!advisorDepartment) {
    toastStore.add({ message: 'Vui lòng nhập đơn vị công tác của giảng viên hướng dẫn.', type: 'warning' });
    return;
  }
  if (!advisorEmail) {
    toastStore.add({ message: 'Vui lòng nhập email của giảng viên hướng dẫn.', type: 'warning' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(advisorEmail)) {
    toastStore.add({ message: 'Email giảng viên hướng dẫn không đúng định dạng.', type: 'warning' });
    return;
  }

  isSubmitting.value = true;
  try {
    const payload = {
      title,
      category,
      faculty: (newProjectForm.value.faculty || '').trim(),
      competitionId: selectedCompetitionId.value,
      competitionTitle: selectedCompetition.value?.title || 'Cuộc thi Khởi nghiệp Sinh viên CTUT 2026',
      objectives,
      abstract,
      advisorInfo: {
        hasAdvisor: true,
        fullName: advisorName,
        department: advisorDepartment,
        phone: (advisor.phone || '').trim(),
        email: advisorEmail.toLowerCase(),
        academicRank: (advisor.academicRank || '').trim(),
      },
      leaderInfo: {
        fullName: (newProjectForm.value.leaderInfo?.fullName || '').trim(),
        studentId: (newProjectForm.value.leaderInfo?.studentId || '').trim(),
        className: (newProjectForm.value.leaderInfo?.className || '').trim(),
        faculty: (newProjectForm.value.leaderInfo?.faculty || '').trim(),
        phone: (newProjectForm.value.leaderInfo?.phone || '').trim(),
        email: (newProjectForm.value.leaderInfo?.email || '').trim(),
      },
    };

    const res = await projectService.createProject(payload);
    if (res?.success) {
      const created = res.data?.project;
      if (created?._id) {
        // Lưu metadata cuộc thi cho đề tài vào localStorage để hiển thị bền vững
        saveProjectCompetitionMeta(created._id, {
          competitionId: selectedCompetitionId.value,
          competitionTitle: selectedCompetition.value?.title,
          competitionLevel: selectedCompetition.value?.level,
          currentRound: 1, // Vòng 1: Loại
        });
      }

      toastStore.add({
        message: 'Đăng ký đề tài khởi nghiệp thành công! Đang chuyển đến không gian đề tài...',
        type: 'success',
        duration: 4000,
      });
      emit('update:isOpen', false);
      emit('created', created);
    }
  } catch (error) {
    const resData = error.response?.data;
    if (resData?.errors?.length) {
      const errorMsg = resData.errors.map((e) => e.message).join(' | ');
      toastStore.add({ message: errorMsg, type: 'error' });
    } else if (resData?.message) {
      toastStore.add({ message: resData.message, type: 'error' });
    } else {
      toastStore.add({ message: error.message || 'Không thể tạo đề tài', type: 'error' });
    }
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<style scoped>
/* Ẩn thanh cuộn nhưng vẫn cho phép cuộn nội dung form */
.no-scrollbar {
  -ms-overflow-style: none; /* IE và Edge */
  scrollbar-width: none; /* Firefox */
}

.no-scrollbar::-webkit-scrollbar {
  display: none; /* Chrome, Safari, Opera */
}
</style>
