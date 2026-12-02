const { z } = require('zod');

const VN_OFFSET = '+07:00';

function isValidDate(value) {
  return !Number.isNaN(Date.parse(value));
}

// Chuẩn hóa chuỗi ngày về ISO có múi giờ Việt Nam (+07:00) để tránh lệch khi so sánh.
function normalizeDateString(value, endOfDay) {
  const raw = String(value).trim();
  const dateOnly = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnly) {
    const time = endOfDay ? 'T23:59:59.999' : 'T00:00:00.000';
    return `${raw}${time}${VN_OFFSET}`;
  }
  const dateTimeMinute = raw.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  if (dateTimeMinute) {
    return `${raw}:00${VN_OFFSET}`;
  }
  return raw;
}

function buildDateSchema({ required, endOfDay }) {
  const base = z
    .string({ required_error: 'Ngày tháng là bắt buộc.' })
    .refine((v) => isValidDate(v), { message: 'Ngày tháng không hợp lệ.' })
    .transform((v) => normalizeDateString(v, endOfDay));

  if (required) {
    return z.preprocess((v) => (typeof v === 'string' ? v.trim() : v), base);
  }

  return z.preprocess((v) => {
    if (v === undefined || v === null) return null;
    if (typeof v === 'string' && v.trim() === '') return null;
    if (typeof v === 'string') return v.trim();
    return v;
  }, z.union([base, z.null()]).optional());
}

function flexibleDateRequired({ endOfDay = false } = {}) {
  return buildDateSchema({ required: true, endOfDay });
}

function flexibleDateOptional({ endOfDay = false } = {}) {
  return buildDateSchema({ required: false, endOfDay });
}

function optionalEmailOrEmpty() {
  return z.preprocess((v) => {
    if (v === undefined || v === null) return undefined;
    if (typeof v === 'string' && v.trim() === '') return undefined;
    return typeof v === 'string' ? v.trim() : v;
  }, z.string().email().optional());
}

module.exports = {
  flexibleDateRequired,
  flexibleDateOptional,
  optionalEmailOrEmpty,
  isValidDate,
};