export function resolveMediaUrl(url) {
  if (!url) return '';
  const s = String(url).trim();
  if (!s) return '';
  if (/^(https?:|data:|blob:)/i.test(s)) return s;
  const base = import.meta.env.VITE_API_BASE_URL || '';
  const origin = base.replace(/\/api(\/v1)?\/?$/i, '').replace(/\/+$/, '');
  if (s.startsWith('/')) return origin ? origin + s : s;
  return origin ? origin + '/' + s : s;
}
