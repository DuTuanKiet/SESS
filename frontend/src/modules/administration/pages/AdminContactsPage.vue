<template>
  <div class="space-y-5">
    <!-- Tiêu đề trang Hộp thư Liên hệ -->
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="min-w-0">
        <h1 class="text-[20px] font-bold tracking-tight text-[#0B2545]">Hộp thư liên hệ</h1>
        <p class="mt-1 text-sm text-slate-500">
          Quản lý tin nhắn gửi từ form liên hệ trang công khai: lọc theo trạng thái, tìm kiếm, xem chi tiết, cập nhật trạng thái & ghi chú.
        </p>
      </div>

      <div class="flex items-center gap-2">
        <button type="button" class="gov-btn-secondary" @click="exportExcel">Xuất Excel Hộp thư</button>
        <button
          type="button"
          :disabled="store.isLoading"
          class="gov-btn-secondary"
          @click="handleRefresh"
        >
          {{ store.isLoading ? 'Đang tải...' : 'Làm mới' }}
        </button>
      </div>
    </div>

    <div v-if="store.errorMessage" class="gov-panel border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700" role="alert">
      {{ store.errorMessage }}
    </div>

    <!-- Bộ lọc & Tìm kiếm -->
    <section class="gov-panel">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/60 px-5 py-3.5">
        <h2 class="text-[14px] font-semibold tracking-tight text-[#0B1F3A]">Danh sách tin nhắn</h2>

        <div class="flex flex-wrap items-center gap-2">
          <input
            v-model="store.filters.search"
            type="text"
            placeholder="Tìm tên, email, tiêu đề, nội dung..."
            aria-label="Tìm kiếm tin nhắn"
            class="w-64 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
          />

          <select
            v-model="store.filters.status"
            aria-label="Lọc theo trạng thái"
            class="w-40 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
          >
            <option value="">Tất cả trạng thái</option>
            <option v-for="opt in store.statusOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>

          <button
            v-if="store.hasFilters"
            type="button"
            class="gov-btn-secondary"
            @click="store.resetFilters()"
          >
            Đặt lại
          </button>
        </div>
      </div>

      <div v-if="store.isLoading" class="px-5 py-10 text-center text-xs text-slate-400">
        Đang tải hộp thư liên hệ...
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-sm min-w-0">
          <thead>
            <tr class="gov-table-head">
              <th class="whitespace-nowrap px-4 py-2.5">Thời gian</th>
              <th class="whitespace-nowrap px-4 py-2.5">Người gửi</th>
              <th class="whitespace-nowrap px-4 py-2.5">Tiêu đề</th>
              <th class="whitespace-nowrap px-4 py-2.5">Trạng thái</th>
              <th class="whitespace-nowrap px-4 py-2.5 text-right">Thao tác</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="msg in store.filteredMessages"
              :key="msg._id || msg.id"
              class="border-b border-slate-100 last:border-0 hover:bg-[#F8FAFC]"
            >
              <td class="whitespace-nowrap px-4 py-3 align-middle font-mono text-xs text-slate-500">
                {{ formatDateTime(msg.createdAt) }}
              </td>

              <td class="px-4 py-3 align-middle max-w-xs">
                <p class="whitespace-nowrap text-xs font-medium text-slate-800 truncate">{{ msg.fullName }}</p>
                <p class="mt-0.5 whitespace-nowrap text-[11px] text-slate-400 truncate">{{ msg.email }}</p>
              </td>

              <td class="px-4 py-3 align-middle max-w-md">
                <p class="text-xs text-slate-600 line-clamp-1">{{ msg.subject }}</p>
              </td>

              <td class="px-4 py-3 align-middle">
                <span class="gov-status-dot" :class="statusDotClass(msg.status)">
                  {{ getStatusLabel(msg.status) }}
                </span>
              </td>

              <td class="px-4 py-3 text-right align-middle">
                <div class="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    class="gov-btn-secondary"
                    @click="openDetail(msg)"
                  >
                    Xem chi tiết
                  </button>
                  <button
                    v-if="msg.status !== 'RESOLVED'"
                    type="button"
                    class="gov-btn-primary"
                    @click="quickResolve(msg)"
                  >
                    Đánh dấu đã xử lý
                  </button>
                </div>
              </td>
            </tr>

            <tr v-if="!store.filteredMessages.length">
              <td colspan="5" class="px-4 py-8 text-center text-sm text-slate-400">
                Không có tin nhắn phù hợp với bộ lọc hiện tại
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <AdminPagination
        v-if="store.total > store.limit"
        :page="store.page"
        :page-size="store.limit"
        :total="store.total"
        unit="tin nhắn"
        @update:page="store.setPage"
        @update:page-size="store.setPageSize"
      />
    </section>

    <!-- Modal xem chi tiết & cập nhật -->
    <AdminModal
      v-if="detailModal.isOpen"
      :title="'Chi tiết tin nhắn liên hệ'"
      :is-open="detailModal.isOpen"
      size="lg"
      @close="closeDetailModal"
      @confirm="submitDetailUpdate"
    >
      <div class="space-y-4" v-if="detailModal.message">
        <div class="grid grid-cols-1 gap-3 md:grid-cols-2 text-sm">
          <div>
            <p class="text-xs text-slate-400">Họ tên</p>
            <p class="font-medium text-slate-900">{{ detailModal.message.fullName }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-400">Email</p>
            <p class="font-medium text-slate-900">{{ detailModal.message.email }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-400">Tiêu đề</p>
            <p class="font-medium text-slate-900">{{ detailModal.message.subject }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-400">Thời gian</p>
            <p class="font-medium text-slate-900">{{ formatDateTime(detailModal.message.createdAt) }}</p>
          </div>
          <div class="md:col-span-2">
            <p class="text-xs text-slate-400">Trạng thái</p>
            <span class="gov-status-dot" :class="statusDotClass(detailModal.message.status)">
              {{ getStatusLabel(detailModal.message.status) }}
            </span>
          </div>
        </div>

        <div>
          <p class="text-xs text-slate-400 mb-1">Nội dung tin nhắn</p>
          <div class="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 whitespace-pre-wrap max-h-64 overflow-auto">
            {{ detailModal.message.message }}
          </div>
        </div>

        <div v-if="detailModal.message.adminNote" class="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p class="text-xs text-amber-800 mb-1">Ghi chú Admin</p>
          <p class="text-sm text-amber-900">{{ detailModal.message.adminNote }}</p>
          <p v-if="detailModal.message.resolvedAt" class="text-xs text-amber-600 mt-1">
            Đã xử lý lúc: {{ formatDateTime(detailModal.message.resolvedAt) }}
          </p>
        </div>

        <div class="pt-4 border-t border-slate-100">
          <h4 class="text-sm font-semibold text-slate-900 mb-3">Cập nhật trạng thái & Ghi chú</h4>
          <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Trạng thái mới <span class="text-rose-500">*</span></label>
              <select
                v-model="detailModal.form.status"
                class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
              >
                <option value="NEW">Mới</option>
                <option value="IN_PROGRESS">Đang xử lý</option>
                <option value="RESOLVED">Đã phản hồi</option>
              </select>
            </div>
          </div>
          <div class="mt-3">
            <label class="block text-xs font-medium text-slate-700 mb-1">Ghi chú Admin</label>
            <textarea
              v-model="detailModal.form.adminNote"
              rows="3"
              class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15 resize-none"
              placeholder="Nhập ghi chú xử lý, phản hồi nội bộ..."
            ></textarea>
          </div>
        </div>
      </div>

      <template #footer>
        <button type="button" class="gov-btn-secondary" @click="closeDetailModal">Đóng</button>
        <button
          type="button"
          class="gov-btn-danger"
          :disabled="store.isSubmitting"
          @click="confirmDelete"
        >
          Xóa tin nhắn
        </button>
        <button
          type="button"
          class="gov-btn-primary"
          :disabled="store.isSubmitting"
          @click="submitDetailUpdate"
        >
          {{ store.isSubmitting ? 'Đang lưu...' : 'Lưu thay đổi' }}
        </button>
      </template>
    </AdminModal>

    <!-- Modal xác nhận xóa -->
    <AdminModal
      v-if="deleteConfirm.isOpen"
      :title="'Xác nhận xóa'"
      :is-open="deleteConfirm.isOpen"
      size="sm"
      @close="deleteConfirm.isOpen = false"
      @confirm="executeDelete"
    >
      <p class="text-sm text-slate-600">
        Bạn có chắc chắn muốn xóa tin nhắn từ <strong>{{ deleteConfirm.message?.fullName }}</strong> ({{ deleteConfirm.message?.subject }})?
        Hành động này không thể hoàn tác.
      </p>
      <template #footer>
        <button type="button" class="gov-btn-secondary" @click="deleteConfirm.isOpen = false">Hủy</button>
        <button type="button" class="gov-btn-danger" :disabled="store.isSubmitting" @click="executeDelete">
          {{ store.isSubmitting ? 'Đang xóa...' : 'Xác nhận xóa' }}
        </button>
      </template>
    </AdminModal>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useToastStore } from '@/stores/toast';
import { useAdminContactsStore } from '@/modules/administration/stores/useAdminContactsStore';
import AdminPagination from '@/modules/administration/common/components/ui/AdminPagination.vue';
import AdminModal from '@/modules/administration/common/components/ui/AdminModal.vue';
import { downloadAdminExcel, adminService } from '@/modules/administration/composables/useAdminExcelExport';

const store = useAdminContactsStore();
const toastStore = useToastStore();

async function exportExcel() {
  try {
    const params = {
      keyword: store.filters.search || undefined,
      status: store.filters.status || undefined,
    };
    await downloadAdminExcel(() => adminService.exportContactsExcel(params), `Hop_thu_lien_he_${new Date().toISOString().slice(0, 10)}.xlsx`);
  } catch (err) {
    toastStore.add({ message: err?.response?.data?.message || err.message || 'Xuất hộp thư liên hệ ra Excel thất bại.', type: 'error' });
  }
}

const detailModal = ref({ isOpen: false, message: null, form: { status: 'NEW', adminNote: '' } });
const deleteConfirm = ref({ isOpen: false, message: null });

function formatDateTime(raw) {
  if (!raw) return '—';
  const d = new Date(raw);
  if (isNaN(d.getTime())) return '—';
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getStatusLabel(status) {
  const map = { NEW: 'Mới', IN_PROGRESS: 'Đang xử lý', RESOLVED: 'Đã phản hồi' };
  return map[status] || status;
}

function statusDotClass(status) {
  const map = { NEW: 'gov-status-pending', IN_PROGRESS: 'gov-status-pending', RESOLVED: 'gov-status-active' };
  return map[status] || '';
}

function openDetail(msg) {
  detailModal.value.message = msg;
  detailModal.value.form = {
    status: msg.status,
    adminNote: msg.adminNote || '',
  };
  detailModal.value.isOpen = true;
}

function closeDetailModal() {
  detailModal.value.isOpen = false;
  detailModal.value.message = null;
  detailModal.value.form = { status: 'NEW', adminNote: '' };
}

async function submitDetailUpdate() {
  if (!detailModal.value.message) return;
  const payload = {
    status: detailModal.value.form.status,
    adminNote: detailModal.value.form.adminNote,
  };
  const ok = await store.updateMessage(detailModal.value.message._id || detailModal.value.message.id, payload);
  if (ok) {
    closeDetailModal();
  }
}

async function quickResolve(msg) {
  await store.updateMessage(msg._id || msg.id, { status: 'RESOLVED', adminNote: msg.adminNote || 'Đã xử lý nhanh từ danh sách' });
}

function confirmDelete() {
  if (!detailModal.value.message) return;
  deleteConfirm.value.message = detailModal.value.message;
  deleteConfirm.value.isOpen = true;
  closeDetailModal();
}

async function executeDelete() {
  if (!deleteConfirm.value.message) return;
  const ok = await store.deleteMessage(deleteConfirm.value.message._id || deleteConfirm.value.message.id);
  if (ok) {
    deleteConfirm.value.isOpen = false;
    deleteConfirm.value.message = null;
  }
}

function handleRefresh() {
  store.loadMessages({ silent: false });
}

onMounted(async () => {
  await store.loadMessages({ silent: true });
});
</script>