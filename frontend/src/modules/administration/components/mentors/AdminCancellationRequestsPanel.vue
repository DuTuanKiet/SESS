<template>
  <section
    class="min-w-0 overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]"
  >
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
      <h2
        class="relative whitespace-nowrap pl-3 text-[14px] font-semibold tracking-tight text-slate-900 before:absolute before:bottom-0.5 before:left-0 before:top-0.5 before:w-1 before:rounded-full before:bg-[#1E56D9]"
      >
        Đơn xin hủy phân công cố vấn
      </h2>
      <button
        type="button"
        class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9]"
        @click="$emit('load')"
        :disabled="isLoading"
      >
        {{ isLoading ? 'Đang tải...' : 'Làm mới' }}
      </button>
    </div>

    <div v-if="isLoading" class="px-5 py-10 text-center text-xs text-slate-400">
      Đang tải danh sách đơn xin hủy phân công...
    </div>

    <div v-else class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-slate-100 bg-[#F8FAFC] text-left text-[11px] uppercase tracking-wider text-slate-500">
            <th class="whitespace-nowrap px-4 py-2.5">Mentor</th>
            <th class="whitespace-nowrap px-4 py-2.5">Dự án</th>
            <th class="whitespace-nowrap px-4 py-2.5">Lý do xin hủy</th>
            <th class="whitespace-nowrap px-4 py-2.5">Trạng thái</th>
            <th class="whitespace-nowrap px-4 py-2.5">Ngày tạo</th>
            <th class="whitespace-nowrap px-4 py-2.5 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="item in rows"
            :key="item._id || item.id"
            class="border-b border-slate-100 last:border-0 hover:bg-[#F8FAFC]"
          >
            <td class="px-4 py-3 align-middle">
              <p class="font-medium text-slate-800">{{ item.mentorId?.fullName || item.mentorId?.email || '—' }}</p>
              <p class="mt-0.5 text-xs text-slate-400">{{ item.mentorId?.email || '' }}</p>
            </td>

            <td class="px-4 py-3 align-middle">
              <p class="font-mono text-[11px] text-slate-600">{{ item.projectId?.code || item.projectId?.title || '—' }}</p>
              <p class="mt-0.5 text-xs text-slate-400 line-clamp-1">{{ item.projectId?.title || '' }}</p>
            </td>

            <td class="px-4 py-3 align-middle max-w-xs">
              <p class="text-xs text-slate-600 line-clamp-2">{{ item.reason || '—' }}</p>
            </td>

            <td class="px-4 py-3 align-middle">
              <AdminStatusBadge
                :label="statusLabel(item.status)"
                :tone="statusTone(item.status)"
              />
            </td>

            <td class="px-4 py-3 align-middle whitespace-nowrap text-xs text-slate-500">
              {{ formatDate(item.createdAt) }}
            </td>

            <td class="px-4 py-3 text-right align-middle">
              <template v-if="item.status === 'pending'">
                <div class="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    class="cursor-pointer text-xs font-semibold text-emerald-600 hover:underline"
                    @click="openReviewModal(item, 'APPROVED')"
                  >
                    Duyệt
                  </button>
                  <button
                    type="button"
                    class="cursor-pointer text-xs font-semibold text-rose-600 hover:underline"
                    @click="openReviewModal(item, 'REJECTED')"
                  >
                    Từ chối
                  </button>
                </div>
              </template>
              <span v-else class="whitespace-nowrap text-xs text-slate-400">Đã xử lý</span>
            </td>
          </tr>

          <tr v-if="!rows.length">
            <td colspan="6" class="px-4 py-10 text-center text-sm text-slate-400">
              Không có đơn xin hủy phân công
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <AdminPagination
      :page="page"
      :page-size="pageSize"
      :total="total"
      unit="đơn"
      @update:page="$emit('update:page', $event)"
      @update:page-size="$emit('update:pageSize', $event)"
    />

    <!-- Modal duyệt/từ chối -->
    <AdminModal
      v-if="reviewModal.isOpen"
      :is-open="reviewModal.isOpen"
      :title="reviewModal.action === 'APPROVED' ? 'Duyệt đơn xin hủy' : 'Từ chối đơn xin hủy'"
      :subtitle="reviewSubtitle"
      max-width="lg"
      is-form
      :close-disabled="isSubmittingReview"
      @close="closeReviewModal"
      @submit="handleReviewSubmit"
    >
      <div>
        <label for="reviewNote" class="mb-1.5 block text-xs font-semibold text-slate-700">
          Ghi chú duyệt/từ chối
        </label>
        <textarea
          id="reviewNote"
          v-model="reviewModal.reviewNote"
          rows="3"
          placeholder="Nhập ghi chú (không bắt buộc)..."
          class="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
        />
      </div>

      <template #footer>
        <button
          type="button"
          :disabled="isSubmittingReview"
          class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9] disabled:cursor-not-allowed disabled:opacity-40"
          @click="closeReviewModal"
        >
          Hủy
        </button>
        <button
          type="submit"
          :disabled="isSubmittingReview"
          :class="[
            'inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-40',
            reviewModal.action === 'APPROVED' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700',
          ]"
        >
          {{ isSubmittingReview ? 'Đang xử lý...' : (reviewModal.action === 'APPROVED' ? 'Duyệt' : 'Từ chối') }}
        </button>
      </template>
    </AdminModal>
  </section>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import AdminPagination from '@/modules/administration/common/components/ui/AdminPagination.vue';
import AdminStatusBadge from '@/modules/administration/common/components/ui/AdminStatusBadge.vue';
import AdminModal from '@/modules/administration/common/components/ui/AdminModal.vue';

defineProps({
  isLoading: {
    type: Boolean,
    default: false,
  },
  page: {
    type: Number,
    default: 1,
  },
  pageSize: {
    type: Number,
    default: 10,
  },
  rows: {
    type: Array,
    default: () => [],
  },
  total: {
    type: Number,
    default: 0,
  },
});

const emit = defineEmits(['update:page', 'update:pageSize', 'review', 'load']);

const reviewModal = reactive({
  isOpen: false,
  item: null,
  action: 'APPROVED',
  reviewNote: '',
});

const isSubmittingReview = ref(false);

const reviewSubtitle = computed(() => {
  if (!reviewModal.item) return '';
  return `${reviewModal.item.projectId?.code || 'Dự án'} - ${reviewModal.item.mentorId?.fullName || 'Cố vấn'}`;
});

function statusLabel(status) {
  const map = {
    pending: 'Đang chờ',
    approved: 'Đã duyệt',
    rejected: 'Đã từ chối',
  };
  return map[status] || status;
}

function statusTone(status) {
  const map = {
    pending: 'amber',
    approved: 'green',
    rejected: 'rose',
  };
  return map[status] || 'slate';
}

function formatDate(raw) {
  if (!raw) return '—';
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return '—';
  const pad2 = (n) => String(n).padStart(2, '0');
  const day = pad2(date.getDate());
  const month = pad2(date.getMonth() + 1);
  const year = date.getFullYear();
  const hour = pad2(date.getHours());
  const minute = pad2(date.getMinutes());
  return `${day}/${month}/${year} ${hour}:${minute}`;
}

function openReviewModal(item, action) {
  reviewModal.item = item;
  reviewModal.action = action;
  reviewModal.reviewNote = '';
  reviewModal.isOpen = true;
}

function closeReviewModal() {
  reviewModal.isOpen = false;
  reviewModal.item = null;
  reviewModal.action = 'APPROVED';
  reviewModal.reviewNote = '';
}

async function handleReviewSubmit() {
  if (!reviewModal.item) return;
  isSubmittingReview.value = true;
  try {
    await emit('review', {
      requestId: reviewModal.item._id || reviewModal.item.id,
      status: reviewModal.action,
      reviewNote: reviewModal.reviewNote.trim(),
    });
    closeReviewModal();
  } finally {
    isSubmittingReview.value = false;
  }
}
</script>