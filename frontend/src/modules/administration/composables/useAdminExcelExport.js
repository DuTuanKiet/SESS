import { adminService } from '@/modules/administration/services/adminService';

/**
 * Extract filename from Content-Disposition header.
 * @param {string} headerValue
 * @returns {string|null}
 */
function extractFilenameFromHeader(headerValue) {
  if (!headerValue) return null;
  // Try RFC 5987 format: filename*=UTF-8''encodedFilename
  const rfc5987Match = headerValue.match(/filename\*=UTF-8''([^;]+)/i);
  if (rfc5987Match) {
    try {
      return decodeURIComponent(rfc5987Match[1]);
    } catch {
      // fallback
    }
  }
  // Try standard format: filename="filename.xlsx"
  const standardMatch = headerValue.match(/filename=("?)(.*?)\1(?:;|$)/i);
  if (standardMatch) {
    return standardMatch[2].replace(/^"|"$/g, '');
  }
  return null;
}

/**
 * Tải một endpoint xuất Excel (blob) từ adminService và trigger download.
 * @param {Function} apiFn hàm gọi adminService trả về blob (responseType blob)
 * @param {string} fallbackName tên tệp mặc định (nếu server không trả Content-Disposition)
 */
export async function downloadAdminExcel(apiFn, fallbackName) {
  const res = await apiFn();
  // Response is a blob from axios with responseType: 'blob'
  // The actual response headers are in res.headers (lowercase)
  const contentDisposition = res.headers?.['content-disposition'];
  const filename = extractFilenameFromHeader(contentDisposition) || fallbackName || `Bao_cao_${new Date().toISOString().slice(0, 10)}.xlsx`;
  const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

export { adminService };