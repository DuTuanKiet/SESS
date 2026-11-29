/**
 * Chuẩn hóa slug tiếng Việt (CommonJS).
 * Loại dấu (NFD + xóa ký tự kết hợp), chuyển đ/Đ thành d, rồi giữ lại [a-z0-9] nối bằng '-'.
 */
const slugify = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

module.exports = { slugify };
