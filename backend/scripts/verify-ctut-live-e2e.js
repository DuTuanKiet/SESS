/* eslint-disable no-console */
/**
 * verify-ctut-live-e2e.js
 * Kiem thu thuc te tren sess_db that:
 * - Dang nhap that 4 vai tro (du 200 OK, dung ho ten, role, da xac thuc)
 * - Tai du an CTUT-2026-01
 * - Cac API Admin (Dashboard, Tai khoan 4 nhom, Du an, Cuoc thi, 3 bo tieu chi, Binh chon, Phuc khao, Lien he, Nhat ky 4 vai tro)
 * - Tai bieu mau Excel + Xem truoc nhap Excel + Xuat bang Excel (doc lai bang exceljs, kiem tra font Times New Roman)
 */
process.env.NODE_ENV = 'development';
process.env.RECAPTCHA_ENABLED = 'false';
process.env.RATE_LIMIT_API_MAX = '1000000';
process.env.RATE_LIMIT_AUTH_MAX = '1000000';
process.env.EXPOSE_OTP_IN_DEV = 'true';
process.env.REDIS_QUEUE_ENABLED = 'false';

const mongoose = require('mongoose');
const ExcelJS = require('exceljs');
const { connectDatabase, disconnectDatabase } = require('../src/config/database');
const app = require('../src/app');
const AuditLog = require('../src/models/AuditLog');

const BASE = '/api/v1';
const results = [];
let server;
let baseUrl;

const test = async (name, fn) => {
  try { await fn(); results.push({ name, status: 'PASS' }); console.log(`  [PASS] ${name}`); }
  catch (e) { results.push({ name, status: 'FAIL', reason: e.message }); console.log(`  [FAIL] ${name} -> ${e.message}`); }
};
const assert = (c, m) => { if (!c) throw new Error(m || 'Assertion failed'); };
const assertEqual = (a, b, m) => { if (a !== b) throw new Error(`${m || 'khong khop'}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };

const api = async (method, path, { token, body } = {}) => {
  const headers = { 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const buf = Buffer.from(await res.arrayBuffer());
  let json = null;
  try { json = JSON.parse(buf.toString('utf8')); } catch { /* not json */ }
  return { status: res.status, headers: res.headers, body: json, buffer: buf };
};

const login = async (email, password) => {
  const res = await api('POST', '/auth/login', { body: { email, password } });
  return res;
};

const main = async () => {
  console.log('=== KIEM THU E2E DU LIEU THAT CTUT ===');
  await connectDatabase();
  console.log(`MongoDB: ${mongoose.connection.name}`);
  server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}${BASE}`;
  console.log(`API: ${baseUrl}\n`);

  let adminToken, kietToken, mentorToken, judgeToken;

  try {
    // 1. Login that 4 vai tro
    await test('Login Du Tuan Kiet (STUDENT) 200 OK + dung ho ten', async () => {
      const res = await login('dtkietktpm2311025@student.ctuet.edu.vn', 'Dtk@2005');
      assertEqual(res.status, 200, 'status');
      assert(res.body && res.body.data && res.body.data.user, 'co user');
      assertEqual(res.body.data.user.fullName, 'Du Tuấn Kiệt', 'fullName');
      assertEqual(res.body.data.user.role, 'student', 'role');
      assertEqual(res.body.data.user.studentId, '2311025', 'studentId');
      assertEqual(res.body.data.user.isEmailVerified, true, 'isEmailVerified');
      assert(res.body.data.tokens && res.body.data.tokens.accessToken, 'co accessToken');
      kietToken = res.body.data.tokens.accessToken;
    });
    await test('Login ADMIN 200 OK', async () => {
      const res = await login('admin.sess@ctuet.edu.vn', 'Ctut@2026');
      assertEqual(res.status, 200, 'status'); assertEqual(res.body.data.user.role, 'admin', 'role');
      adminToken = res.body.data.tokens.accessToken;
    });
    await test('Login MENTOR 200 OK', async () => {
      const res = await login('mentor.phamquocbao@ctuet.edu.vn', 'Ctut@2026');
      assertEqual(res.status, 200, 'status'); assertEqual(res.body.data.user.role, 'mentor', 'role');
      mentorToken = res.body.data.tokens.accessToken;
    });
    await test('Login JUDGE 200 OK', async () => {
      const res = await login('judge.huynhminhtri@ctuet.edu.vn', 'Ctut@2026');
      assertEqual(res.status, 200, 'status'); assertEqual(res.body.data.user.role, 'judge', 'role');
      judgeToken = res.body.data.tokens.accessToken;
    });

    // 2. Sinh vien tai du an CTUT-2026-01
    await test('GET /projects co du an CTUT-2026-01 (student)', async () => {
      const res = await api('GET', '/projects', { token: kietToken });
      assertEqual(res.status, 200, 'status');
      const list = res.body.data.projects || res.body.data.items || [];
      const found = list.some((p) => p.code === 'CTUT-2026-01');
      assert(found, 'co du an CTUT-2026-01 trong danh sach');
    });

    // 3. Cac API Admin
    const adminChecks = [
      ['GET /admin/dashboard/summary', '/admin/dashboard/summary'],
      ['GET /admin/users?role=student', '/admin/users?role=student'],
      ['GET /admin/users?role=mentor', '/admin/users?role=mentor'],
      ['GET /admin/users?role=judge', '/admin/users?role=judge'],
      ['GET /admin/users?role=admin', '/admin/users?role=admin'],
      ['GET /admin/projects', '/admin/projects'],
      ['GET /admin/competitions', '/admin/competitions'],
      ['GET /evaluation-rubrics', '/evaluation-rubrics'],
      ['GET /admin/voting-campaigns', '/admin/voting-campaigns'],
      ['GET /admin/votes', '/admin/votes'],
      ['GET /admin/contact-messages', '/admin/contact-messages'],
      ['GET /admin/audit-logs', '/admin/audit-logs'],
      ['GET /admin/mentors', '/admin/mentors'],
      ['GET /admin/milestones', '/admin/milestones'],
    ];
    for (const [name, path] of adminChecks) {
      await test(`Admin ${name} 200 OK`, async () => {
        const res = await api('GET', path, { token: adminToken });
        assertEqual(res.status, 200, `status ${path}`);
      });
    }

    // 4. Nhat ky 4 vai tro
    await test('Audit log co du 4 vai tro (ADMIN/STUDENT/MENTOR/JUDGE)', async () => {
      const roles = await AuditLog.distinct('actorRole');
      for (const r of ['admin', 'student', 'mentor', 'judge']) assert(roles.includes(r), `thieu role ${r}`);
    });

    // 5. Excel: tai bieu mau + xem truoc nhap + xuat bang
    await test('Tai bieu mau nhap tai khoan Excel (200, doc hop le)', async () => {
      const res = await api('GET', '/admin/users/import-template', { token: adminToken });
      assertEqual(res.status, 200, 'status');
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(res.buffer);
      assert(wb.worksheets.length > 0, 'co worksheet');
    });
    await test('Xem truoc nhap Excel tai khoan (preview 200)', async () => {
      const res = await api('POST', '/admin/users/import/preview', { token: adminToken, body: { rows: [{ email: 'sv.preview@student.ctuet.edu.vn', fullName: 'Xem Trước', studentId: '2311999', className: 'KTPM2311', faculty: 'Khoa Công nghệ Thông tin' }] } });
      assertEqual(res.status, 200, 'status');
    });
    await test('Xuat bang tai khoan Excel (200, font Times New Roman)', async () => {
      const res = await api('GET', '/admin/users/export', { token: adminToken });
      assertEqual(res.status, 200, 'status');
      const ct = String(res.headers.get('content-type') || '');
      assert(ct.includes('spreadsheet') || ct.includes('excel') || ct.includes('octet-stream'), `content-type ${ct}`);
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(res.buffer);
      const ws = wb.worksheets[0];
      assert(ws.rowCount > 1, 'co du lieu');
      let hasTNR = false;
      ws.eachRow((row) => { row.eachCell((cell) => { if (cell.font && cell.font.name === 'Times New Roman') hasTNR = true; }); });
      assert(hasTNR, 'font Times New Roman');
    });
    await test('Xuat bang du an Excel (200, doc hop le)', async () => {
      const res = await api('GET', '/admin/projects/export-excel', { token: adminToken });
      assertEqual(res.status, 200, 'status');
      const wb = new ExcelJS.Workbook(); await wb.xlsx.load(res.buffer);
      assert(wb.worksheets[0].rowCount > 1, 'co du lieu du an');
    });
    await test('Tai bieu mau rubric Excel + xem truoc (200)', async () => {
      const tpl = await api('GET', '/admin/rubrics/import-template', { token: adminToken });
      assertEqual(tpl.status, 200, 'template status');
      const pv = await api('POST', '/admin/rubrics/import/preview', { token: adminToken, body: {} });
      assertEqual(pv.status, 200, 'preview status');
    });

    await test('3 bo tieu chi chinh thuc ACTIVE tong 100 diem', async () => {
      const res = await api('GET', '/evaluation-rubrics', { token: adminToken });
      assertEqual(res.status, 200, 'status');
      const list = res.body.data.rubrics || res.body.data.items || res.body.data || [];
      const active = list.filter((r) => r.status === 'Active' && r.code && r.code.startsWith('MAU_'));
      assert(active.length >= 3, `co >=3 bo ACTIVE (got ${active.length})`);
      for (const r of active) assertEqual(Number(r.totalWeight), 100, `tong ${r.code}`);
    });

    console.log('\n=== KET QUA ===');
    const passed = results.filter((r) => r.status === 'PASS').length;
    const failed = results.filter((r) => r.status === 'FAIL').length;
    console.log(`${passed} PASS / ${failed} FAIL / ${results.length} tong`);
    if (failed > 0) { results.filter((r) => r.status === 'FAIL').forEach((r) => console.log(`  - ${r.name}: ${r.reason}`)); process.exitCode = 1; }
  } finally {
    try { await new Promise((r) => server.close(r)); } catch { /* ignore */ }
    await disconnectDatabase();
  }
};

main().catch((e) => { console.error('Loi:', e); process.exitCode = 1; });