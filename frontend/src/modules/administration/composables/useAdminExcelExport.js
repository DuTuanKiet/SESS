import { adminService } from '@/modules/administration/services/adminService';

/**
 * Tải một endpoint xuất Excel (blob) từ adminService và trigger download.
 * @param {Function} apiFn hàm gọi adminService trả về blob (responseType blob)
 * @param {string} fallbackName tên tệp mặc định
 */
export async function downloadAdminExcel(apiFn, fallbackName) {
  const res = await apiFn();
  const blob = new Blob([res], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = fallbackName || `Bao_cao_${new Date().toISOString().slice(0, 10)}.xlsx`;
  link.click();
  URL.revokeObjectURL(link.href);
}

export { adminService };