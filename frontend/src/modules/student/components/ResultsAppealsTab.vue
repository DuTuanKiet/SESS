<template>
  <!-- TAB 6: KẾT QUẢ & PHÚC KHẢO -->
  <section class="space-y-6">
    <div class="bg-white rounded-2xl border border-[#E4ECF7] p-6 sm:p-8 shadow-sm">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E4ECF7]">
        <div>
          <h2 class="text-lg font-bold text-[#0B1F4b]">Kết quả &amp; Phúc khảo</h2>
          <p class="text-xs text-[#4B5B7a] mt-0.5">
            Theo dõi điểm số chấm điểm, đơn phúc khảo và hồ sơ nhận giải thưởng của đề tài.
          </p>
        </div>
      </div>

      <!-- KHỐI 1: KẾT QUẢ CHẤM ĐIỂM -->
      <div class="space-y-4">
        <h3 class="text-xs font-bold uppercase tracking-wider text-[#0B1F4b]">Kết quả chấm điểm</h3>

        <div v-if="evaluationLoading" class="py-4 text-center text-slate-500 text-xs">
          Đang tải kết quả chấm điểm...
        </div>

        <div v-else-if="evaluationError" class="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700" role="alert">
          {{ evaluationError }}
        </div>

        <div v-else-if="!evaluationPublished" class="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
          <span class="font-semibold text-[10px] uppercase">Chưa công bố kết quả chấm điểm</span>
          <p class="text-amber-700 mt-0.5">Vui lòng quay lại sau khi Hội đồng Giám khảo công bố điểm số của đề tài.</p>
        </div>

        <div v-else class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="p-4 rounded-xl border border-[#E4ECF7] bg-[#F8FBFF]">
            <p class="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Điểm tổng kết</p>
            <p class="text-2xl font-bold text-[#0B1F4b]">{{ displayScore }} / 10</p>
          </div>
          <div class="p-4 rounded-xl border border-[#E4ECF7] bg-[#F8FBFF]">
            <p class="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Trung bình phiếu chấm</p>
            <p class="text-2xl font-bold text-[#0B1F4b]">{{ evaluation?.averageScore != null ? Number(evaluation.averageScore).toFixed(2) : '--' }} / 10</p>
          </div>
          <div class="p-4 rounded-xl border border-[#E4ECF7] bg-[#F8FBFF]">
            <p class="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Số phiếu đã chấm</p>
            <p class="text-2xl font-bold text-[#0B1F4b]">{{ evaluation?.evaluationsCount ?? 0 }}</p>
          </div>
        </div>

        <div
          v-if="evaluation?.generalFeedback"
          class="p-3 rounded-lg border border-[#E4ECF7] bg-[#F1F7FF] text-xs text-[#4B5B7a] leading-relaxed"
        >
          <span class="font-bold text-[#0B1F4b] text-[10px] uppercase block mb-1">Nhận xét tổng hợp từ Hội đồng:</span>
          {{ evaluation.generalFeedback }}
        </div>

        <div v-if="evaluation && evaluationPublished" class="text-[10px] text-slate-400 mt-2">
          Trạng thái: <span class="font-semibold text-[#0B1F4b]">{{ evaluation.status }}</span> ·
          <span v-if="evaluation.code">Mã: {{ evaluation.code }}</span>
        </div>
      </div>

      <!-- KHỐI 2: PHÚC KHẢO KẾT QUẢ -->
      <div class="space-y-4">
        <h3 class="text-xs font-bold uppercase tracking-wider text-[#0B1F4b]">Phúc khảo kết quả</h3>

        <div v-if="latestAppeal" class="rounded-lg border border-[#E4ECF7] bg-[#F8FBFF] p-4 space-y-2">
          <p class="text-xs text-[#4B5B7a] font-semibold">Đơn phúc khảo gần đây</p>
          <p class="text-sm text-[#0B1F4b] break-words">{{ latestAppeal.reason }}</p>
          <div class="flex items-center gap-2 mt-1">
            <span class="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold" :class="appealBadgeClass(latestAppeal.status)">
              {{ appealStatusLabel(latestAppeal.status) }}
            </span>
            <span v-if="latestAppeal.adminResponse" class="text-[10px] text-slate-500 ml-2">
              Phản hồi: {{ latestAppeal.adminResponse }}
            </span>
          </div>
        </div>

        <div v-else-if="!appealFormOpen" class="bg-[#F8FBFF] rounded-xl border border-[#E4ECF7] p-4 text-xs text-center text-[#4B5B7a]">
          Chưa có đơn phúc khảo nào.
        </div>

        <div
          v-if="canAppeal && appealFormOpen"
          class="rounded-xl border border-[#E4ECF7] bg-[#F1F7FF] p-5 space-y-3"
        >
          <label class="block text-xs font-semibold text-[#0B1F4b]">Lý do phúc khảo <span class="text-rose-500">*</span></label>
          <textarea
            v-model="appealReason"
            rows="3"
            class="w-full px-3.5 py-2.5 rounded-xl border border-[#C7D7F5] focus:border-[#1E56D9] focus:outline-hidden bg-white"
            placeholder="Nêu rõ lý do phúc khảo (tối thiểu 10 ký tự)..."
          ></textarea>
          <p class="text-[10px] text-slate-400">{{ appealReason.length }}/10 ký tự tối thiểu</p>

          <div class="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              @click="appealFormOpen = false"
              class="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-200 font-medium text-xs"
            >
              Hủy
            </button>
            <button
              type="button"
              :disabled="appealReason.trim().length < 10 || submittingAppeal"
              @click="submitAppeal"
              class="px-5 py-2.5 rounded-full text-xs font-semibold bg-[#1E56D9] text-white hover:bg-[#1d4ed8] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {{ submittingAppeal ? 'Đang gửi...' : 'Gửi đơn phúc khảo' }}
            </button>
          </div>
        </div>

        <div v-if="canAppeal && !latestAppeal && !appealFormOpen" class="pt-2">
          <button
            type="button"
            @click="appealFormOpen = true"
            class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-[#1E56D9] text-white hover:bg-[#1d4ed8] shadow-sm"
          >
            <span class="w-3.5 h-3.5">+</span>
            <span>Gửi đơn phúc khảo</span>
          </button>
        </div>
      </div>

      <!-- KHỐI 3: HỒ SƠ NHẬN GIẢI THƯỞNG -->
      <div v-if="canClaimReward" class="space-y-4">
        <h3 class="text-xs font-bold uppercase tracking-wider text-[#0B1F4b]">Hồ sơ nhận giải thưởng</h3>
        <div class="rounded-lg border border-emerald-200 bg-emerald-50 p-4 space-y-2">
          <p class="text-xs text-emerald-800 font-semibold">Đề tài đã hoàn thành và đạt giải, bạn có thể kê khai hồ sơ nhận thưởng.</p>
          <p class="text-[10px] text-emerald-700">Thông tin tài khoản chỉ được lưu trong hồ sơ kê khai riêng của dự án.</p>
        </div>
        <button
          type="button"
          @click="openRewardClaim"
          class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
        >
          <span class="w-3.5 h-3.5">→</span>
          <span>Mở hồ sơ nhận giải thưởng</span>
        </button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import projectService from '@/services/projectService';
import { useToastStore } from '@/stores/toast';

const props = defineProps({
  project: { type: Object, required: true },
  isOwner: { type: Boolean, default: false },
});

const emit = defineEmits(['submit-appeal', 'open-reward-claim']);
const toastStore = useToastStore();

const evaluation = ref(null);
const evaluationLoading = ref(false);
const evaluationError = ref(null);
const appeals = ref([]);
const appealFormOpen = ref(false);
const appealReason = ref('');
const submittingAppeal = ref(false);

const latestAppeal = computed(() => {
  const items = Array.isArray(appeals.value) ? appeals.value : [];
  return items.length ? items[0] : null;
});

const canClaimReward = computed(() => {
  const status = String(props.project?.status || '').toUpperCase();
  const award = props.project?.award || {};
  return (status === 'COMPLETED' || status === 'EVALUATED' || status === 'APPROVED') && Boolean(award.rank || award.prizeName);
});

const canAppeal = computed(() => props.isOwner && evaluation.value?.canAppeal === true);

const evaluationPublished = computed(() => Boolean(evaluation.value?.published));

const displayScore = computed(() => {
  const value = evaluation.value?.finalScore ?? evaluation.value?.averageScore ?? null;
  return value == null ? '--' : Number(value).toFixed(2);
});

const appealBadgeClass = (status) => {
  switch (String(status || '').toUpperCase()) {
    case 'PENDING':
      return 'bg-amber-50 text-amber-700 border border-amber-200';
    case 'IN_REVIEW':
      return 'bg-[#F1F7FF] text-[#1E56D9] border border-[#C7D7F5]';
    case 'APPROVED':
      return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
    case 'REJECTED':
      return 'bg-rose-50 text-rose-700 border border-rose-200';
    case 'RESOLVED':
      return 'bg-slate-100 text-slate-700 border border-slate-200';
    default:
      return 'bg-slate-100 text-slate-600 border border-slate-200';
  }
};

const appealStatusLabel = (status) => {
  switch (String(status || '').toUpperCase()) {
    case 'PENDING': return 'Đang chờ xử lý';
    case 'IN_REVIEW': return 'Đang xem xét';
    case 'APPROVED': return 'Đã chấp thuận';
    case 'REJECTED': return 'Đã từ chối';
    case 'RESOLVED': return 'Đã xử lý';
    default: return status || '—';
  }
};

async function fetchEvaluation() {
  if (!props.project?._id) return;
  evaluationLoading.value = true;
  evaluationError.value = null;
  try {
    const res = await projectService.getProjectEvaluation(props.project._id);
    if (res?.success && res.data) evaluation.value = res.data;
  } catch (error) {
    evaluationError.value = error.message || 'Không thể tải tổng hợp chấm điểm.';
  } finally {
    evaluationLoading.value = false;
  }
}

async function fetchAppeals() {
  if (!props.project?._id) return;
  try {
    const res = await projectService.getProjectAppeals(props.project._id);
    const items = res?.success && res.data ? (res.data.items || res.data || []) : [];
    appeals.value = Array.isArray(items) ? items : [];
  } catch {
    appeals.value = [];
  }
}

async function submitAppeal() {
  const reason = String(appealReason.value || '').trim();
  if (!props.project?._id || !canAppeal.value) return;
  if (reason.length < 10) {
    toastStore.add({ message: 'Lý do phúc khảo phải có tối thiểu 10 ký tự.', type: 'error' });
    return;
  }
  submittingAppeal.value = true;
  try {
    const res = await projectService.createAppeal(props.project._id, {
      reason,
      evaluationRoundId: evaluation.value?.roundId,
    });
    if (res?.success) {
      toastStore.add({ message: 'Đã gửi đơn phúc khảo thành công.', type: 'success' });
      appealReason.value = '';
      appealFormOpen.value = false;
      await fetchAppeals();
      emit('submit-appeal', { reason });
    }
  } catch (error) {
    toastStore.add({ message: error.message || 'Không thể gửi đơn phúc khảo.', type: 'error' });
  } finally {
    submittingAppeal.value = false;
  }
}

function openRewardClaim() {
  emit('open-reward-claim');
}

onMounted(() => {
  fetchEvaluation();
  fetchAppeals();
});
</script>
