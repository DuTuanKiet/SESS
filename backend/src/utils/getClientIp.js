/**
 * Lấy địa chỉ IP thực tế của client từ Express request.
 * Thứ tự ưu tiên:
 *   1. x-forwarded-for (lấy IP đầu tiên, khi chạy sau reverse proxy)
 *   2. x-real-ip
 *   3. req.ip (đã được Express chuẩn hóa khi trust proxy bật)
 *   4. req.socket?.remoteAddress
 *
 * Chuẩn hóa:
 *   - ::1 và ::ffff:127.0.0.1 -> 127.0.0.1
 *   - Cắt tiền tố ::ffff: cho mọi địa chỉ IPv4-mapped IPv6
 *   - Trả '' khi không xác định được IP
 */
const normalizeIp = (ip) => {
  if (!ip) return '';
  let s = String(ip).trim();
  if (s.startsWith('::ffff:')) s = s.slice(7);
  if (s === '::1') return '127.0.0.1';
  return s;
};

const getClientIp = (req) => {
  if (!req) return '';
  const headers = req.headers || {};
  const forwarded = headers['x-forwarded-for'];
  if (forwarded) {
    const first = String(forwarded).split(',')[0].trim();
    if (first) return normalizeIp(first);
  }
  const realIp = headers['x-real-ip'];
  if (realIp) return normalizeIp(String(realIp).trim());
  if (req.ip) return normalizeIp(req.ip);
  if (req.socket && req.socket.remoteAddress) return normalizeIp(req.socket.remoteAddress);
  return '';
};

module.exports = { getClientIp, normalizeIp };
