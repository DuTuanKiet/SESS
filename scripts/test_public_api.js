const http = require('http');

const BASE = 'http://localhost:5000/api/v1';
const PUBLIC_KEYS = ['home', 'footer', 'rules', 'about', 'support', 'criteria_notes', 'contact_info'];

function get(path, headers) {
  return new Promise((resolve, reject) => {
    const req = http.get(`${BASE}${path}`, { timeout: 10000, headers }, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
  });
}

function post(path, body) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body || {});
    const req = http.request(`${BASE}${path}`, {
      method: 'POST',
      timeout: 10000,
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) },
    }, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data), headers: res.headers }); }
        catch { resolve({ status: res.statusCode, body: data, headers: res.headers }); }
      });
    });
    req.write(payload);
    req.end();
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
  });
}

async function main() {
  let pass = 0, fail = 0;
  const check = (label, cond) => {
    if (cond) { pass++; console.log(`  [PASS] ${label}`); }
    else { fail++; console.log(`  [FAIL] ${label}`); }
  };

  console.log('== 1. Public site-content: 7 keys ==');
  for (const key of PUBLIC_KEYS) {
    try {
      const r = await get(`/public/site-content/${key}`);
      check(`GET /public/site-content/${key} => ${r.status}`, r.status === 200 && !!r.body);
    } catch (e) {
      check(`GET /public/site-content/${key} => ERROR ${e.message}`, false);
    }
  }

  console.log('== 2. Admin login ==');
  let token = null;
  try {
    const r = await post('/auth/login', { email: 'admin.sess@ctuet.edu.vn', password: 'Ctut@2026', recaptchaToken: 'test-token' });
    check(`POST /auth/login => ${r.status}`, r.status === 200 && !!(r.body.data && r.body.data.tokens && r.body.data.tokens.accessToken));
    token = r.body.data && r.body.data.tokens && r.body.data.tokens.accessToken;
  } catch (e) {
    check(`POST /auth/login => ERROR ${e.message}`, false);
  }

  console.log('== 3. Admin authenticated endpoints ==');
  if (token) {
    try {
      const r = await get(`/admin/site-content`, { Authorization: `Bearer ${token}` });
      check(`GET /admin/site-content => ${r.status}`, r.status === 200);
    } catch (e) {
      check(`GET /admin/site-content => ERROR ${e.message}`, false);
    }
    try {
      const r = await get(`/admin/contact-messages`, { Authorization: `Bearer ${token}` });
      check(`GET /admin/contact-messages => ${r.status}`, r.status === 200);
    } catch (e) {
      check(`GET /admin/contact-messages => ERROR ${e.message}`, false);
    }
  } else {
    check('GET /admin/site-content (skipped - no token)', false);
    check('GET /admin/contact-messages (skipped - no token)', false);
  }

  console.log(`\n== TONG KET: PASS=${pass} FAIL=${fail} ==`);
  process.exit(fail > 0 ? 1 : 0);
}

main().catch((e) => { console.error('FATAL', e.message); process.exit(1); });
