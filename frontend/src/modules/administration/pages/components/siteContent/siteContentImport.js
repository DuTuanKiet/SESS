/**
 * Tiện ích Nhập dữ liệu & Tải file mẫu cho CMS Thể lệ (rules) và Trung tâm hỗ trợ (support).
 * Hỗ trợ .json và .xlsx/.xls. KHÔNG đụng API — chỉ phân tích file rồi đổ lên form.
 */

async function loadXLSX() {
  const mod = await import('xlsx');
  return mod.default || mod;
}

function readAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không đọc được tệp.'));
    reader.readAsText(file);
  });
}

function readAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Không đọc được tệp.'));
    reader.readAsArrayBuffer(file);
  });
}

function normalizeEnvelope(parsed) {
  if (Array.isArray(parsed)) return { sections: parsed };
  if (parsed && typeof parsed === 'object') {
    return {
      title: parsed.title,
      subtitle: parsed.subtitle,
      sections: Array.isArray(parsed.sections) ? parsed.sections : [],
    };
  }
  return { sections: [] };
}

async function parseAnyFile(file) {
  const name = (file.name || '').toLowerCase();
  if (name.endsWith('.json')) {
    const text = await readAsText(file);
    return normalizeEnvelope(JSON.parse(text));
  }
  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    const XLSX = await loadXLSX();
    const buf = await readAsArrayBuffer(file);
    const wb = XLSX.read(buf, { type: 'array' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
    return { __rows: rows };
  }
  throw new Error('Chỉ chấp nhận tệp .json hoặc .xlsx/.xls');
}

/** Phân tích file cho tab Thể lệ -> { title?, subtitle?, sections:[{code,title,summary,note,items[]}] } */
export async function parseRulesFile(file) {
  const parsed = await parseAnyFile(file);
  if (parsed.__rows) {
    const sections = parsed.__rows
      .map((r, i) => ({
        code: r['Mã Điều'] || r.code || `ARTICLE_${i + 1}`,
        title: r['Tiêu đề'] || r.title || '',
        summary: r['Tóm tắt'] || r.summary || '',
        note: r['Ghi chú'] || r.note || '',
        items: String(r['Các ý chi tiết'] || r.items || '')
          .split(/\r?\n/)
          .map((s) => s.replace(/^\s*[-•]\s*/, '').trim())
          .filter(Boolean),
      }))
      .filter((s) => s.title || (s.items && s.items.length));
    return { sections };
  }
  return { title: parsed.title, subtitle: parsed.subtitle, sections: parsed.sections || [] };
}

/** Phân tích file cho tab Trung tâm hỗ trợ -> { title?, subtitle?, sections:[{category,items:[{question,answer}]}] } */
export async function parseSupportFile(file) {
  const parsed = await parseAnyFile(file);
  if (parsed.__rows) {
    const groups = [];
    const map = new Map();
    for (const r of parsed.__rows) {
      const category = r['Tên nhóm'] || r.category || 'Nhóm câu hỏi';
      if (!map.has(category)) {
        const g = { category, items: [] };
        map.set(category, g);
        groups.push(g);
      }
      const question = r['Câu hỏi'] || r.question || '';
      const answer = r['Câu trả lời'] || r.answer || '';
      if (question || answer) map.get(category).items.push({ question, answer });
    }
    return { sections: groups };
  }
  return { title: parsed.title, subtitle: parsed.subtitle, sections: parsed.sections || [] };
}

function downloadWorkbook(rows, sheetName, filename) {
  const XLSX = requireXLSXSync();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = (rows[0] || []).map(() => ({ wch: 24 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, filename);
}

let _xlsx = null;
function requireXLSXSync() {
  if (!_xlsx) throw new Error('XLSX chưa sẵn sàng.');
  return _xlsx;
}

async function ensureXLSX() {
  if (!_xlsx) _xlsx = await loadXLSX();
  return _xlsx;
}

export async function downloadRulesTemplate() {
  await ensureXLSX();
  const rows = [
    ['Mã Điều', 'Tiêu đề', 'Tóm tắt', 'Ghi chú', 'Các ý chi tiết'],
    ['ARTICLE_1', 'Đối tượng và điều kiện tham gia', 'Đối tượng tham dự và điều kiện bắt buộc.', '', 'Sinh viên CTUT mọi khoa ngành\nNhóm tối đa 05 thành viên'],
    ['ARTICLE_2', 'Lĩnh vực dự thi', '06 lĩnh vực trọng điểm.', '', 'Công nghệ thông tin\nCơ điện – điện tử'],
  ];
  downloadWorkbook(rows, 'The_le', 'Mau_nhap_The_le.xlsx');
}

export async function downloadSupportTemplate() {
  await ensureXLSX();
  const rows = [
    ['Tên nhóm', 'Câu hỏi', 'Câu trả lời'],
    ['Tài khoản & Đăng nhập', 'Làm sao để đăng nhập SESS?', 'Bước 1: ...\nBước 2: ...'],
    ['Đăng ký dự án & Quản lý nhóm', 'Quy định số lượng thành viên?', 'Nhóm tối đa 05 thành viên.'],
  ];
  downloadWorkbook(rows, 'Hoi_dap', 'Mau_nhap_Ho_tro.xlsx');
}