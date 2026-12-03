<template>
  <div class="space-y-5">
    <!-- Tiêu đề trang Tin tức & Thông báo -->
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="min-w-0">
        <h1 class="text-[20px] font-bold tracking-tight text-[#0B2545]">Tin tức &amp; Thông báo</h1>
        <p class="mt-1 text-sm text-slate-500">
          Quản lý toàn bộ tin tức trên cổng thông tin: xuất bản, nháp, tìm kiếm, chỉnh sửa và xóa tin tức.
        </p>
      </div>

      <button
        type="button"
        :disabled="isSubmitting"
        class="gov-btn-primary"
        @click="openNewsModal(null)"
      >
        {{ isSubmitting ? 'Đang lưu...' : 'Thêm tin tức' }}
      </button>
      <button
        type="button"
        :disabled="loading"
        class="gov-btn-secondary"
        @click="handleRefresh"
      >
        {{ loading ? 'Đang tải...' : 'Làm mới' }}
      </button>
      <button
        type="button"
        :disabled="loading"
        class="gov-btn-secondary"
        @click="exportExcel"
      >
        <svg class="h-3.5 w-3.5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M3 14h18M3 18h18M7 10v8M11 10v8M15 10v8" />
        </svg>
        Xuất Excel
      </button>
    </div>

    <div v-if="errorMessage" class="gov-panel border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700" role="alert">
      {{ errorMessage }}
    </div>

    <!-- Bộ lọc & Tìm kiếm -->
    <section class="gov-panel">
      <div class="border-b border-slate-200/60 px-5 py-3.5">
        <h2 class="text-[14px] font-semibold tracking-tight text-[#0B1F3A] mb-3">Danh sách tin tức</h2>
        <div class="w-full grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div class="md:col-span-6">
            <input
              v-model="filters.search"
              type="text"
              placeholder="Tìm kiếm tiêu đề, tóm tắt, nội dung..."
              aria-label="Tìm kiếm tin tức"
              class="gov-input w-full text-sm"
            />
          </div>
          <div class="md:col-span-3">
            <select
              v-model="filters.category"
              aria-label="Lọc theo thể loại"
              class="gov-input w-full text-sm"
            >
              <option value="">Tất cả thể loại</option>
              <option v-for="cat in NEWS_CATEGORIES" :key="cat" :value="cat">{{ cat }}</option>
            </select>
          </div>
          <div class="md:col-span-3 flex flex-col sm:flex-row sm:items-end gap-2">
            <select
              v-model="filters.status"
              aria-label="Lọc theo trạng thái xuất bản"
              class="gov-input w-full text-sm"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="PUBLISHED">Đang công khai</option>
              <option value="DRAFT">Bản nháp</option>
            </select>
            <button
              v-if="filters.search || filters.category || filters.status"
              type="button"
              class="gov-btn-secondary shrink-0"
              @click="resetFilters"
            >
              Đặt lại
            </button>
          </div>
        </div>
      </div>

      <div v-if="loading" class="px-5 py-10 text-center text-xs text-slate-400">
        Đang tải danh sách tin tức...
      </div>

      <div class="px-5 pb-3">
        <table class="w-full text-sm">
          <thead>
            <tr class="gov-table-head">
              <th class="px-4 py-2.5">Tiêu đề</th>
              <th class="whitespace-nowrap px-4 py-2.5">Thể loại</th>
              <th class="whitespace-nowrap px-4 py-2.5">Trạng thái</th>
              <th class="whitespace-nowrap tabular-nums px-4 py-2.5 text-right">Ngày đăng</th>
              <th class="whitespace-nowrap px-4 py-2.5 text-right">Thao tác</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="item in paginatedItems"
              :key="item._id || item.id"
              class="border-b border-slate-100 last:border-0 hover:bg-[#F8FAFC]"
            >
              <td class="px-4 py-3 align-middle max-w-xs">
                <div class="flex flex-wrap items-center gap-1.5">
                  <p class="text-xs font-medium text-slate-800 line-clamp-2">{{ item.title }}</p>
                  <span
                    v-if="item.isPinned"
                    class="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#1E56D9]"
                  >
                    Đã ghim
                  </span>
                </div>
                <p v-if="item.summary" class="mt-0.5 text-[11px] text-slate-400 line-clamp-1">{{ item.summary }}</p>
              </td>

              <td class="whitespace-nowrap px-4 py-3 align-middle">
                <span class="gov-tag">{{ item.category || 'Thông báo' }}</span>
              </td>

              <td class="whitespace-nowrap px-4 py-3 align-middle">
                <span class="gov-status-dot" :class="statusDotClass(item.isPublished)">
                  {{ item.isPublished ? 'Đang công khai' : 'Bản nháp' }}
                </span>
              </td>

              <td class="whitespace-nowrap tabular-nums px-4 py-3 align-middle font-mono text-xs text-slate-500 text-right">
                {{ formatDateTime(item.publishedAt || item.createdAt) }}
              </td>

              <td class="whitespace-nowrap px-4 py-3 text-right align-middle">
                <div class="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    class="gov-btn-secondary text-xs px-2.5 py-1.5 whitespace-nowrap"
                    @click="openNewsModal(item)"
                  >
                    Xem chi tiết
                  </button>
                  <button
                    type="button"
                    class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9]"
                    @click="toggleNewsPin(item)"
                  >
                    {{ item.isPinned ? 'Bỏ ghim' : 'Ghim' }}
                  </button>
                  <button
                    type="button"
                    class="gov-btn-danger text-xs px-2.5 py-1.5 whitespace-nowrap"
                    @click="confirmDelete(item)"
                  >
                    Xóa
                  </button>
                </div>
              </td>
            </tr>

            <tr v-if="!paginatedItems.length">
              <td colspan="5" class="px-4 py-8 text-center text-sm text-slate-400">
                Không có tin tức phù hợp với bộ lọc hiện tại
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <AdminPagination
        v-if="totalPages > 1"
        :page="pagination.page"
        :page-size="pagination.limit"
        :total="pagination.total"
        unit="tin tức"
        @update:page="setPage"
        @update:page-size="setPageSize"
      />
    </section>

    <!-- Modal tạo / chi tiết / cập nhật tin tức -->
    <AdminModal
      v-if="modal.isOpen"
      :title="modal.item ? 'Chi tiết &amp; Cập nhật tin tức' : 'Tạo tin tức mới'"
      :is-open="modal.isOpen"
      maxWidth="lg"
      :closeDisabled="isSubmitting"
      @close="closeNewsModal"
      @submit="handleNewsSubmit"
    >
      <div class="space-y-4">
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Tiêu đề tin tức <span class="text-rose-500">*</span></label>
          <input
            v-model="form.title"
            type="text"
            placeholder="Nhập tiêu đề tin tức"
            class="gov-input w-full text-sm"
          />
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Thể loại</label>
            <select
              v-model="form.category"
              class="gov-input w-full text-sm"
            >
              <option v-for="cat in NEWS_CATEGORIES" :key="cat" :value="cat">{{ cat }}</option>
            </select>
          </div>
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <input
                id="news-is-pinned"
                v-model="form.isPinned"
                type="checkbox"
                class="gov-checkbox rounded border-slate-300 text-[#1E56D9] focus:ring-[#1E56D9]"
              />
              <label for="news-is-pinned" class="text-xs font-medium text-slate-700 cursor-pointer">
                Ghim lên đầu trang
              </label>
            </div>
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Trạng thái</label>
            <select
              v-model="form.isPublished"
              class="gov-input w-full text-sm"
            >
              <option value="true">Đang công khai</option>
              <option value="false">Bản nháp</option>
            </select>
          </div>
        </div>

        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Tóm tắt</label>
          <textarea
            v-model="form.summary"
            rows="2"
            placeholder="Tóm tắt ngắn gọn nội dung tin tức..."
            class="gov-input w-full text-sm"
          ></textarea>
        </div>

        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Nội dung chi tiết</label>
          <textarea
            v-model="form.content"
            rows="6"
            placeholder="Nhập nội dung bài viết..."
            class="gov-input w-full text-sm"
          ></textarea>
        </div>

        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Ảnh đại diện (URL)</label>
          <input
            v-model="form.thumbnailUrl"
            type="text"
            placeholder="https://..."
            class="gov-input w-full text-sm"
          />
        </div>

        <p class="mt-2 text-xs text-slate-500">
          Slug được sinh tự động từ tiêu đề khi lưu. Thay đổi trạng thái sang "Bản nháp" sẽ ẩn tin trên cổng công khai.
        </p>
      </div>

      <template #footer>
        <button type="button" class="gov-btn-secondary" @click="closeNewsModal">Đóng</button>
        <button
          v-if="modal.item"
          type="button"
          class="gov-btn-danger"
          :disabled="isSubmitting"
          @click="confirmDeleteFromModal"
        >
          {{ isSubmitting ? 'Đang xóa...' : 'Xóa tin tức' }}
        </button>
        <button
          type="button"
          class="gov-btn-primary"
          :disabled="isSubmitting"
          @click="handleNewsSubmit"
        >
          {{ isSubmitting ? 'Đang lưu...' : modal.item ? 'Cập nhật' : 'Xuất bản' }}
        </button>
      </template>
    </AdminModal>

    <!-- Modal xác nhận xóa -->
    <AdminModal
      v-if="deleteConfirm.isOpen"
      :title="'Xác nhận xóa tin tức'"
      :is-open="deleteConfirm.isOpen"
      maxWidth="sm"
      :closeDisabled="isSubmitting"
      @close="deleteConfirm.isOpen = false"
    >
      <p class="text-sm text-slate-600">
        Bạn có chắc chắn muốn xóa tin tức <strong>{{ deleteConfirm.item?.title }}</strong>?
        Hành động này không thể hoàn tác.
      </p>
      <template #footer>
        <button type="button" class="gov-btn-secondary" @click="deleteConfirm.isOpen = false">Hủy</button>
        <button
          type="button"
          class="gov-btn-danger"
          :disabled="isSubmitting"
          @click="executeDelete"
        >
          {{ isSubmitting ? 'Đang xóa...' : 'Xác nhận xóa' }}
        </button>
      </template>
    </AdminModal>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useToastStore } from '@/stores/toast';
import { useAdminAwardsNewsStore } from '@/modules/administration/stores/useAdminAwardsNewsStore';
import { adminService } from '@/modules/administration/services/adminService';
import { NEWS_CATEGORIES } from '@/modules/administration/constants/adminConstants';
import AdminPagination from '@/modules/administration/common/components/ui/AdminPagination.vue';
import AdminModal from '@/modules/administration/common/components/ui/AdminModal.vue';
import { downloadAdminExcel } from '@/modules/administration/composables/useAdminExcelExport';

const toastStore = useToastStore();
const awardsStore = useAdminAwardsNewsStore();

const NEWS_STATUS = {
  PUBLISHED: { label: 'Đang công khai', tone: 'green' },
  DRAFT: { label: 'Bản nháp', tone: 'amber' },
};

const loading = ref(false);
const errorMessage = ref('');
const isSubmitting = ref(false);

const filters = ref({ search: '', category: '', status: '' });
const page = ref(1);
const limit = ref(20);
const total = ref(0);

const items = ref([]);
const paginatedItems = computed(() => items.value);
const pagination = computed(() => ({ page: page.value, limit: limit.value, total: total.value }));
const totalPages = computed(() => Math.ceil(total.value / limit.value) || 1);

const modal = ref({ isOpen: false, item: null });
const form = ref({ title: '', category: 'Thông báo', isPublished: true, isPinned: false, summary: '', content: '', thumbnailUrl: '' });

const deleteConfirm = ref({ isOpen: false, item: null });

function normalizeList(res) {
  const data = res || {};
  const list = Array.isArray(data.data) ? data.data : Array.isArray(data) ? data : [];
  const pagination = data.pagination || {};
  return { list, page: pagination.page || 1, limit: pagination.limit || 20, total: pagination.total || list.length };
}

async function loadNews() {
  loading.value = true;
  errorMessage.value = '';
  try {
    const res = await adminService.listNews({
      page: page.value,
      limit: limit.value,
      keyword: filters.value.search || undefined,
      category: filters.value.category || undefined,
    });
    const { list, page: p, limit: l, total: t } = normalizeList(res);
    items.value = list;
    page.value = p;
    limit.value = l;
    total.value = t;
  } catch (err) {
    errorMessage.value = err.message || 'Không tải được danh sách tin tức.';
    toastStore.add({ message: errorMessage.value, type: 'error' });
  } finally {
    loading.value = false;
  }
}

async function handleRefresh() {
  page.value = 1;
  await loadNews();
}

function resetFilters() {
  filters.value = { search: '', category: '', status: '' };
  page.value = 1;
  loadNews();
}

function setPage(p) {
  page.value = p;
  loadNews();
}

function setPageSize(s) {
  limit.value = s;
  page.value = 1;
  loadNews();
}

function formatDateTime(raw) {
  if (!raw) return '—';
  const d = new Date(raw);
  if (isNaN(d.getTime())) return '—';
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function statusDotClass(isPublished) {
  return isPublished ? 'gov-status-active' : 'gov-status-pending';
}

function openNewsModal(item = null) {
  modal.value.item = item;
  form.value = {
    title: item ? item.title : '',
    category: item ? (item.category || 'Thông báo') : 'Thông báo',
    isPublished: item ? String(item.isPublished === true) : 'true',
    isPinned: item ? Boolean(item.isPinned) : false,
    summary: item ? item.summary || '' : '',
    content: item ? item.content || '' : '',
    thumbnailUrl: item ? item.thumbnailUrl || '' : '',
  };
  modal.value.isOpen = true;
}

function closeNewsModal() {
  modal.value.isOpen = false;
  modal.value.item = null;
}

async function toggleNewsPin(item) {
  try {
    await adminService.pinNews(item._id || item.id);
    toastStore.add({ message: item.isPinned ? 'Đã bỏ ghim tin tức.' : 'Đã ghim tin tức lên đầu trang.', type: 'success' });
    await loadNews();
  } catch (err) {
    toastStore.add({ message: err.message || 'Thao tác ghim không thành công.', type: 'error' });
  }
}

async function handleNewsSubmit() {
  if (!form.value.title || !String(form.value.title).trim()) {
    toastStore.add({ message: 'Tiêu đề tin tức là bắt buộc.', type: 'warning' });
    return;
  }
  isSubmitting.value = true;
  try {
    const payload = {
      title: String(form.value.title).trim(),
      slug: form.value.item ? form.value.item.slug : undefined,
      summary: form.value.summary,
      content: form.value.content,
      thumbnailUrl: form.value.thumbnailUrl,
      category: form.value.category,
      isPublished: form.value.isPublished === 'true',
      isPinned: Boolean(form.value.isPinned),
    };
    if (modal.value.item) {
      await adminService.updateNews(modal.value.item._id || modal.value.item.id, payload);
      toastStore.add({ message: 'Cập nhật tin tức thành công.', type: 'success' });
    } else {
      await adminService.createNews(payload);
      toastStore.add({ message: 'Tạo tin tức thành công.', type: 'success' });
    }
    closeNewsModal();
    await loadNews();
  } catch (err) {
    toastStore.add({ message: err.message || 'Lưu tin tức không thành công.', type: 'error' });
  } finally {
    isSubmitting.value = false;
  }
}

function confirmDelete(item) {
  deleteConfirm.value.item = item;
  deleteConfirm.value.isOpen = true;
}

function confirmDeleteFromModal() {
  deleteConfirm.value.item = modal.value.item;
  deleteConfirm.value.isOpen = true;
  closeNewsModal();
}

async function executeDelete() {
  if (!deleteConfirm.value.item) return;
  isSubmitting.value = true;
  try {
    await adminService.deleteNews(deleteConfirm.value.item._id || deleteConfirm.value.item.id);
    toastStore.add({ message: 'Xóa tin tức thành công.', type: 'success' });
    deleteConfirm.value.isOpen = false;
    deleteConfirm.value.item = null;
    await loadNews();
  } catch (err) {
    toastStore.add({ message: err.message || 'Xóa tin tức không thành công.', type: 'error' });
  } finally {
    isSubmitting.value = false;
  }
}

onMounted(() => {
  loadNews();
});

async function exportExcel() {
  try {
    const params = {
      keyword: filters.value.search || undefined,
      category: filters.value.category || undefined,
      status: filters.value.status || undefined,
    };
    await downloadAdminExcel(() => adminService.exportNewsExcel(params), `Tin_tuc_Thong_bao_${new Date().toISOString().slice(0, 10)}.xlsx`);
  } catch (err) {
    toastStore.add({ message: err?.response?.data?.message || err.message || 'Xuất tin tức ra Excel thất bại.', type: 'error' });
  }
}
</script>
