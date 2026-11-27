import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { adminService } from '@/modules/administration/services/adminService';
import { useToastStore } from '@/stores/toast';

const SITE_CONTENT_KEYS = [
  'home',
  'rules',
  'about',
  'support',
  'criteria_notes',
  'contact_info',
  'footer',
];

export const useAdminSiteContentStore = defineStore('adminSiteContent', () => {
  const toastStore = useToastStore();

  const siteContent = ref({});
  const isLoading = ref(false);
  const isSubmitting = ref(false);
  const errorMessage = ref('');
  const lastUpdated = ref(null);

  const getContent = (key) => computed(() => siteContent.value[key] || {});

  async function loadAll({ silent = true } = {}) {
    if (!silent) isLoading.value = true;
    errorMessage.value = '';
    try {
      const res = await adminService.getAllSiteContent();
      if (res.success) {
        siteContent.value = res.data;
        lastUpdated.value = new Date();
      }
    } catch (e) {
      console.error('[adminSiteContent] GET /admin/site-content thất bại:', e);
      errorMessage.value = e.message || 'Không tải được nội dung trang.';
      if (!silent) toastStore.add({ type: 'error', message: errorMessage.value });
    } finally {
      isLoading.value = false;
    }
  }

  async function updateContent(key, payload) {
    isSubmitting.value = true;
    errorMessage.value = '';
    try {
      const res = await adminService.updateSiteContent(key, payload);
      if (res.success) {
        siteContent.value = { ...siteContent.value, [key]: res.data };
        lastUpdated.value = new Date();
        toastStore.add({ type: 'success', message: 'Đã lưu thay đổi và cập nhật lên cổng công khai' });
        return true;
      }
      throw new Error(res.message || 'Cập nhật thất bại.');
    } catch (e) {
      console.error(`[adminSiteContent] PUT /admin/site-content/${key} thất bại:`, e);
      const fieldErrors = Array.isArray(e.errors) && e.errors.length
        ? e.errors.map((it) => `${it.field}: ${it.message}`).join('; ')
        : '';
      errorMessage.value = fieldErrors
        ? `Lưu thất bại — ${fieldErrors}`
        : e.message || 'Đã xảy ra lỗi khi lưu.';
      toastStore.add({ type: 'error', message: errorMessage.value });
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function resetContent(key) {
    isSubmitting.value = true;
    errorMessage.value = '';
    try {
      const res = await adminService.resetSiteContent(key);
      if (res.success) {
        siteContent.value = { ...siteContent.value, [key]: res.data };
        lastUpdated.value = new Date();
        toastStore.add({ type: 'success', message: 'Đã khôi phục nội dung mặc định.' });
        return true;
      }
      throw new Error(res.message || 'Khôi phục thất bại.');
    } catch (e) {
      console.error(`[adminSiteContent] POST /admin/site-content/${key}/reset thất bại:`, e);
      errorMessage.value = e.message || 'Đã xảy ra lỗi khi khôi phục.';
      toastStore.add({ type: 'error', message: errorMessage.value });
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  function clearError() {
    errorMessage.value = '';
  }

  return {
    siteContent,
    isLoading,
    isSubmitting,
    errorMessage,
    lastUpdated,
    SITE_CONTENT_KEYS,
    getContent,
    loadAll,
    updateContent,
    resetContent,
    clearError,
  };
});