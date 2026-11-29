import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { adminService } from '@/modules/administration/services/adminService';
import { useToastStore } from '@/stores/toast';

export const useAdminContactsStore = defineStore('adminContacts', () => {
  const toastStore = useToastStore();

  const messages = ref([]);
  const isLoading = ref(false);
  const isSubmitting = ref(false);
  const errorMessage = ref('');
  const total = ref(0);
  const page = ref(1);
  const limit = ref(20);

  const filters = ref({
    status: '',
    search: '',
  });

  const filteredMessages = computed(() => {
    let result = messages.value;
    if (filters.value.status) {
      result = result.filter((m) => m.status === filters.value.status);
    }
    if (filters.value.search) {
      const q = filters.value.search.toLowerCase();
      result = result.filter(
        (m) =>
          (m.fullName?.toLowerCase().includes(q) || '') ||
          (m.email?.toLowerCase().includes(q) || '') ||
          (m.subject?.toLowerCase().includes(q) || '') ||
          (m.message?.toLowerCase().includes(q) || '')
      );
    }
    return result;
  });

  const statusOptions = computed(() => [
    { value: '', label: 'Tất cả trạng thái' },
    { value: 'NEW', label: 'Mới' },
    { value: 'IN_PROGRESS', label: 'Đang xử lý' },
    { value: 'RESOLVED', label: 'Đã phản hồi' },
  ]);

  async function loadMessages({ silent = true } = {}) {
    if (!silent) isLoading.value = true;
    errorMessage.value = '';
    try {
      const params = {
        page: page.value,
        limit: limit.value,
        ...(filters.value.status && { status: filters.value.status }),
        ...(filters.value.search && { search: filters.value.search }),
      };
      const res = await adminService.listContactMessages(params);
      if (res.success) {
        messages.value = res.data.items;
        total.value = res.data.total;
        page.value = res.data.page;
        limit.value = res.data.limit;
      }
    } catch (e) {
      errorMessage.value = e.message || 'Không tải được hộp thư liên hệ.';
      if (!silent) toastStore.add({ type: 'error', message: errorMessage.value });
    } finally {
      isLoading.value = false;
    }
  }

  async function updateMessage(id, payload) {
    isSubmitting.value = true;
    errorMessage.value = '';
    try {
      const res = await adminService.updateContactMessage(id, payload);
      if (res.success) {
        const idx = messages.value.findIndex((m) => m._id === id || m.id === id);
        if (idx !== -1) messages.value[idx] = res.data;
        toastStore.add({ type: 'success', message: 'Đã cập nhật tin nhắn.' });
        return true;
      }
      throw new Error(res.message || 'Cập nhật thất bại.');
    } catch (e) {
      errorMessage.value = e.message || 'Đã xảy ra lỗi khi cập nhật.';
      toastStore.add({ type: 'error', message: errorMessage.value });
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function deleteMessage(id) {
    isSubmitting.value = true;
    errorMessage.value = '';
    try {
      const res = await adminService.deleteContactMessage(id);
      if (res.success) {
        messages.value = messages.value.filter((m) => m._id !== id && m.id !== id);
        total.value = Math.max(0, total.value - 1);
        toastStore.add({ type: 'success', message: 'Đã xóa tin nhắn.' });
        return true;
      }
      throw new Error(res.message || 'Xóa thất bại.');
    } catch (e) {
      errorMessage.value = e.message || 'Đã xảy ra lỗi khi xóa.';
      toastStore.add({ type: 'error', message: errorMessage.value });
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  function setFilter(key, value) {
    filters.value[key] = value;
    page.value = 1;
  }

  function setPage(p) {
    page.value = p;
  }

  function setPageSize(s) {
    limit.value = s;
    page.value = 1;
  }

  function resetFilters() {
    filters.value = { status: '', search: '' };
    page.value = 1;
  }

  return {
    messages,
    isLoading,
    isSubmitting,
    errorMessage,
    total,
    page,
    limit,
    filters,
    filteredMessages,
    statusOptions,
    loadMessages,
    updateMessage,
    deleteMessage,
    setFilter,
    setPage,
    setPageSize,
    resetFilters,
  };
});