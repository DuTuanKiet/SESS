const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomBytes, randomUUID } = require('node:crypto');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { once } = require('node:events');
const { setTimeout: delay } = require('node:timers/promises');
const { blockDotenvConfig, getTestMongoUri, assertTestDatabaseName } = require('./testDatabaseGuard');

const backend = path.resolve(__dirname, '..');
const workspace = path.dirname(backend);
const loopback = '127.0.0.1';
const dbName = 'sess_integration_test';
const secret = () => randomBytes(24).toString('hex');

async function localPort() {
  const server = net.createServer();
  server.listen(0, loopback);
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

async function browserSnapshot(binary, root, url, name) {
  if (!path.isAbsolute(binary) || !fs.existsSync(binary) || !/^(chrome|msedge)(?:\.exe)?$/i.test(path.basename(binary))) {
    throw new Error('Pass the absolute path to installed chrome or msedge.');
  }
  const profile = path.join(root, name);
  fs.mkdirSync(profile);
  const args = [
    '--headless=new', '--no-first-run', '--disable-background-networking', '--disable-extensions',
    '--disable-component-update', '--disable-sync', '--disable-gpu',
    '--proxy-server=http://127.0.0.1:1', '--proxy-bypass-list=127.0.0.1',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    '--user-data-dir=' + profile, '--dump-dom', '--virtual-time-budget=12000', url,
  ];
  const browser = spawn(binary, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  const chunks = [];
  const stderr = path.join(root, name + '.stderr.log');
  fs.writeFileSync(path.join(root, name + '.command.json'), JSON.stringify({ binary, args, timeoutMs: 30000 }));
  browser.stdout.on('data', (chunk) => chunks.push(chunk));
  browser.stderr.on('data', (chunk) => fs.appendFileSync(stderr, chunk));
  const timeout = setTimeout(() => browser.kill(), 30000);
  try {
    const [code] = await once(browser, 'close');
    if (code !== 0) throw new Error('Browser process exit ' + code + '; diagnostics: ' + stderr);
    return Buffer.concat(chunks).toString('utf8');
  } finally {
    clearTimeout(timeout);
  }
}

async function browserRoleLogin(binary, root, origin, key, identity, loginRoute, destination, password, allowedPorts, workflow) {
  const port = await localPort();
  const profile = fs.mkdtempSync(path.join(root, 'role-browser-' + key + '-'));
  allowedPorts.add(port);
  const args = [
    '--headless=new', '--no-first-run', '--disable-background-networking', '--disable-extensions',
    '--disable-component-update', '--disable-sync', '--disable-gpu',
    '--proxy-server=http://127.0.0.1:1', '--proxy-bypass-list=127.0.0.1',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    '--user-data-dir=' + profile, '--remote-debugging-port=' + port, '--remote-debugging-address=' + loopback, 'about:blank',
  ];
  fs.writeFileSync(profile + '.command.json', JSON.stringify({ binary, args }));
  const browser = spawn(binary, args, { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  browser.stderr.on('data', (chunk) => fs.appendFileSync(profile + '.stderr.log', chunk));
  const exited = new Promise((resolve) => {
    browser.once('exit', resolve);
    browser.once('error', resolve);
  });
  let socket;
  const waitFor = async (attempt, label) => {
    const deadline = Date.now() + 12000;
    while (Date.now() < deadline) {
      const value = await attempt();
      if (value) return value;
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
    throw new Error('Browser timed out: ' + label);
  };
  try {
    const target = await waitFor(async () => {
      const response = await fetch('http://' + loopback + ':' + port + '/json/list', {
        signal: AbortSignal.timeout(700),
      }).catch(() => null);
      return response?.ok && (await response.json()).find((entry) => entry.type === 'page');
    }, 'Chrome debugger startup');
    assert.equal(new URL(target.webSocketDebuggerUrl).host, loopback + ':' + port);
    socket = new WebSocket(target.webSocketDebuggerUrl);
    await Promise.race([
      once(socket, 'open'),
      exited.then(() => { throw new Error('Browser closed before debugger connected'); }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Browser debugger handshake timed out')), 4000).unref()),
    ]);
    let nextId = 0;
    const send = (method, params) => new Promise((resolve, reject) => {
      const id = ++nextId;
      const receive = ({ data }) => {
        const response = JSON.parse(data);
        if (response.id !== id) return;
        clearTimeout(timeout);
        socket.removeEventListener('message', receive);
        if (response.error) reject(new Error('Browser command failed: ' + method + ' (' + response.error.message + ')'));
        else resolve(response.result);
      };
      const timeout = setTimeout(() => {
        socket.removeEventListener('message', receive);
        reject(new Error('Browser command timed out: ' + method));
      }, 8000);
      socket.addEventListener('message', receive);
      socket.send(JSON.stringify({ id, method, params }));
    });
    const evaluate = async (expression) => {
      try {
        const response = await send('Runtime.evaluate', { expression, returnByValue: true });
        return response.exceptionDetails ? undefined : response.result.value;
      } catch (error) {
        if (/Cannot find context|Execution context was destroyed|Inspected target navigated/i.test(error.message)) return undefined;
        throw error;
      }
    };
      await send('Page.navigate', { url: origin + loginRoute });
      await waitFor(() => evaluate('Boolean(document.querySelector("form #email") && document.querySelector("form #password"))'), key + ' login form');
      const submitted = await evaluate(`(() => {
        const email = document.querySelector('form #email');
        const pass = document.querySelector('form #password');
        if (!email || !pass || !email.form) return false;
        for (const [field, value] of [[email, ${JSON.stringify(identity.email)}], [pass, ${JSON.stringify(password)}]]) {
          field.value = value;
          field.dispatchEvent(new Event('input', { bubbles: true }));
          field.dispatchEvent(new Event('blur'));
        }
        email.form.requestSubmit();
        return true;
      })()`);
      assert.equal(submitted, true, key + ' submit login');
      const expected = 'location.pathname === ' + JSON.stringify(destination);
      await waitFor(() => evaluate(expected + ' && !document.querySelector("form #password")'), key + ' landing route');
      await evaluate('window.__releaseBeforeReload = true');
      await send('Page.reload');
      await waitFor(() => evaluate(expected +
        ' && !window.__releaseBeforeReload && document.querySelector("#app")?.childElementCount > 0'), key + ' session reload');
      console.log('PASS BROWSER LOGIN: ' + key + ', landing route and reload');
      const listen = (method, fn) => {
        socket.addEventListener('message', ({ data }) => {
          const payload = JSON.parse(data);
          if (payload.method === method) fn(payload.params);
        });
      };
      if (workflow) await workflow({ send, evaluate, waitFor, listen });
      if (key === 'admin' && !workflow) {
        await send('Page.navigate', { url: origin + '/admin/sponsors' });
        const sponsorRow = `[...document.querySelectorAll('tbody tr')].find(row => row.textContent.includes('Acceptance Sponsor'))`;
        await waitFor(() => evaluate('Boolean(' + sponsorRow + ')'), 'Sponsor list');
        await evaluate(`(() => {
          const row = ${sponsorRow};
          [...row.querySelectorAll('button')].find(button => button.textContent.trim() === 'Sửa')?.click();
          return true;
        })()`);
        await waitFor(() => evaluate('Boolean(document.querySelector("#sponsor-shortName"))'), 'Sponsor edit form');
        await evaluate(`(() => {
          for (const [id, value] of [['sponsor-name', 'Acceptance Sponsor Updated'], ['sponsor-shortName', 'ASU']]) {
            const input = document.getElementById(id);
            input.value = value;
            input.dispatchEvent(new Event('input', { bubbles: true }));
          }
          document.getElementById('sponsor-name').form.requestSubmit();
          return true;
        })()`);
        const saved = '!document.querySelector("#sponsor-name") && [...document.querySelectorAll("tbody tr")].filter(row => row.textContent.includes("Acceptance Sponsor")).length === 1 && document.body.innerText.includes("Acceptance Sponsor Updated")';
        await waitFor(() => evaluate(saved), 'Sponsor edit saved without duplicate');
        await evaluate('window.__sponsorBeforeReload = true');
        await send('Page.reload');
        await waitFor(() => evaluate('!window.__sponsorBeforeReload && (' + saved + ')'), 'Sponsor persisted after reload');
        const downloadPath = path.join(profile, 'acceptance-downloads');
        fs.mkdirSync(downloadPath);
        await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath });
        await evaluate(`(() => {
          const row = ${sponsorRow};
          [...row.querySelectorAll('button')].find(button => button.textContent.trim() === 'Chi tiết')?.click();
          return true;
        })()`);
        const clickButton = (selector, label) => evaluate(`(() => {
          const button = [...document.querySelectorAll(${JSON.stringify(selector)})]
            .find(item => !item.disabled && item.textContent.trim().startsWith(${JSON.stringify(label)}));
          if (!button) return false;
          button.click();
          return true;
        })()`);
        const logoSelector = 'input[type=file][accept="image/png,image/jpeg,image/webp"]';
        await waitFor(() => evaluate('Boolean(document.querySelector(' + JSON.stringify(logoSelector) + '))'), 'Sponsor logo input');
        const browserLogo = path.join(profile, 'browser-sponsor.png');
        fs.writeFileSync(browserLogo, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aKu0AAAAASUVORK5CYII=', 'base64'));
        const previousLogo = await evaluate('(' + sponsorRow + ')?.querySelector("img")?.src');
        const { root: document } = await send('DOM.getDocument');
        const { nodeId } = await send('DOM.querySelector', { nodeId: document.nodeId, selector: logoSelector });
        await send('DOM.setFileInputFiles', { nodeId, files: [browserLogo] });
        await waitFor(() => evaluate(`(() => {
          const image = (${sponsorRow})?.querySelector('img');
          return Boolean(image?.naturalWidth && image.src !== ${JSON.stringify(previousLogo || '')});
        })()`), 'Sponsor logo replacement loaded');
        await waitFor(() => clickButton('[role=tab]', 'Tài chính & Hiện vật'), 'Sponsor financial tab');
        await waitFor(() => clickButton('button', 'acceptance.pdf'), 'Sponsor private download button');
        const pdf = path.join(downloadPath, 'acceptance.pdf');
        await waitFor(() => fs.existsSync(pdf), 'Sponsor PDF saved by Chrome');
        assert.deepEqual(fs.readFileSync(pdf), Buffer.from('%PDF-1.4\n%%EOF\n'));
        await waitFor(() => clickButton('button', 'Xuất Excel hồ sơ'), 'Sponsor detail workbook button');
        const workbookFile = await waitFor(() => fs.readdirSync(downloadPath)
          .find((name) => /^sponsor_[a-f0-9]+\.xlsx$/.test(name)), 'Sponsor workbook saved by Chrome');
        const workbook = new (require('exceljs').Workbook)();
        await workbook.xlsx.readFile(path.join(downloadPath, workbookFile));
        assert.equal(workbook.worksheets.length, 4);
        console.log('PASS BROWSER SPONSOR DOWNLOAD: private PDF bytes and four-sheet workbook');
        console.log('PASS BROWSER SPONSOR: edit existing sponsor, no duplicate and persisted reload');
        await waitFor(() => evaluate(`(() => {
          const select = document.querySelector('#sponsor-competition-filter');
          if (!select || select.disabled || select.options.length < 2) return false;
          select.selectedIndex = 1;
          select.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        })()`), 'Sponsor competition filter');
        await waitFor(() => evaluate(`(() => {
          const rows = [...document.querySelectorAll('tbody tr')];
          return rows.length > 0 && rows.length <= 4 && rows.some(row => row.textContent.includes('Acceptance Sponsor Updated'));
        })()`), 'Sponsor list scoped to competition');
        console.log('PASS BROWSER SPONSOR FILTER: competition scope');
        await send('Page.navigate', { url: origin + '/admin/statistics' });
        await waitFor(() => evaluate('document.body.innerText.includes("Sinh viên tham gia")'), 'Statistics KPI data');
        await waitFor(() => evaluate('document.body.innerText.includes("Trạng thái dự án theo mùa") && document.body.innerText.includes("Đối soát tiền tài trợ theo năm")'), 'Statistics overview charts');
        for (const [tab, heading] of [
          ['Cuộc thi', 'Mùa'], ['Cố vấn', 'Dự án'], ['Giám khảo', 'Vòng chấm'],
          ['Sinh viên', 'Chủ đề tài'], ['Nhà tài trợ', 'Cam kết'],
        ]) {
          await waitFor(() => clickButton('[role=tab]', tab), 'Statistics tab ' + tab);
          await waitFor(() => evaluate(`[...document.querySelectorAll('th')].some(header =>
            header.textContent.trim() === ${JSON.stringify(heading)})`), 'Statistics table ' + tab);
        }
        await waitFor(() => evaluate('document.body.innerText.includes("Xếp hạng thực nhận lũy kế")'), 'Statistics sponsor ranking');
        console.log('PASS BROWSER STATISTICS: overview and five report tables rendered');
        await waitFor(() => clickButton('button', 'Phát thông báo'), 'Admin opens broadcast manager');
        const broadcastButton = `[...document.querySelectorAll('[aria-label="Đợt phát gần đây"] button')]
          .find(button => button.parentElement.textContent.includes('Acceptance notification'))`;
        for (const label of ['Bỏ ghim', 'Ghim']) {
          await waitFor(() => evaluate(`(() => {
            const button = ${broadcastButton};
            if (!button || button.disabled || button.textContent.trim() !== ${JSON.stringify(label)}) return false;
            button.click();
            return true;
          })()`), 'Admin broadcast ' + label);
        }
        await waitFor(() => evaluate(`(${broadcastButton})?.textContent.trim() === 'Bỏ ghim'`), 'Admin broadcast re-pinned');
        console.log('PASS BROWSER NOTIFICATION: Admin unpins and re-pins from broadcast history');
      }
  } finally {
    if (socket) socket.close();
    if (browser.exitCode === null) browser.kill();
    allowedPorts.delete(port);
  }
}

async function main() {
  const binary = process.argv[2];
  if (!binary || !path.isAbsolute(binary) || !fs.existsSync(binary) ||
      !/^mongod(?:\.exe)?$/i.test(path.basename(binary))) {
    throw new Error('Pass the absolute path to the installed mongod binary.');
  }
  const cache = path.join(workspace, 'node_modules', '.cache');
  fs.mkdirSync(cache, { recursive: true });
  const root = fs.mkdtempSync(path.join(cache, 'sess-release-'));
  const dbPath = path.join(root, 'mongo');
  fs.mkdirSync(dbPath);
  const [mongoPort, frontendPort, backendPort] = [await localPort(), await localPort(), await localPort()];
  const uri = getTestMongoUri('integration', {
    SESS_INTEGRATION_MONGO_URI: 'mongodb://' + loopback + ':' + mongoPort + '/' + dbName,
  });
  for (const key of Object.keys(process.env)) {
    if (/^(SMTP_|MAIL_|REDIS_|STORAGE_|GOOGLE_|RECAPTCHA_|VITE_|JWT_|OTP_|RATE_LIMIT_|MAX_ACTIVE_SESSIONS$|HTTP_PROXY$|HTTPS_PROXY$|ALL_PROXY$)/i.test(key)) {
      delete process.env[key];
    }
  }
  Object.assign(process.env, {
    NODE_ENV: process.argv[3] ? 'development' : 'test',
    MONGO_URI: uri,
    MONGODB_URI: '',
    REDIS_ENABLED: 'false',
    PROJECT_REGISTRATION_INDEX_ENABLED: 'true',
    REDIS_QUEUE_ENABLED: 'false',
    RATE_LIMIT_API_MAX: '1500',
    RATE_LIMIT_AUTH_MAX: '300',
    STORAGE_PROVIDER: 'dev',
    STORAGE_PUBLIC_DOMAIN: 'http://' + loopback + ':' + backendPort,
    RECAPTCHA_ENABLED: 'false',
    UPLOADS_DIR: path.join(root, 'public'),
    PRIVATE_UPLOADS_DIR: path.join(root, 'private'),
    BCRYPT_SALT_ROUNDS: '4',
    JWT_ACCESS_SECRET: secret(),
    JWT_REFRESH_SECRET: secret(),
    CORS_ORIGIN: 'http://' + loopback + ':' + frontendPort,
  });
  blockDotenvConfig();

  const allowedPorts = new Set([mongoPort, frontendPort, backendPort]);
  const connect = net.Socket.prototype.connect;
  net.Socket.prototype.connect = function guardedConnect(options, ...args) {
    const destination = Array.isArray(options) ? options[0] : options;
    if (!destination || destination.host !== loopback || !allowedPorts.has(Number(destination.port))) {
      throw new Error('Network target outside isolated acceptance run');
    }
    return connect.call(this, options, ...args);
  };
  const mongoose = require('mongoose');
  const { MongoClient } = mongoose.mongo;
  const logPath = path.join(root, 'mongod.log');
  const processHandle = spawn(binary, [
    '--dbpath', dbPath, '--port', String(mongoPort), '--bind_ip', loopback, '--auth', '--logpath', logPath,
  ], { windowsHide: true, stdio: 'ignore' });
  let startupError = false;
  processHandle.on('error', () => { startupError = true; });
  let bootstrap;
  let admin;
  let server;
  let vite;
  const cleanup = [];
  const deliveries = [];
  const nodemailer = require('nodemailer');
  const createTransport = nodemailer.createTransport;
  nodemailer.createTransport = (options) => {
    assert.equal(options.jsonTransport, true, 'Mail must use the JSON sink');
    const transport = createTransport(options);
    const send = transport.sendMail.bind(transport);
    transport.sendMail = (message, ...args) => {
      if (message.subject.includes('xác minh')) deliveries.push(message.text);
      return send(message, ...args);
    };
    return transport;
  };
  const log = console.log;
  let insidePreview = false;
  console.log = (...args) => {
    const message = String(args[0]);
    if (message.includes('[MAIL:DEV]')) {
      insidePreview = true;
      return;
    }
    if (insidePreview) {
      if (/^=+\s*$/.test(message)) insidePreview = false;
      return;
    }
    if (!message.startsWith('[Mail]')) log(...args);
  };
  try {
    for (let attempt = 0; ; attempt += 1) {
      if (startupError || processHandle.exitCode !== null || attempt === 80) throw new Error('Isolated MongoDB did not start.');
      if (fs.existsSync(logPath) && fs.readFileSync(logPath, 'utf8').includes('Waiting for connections')) break;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    const base = 'mongodb://' + loopback + ':' + mongoPort;
    const options = { directConnection: true, serverSelectionTimeoutMS: 2000 };
    const adminPassword = secret();
    const password = secret();
    bootstrap = new MongoClient(base, options);
    await bootstrap.db('admin').command({ createUser: 'setup', pwd: adminPassword, roles: ['userAdminAnyDatabase'] });
    admin = new MongoClient(base, { ...options, auth: { username: 'setup', password: adminPassword }, authSource: 'admin' });
    await admin.db(dbName).command({ createUser: 'acceptance', pwd: password, roles: ['readWrite'] });
    await mongoose.connect(uri, { ...options, auth: { username: 'acceptance', password }, authSource: dbName });
    assertTestDatabaseName(mongoose.connection.name);
    await assert.rejects(mongoose.connection.client.db('admin').collection('system.users').findOne({}), { code: 13 });

    const config = require('../src/config/env');
    assert.equal(config.redis.enabled || config.redis.queueEnabled, false);
    assert.equal(Boolean(config.mail.host || config.mail.user || config.mail.pass), false);
    for (const dir of [config.uploadsDir, config.privateUploadsDir]) assert.equal(path.dirname(dir), root);
    await suites({ root, frontendPort, backendPort, deliveries, cleanup, allowedPorts, setServers: (appServer, viteServer) => {
      server = appServer;
      vite = viteServer;
    } });
  } finally {
    if (vite) await vite.close();
    if (server) await new Promise((resolve) => server.close(resolve));
    try {
      for (const remove of cleanup.reverse()) await remove();
    } finally {
      await mongoose.disconnect();
      if (admin) await admin.close();
      if (bootstrap) await bootstrap.close();
      if (processHandle.exitCode === null && !startupError) processHandle.kill();
      net.Socket.prototype.connect = connect;
      console.log = log;
      nodemailer.createTransport = createTransport;
    }
  }
}

async function suites({ root, frontendPort, backendPort, deliveries, cleanup, allowedPorts, setServers }) {
  const app = require('../src/app');
  const server = app.listen(backendPort, loopback);
  setServers(server);
  await once(server, 'listening');
  const apiBase = 'http://' + loopback + ':' + backendPort + '/api/v1';
  const frontend = path.join(workspace, 'frontend');
  process.env.VITE_API_BASE_URL = apiBase;
  const { createServer } = await import(pathToFileURL(path.join(frontend, 'node_modules/vite/dist/node/index.js')));
  const vite = await createServer({
    root: frontend, envDir: root, cacheDir: path.join(root, 'vite'),
    server: { host: loopback, port: frontendPort, strictPort: true, hmr: false, watch: null },
  });
  setServers(server, vite);
  await vite.listen();
  const request = require('supertest')(server);
  const http = (method, url, token) => {
    const call = request[method]('/api/v1' + url);
    return token ? call.set('Authorization', 'Bearer ' + token) : call;
  };
  const check = async (call, status, label) => {
    const res = await call;
    assert.equal(res.status, status, label + ' (' + (res.body.code ?? 'no code') +
      (res.status >= 500 ? ': ' + (res.body.message ?? res.text?.slice(0, 160) ?? 'empty response') : '') + ')');
    return res;
  };
  const readiness = await check(http('get', '/ready').set('Origin', process.env.CORS_ORIGIN), 200, 'RUNTIME readiness');
  assert.equal(readiness.body.data.mongodb, 'connected');
  assert.equal(readiness.headers['access-control-allow-origin'], process.env.CORS_ORIGIN);
  for (const url of ['/', '/student', '/advisor', '/judge/assignments', '/admin']) {
    const response = await fetch(process.env.CORS_ORIGIN + url);
    assert.equal(response.status, 200, 'Vite history fallback for ' + url);
    assert.match(await response.text(), /id="app"/);
  }
  console.log('PASS RUNTIME: full Express, MongoDB, Redis fallback, CORS, Vite history entry points');

  const User = require('../src/models/User');
  const JudgeWhitelist = require('../src/models/JudgeWhitelist');
  const StudentWhitelist = require('../src/models/StudentWhitelist');
  const runId = randomUUID();
  const password = 'Test!' + secret();
  const identities = {};
  for (const [label, role, status = 'ACTIVE'] of [
    ['admin', 'admin'], ['owner', 'student'], ['member', 'student'], ['outsider', 'student'],
    ['mentor', 'mentor'], ['othermentor', 'mentor'], ['judge', 'judge'], ['secondjudge', 'judge'],
    ['otherjudge', 'judge'], ['locked', 'student', 'SUSPENDED'],
  ]) {
    const email = label + '.' + runId + (role === 'student' ? '@student.ctuet.edu.vn' : '@ctuet.edu.vn');
    const user = await User.create({ email, password, fullName: 'Acceptance ' + label, role, status, isEmailVerified: true });
    cleanup.push(() => User.deleteOne({ _id: user._id }));
    if (role === 'student') {
      const record = await StudentWhitelist.create({ fullName: user.fullName, email, studentId: label + runId });
      cleanup.push(() => StudentWhitelist.deleteOne({ _id: record._id }));
    }
    if (role === 'judge') {
      const record = await JudgeWhitelist.create({ fullName: user.fullName, email, staffCode: label + runId });
      cleanup.push(() => JudgeWhitelist.deleteOne({ _id: record._id }));
    }
    identities[label] = { user, email, role };
  }
  const redirects = { admin: '/admin', student: '/student', mentor: '/advisor', judge: '/judge/assignments' };
  for (const [label, identity] of Object.entries(identities)) {
    const response = await check(http('post', '/auth/login').send({
      email: identity.email, password, portalType: identity.role === 'admin' ? 'admin' : 'user',
    }), label === 'locked' ? 403 : 200, 'AUTH login ' + label);
    if (label === 'locked') continue;
    assert.equal(response.body.data.redirectPath, redirects[identity.role]);
    identity.tokens = response.body.data.tokens;
    assert.ok(identity.tokens.accessToken);
    assert.ok(!response.body.data.user.passwordHash && !response.body.data.user.refreshTokens);
  }
  const { admin, owner, member, mentor, judge, outsider } = identities;
  const token = admin.tokens.accessToken;
  await check(http('post', '/auth/login').send({ email: owner.email, password: secret() }), 401, 'AUTH wrong password');
  await check(http('get', '/admin/health', owner.tokens.accessToken), 403, 'AUTH wrong role');
  const refreshes = await Promise.all(Array.from({ length: 2 }, () =>
    http('post', '/auth/refresh-token').send({ refreshToken: owner.tokens.refreshToken })));
  assert.deepEqual(refreshes.map((response) => response.status).sort(), [200, 401], 'AUTH exactly one refresh accepted');
  const refreshed = refreshes.find((response) => response.status === 200);
  const refreshedTokens = refreshed.body.data.tokens ?? refreshed.body.data;
  await check(http('get', '/auth/me', refreshedTokens.accessToken), 200, 'AUTH restored session');
  await check(http('post', '/auth/logout').send({ refreshToken: refreshedTokens.refreshToken }), 200, 'AUTH logout');
  await check(http('post', '/auth/refresh-token').send({ refreshToken: refreshedTokens.refreshToken }), 401, 'AUTH revoked session');
  const AuditLog = require('../src/models/AuditLog');
  const { processAuditJob } = require('../src/workers/processors/auditProcessor');
  const { JOB_NAMES } = require('../src/queues/queueNames');
  const auditReplayId = new (require('mongoose').Types.ObjectId)();
  cleanup.push(() => AuditLog.deleteOne({ _id: auditReplayId }));
  const auditFixture = {
    name: JOB_NAMES.BATCH_WRITE,
    data: { entries: [{
      eventId: String(auditReplayId), actor: admin.user, action: 'CREATE_CATALOG', targetEntity: 'Catalogs',
      newValues: {
        fullName: 'Synthetic audit actor', dateOfBirth: '2001-01-01', taxCode: '000123',
        profile: { bankName: 'Synthetic bank', accountHolderName: 'Synthetic holder', citizenId: '000987' },
      },
    }] },
  };
  assert.equal((await processAuditJob(auditFixture)).inserted, 1);
  assert.equal((await processAuditJob(auditFixture)).inserted, 0);
  assert.equal(await AuditLog.countDocuments({ _id: auditReplayId }), 1);
  assert.deepEqual((await AuditLog.findById(auditReplayId).lean()).newValues, {
    fullName: 'Synthetic audit actor',
  });
  console.log('PASS AUDIT PROCESSOR: repeat delivery keeps one redacted business record');
  let logoutAudit;
  for (let attempt = 0; attempt < 20 && !logoutAudit; attempt += 1) {
    logoutAudit = await AuditLog.findOne({ action: 'LOGOUT', actorId: owner.user._id }).lean();
    if (!logoutAudit) await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.ok(logoutAudit, 'AUTH persisted logout audit');
  assert.equal(logoutAudit.actorName, owner.user.fullName);
  assert.equal(logoutAudit.actorEmail, owner.email);
  assert.equal(logoutAudit.actorRole, 'student');
  owner.tokens = (await check(http('post', '/auth/login').send({ email: owner.email, password }), 200, 'AUTH login again')).body.data.tokens;
  console.log('PASS AUTH: nine password logins, redirect contracts, locked account, bad password, RBAC, refresh and revocation');

  const otpEmail = 'otp.' + runId + '@student.ctuet.edu.vn';
  const otpUser = await User.create({ email: otpEmail, password, fullName: 'Acceptance OTP', role: 'student', status: 'ACTIVE' });
  const otpWhitelist = await StudentWhitelist.create({ email: otpEmail, fullName: otpUser.fullName, studentId: 'otp' + runId });
  const EmailLog = require('../src/models/EmailLog');
  const Otp = require('../src/models/Otp');
  cleanup.push(() => User.deleteOne({ _id: otpUser._id }));
  cleanup.push(() => StudentWhitelist.deleteOne({ _id: otpWhitelist._id }));
  cleanup.push(() => Otp.deleteOne({ email: otpEmail }));
  cleanup.push(() => EmailLog.deleteMany({ userId: otpUser._id }));
  const challenge = await check(http('post', '/auth/login').send({ email: otpEmail, password }), 403, 'OTP required');
  const expiredOtp = deliveries.at(-1)?.match(/^\s*(\d{6})\s*$/m)?.[1];
  assert.ok(expiredOtp, 'OTP delivered through JSON sink');
  assert.ok(!challenge.text.includes(expiredOtp), 'OTP absent from challenge response');
  await check(http('post', '/auth/login').send({ email: otpEmail, password }), 429, 'OTP resend cooldown');
  await Otp.updateOne({ email: otpEmail }, { $set: { expiresAt: new Date(Date.now() - 5000) } });
  await check(http('post', '/auth/verify-otp').send({ email: otpEmail, otp: expiredOtp }), 400, 'OTP expired');
  await check(http('post', '/auth/login').send({ email: otpEmail, password }), 403, 'OTP issue after expiration');
  const sentOtp = deliveries.at(-1)?.match(/^\s*(\d{6})\s*$/m)?.[1];
  assert.ok(sentOtp, 'new OTP delivered through JSON sink');
  const wrongOtp = sentOtp === '000000' ? '000001' : '000000';
  await check(http('post', '/auth/verify-otp').send({ email: otpEmail, otp: wrongOtp }), 400, 'OTP wrong code');
  assert.equal((await Otp.findOne({ email: otpEmail })).attempts, 1);
  const verified = await Promise.all(Array.from({ length: 2 }, () =>
    http('post', '/auth/verify-otp').send({ email: otpEmail, otp: sentOtp })));
  assert.deepEqual(verified.map((response) => response.status).sort(), [200, 400], 'OTP accepted once');
  const otpLogin = verified.find((response) => response.status === 200);
  assert.ok(otpLogin.body.data.tokens.accessToken);
  assert.equal((await User.findById(otpUser._id)).isEmailVerified, true);
  const otpLogs = await EmailLog.find({ userId: otpUser._id }).lean();
  assert.ok(otpLogs.length && !otpLogs.some((entry) => entry.content?.includes(sentOtp)), 'OTP absent from persisted email logs');
  await check(http('post', '/auth/verify-otp').send({ email: otpEmail, otp: sentOtp }), 400, 'OTP consumed');
  console.log('PASS OTP: real issuance and verification through JSON sink; code absent from email logs');

  const Sponsor = require('../src/models/Sponsor');
  const SponsorCompetition = require('../src/models/SponsorCompetition');
  const Competition = require('../src/models/Competition');
  const EvaluationRound = require('../src/models/EvaluationRound');
  const now = Date.now();
  const relativeTime = (hours) => new Date(now + hours * 3600000).toISOString();
  const dates = { startDate: '2026-12-01', endDate: '2026-12-03', registrationOpenAt: relativeTime(-2), registrationCloseAt: relativeTime(2) };
  const createCompetition = async (suffix) => {
    const res = await check(http('post', '/admin/competitions', token).send({
      name: 'Acceptance ' + suffix, code: suffix + runId.slice(0, 8), isPublic: false, ...dates,
    }), 201, 'COMP creation ' + suffix);
    cleanup.push(() => Competition.deleteOne({ _id: res.body.data._id }));
    return res.body.data._id;
  };
  const competitionId = await createCompetition('CUP');
  const otherId = await createCompetition('OTHER');
  for (const [event, roundNumber] of [[competitionId, 1], [competitionId, 2], [otherId, 1]]) {
    const res = await check(http('post', '/admin/competitions/' + event + '/rounds', token).send({
      roundNumber, roundName: 'Acceptance round ' + roundNumber, status: 'OPEN',
      submissionOpenAt: relativeTime(event === otherId ? 4 : roundNumber === 1 ? -1 : 2),
      submissionCloseAt: relativeTime(event === otherId ? 5 : roundNumber === 1 ? 1 : 3),
    }), 201, 'COMP round ' + roundNumber);
    cleanup.push(() => EvaluationRound.deleteOne({ _id: res.body.data._id }));
  }
  await check(http('get', '/competitions/' + competitionId), 404, 'COMP private detail');
  await check(http('put', '/admin/competitions/' + competitionId, token).send({ isPublic: true }), 200, 'COMP visibility');
  await check(http('patch', '/admin/competitions/' + competitionId + '/status', token).send({ status: 'OPEN' }), 200, 'COMP publish');
  const publicDetail = (await check(http('get', '/competitions/' + competitionId), 200, 'COMP public detail')).body.data;
  assert.equal(publicDetail.rounds.length, 2);
  assert.equal(new Date(publicDetail.startDate).toISOString(), new Date('2026-12-01T00:00:00+07:00').toISOString());
  assert.equal((await EvaluationRound.countDocuments({ competitionId })), 2);
  const configuredFirst = await EvaluationRound.findOne({ competitionId, roundNumber: 1 }).lean();
  const wrongTime = await check(http('put', '/admin/competitions/' + competitionId + '/rounds/' + configuredFirst._id, token)
    .send({ submissionOpenAt: relativeTime(6) }), 400, 'COMP partial update must respect stored closing date');
  assert.equal(wrongTime.body.code, 'INVALID_ROUND_TIMES');
  assert.equal((await EvaluationRound.findById(configuredFirst._id)).submissionOpenAt.toISOString(), configuredFirst.submissionOpenAt.toISOString());
  const invalidScoring = await check(http('post', '/admin/competitions/' + competitionId + '/rounds', token)
    .send({ roundNumber: 9, roundName: 'Invalid scoring period', scoringOpenAt: relativeTime(7), scoringCloseAt: relativeTime(6) }),
    400, 'COMP reject invalid scoring dates');
  assert.equal(invalidScoring.body.code, 'INVALID_ROUND_TIMES');
  assert.equal(await EvaluationRound.exists({ competitionId, roundNumber: 9 }), null);
  console.log('PASS COMP: create, dates, two scoped rounds, private/public visibility and persisted reload');

  const Project = require('../src/models/Project');
  const ProjectMember = require('../src/models/ProjectMember');
  const ProjectRevision = require('../src/models/ProjectRevision');
  const project = (await check(http('post', '/projects', owner.tokens.accessToken).send({
    title: 'Acceptance Project', category: 'IT_AI', objectives: 'A measurable synthetic objective',
    abstract: 'Synthetic project summary', competitionId, currentRound: 1,
    advisorInfo: { fullName: 'Acceptance mentor', email: mentor.email, department: 'Acceptance' },
  }), 201, 'PROJECT create')).body.data.project;
  const projectUrl = '/projects/' + project._id;
  cleanup.push(() => Project.deleteOne({ _id: project._id }));
  cleanup.push(() => ProjectMember.deleteMany({ projectId: project._id }));
  cleanup.push(() => ProjectRevision.deleteMany({ projectId: project._id }));
  const draft = (await check(http('get', projectUrl, owner.tokens.accessToken), 200, 'PROJECT draft reload')).body.data.project;
  assert.equal(draft.submittedAt, null);
  assert.equal(draft.currentRound, 1);
  assert.ok(!Object.hasOwn(draft, '_doc') && !Object.hasOwn(draft, 'finalScore'));
  await check(http('get', projectUrl, outsider.tokens.accessToken), 403, 'PROJECT outsider detail');
  await check(http('post', projectUrl + '/members/invite', owner.tokens.accessToken).send({ email: member.email }), 201, 'PROJECT invitation');
  await check(http('get', projectUrl + '/revisions', member.tokens.accessToken), 403, 'PROJECT pending invitation revision restriction');
  await check(http('get', projectUrl + '/submissions', member.tokens.accessToken), 403, 'PROJECT pending invitation submission restriction');
  for (const endpoint of ['/milestones', '/feedbacks', '/evaluation-summary']) {
    await check(http('get', projectUrl + endpoint, member.tokens.accessToken), 403, 'PROJECT pending invitation ' + endpoint);
  }
  await check(http('get', '/cloud-upload/files/' + project._id, member.tokens.accessToken), 403, 'PROJECT pending invitation file restriction');
  const inviteDetail = (await check(http('get', projectUrl, member.tokens.accessToken), 200, 'PROJECT pending invitation basic detail')).body.data.project;
  for (const field of ['description', 'abstract', 'attachmentUrl', 'milestones', 'submissionRounds']) {
    assert.ok(!Object.hasOwn(inviteDetail, field), 'Invitation excludes ' + field);
  }
  for (const identity of [mentor, judge]) {
    await check(http('post', '/projects', identity.tokens.accessToken).send({
      title: 'Disallowed creation', category: 'IT_AI', abstract: 'Synthetic draft', objectives: 'Unauthorized draft', competitionId,
    }), 403, 'PROJECT creation denied to ' + identity.role);
  }
  const emptySubmission = await check(http('get', projectUrl + '/submissions', owner.tokens.accessToken), 200, 'PROJECT configured submission round');
  assert.equal(emptySubmission.body.data.openRound.roundNumber, 1);
  assert.equal((await Project.findById(project._id)).submissionRounds.length, 0);
  const invitation = await ProjectMember.findOne({ projectId: project._id, userId: member.user._id });
  assert.ok(invitation);
  await check(http('post', '/projects/invitations/' + invitation._id + '/respond', member.tokens.accessToken)
    .send({ response: 'ACCEPTED' }), 200, 'PROJECT invitation acceptance');
  await check(http('post', projectUrl + '/submit', member.tokens.accessToken), 403, 'PROJECT only owner submits');
  await ProjectRevision.init();
  await Project.init();
  const submissionRound = await EvaluationRound.findOne({ competitionId, roundNumber: 1 });
  const roundSubmissionPayload = { roundId: String(submissionRound._id), items: { reportFile: null } };
  await check(http('put', projectUrl + '/submissions', member.tokens.accessToken).send(roundSubmissionPayload), 403, 'PROJECT Member cannot change submission');
  await EvaluationRound.updateOne({ _id: submissionRound._id }, { requiredSubmissionFiles: ['reportFile'] });
  const missingReport = await check(http('post', projectUrl + '/submit', owner.tokens.accessToken), 400, 'PROJECT requires configured report');
  assert.equal(missingReport.body.code, 'REQUIRED_SUBMISSION_FILES_MISSING');
  assert.equal(await ProjectRevision.countDocuments({ projectId: project._id }), 0);
  assert.equal((await Project.findById(project._id)).digitalReceiptHash || '', '');
  if (!process.argv[3]) await EvaluationRound.updateOne({ _id: submissionRound._id }, { requiredSubmissionFiles: [] });
  if (process.argv[3]) {
    const origin = process.env.CORS_ORIGIN;
    const title = 'Acceptance Project — edited in Chrome';
    const filename = 'student-acceptance.pdf';
    const bytes = Buffer.from('%PDF-1.4\n% Synthetic acceptance fixture\n%%EOF\n');
    const file = path.join(root, filename);
    fs.writeFileSync(file, bytes);
    const imageFile = path.join(root, 'student-round-product.png');
    fs.writeFileSync(imageFile, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aKu0AAAAASUVORK5CYII=', 'base64'));
    await browserRoleLogin(process.argv[3], root, origin, 'owner', owner, '/auth/login', '/student', password, allowedPorts,
      async ({ send, evaluate, waitFor, listen }) => {
        await send('Network.enable');
        const requests = new Map();
        listen('Network.requestWillBeSent', ({ requestId, request }) => {
          const url = new URL(request.url);
          if (url.pathname.endsWith('/submissions') || url.pathname.endsWith('/notifications/events')) {
            requests.set(requestId, { path: url.pathname, method: request.method });
          }
        });
        listen('Network.responseReceived', ({ requestId, response }) => {
          if (requests.has(requestId)) requests.get(requestId).status = response.status;
        });
        listen('Network.loadingFailed', ({ requestId, errorText }) => {
          if (requests.has(requestId)) requests.get(requestId).error = errorText;
        });
        const click = (label) => waitFor(() => evaluate(`(() => {
          const button = [...document.querySelectorAll('button')].find(item =>
            !item.disabled && item.textContent.trim() === ${JSON.stringify(label)});
          if (!button) return false;
          button.click();
          return true;
        })()`), label);
        const visible = (value) => waitFor(() =>
          evaluate('document.body.innerText.includes(' + JSON.stringify(value) + ')'), value);
        const url = origin + '/student' + projectUrl;
        await send('Page.navigate', { url });
        await click('Chỉnh sửa hồ sơ');
        await waitFor(() => evaluate('Boolean(document.querySelector("input[maxlength=\\"200\\"][required]"))'), 'project title editor');
        await evaluate(`(() => {
          const field = document.querySelector('input[maxlength="200"][required]');
          field.value = ${JSON.stringify(title)};
          field.dispatchEvent(new Event('input', { bubbles: true }));
        })()`);
        await click('Lưu thay đổi hồ sơ');
        await visible(title);
        await send('Page.navigate', { url: url + '?tab=ROUNDS_SUBMISSION' });
        const selector = 'input[accept=".docx,.doc,.pdf"]';
        try {
          await waitFor(() => evaluate('Boolean(document.querySelector(' + JSON.stringify(selector + ':enabled') + '))'), 'Student report file input enabled');
        } catch (error) {
          const state = await evaluate(`({
            location: location.pathname + location.search,
            errors: [...document.querySelectorAll('[role="alert"]')].map(item => item.textContent.trim()).slice(0, 3),
            open: document.body.innerText.includes('Cập nhật hồ sơ sản phẩm'),
            inputs: [...document.querySelectorAll('input[type="file"]')].map(item => ({ accept: item.accept, disabled: item.disabled })),
            requests: performance.getEntriesByType('resource').filter(r => r.name.endsWith('/submissions'))
              .map(r => ({ status: r.responseStatus, milliseconds: Math.round(r.duration) })),
          })`);
          throw new Error(error.message + ' ' + JSON.stringify({ state, network: [...requests.values()] }));
        }
        const { root: document } = await send('DOM.getDocument');
        const { nodeId } = await send('DOM.querySelector', { nodeId: document.nodeId, selector });
        await send('DOM.setFileInputFiles', { nodeId, files: [file] });
        await waitFor(async () => {
          const state = await evaluate(`({
            stored: [...document.querySelectorAll('a')].some(link => link.textContent.includes('Mở tệp đã lưu')),
            error: document.querySelector('[role="alert"]')?.innerText
          })`);
          if (state?.stored) return true;
          if (state?.error && !state.error.includes('Đã tải lên tệp báo cáo')) throw new Error('Student upload: ' + state.error);
          return false;
        }, 'Student report stored');
        const { root: imagesDocument } = await send('DOM.getDocument');
        const { nodeId: inputImage } = await send('DOM.querySelector', { nodeId: imagesDocument.nodeId, selector: 'input[accept="image/*"]' });
        await send('DOM.setFileInputFiles', { nodeId: inputImage, files: [imageFile] });
        await waitFor(() => evaluate(`Boolean(document.querySelector('img[alt="student-round-product.png"]'))`), 'Student product image stored');
        await click('Cập nhật hồ sơ sản phẩm');
        await visible('Đã lưu và cập nhật hồ sơ sản phẩm dự thi thành công');
        await evaluate('window.__releaseBeforeReload = true');
        await send('Page.reload');
        await waitFor(() => evaluate('!window.__releaseBeforeReload && document.body.innerText.includes(' +
          JSON.stringify(filename) + ')'), 'Student report persisted after reload');
        const storedImage = () => Project.findById(project._id).then(fresh =>
          fresh.submissionRounds.find(item => item.roundId === String(submissionRound._id))?.items?.productImages?.[0]);
        const originalImageKey = (await storedImage())?.objectKey;
        assert.ok(originalImageKey);
        await click('Cập nhật hồ sơ sản phẩm');
        await waitFor(() => evaluate('!([...document.querySelectorAll("button")].some(b => b.textContent.includes("Đang lưu")))'), 'Student image resave completed');
        assert.equal((await storedImage())?.objectKey, originalImageKey);
        await waitFor(() => evaluate(`(() => {
          const img = document.querySelector('img[alt="student-round-product.png"]');
          const remove = img?.parentElement?.querySelector('button[title]');
          if (!remove) return false;
          remove.click(); return true;
        })()`), 'Student removes product image');
        await click('Cập nhật hồ sơ sản phẩm');
        await waitFor(async () => !(await storedImage()), 'Student image removal persisted');
        await evaluate('window.__releaseBeforeReload = true');
        await send('Page.reload');
        await waitFor(() => evaluate('!window.__releaseBeforeReload && document.body.innerText.includes(' +
          JSON.stringify(filename) + ')'), 'Student report still persisted after image removal');
        assert.equal(await evaluate(`Boolean(document.querySelector('img[alt="student-round-product.png"]'))`), false);
        console.log('PASS STUDENT FILES: image key survives reload and saving; deletion remains after reload');
        await click('Nộp hồ sơ chính thức');
        await click('Xác nhận nộp chính thức');
        await visible('Nộp hồ sơ chính thức thành công!');
      });
    const persisted = await Project.findById(project._id);
    assert.equal(persisted.title, title);
    project.title = persisted.title;
    assert.equal(persisted.status, 'SUBMITTED');
    const [revision] = await ProjectRevision.find({ projectId: project._id });
    assert.ok(revision?.submittedAt);
    assert.equal(+persisted.lastSubmittedAt, +revision.submittedAt);
    const upload = await require('../src/models/CloudFileUpload').findOne({ projectId: project._id, status: 'completed' });
    assert.ok(upload?.objectKey, 'Student upload reached completed storage record');
    console.log('PASS BROWSER STUDENT: edit, real report upload, reload, official submission and persisted revision');
  } else {
    const attempts = await Promise.all(Array.from({ length: 2 }, () =>
      http('post', projectUrl + '/submit', owner.tokens.accessToken)));
    const success = attempts.filter((res) => res.status === 200);
    assert.equal(success.length, 1, 'PROJECT scoped window and concurrent submit: ' + attempts.map((res) => res.body.code).join(','));
    assert.ok(attempts.some((res) => [403, 409].includes(res.status)), 'PROJECT concurrent duplicate rejected');
    const submission = success[0].body.data;
    assert.equal(submission.project.status, 'SUBMITTED');
    assert.ok(submission.revision.submittedAt);
    assert.equal((await Project.findById(project._id)).lastSubmittedAt.toISOString(), submission.revision.submittedAt);
  }
  await check(http('post', projectUrl + '/submit', owner.tokens.accessToken), 400, 'PROJECT reject repeat submission');
  await EvaluationRound.updateOne({ _id: submissionRound._id }, { requiredSubmissionFiles: [] });
  assert.equal(await ProjectRevision.countDocuments({ projectId: project._id }), 1);
  console.log('PASS PROJECT: draft reload, group invite/accept, permissions, submit, persistence and repeat rejection');

  await check(http('patch', projectUrl + '/status', token).send({ status: 'NEED_REVISION' }), 200, 'PROJECT Admin requests revision');
  const revisedAbstract = 'Synthetic revised summary submitted in response to Admin feedback';
  if (process.argv[3]) {
    const origin = process.env.CORS_ORIGIN;
    await browserRoleLogin(process.argv[3], root, origin, 'owner', owner, '/auth/login', '/student', password, allowedPorts,
      async ({ send, evaluate, waitFor }) => {
        const click = (label) => waitFor(() => evaluate(`(() => {
          const button = [...document.querySelectorAll('button')].find(item =>
            !item.disabled && item.textContent.trim() === ${JSON.stringify(label)});
          if (!button) return false;
          button.click();
          return true;
        })()`), label);
        await send('Page.navigate', { url: origin + '/student' + projectUrl });
        await click('Chỉnh sửa hồ sơ');
        await waitFor(() => evaluate(`(() => {
          const input = [...document.querySelectorAll('textarea')].find(item => item.value === 'Synthetic project summary');
          if (!input) return false;
          input.value = ${JSON.stringify(revisedAbstract)};
          input.dispatchEvent(new Event('input', { bubbles: true }));
          return true;
        })()`), 'Student edits requested revision');
        await click('Lưu thay đổi hồ sơ');
        await waitFor(async () => (await Project.findById(project._id)).abstract === revisedAbstract, 'Student revision saved');
        await click('Nộp hồ sơ chính thức');
        await click('Xác nhận nộp chính thức');
        await waitFor(() => evaluate('document.body.innerText.includes("Nộp hồ sơ chính thức thành công!")'), 'Student revision submitted');
      });
  } else {
    await check(http('put', projectUrl, owner.tokens.accessToken).send({ abstract: revisedAbstract }), 200, 'PROJECT revise abstract');
    await check(http('post', projectUrl + '/submit', owner.tokens.accessToken), 200, 'PROJECT resubmit');
  }
  const revisedProject = (await check(http('get', projectUrl, token), 200, 'PROJECT Admin reads resubmission')).body.data.project;
  assert.equal(revisedProject.abstract, revisedAbstract);
  assert.equal(revisedProject.status, 'SUBMITTED');
  const revisionHistory = await ProjectRevision.find({ projectId: project._id }).sort({ versionNumber: 1 }).lean();
  assert.equal(revisionHistory.length, 2);
  assert.equal(revisionHistory[0].snapshotData.abstract, 'Synthetic project summary');
  assert.equal(revisionHistory[1].snapshotData.abstract, revisedAbstract);
  const legacyRevision = await ProjectRevision.collection.insertOne({
    projectId: Project.schema.path('_id').cast(project._id), versionNumber: 3,
    snapshotData: { title: 'Synthetic historical submission' }, createdAt: new Date('2024-01-01'),
  });
  try {
    const history = (await check(http('get', projectUrl + '/revisions', token), 200, 'PROJECT Admin revision history')).body.data.revisions;
    assert.equal(history.length, 3);
    assert.equal(history.find((entry) => entry.versionNumber === 3).submittedAt ?? null, null);
    if (process.argv[3]) {
      const origin = process.env.CORS_ORIGIN;
      await browserRoleLogin(process.argv[3], root, origin, 'admin', identities.admin, '/admin/login', '/admin',
        password, allowedPorts, async ({ send, evaluate, waitFor }) => {
          await send('Page.navigate', { url: origin + '/admin/projects?projectId=' + project._id });
          await waitFor(() => evaluate(`(() => {
            const section = document.querySelector('[aria-label="Lịch sử nộp hồ sơ"]');
            return section?.querySelectorAll('details').length === 3 &&
              section.textContent.includes(${JSON.stringify(revisedAbstract)}) &&
              section.textContent.includes('Synthetic project summary') &&
              section.textContent.includes('Chưa ghi nhận thời điểm nộp');
          })()`), 'Admin renders current and historical revisions');
        });
      console.log('PASS BROWSER ADMIN REVISIONS: latest submission, prior snapshot and missing date');
    }
  } finally {
    await ProjectRevision.deleteOne({ _id: legacyRevision.insertedId });
  }
  console.log('PASS PROJECT RESUBMISSION: revised history preserved and Admin sees the updated project');

  const MentorAssignment = require('../src/models/MentorAssignment');
  const ProjectFeedback = require('../src/models/ProjectFeedback');
  const { ASSIGNMENT_STATUS, RUBRIC_STATUS } = require('../src/utils/constants');
  cleanup.push(() => MentorAssignment.deleteMany({ projectId: project._id }));
  cleanup.push(() => ProjectFeedback.deleteMany({ projectId: project._id }));
  await check(http('post', '/mentor-assignments', token)
    .send({ projectId: project._id, mentorId: String(mentor.user._id) }), 201, 'MENTOR assign');
  assert.equal(await MentorAssignment.countDocuments({ projectId: project._id, mentorId: mentor.user._id, status: ASSIGNMENT_STATUS.ASSIGNED }), 1);
  await check(http('get', projectUrl, identities.othermentor.tokens.accessToken), 403, 'MENTOR outside project');
  await check(http('post', projectUrl + '/feedbacks', identities.othermentor.tokens.accessToken)
    .send({ content: 'Synthetic non-assigned mentor feedback' }), 403, 'MENTOR outside project feedback');
  const ProjectMilestone = require('../src/models/ProjectMilestone');
  const extraMentorProject = await Project.create({
    code: 'MENTOR-' + runId, title: 'Acceptance second Mentor project', ownerId: owner.user._id,
    category: 'IT_AI', abstract: 'Synthetic Mentor project', objectives: 'Verify deep link',
    competitionId, status: 'SUBMITTED',
  });
  cleanup.push(() => Project.deleteOne({ _id: extraMentorProject._id }));
  cleanup.push(() => MentorAssignment.deleteMany({ projectId: extraMentorProject._id }));
  cleanup.push(() => ProjectMilestone.deleteMany({ projectId: { $in: [project._id, extraMentorProject._id] } }));
  await check(http('post', '/mentor-assignments', token)
    .send({ projectId: extraMentorProject._id, mentorId: String(mentor.user._id) }), 201, 'MENTOR assigns second fixture');
  const milestoneUrl = projectUrl + '/milestones';
  const secondMilestoneUrl = '/projects/' + extraMentorProject._id + '/milestones';
  const mentorDates = { description: 'Synthetic milestone scope', startDate: relativeTime(48), dueDate: relativeTime(72) };
  await check(http('post', milestoneUrl, identities.othermentor.tokens.accessToken)
    .send({ title: 'Outside milestone', ...mentorDates }), 403, 'MENTOR cannot create outside assignment');
  const secondMilestone = (await check(http('post', secondMilestoneUrl, mentor.tokens.accessToken)
    .send({ title: 'Second project milestone', ...mentorDates }), 201, 'MENTOR creates milestone in second assignment')).body.data;
  const earlierStart = relativeTime(-24);
  await ProjectMilestone.updateOne({ _id: secondMilestone._id }, { startDate: earlierStart });
  await check(http('put', secondMilestoneUrl + '/' + secondMilestone._id, mentor.tokens.accessToken)
    .send({ description: 'Description updated after milestone started' }), 200, 'MENTOR edits active milestone without changing dates');
  const activeMilestone = await ProjectMilestone.findById(secondMilestone._id);
  assert.equal(activeMilestone.startDate.toISOString(), earlierStart);
  assert.equal(activeMilestone.description, 'Description updated after milestone started');
  const feedbackContent = 'Synthetic assigned mentor feedback';
  if (process.argv[3]) {
    const browser = process.argv[3];
    const origin = process.env.CORS_ORIGIN;
    await browserRoleLogin(browser, root, origin, 'mentor', mentor, '/auth/login', '/advisor', password, allowedPorts,
      async ({ send, evaluate, waitFor }) => {
        const timeline = origin + '/advisor/projects/';
        const clickButton = (label) => waitFor(() => evaluate(`(() => {
          const button = [...document.querySelectorAll('button')].find(item =>
            !item.disabled && item.textContent.trim() === ${JSON.stringify(label)});
          if (!button) return false;
          button.click(); return true;
        })()`), 'Mentor ' + label);
        const see = (label) => waitFor(() => evaluate('document.body.innerText.includes(' + JSON.stringify(label) + ')'), label);
        const fill = (selector, value) => evaluate(`(() => {
          const input = document.querySelector(${JSON.stringify(selector)});
          if (!input) return false;
          input.value = ${JSON.stringify(value)};
          input.dispatchEvent(new Event('input', { bubbles: true }));
          return true;
        })()`);
        await send('Page.navigate', { url: timeline + extraMentorProject._id + '/timeline' });
        await see('Second project milestone');
        await send('Page.navigate', { url: timeline + project._id + '/timeline' });
        await see('Chưa có cột mốc nào');
        await clickButton('Tạo cột mốc đầu tiên');
        const titleSelector = 'input[placeholder^="Ví dụ:"]';
        await fill(titleSelector, 'Chrome creates a milestone');
        await fill('textarea[rows="3"]', 'Review implementation milestones');
        await see('Chọn ngày bắt đầu từ hôm nay trở đi.');
        assert.equal(await evaluate(`[...document.querySelectorAll('button')].some(item =>
          item.disabled && item.textContent.trim() === 'Tạo cột mốc')`), true);
        const vietnamDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
        const [startDay, endDay] = [48, 72].map(hours => vietnamDate.format(new Date(relativeTime(hours))));
        await fill('input[type=date]:nth-of-type(1)', startDay);
        await evaluate(`(() => {
          const end = [...document.querySelectorAll('input[type=date]')].at(-1);
          end.value = ${JSON.stringify(endDay)};
          end.dispatchEvent(new Event('input', { bubbles: true }));
        })()`);
        await clickButton('Tạo cột mốc');
        await see('Chrome creates a milestone');
        await waitFor(() => evaluate('document.body.innerText.toLowerCase().includes("sắp tới")'), 'Mentor Vietnamese pending status');
        await clickButton('Sửa cột mốc');
        await fill(titleSelector, 'Chrome updates a milestone');
        const record = await ProjectMilestone.findOne({ projectId: project._id, title: 'Chrome creates a milestone' });
        await send('Network.enable');
        await send('Network.setBlockedURLs', { urls: ['*' + milestoneUrl + '/' + record._id] });
        try {
          await clickButton('Lưu cột mốc');
          await see('Không lưu được cột mốc.');
          assert.equal(await evaluate(`document.querySelector(${JSON.stringify(titleSelector)})?.value`), 'Chrome updates a milestone');
        } finally {
          await send('Network.setBlockedURLs', { urls: [] });
        }
        await clickButton('Lưu cột mốc');
        await waitFor(() => ProjectMilestone.exists({ projectId: project._id, title: 'Chrome updates a milestone' }), 'Mentor milestone update persisted');
        await send('Page.reload');
        await see('Chrome updates a milestone');
        await check(http('post', milestoneUrl, mentor.tokens.accessToken)
          .send({ title: 'Second milestone on main project', ...mentorDates }), 201, 'MENTOR second milestone main project');
        await send('Page.reload');
        await see('Second milestone on main project');
        await see('Chrome updates a milestone');
        await evaluate(`(() => {
          window.__mentorDelayReady = false;
          import('/src/modules/mentoring/common/services/mentorService.js').then(({ mentorService }) => {
            const original = mentorService.getProjectMilestones;
            mentorService.getProjectMilestones = async (id) => {
              const response = await original.call(mentorService, id);
              if (String(id) === ${JSON.stringify(String(extraMentorProject._id))}) {
                await new Promise(resolve => { window.__releaseDelayedMentor = resolve; });
              }
              return response;
            };
            window.__mentorDelayReady = true;
          });
          return true;
        })()`);
        await waitFor(() => evaluate('window.__mentorDelayReady'), 'Mentor delay fixture ready');
        const selectMentorProject = id => evaluate(`(() => {
          const id = ${JSON.stringify(String(id))};
          const select = [...document.querySelectorAll('select')].find(item => [...item.options].some(option => option.value === id));
          if (!select) return false;
          select.value = id;
          select.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        })()`);
        assert.ok(await selectMentorProject(extraMentorProject._id));
        await waitFor(() => evaluate('typeof window.__releaseDelayedMentor === "function"'), 'Mentor first project response delayed');
        assert.ok(await selectMentorProject(project._id));
        await see('Chrome updates a milestone');
        await evaluate(`(() => {
          window.__releaseDelayedMentor();
          setTimeout(() => { window.__mentorDelayFlushed = true; }, 100);
          return true;
        })()`);
        await waitFor(() => evaluate('window.__mentorDelayFlushed'), 'Mentor delayed response delivered');
        assert.equal(await evaluate('document.body.innerText.includes("Second project milestone")'), false);
        assert.equal(await evaluate('document.body.innerText.includes("Chrome updates a milestone")'), true);
        console.log('PASS BROWSER MENTOR: delayed response cannot replace the selected project');
        const editor = 'document.querySelector("textarea[placeholder^=Nhận]")';
        const feedbackTab = `[...document.querySelectorAll('button')].find(button => button.textContent.includes('Góp ý & Đánh giá'))`;
        const openFeedback = async () => {
          await waitFor(() => evaluate(`(() => {
            if (${feedbackTab}) return true;
            [...document.querySelectorAll("div.cursor-pointer > p")].find(item => item.textContent.trim() === ${JSON.stringify(project.title)})?.click();
            return false;
          })()`), 'Mentor assigned project');
          await evaluate(`${feedbackTab}.click()`);
          await waitFor(() => evaluate(`Boolean(${editor})`), 'Mentor feedback form');
        };
        await send('Page.navigate', { url: origin + '/advisor/projects' });
        await openFeedback();
        await evaluate(`(() => {
          const input = ${editor};
          input.value = ${JSON.stringify(feedbackContent)};
          input.dispatchEvent(new Event('input', { bubbles: true }));
        })()`);
        await waitFor(() => evaluate(`(() => {
          const button = [...document.querySelectorAll('button')].find(item => item.textContent.trim() === 'Gửi nhận xét');
          if (!button || button.disabled) return false;
          button.click();
          return true;
        })()`), 'Mentor submits feedback');
        const feedbackVisible = 'document.body.innerText.includes(' + JSON.stringify(feedbackContent) + ')';
        await waitFor(() => evaluate(feedbackVisible), 'Mentor feedback history');
        await evaluate('window.__releaseBeforeReload = true');
        await send('Page.reload');
        await waitFor(() => evaluate('!window.__releaseBeforeReload'), 'Mentor projects reload');
        await openFeedback();
        await waitFor(() => evaluate(feedbackVisible), 'Mentor persisted feedback history');
      });
    await browserRoleLogin(browser, root, origin, 'owner', owner, '/auth/login', '/student', password, allowedPorts,
      async ({ send, evaluate, waitFor }) => {
        await send('Page.navigate', { url: origin + '/student' + projectUrl + '?tab=MILESTONES' });
        await waitFor(() => evaluate('document.body.innerText.includes("Chrome updates a milestone")'), 'Student sees Mentor milestone');
        await waitFor(() => evaluate('document.body.innerText.includes(' + JSON.stringify(feedbackContent) + ')'),
          'Student sees saved Mentor feedback');
      });
    console.log('PASS BROWSER MENTOR / STUDENT: assigned feedback submitted, persisted after reload and visible to Student');
  } else {
    await check(http('post', projectUrl + '/feedbacks', mentor.tokens.accessToken)
      .send({ content: feedbackContent }), 201, 'MENTOR feedback');
  }
  const feedback = (await check(http('get', projectUrl + '/feedbacks', owner.tokens.accessToken), 200, 'MENTOR student sees feedback')).body.data;
  assert.equal(feedback.length, 1);
  assert.equal(feedback[0].content, 'Synthetic assigned mentor feedback');
  const newMentor = identities.othermentor;
  await check(http('post', '/mentor-assignments/reassign', token).send({
    projectId: project._id, newMentorId: String(newMentor.user._id), reason: 'Synthetic reassignment',
  }), 200, 'MENTOR reassign');
  await check(http('post', projectUrl + '/feedbacks', mentor.tokens.accessToken)
    .send({ content: 'Synthetic previous mentor feedback' }), 403, 'MENTOR old mentor access revoked');
  await check(http('get', projectUrl, newMentor.tokens.accessToken), 200, 'MENTOR replacement access');
  const reassignedProject = (await check(http('get', projectUrl, owner.tokens.accessToken), 200,
    'STUDENT assigned advisor after reassignment')).body.data.project;
  assert.equal(reassignedProject.assignedAdvisor.fullName, newMentor.user.fullName);
  assert.equal(reassignedProject.assignedAdvisor.email, newMentor.email);
  assert.equal(reassignedProject.advisorInfo.email, mentor.email);
  assert.equal(await MentorAssignment.countDocuments({ projectId: project._id, status: ASSIGNMENT_STATUS.ASSIGNED }), 1);
  assert.ok(await MentorAssignment.exists({ projectId: project._id, mentorId: mentor.user._id, status: ASSIGNMENT_STATUS.REASSIGNED }));
  console.log('PASS MENTOR: assignment persistence, scoped access, authorized feedback and Student visibility');

  const EvaluationRubric = require('../src/models/EvaluationRubric');
  const HumanEvaluation = require('../src/models/HumanEvaluation');
  cleanup.push(() => HumanEvaluation.deleteMany({ projectId: project._id }));
  const rubric = await EvaluationRubric.create({
    name: 'Acceptance rubric', status: RUBRIC_STATUS.ACTIVE, totalWeight: 100, maxTotalScore: 10,
    criteria: [{ name: 'Acceptance criterion', weight: 60, maxScore: 10 },
      { name: 'Acceptance secondary criterion', weight: 40, maxScore: 5 }], createdBy: admin.user._id,
  });
  cleanup.push(() => EvaluationRubric.deleteOne({ _id: rubric._id }));
  const round = await EvaluationRound.findOne({ competitionId, roundNumber: 1 });
  const otherRound = await EvaluationRound.findOne({ competitionId: otherId, roundNumber: 1 });
  const assignmentPayload = (id, evaluator) => ({
    evaluationRoundId: String(id), projectId: project._id, evaluatorId: String(evaluator.user._id), rubricVersionId: String(rubric._id),
  });
  await check(http('post', '/admin/evaluations/assign', token).send(assignmentPayload(otherRound._id, judge)), 400, 'JUDGE different competition assignment');
  const evaluations = [];
  for (const evaluator of [judge, identities.secondjudge]) {
    await check(http('post', '/admin/evaluations/assign', token).send(assignmentPayload(round._id, evaluator)), 201, 'JUDGE assign');
    evaluations.push(await HumanEvaluation.findOne({ projectId: project._id, evaluationRoundId: round._id, evaluatorId: evaluator.user._id }));
  }
  const initialDashboard = (await check(http('get', '/admin/dashboard/summary', token), 200, 'DASHBOARD assigned evaluations')).body.data;
  assert.equal(initialDashboard.totalAssignedEvaluations, await HumanEvaluation.countDocuments({}));
  assert.equal(initialDashboard.submittedEvaluations, 0);
  assert.equal(initialDashboard.pendingEvaluations, initialDashboard.totalAssignedEvaluations);
  const workspaceUrl = '/evaluator/workspace/' + evaluations[0]._id;
  await check(http('get', workspaceUrl, judge.tokens.accessToken), 403, 'JUDGE NDA required');
  for (const evaluator of [judge, identities.secondjudge, identities.otherjudge]) {
    if (process.argv[3] && evaluator === judge) continue;
    await check(http('post', '/users/accept-nda', evaluator.tokens.accessToken).send({}), 200, 'JUDGE accept NDA');
  }
  await check(http('get', workspaceUrl, identities.otherjudge.tokens.accessToken), 403, 'JUDGE unassigned');
  const scoringBody = (score, actionType) => ({
    actionType, generalFeedback: 'Synthetic judge feedback', scores: [{ criterionId: String(rubric.criteria[0]._id), score },
      { criterionId: String(rubric.criteria[1]._id), score: score == null ? null : score / 2 }],
  });
  const submissionUrl = '/evaluator/submit/' + evaluations[0]._id;
  const judgeToken = identities.secondjudge.tokens.accessToken;
  const draftWorkspaceUrl = '/evaluator/workspace/' + evaluations[1]._id;
  const draftSubmissionUrl = '/evaluator/submit/' + evaluations[1]._id;
  const commentDraft = scoringBody(null, 'DRAFT');
  commentDraft.scores[0].comment = 'Comment before entering a score';
  await EvaluationRound.updateOne({ _id: round._id }, { scoringOpenAt: relativeTime(1) });
  await check(http('post', draftSubmissionUrl, judgeToken).send(commentDraft), 403, 'JUDGE scoring before window');
  const lockedWorkspace = await check(http('get', draftWorkspaceUrl, judgeToken), 200, 'JUDGE workspace before window');
  assert.equal(lockedWorkspace.body.data.meta.canEdit, false);
  await EvaluationRound.updateOne({ _id: round._id }, { scoringOpenAt: relativeTime(-1), scoringCloseAt: relativeTime(1) });
  for (const [label, overrides] of [
    ['after window', { scoringCloseAt: relativeTime(-0.5) }],
    ['inactive', { isActive: false }],
    ['closed', { status: 'CLOSED' }],
  ]) {
    await EvaluationRound.updateOne({ _id: round._id }, overrides);
    const state = await check(http('get', draftWorkspaceUrl, judgeToken), 200, 'JUDGE workspace ' + label);
    assert.equal(state.body.data.meta.canEdit, false);
    for (const actionType of ['DRAFT', 'SUBMIT']) {
      const rejected = await check(http('post', draftSubmissionUrl, judgeToken).send(scoringBody(5, actionType)), 403, 'JUDGE ' + actionType + ' ' + label);
      assert.equal(rejected.body.code, 'ROUND_CLOSED');
    }
    await EvaluationRound.updateOne({ _id: round._id }, { scoringCloseAt: relativeTime(1), isActive: true, status: 'OPEN' });
  }
  await check(http('post', draftSubmissionUrl, judgeToken).send(commentDraft), 200, 'JUDGE comment-only draft');
  const reloadedDraft = await check(http('get', draftWorkspaceUrl, judgeToken), 200, 'JUDGE reload comment-only draft');
  assert.equal(reloadedDraft.body.data.meta.canEdit, true);
  assert.equal(reloadedDraft.body.data.evaluation.scores[0].score, null);
  assert.equal(reloadedDraft.body.data.evaluation.scores[0].comment, commentDraft.scores[0].comment);
  await check(http('post', draftSubmissionUrl, judgeToken).send({ ...commentDraft, actionType: 'SUBMIT' }), 400, 'JUDGE missing score');
  await check(http('post', draftSubmissionUrl, judgeToken).send(scoringBody(0, 'DRAFT')), 200, 'JUDGE zero score');
  const rubricScore = require('../src/utils/rubricScore');
  for (const [score, max, expected] of [[5, 5, 10], [80, 100, 8], [7.25, 10, 7.25], [0, 5, 0]]) {
    assert.equal(rubricScore.normalizeTo10Scale(score, max), expected);
  }
  console.log('PASS JUDGE scoring window, null comment draft, zero score and rubric conversion');
  if (process.argv[3]) {
    const origin = process.env.CORS_ORIGIN;
    await browserRoleLogin(process.argv[3], root, origin, 'judge', judge, '/auth/login', '/judge/assignments', password, allowedPorts,
      async ({ send, evaluate, waitFor }) => {
        const click = (label) => waitFor(() => evaluate(`(() => {
          const button = [...document.querySelectorAll('button')].find(item =>
            !item.disabled && item.textContent.trim() === ${JSON.stringify(label)});
          if (!button) return false;
          button.click();
          return true;
        })()`), label);
        const fields = { 'input[type=number][max="10"]': '6', 'input[type=number][max="5"]': '3', 'textarea[rows="5"]': 'Synthetic judge feedback' };
        await send('Page.navigate', { url: origin + '/judge/evaluations/' + evaluations[0]._id });
        await click('Xác nhận NDA và tiếp tục');
        await waitFor(() => evaluate('document.body.innerText.includes(' +
          JSON.stringify('Phiên bản hồ sơ chấm: ' + revisionHistory[1].versionNumber) + ')'), 'Judge sees pinned revision number');
        await waitFor(() => evaluate('Boolean(document.querySelector("input[type=number]:enabled"))'), 'Judge rubric score editor');
        await evaluate(`(() => {
          for (const [selector, value] of Object.entries(${JSON.stringify(fields)})) {
            const field = document.querySelector(selector);
            field.value = value;
            field.dispatchEvent(new Event('input', { bubbles: true }));
          }
        })()`);
        const draftScores = { 'input[type=number][max="10"]': '6.25', 'input[type=number][max="5"]': '3.125' };
        const enterScores = (values) => evaluate(`Object.entries(${JSON.stringify(values)}).forEach(([selector, value]) => {
          const field = document.querySelector(selector);
          field.value = value;
          field.dispatchEvent(new Event('input', { bubbles: true }));
        })`);
        await enterScores(draftScores);
        await waitFor(() => evaluate('document.body.innerText.includes("6.25 / 10")'), 'Judge weighted decimal preview');
        await click('Lưu nháp');
        await waitFor(async () => {
          const draft = await HumanEvaluation.findById(evaluations[0]._id);
          return draft.totalScore === 6.25 && draft.scores[0]?.score === 6.25 && draft.scores[1]?.score === 3.125;
        }, 'Judge MongoDB matches decimal preview');
        await waitFor(() => evaluate('document.body.innerText.includes("Đã lưu nháp phiếu chấm điểm")'), 'Judge decimal save completed');
        await enterScores(fields);
        await send('Network.enable');
        await send('Network.setBlockedURLs', { urls: ['*' + submissionUrl] });
        try {
          await click('Lưu nháp');
          await waitFor(() => evaluate(`Object.entries(${JSON.stringify(fields)}).every(([selector, value]) =>
            document.querySelector(selector)?.value === value) &&
            [...document.querySelectorAll('[role="alert"]')].some(el => /Không thể kết nối|Network Error|Lưu nháp thất bại/.test(el.innerText))`),
          'Judge failed save keeps score and feedback');
          assert.equal((await HumanEvaluation.findById(evaluations[0]._id)).totalScore, 6.25);
        } finally {
          await send('Network.setBlockedURLs', { urls: [] });
        }
        await click('Lưu nháp');
        await waitFor(async () => (await HumanEvaluation.findById(evaluations[0]._id)).scores[0]?.score === 6, 'Judge draft persisted');
        await evaluate('window.__releaseBeforeReload = true');
        await send('Page.reload');
        await waitFor(() => evaluate(`!window.__releaseBeforeReload && Object.entries(${JSON.stringify(fields)})
          .every(([selector, value]) => document.querySelector(selector)?.value === value)`), 'Judge persisted draft after reload');
        await send('Network.enable');
        await send('Network.setBlockedURLs', { urls: ['*' + submissionUrl] });
        try {
          await click('Nộp chính thức');
          await click('Xác nhận nộp');
          await waitFor(() => evaluate(`Object.entries(${JSON.stringify(fields)}).every(([selector, value]) =>
            document.querySelector(selector)?.value === value) &&
            [...document.querySelectorAll('[role="alert"]')].some(el => /Không thể kết nối|Network Error|Nộp phiếu thất bại/.test(el.innerText))`),
          'Judge failed submission keeps score and feedback');
          assert.notEqual((await HumanEvaluation.findById(evaluations[0]._id)).status, 'SUBMITTED');
        } finally {
          await send('Network.setBlockedURLs', { urls: [] });
        }
        await click('Nộp chính thức');
        await click('Xác nhận nộp');
        await waitFor(() => evaluate('document.body.innerText.includes("Đã nộp phiếu chấm điểm chính thức")'), 'Judge submission confirmation');
      });
    console.log('PASS BROWSER JUDGE: NDA, score and feedback, draft reload and official submission');
  } else {
    await check(http('post', submissionUrl, judge.tokens.accessToken).send(scoringBody(6, 'DRAFT')), 200, 'JUDGE save draft');
  }
  await check(http('get', workspaceUrl, judge.tokens.accessToken), 200, 'JUDGE reload draft');
  assert.equal(String(evaluations[0].projectRevisionId), String(revisionHistory[1]._id));
  await Project.updateOne({ _id: project._id }, { $set: { abstract: 'Synthetic later live project content' } });
  try {
    const scoringWorkspace = (await check(http('get', workspaceUrl, judge.tokens.accessToken), 200,
      'JUDGE workspace pins submitted revision')).body.data;
    assert.equal(scoringWorkspace.project.abstract, revisedAbstract);
    assert.equal(scoringWorkspace.evaluation.projectId.abstract, revisedAbstract);
    assert.equal(scoringWorkspace.meta.projectRevision.versionNumber, revisionHistory[1].versionNumber);
    console.log('PASS JUDGE REVISION: assignment uses fixed submitted content after live project changes');
  } finally {
    await Project.updateOne({ _id: project._id }, { $set: { abstract: revisedAbstract } });
  }
  assert.equal((await HumanEvaluation.findById(evaluations[0]._id)).scores[0].score, 6);
  assert.ok(await AuditLog.exists({ actorId: judge.user._id, action: 'SAVE_EVALUATION_DRAFT' }));
  const hidden = (await check(http('get', projectUrl + '/evaluation-summary', owner.tokens.accessToken), 200, 'JUDGE before publication')).body.data;
  assert.equal(hidden.published, false);
  assert.equal(hidden.finalScore, null);
  await check(http('get', '/evaluator/summary/' + evaluations[0]._id, identities.secondjudge.tokens.accessToken), 403, 'JUDGE cannot read peer summary');
  const pendingAppeal = { evaluationRoundId: String(round._id), reason: 'Synthetic appeal before publication' };
  await check(http('post', projectUrl + '/appeals', owner.tokens.accessToken).send(pendingAppeal), 400, 'APPEAL blocked before publication');
  await check(http('post', projectUrl + '/appeals', owner.tokens.accessToken)
    .send({ ...pendingAppeal, evaluationRoundId: String(otherRound._id) }), 400, 'APPEAL blocked for another competition');
  const unpublished = (await check(http('get', '/public/results/' + competitionId), 200, 'RESULTS before publish')).body.data;
  assert.equal(unpublished.isResultsPublished, false);
  assert.equal(unpublished.winners.length, 0);
  await Promise.all([
    process.argv[3] ? null : check(http('post', submissionUrl, judge.tokens.accessToken).send(scoringBody(6, 'SUBMIT')), 200, 'JUDGE submit first'),
    check(http('post', '/evaluator/submit/' + evaluations[1]._id, identities.secondjudge.tokens.accessToken)
      .send(scoringBody(8, 'SUBMIT')), 200, 'JUDGE submit second'),
  ]);
  assert.equal(await HumanEvaluation.countDocuments({ projectId: project._id, evaluationRoundId: round._id, status: 'SUBMITTED' }), 2);
  await EvaluationRound.updateOne({ _id: round._id }, { scoringOpenAt: null, scoringCloseAt: null });
  if (process.argv[3]) {
    const origin = process.env.CORS_ORIGIN;
    const roundKey = competitionId + ':1';
    await browserRoleLogin(process.argv[3], root, origin, 'admin', identities.admin, '/admin/login', '/admin', password, allowedPorts,
      async ({ send, evaluate, waitFor }) => {
        await waitFor(() => evaluate('document.body.innerText.includes("2/2 đã nộp")'), 'Admin dashboard shows the same two scored assignments');
        await send('Page.navigate', { url: origin + '/admin/judge-assignments?tab=judging-assign' });
        await waitFor(() => evaluate(`(() => {
          const key = ${JSON.stringify(roundKey)};
          const select = [...document.querySelectorAll('select')].find(item => [...item.options].some(option => option.value === key));
          if (!select) return false;
          select.value = key;
          select.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        })()`), 'Admin selects scoring round');
        await waitFor(() => evaluate(`(() => {
          const button = [...document.querySelectorAll('button')].find(item =>
            item.textContent.trim() === 'Công bố kết quả vòng thi' && !item.disabled);
          if (!button) return false;
          button.click();
          return true;
        })()`), 'Admin publishes results');
        await waitFor(async () => {
          const state = await evaluate(`({
            published: document.body.innerText.includes('Đã công bố kết quả'),
            error: document.querySelector('[role="alert"]')?.innerText
          })`);
          if (state.published) return true;
          if (state.error) throw new Error('Admin publication: ' + state.error);
          return false;
        }, 'Admin publication status');
      });
    console.log('PASS BROWSER ADMIN: publishes selected scoring round');
  } else {
    await check(http('post', '/admin/evaluations/rounds/' + round._id + '/publish', token), 200, 'JUDGE publish results');
  }
  const dashboard = (await check(http('get', '/admin/dashboard/summary', token), 200, 'DASHBOARD scoring totals')).body.data;
  assert.equal(dashboard.totalAssignedEvaluations, await HumanEvaluation.countDocuments({}));
  assert.equal(dashboard.submittedEvaluations, 2);
  assert.equal(dashboard.pendingEvaluations, dashboard.totalAssignedEvaluations - 2);
  assert.deepEqual(dashboard.scoreDistribution, { '< 7.0': 1, '7.0-7.9': 0, '>= 8.0': 1 });
  const published = (await check(http('get', projectUrl + '/evaluation-summary', owner.tokens.accessToken), 200, 'JUDGE published score')).body.data;
  assert.equal(published.finalScore, 7);
  assert.equal(published.canAppeal, true);
  const memberPublished = await check(http('get', projectUrl + '/evaluation-summary', member.tokens.accessToken), 200, 'APPEAL Member sees result');
  assert.equal(memberPublished.body.data.canAppeal, false);
  assert.equal((await Project.findById(project._id)).status, 'EVALUATED');
  const lockedProduct = await check(http('put', projectUrl + '/submissions', owner.tokens.accessToken)
    .send(roundSubmissionPayload), 400, 'PROJECT EVALUATED product mutation rejected');
  assert.equal(lockedProduct.body.code, 'PROJECT_LOCKED');
  assert.equal(String((await Project.findById(project._id)).publishedScoreRoundId), String(round._id));
  const publicResult = (await check(http('get', '/public/results/' + competitionId), 200, 'RESULTS after publish')).body.data;
  assert.equal(publicResult.winners.find((row) => row.projectId === project._id)?.finalScore, 7);
  if (process.argv[3]) {
    const origin = process.env.CORS_ORIGIN;
    await browserRoleLogin(process.argv[3], root, origin, 'owner', owner, '/auth/login', '/student', password, allowedPorts,
      async ({ send, evaluate, waitFor }) => {
        await send('Page.navigate', { url: origin + '/student' + projectUrl + '?tab=RESULTS_APPEALS' });
        await waitFor(() => evaluate('/7(?:[.,]0+)?\\s*\\/\\s*10/.test(document.body.innerText)'), 'Student rendered published score');
        await send('Page.navigate', { url: origin + '/student' + projectUrl + '?tab=ROUNDS_SUBMISSION' });
        await waitFor(() => evaluate(`[...document.querySelectorAll('button')].some(button =>
          button.disabled && button.textContent.includes('Đã khóa nộp bài'))`), 'Student EVALUATED product UI locked');
      });
    const resultsHtml = await browserSnapshot(process.argv[3], root,
      origin + '/results?competitionId=' + competitionId, 'public-results-browser');
    assert.ok(resultsHtml.includes(project.title), 'Public rendered published project');
    assert.match(resultsHtml, /7(?:[.,]0+)?\s*\/\s*10/, 'Public rendered published score');
    console.log('PASS BROWSER RESULTS: Student and Public render the published score');
  }
  console.log('PASS JUDGE: assignment scope, draft persistence, two submissions, publish and Student round score');

  const adminRoundUrl = '/admin' + projectUrl + '/round';
  await check(http('patch', adminRoundUrl, owner.tokens.accessToken).send({ currentRound: 2 }), 403, 'ROUND wrong role');
  await check(http('patch', adminRoundUrl, token).send({
    currentRound: 2, submissionRounds: [{ roundId: String(otherRound._id), roundNumber: 1 }],
  }), 400, 'ROUND cross-competition reference');
  assert.equal((await Project.findById(project._id)).currentRound, 1);
  await check(http('patch', adminRoundUrl, token).send({ currentRound: 2 }), 200, 'ROUND transition');
  const moved = (await check(http('get', projectUrl, owner.tokens.accessToken), 200, 'ROUND student reload')).body.data.project;
  assert.equal(moved.currentRound, 2);
  assert.equal(await ProjectRevision.countDocuments({ projectId: project._id }), 2);
  console.log('PASS ROUND: wrong role and cross-competition reference denied, update visible with revision retained');

  const Appeal = require('../src/models/Appeal');
  cleanup.push(() => Appeal.deleteMany({ projectId: project._id }));
  const nextRound = await EvaluationRound.findOne({ competitionId, roundNumber: 2 });
  const missingRoundRevision = await check(http('post', '/admin/evaluations/assign', token)
    .send(assignmentPayload(nextRound._id, judge)), 409, 'JUDGE refuses previous-round revision');
  assert.equal(missingRoundRevision.body.code, 'EVALUATION_ROUND_REVISION_REQUIRED');
  const earlySubmission = await check(http('post', projectUrl + '/submit', owner.tokens.accessToken), 400, 'ROUND rejects early submission');
  assert.equal(earlySubmission.body.code, 'SUBMISSION_WINDOW_CLOSED');
  await EvaluationRound.updateOne({ _id: nextRound._id }, { $set: { submissionOpenAt: new Date(Date.now() - 1000) } });
  if (process.argv[3]) {
    const origin = process.env.CORS_ORIGIN;
    await browserRoleLogin(process.argv[3], root, origin, 'owner', owner, '/auth/login', '/student', password, allowedPorts,
      async ({ send, evaluate, waitFor }) => {
        await send('Page.navigate', { url: origin + '/student' + projectUrl });
        for (const label of ['Nộp hồ sơ vòng 2', 'Xác nhận nộp chính thức']) {
          await waitFor(() => evaluate(`(() => {
            const button = [...document.querySelectorAll('button')].find(item =>
              !item.disabled && item.textContent.trim() === ${JSON.stringify(label)});
            if (!button) return false;
            button.click();
            return true;
          })()`), label);
        }
        await waitFor(() => evaluate('document.body.innerText.includes("Nộp hồ sơ chính thức thành công!")'), 'Student round-two submission');
      });
  } else {
    await check(http('post', projectUrl + '/submit', owner.tokens.accessToken), 200, 'ROUND submit after advancement');
  }
  const roundTwoRevision = await ProjectRevision.findOne({ projectId: project._id, evaluationRoundId: nextRound._id });
  assert.ok(roundTwoRevision?.submittedAt);
  assert.equal(await ProjectRevision.countDocuments({ projectId: project._id }), 3);
  await check(http('post', projectUrl + '/submit', owner.tokens.accessToken), 400, 'ROUND rejects repeat submission');
  await check(http('post', '/admin/evaluations/assign', token).send(assignmentPayload(nextRound._id, judge)), 201, 'APPEAL second round assignment');
  const nextEvaluation = await HumanEvaluation.findOne({ evaluationRoundId: nextRound._id, projectId: project._id });
  assert.equal(String(nextEvaluation.projectRevisionId), String(roundTwoRevision._id));
  console.log('PASS ROUND TWO: actual Student submission, retained prior revisions and assignment pins round two');
  await check(http('post', '/evaluator/submit/' + nextEvaluation._id, judge.tokens.accessToken)
    .send(scoringBody(9, 'SUBMIT')), 200, 'APPEAL second round evaluation');
  await check(http('post', '/admin/evaluations/rounds/' + nextRound._id + '/publish', token), 200, 'APPEAL second round publish');
  const isolatedRoundSummary = (await check(http('get', projectUrl + '/evaluation-summary', owner.tokens.accessToken),
    200, 'RESULTS evaluation summary with two published rounds')).body.data;
  assert.equal(String(isolatedRoundSummary.roundId), String(nextRound._id));
  assert.equal(isolatedRoundSummary.evaluationsCount, 1);
  assert.equal(isolatedRoundSummary.averageScore, 9);
  const appealPayload = { evaluationRoundId: String(round._id), reason: 'Acceptance request for the first scored round' };
  const appealRoundUrl = '/admin/competitions/' + competitionId + '/rounds/' + round._id;
  for (const [label, appealOpenAt, appealCloseAt] of [
    ['before window', relativeTime(1), relativeTime(2)],
    ['after window', relativeTime(-2), relativeTime(-1)],
  ]) {
    await check(http('put', appealRoundUrl, token).send({ appealOpenAt, appealCloseAt }), 200, 'APPEAL configure ' + label);
    const closed = await check(http('post', projectUrl + '/appeals', owner.tokens.accessToken).send(appealPayload), 400, 'APPEAL ' + label);
    assert.equal(closed.body.code, 'APPEAL_WINDOW_CLOSED');
  }
  await check(http('put', appealRoundUrl, token).send({ appealOpenAt: relativeTime(-1), appealCloseAt: relativeTime(1) }),
    200, 'APPEAL configure open window');
  await check(http('post', projectUrl + '/appeals', outsider.tokens.accessToken).send(appealPayload), 403, 'APPEAL outside project');
  const appeal = (await check(http('post', projectUrl + '/appeals', owner.tokens.accessToken).send(appealPayload), 201, 'APPEAL first round create')).body.data;
  await check(http('patch', '/admin/appeals/' + appeal._id + '/review', token).send({
    status: 'APPROVED',
    adminResponse: 'Acceptance criterion correction',
    criterionAdjustments: { [String(rubric.criteria[0]._id)]: 5 },
  }), 200, 'APPEAL first round correction');
  const laterPublished = await Project.findById(project._id).lean();
  assert.equal(String(laterPublished.publishedScoreRoundId), String(nextRound._id));
  assert.equal(laterPublished.finalScore, 9);
  assert.equal((await HumanEvaluation.findById(evaluations[0]._id)).totalScore, 5.25);
  assert.equal((await HumanEvaluation.findById(nextEvaluation._id)).totalScore, 9);
  console.log('PASS APPEAL: correcting round 1 cannot replace the published round 2 score');

  const ScoreOverride = require('../src/models/ScoreOverride');
  cleanup.push(() => ScoreOverride.deleteMany({ projectId: project._id }));
  const overridePayload = {
    projectId: project._id, rubricId: String(rubric._id), criterionId: String(rubric.criteria[0]._id),
    evaluationId: String(evaluations[0]._id), evaluationRoundId: String(round._id),
    evaluatorId: String(judge.user._id), overriddenScore: 6, reason: 'Acceptance score correction',
  };
  await check(http('post', '/score-overrides', token).send({ ...overridePayload, overriddenScore: 11 }), 400, 'OVERRIDE range');
  await check(http('post', '/score-overrides', token).send({ ...overridePayload, evaluationRoundId: String(nextRound._id) }), 400, 'OVERRIDE round mismatch');
  const override = (await check(http('post', '/score-overrides', token).send(overridePayload), 201, 'OVERRIDE valid')).body.data.scoreOverride;
  assert.equal((await HumanEvaluation.findById(evaluations[0]._id)).totalScore, 6);
  assert.equal((await Project.findById(project._id)).finalScore, 9);
  const judgeOverrides = (await check(http('get', '/score-overrides?projectId=' + project._id, identities.secondjudge.tokens.accessToken), 200, 'OVERRIDE Judge list')).body.data;
  assert.ok(!judgeOverrides.overrides.some((item) => item._id === override._id));
  await check(http('post', '/score-overrides/' + override._id + '/revoke', token)
    .send({ revokeReason: 'Acceptance restore original' }), 200, 'OVERRIDE revoke');
  assert.equal((await HumanEvaluation.findById(evaluations[0]._id)).totalScore, 5.25);
  assert.equal((await Project.findById(project._id)).finalScore, 9);
  console.log('PASS OVERRIDE: scoped list, range and round validation, apply and revoke preserve later publication');

  const RewardClaim = require('../src/models/RewardClaim');
  cleanup.push(() => RewardClaim.deleteMany({ projectId: project._id }));
  await check(http('patch', projectUrl + '/status', token).send({ status: 'COMPLETED' }), 200, 'RESULTS complete project');
  await check(http('patch', '/admin' + projectUrl + '/award', token).send({
    rank: '1', prizeName: 'Acceptance award', cashAmount: 0,
  }), 200, 'RESULTS confirmed award');
  const claimForm = {
    bankName: 'Synthetic test bank', accountNumber: '00123000', accountHolder: 'Acceptance owner', acknowledged: true,
  };
  await check(http('post', projectUrl + '/reward-claim', outsider.tokens.accessToken).send(claimForm), 403, 'RESULTS wrong owner');
  const claim = (await check(http('post', projectUrl + '/reward-claim', owner.tokens.accessToken)
    .send(claimForm), 200, 'RESULTS reward claim')).body.data.rewardClaim;
  const claims = (await check(http('get', '/admin/reward-claims', token), 200, 'RESULTS Admin claim list')).body.data;
  const adminClaim = claims.records.find((item) => item._id === claim._id);
  assert.equal(adminClaim.prizeName, 'Acceptance award');
  assert.equal(adminClaim.cashAmount, 0);
  await check(http('patch', '/admin/reward-claims/' + claim._id + '/review', token)
    .send({ status: 'APPROVED' }), 200, 'RESULTS approve claim');
  assert.equal((await RewardClaim.findById(claim._id)).status, 'APPROVED');
  console.log('PASS AWARD: confirmed award, owner claim, zero value preserved and Admin approval');

  const VotingCampaign = require('../src/models/VotingCampaign');
  const ProjectVote = require('../src/models/ProjectVote');
  const campaign = (await check(http('post', '/admin/voting-campaigns', token).send({
    title: 'Acceptance voting ' + runId, competitionId, projectIds: [project._id],
    status: 'ACTIVE', startAt: relativeTime(-1), endAt: relativeTime(1), maxVotesPerVoter: 2, isPublic: true,
  }), 201, 'VOTE create active campaign')).body.data;
  cleanup.push(() => VotingCampaign.deleteOne({ _id: campaign._id }));
  cleanup.push(() => ProjectVote.deleteMany({ projectId: project._id }));
  await ProjectVote.init();
  const voted = await Promise.all(Array.from({ length: 2 }, () =>
    http('post', '/public/votes', owner.tokens.accessToken).send({ projectId: project._id, option: 'Acceptance choice' })));
  assert.deepEqual(voted.map(({ status }) => status).sort(), [201, 409], 'VOTE same project recorded once');
  const savedVotes = await ProjectVote.find({ projectId: project._id }).lean();
  assert.equal(savedVotes.length, 1);
  assert.equal(String(savedVotes[0].userId), String(owner.user._id));
  assert.equal(savedVotes[0].voterEmail, owner.email);
  console.log('PASS VOTING: active campaign, authenticated identity, concurrent duplicate rejected');

  const sponsor = (await check(http('post', '/admin/sponsors', token).send({ name: 'Acceptance Sponsor' }), 201, 'SPONSOR create')).body.data;
  cleanup.push(() => Sponsor.deleteOne({ _id: sponsor._id }));
  const relation = await SponsorCompetition.create({ sponsorId: sponsor._id, competitionId, year: 2026 });
  const otherRelation = await SponsorCompetition.create({ sponsorId: sponsor._id, competitionId: otherId, year: 2026 });
  cleanup.push(() => SponsorCompetition.deleteMany({ _id: { $in: [relation._id, otherRelation._id] } }));
  const bytes = Buffer.from('%PDF-1.4\n%%EOF\n');
  const upload = await check(http('post', '/admin/sponsors/upload-document', token)
    .field('sponsorCompetitionId', String(relation._id)).attach('file', bytes, { filename: 'acceptance.pdf', contentType: 'application/pdf' }),
  200, 'SPONSOR upload');
  const fileId = upload.body.url.split('/').at(-1);
  cleanup.push(() => fs.promises.unlink(path.join(root, 'private', 'sponsors', fileId)));
  const linked = await SponsorCompetition.findById(relation._id);
  assert.equal(String(linked.documents[0]._id), fileId);
  const download = await check(http('get', upload.body.url, token).buffer(true).parse((res, done) => {
    const chunks = [];
    res.on('data', (chunk) => chunks.push(chunk));
    res.on('end', () => done(null, Buffer.concat(chunks)));
  }), 200, 'SPONSOR protected download');
  assert.deepEqual(download.body, bytes);
  assert.match(download.headers['content-disposition'], /attachment/);
  await check(http('get', upload.body.url), 401, 'SPONSOR guest');
  for (const identity of [owner, mentor, judge, outsider]) {
    await check(http('get', upload.body.url, identity.tokens.accessToken), 403, 'SPONSOR wrong role ' + identity.role);
  }
  await check(http('get', '/admin/sponsors/competitions/' + otherRelation._id + '/documents/' + fileId, token), 404, 'SPONSOR wrong object');
  await check(request.get('/uploads/sponsors/' + fileId), 404, 'SPONSOR static deny');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aKu0AAAAASUVORK5CYII=', 'base64');
  const logo = await check(http('post', '/admin/sponsors/upload-logo', token)
    .field('sponsorId', sponsor._id).attach('file', png, { filename: 'acceptance.png', contentType: 'image/png' }),
  200, 'SPONSOR logo upload');
  cleanup.push(() => fs.promises.unlink(path.join(root, 'public', 'sponsor-logos', path.basename(logo.body.url))));
  await check(request.get(logo.body.url), 200, 'SPONSOR public logo');
  assert.equal((await Sponsor.findById(sponsor._id)).logoUrl, logo.body.url);
  const legacyDir = path.join(root, 'public', 'sponsors');
  await fs.promises.mkdir(legacyDir, { recursive: true });
  const legacyName = 'legacy-private.pdf';
  const legacyPath = path.join(legacyDir, legacyName);
  await fs.promises.writeFile(legacyPath, bytes, { flag: 'wx' });
  cleanup.push(() => fs.promises.unlink(legacyPath));
  const legacyUrl = '/uploads/sponsors/' + legacyName;
  relation.documents.push({ name: legacyName, url: legacyUrl });
  await relation.save();
  const legacyId = relation.documents.at(-1)._id;
  await check(request.get(legacyUrl), 404, 'SPONSOR legacy private static deny');
  await check(http('get', '/admin/sponsors/competitions/' + relation._id + '/documents/' + legacyId, token), 200, 'SPONSOR legacy authenticated download');
  console.log('PASS SPONSOR: real multipart upload, persisted link, same bytes on download, role/object isolation');

  const sponsorFixtures = await Sponsor.insertMany(Array.from({ length: 105 }, (_, index) => ({
    name: 'Paged Sponsor ' + String(index).padStart(3, '0'),
    type: 'ENTERPRISE',
    partnershipStatus: 'ACTIVE',
  })));
  cleanup.push(() => Sponsor.deleteMany({ _id: { $in: sponsorFixtures.map((item) => item._id) } }));
  const fundingFixtures = await SponsorCompetition.insertMany([0, 104].map((index) => ({
    sponsorId: sponsorFixtures[index]._id, competitionId, year: 2026, committedCash: 1000, receivedCash: 250,
  })));
  cleanup.push(() => SponsorCompetition.deleteMany({ _id: { $in: fundingFixtures.map((item) => item._id) } }));
  const paged = (await check(http('get', '/admin/sponsors?page=6&limit=20&search=Paged%20Sponsor&type=ENTERPRISE&status=ACTIVE', token),
    200, 'SPONSOR page beyond legacy cap')).body;
  assert.equal(paged.meta.total, 105);
  assert.equal(paged.meta.summary.active, 105);
  assert.equal(paged.meta.summary.totalCommittedCash, 2000);
  assert.equal(paged.meta.summary.totalReceivedCash, 500);
  assert.equal(paged.meta.summary.totalOutstandingCash, 1500);
  assert.equal(paged.meta.summary.competitionCount, 1);
  assert.equal(paged.meta.summary.fundingCount, 2);
  assert.equal(paged.data[0].totalCommittedCash, null);
  assert.equal(paged.data.at(-1).competitionCount, 1);
  assert.deepEqual(paged.data.map((item) => item.name), ['Paged Sponsor 100', 'Paged Sponsor 101', 'Paged Sponsor 102', 'Paged Sponsor 103', 'Paged Sponsor 104']);
  const byCompetition = (await check(http('get', '/admin/sponsors?page=1&limit=1&search=Paged%20Sponsor&competitionId=' + competitionId, token),
    200, 'SPONSOR competition scope')).body;
  assert.equal(byCompetition.data.length, 1);
  assert.equal(byCompetition.meta.total, 2);
  assert.equal(byCompetition.meta.summary.totalCommittedCash, 2000);
  console.log('PASS SPONSOR PAGINATION: 105 matches, stable page beyond 100, filtered financial totals');

  const contact = (await check(http('post', '/admin/sponsors/' + sponsorFixtures[1]._id + '/contact-logs', token)
    .send({ summary: 'Synthetic partner meeting' }), 201, 'SPONSOR record contact')).body.data;
  cleanup.push(() => require('../src/models/SponsorContactLog').deleteOne({ _id: contact._id }));
  await check(http('delete', '/admin/sponsors/' + sponsorFixtures[1]._id, token), 409, 'SPONSOR preserve contact history');
  const fundingBody = { sponsorId: sponsorFixtures[2]._id, competitionId, year: 2025, committedCash: 5000, tier: 'GOLD' };
  const newFunding = (await check(http('post', '/admin/sponsors/competitions', token).send(fundingBody), 201, 'SPONSOR create funding')).body.data;
  cleanup.push(() => SponsorCompetition.deleteOne({ _id: newFunding._id }));
  cleanup.push(() => require('../src/models/SponsorDeliverable').deleteMany({ sponsorCompetitionId: newFunding._id }));
  await check(http('post', '/admin/sponsors/competitions', token).send(fundingBody), 409, 'SPONSOR unique funding');
  await check(http('patch', '/admin/sponsors/competitions/' + newFunding._id + '/disbursement', token)
    .send({ receivedCash: 2000 }), 200, 'SPONSOR record receipt');
  assert.equal((await SponsorCompetition.findById(newFunding._id)).disbursementStatus, 'PARTIAL');
  console.log('PASS SPONSOR OPERATIONS: contact history, funding uniqueness and partial receipt');

  const XLSX = require('xlsx');
  const importedEmail = (label, domain = 'ctuet.edu.vn') => 'release.' + label + '.' + runId + '@' + domain;
  const importRows = [
    { email: importedEmail('student', 'student.ctuet.edu.vn'), role: 'student', fullName: 'Imported Student', studentId: '00123',
      'CCCD': '000000001234', 'STK': '00012345', 'MST': '0000987654', 'Custom Dept': 'Synthetic department', 'Excel Text': '=1+1' },
    { email: importedEmail('judge'), role: 'judge', fullName: 'Imported Judge' },
    { email: importedEmail('invalid'), role: ' AdMiN ', fullName: 'Rejected import' },
  ].map((row) => ({ ...row, systemRole: 'ADMIN' }));
  const workbook = XLSX.utils.book_new();
  const templateSheet = XLSX.utils.aoa_to_sheet([['Acceptance user template']]);
  XLSX.utils.sheet_add_json(templateSheet, importRows, { origin: 'A2' });
  templateSheet['!merges'] = [XLSX.utils.decode_range('A1:H1')];
  const bankColumn = Object.keys(importRows[0]).indexOf('STK');
  const bankCell = templateSheet[XLSX.utils.encode_cell({ r: 2, c: bankColumn })];
  Object.assign(bankCell, { t: 'n', v: 12345, z: '00000000' });
  XLSX.utils.book_append_sheet(workbook, templateSheet, 'Acceptance');
  const file = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  cleanup.push(() => User.deleteMany({ email: { $in: importRows.map((row) => row.email) } }));
  cleanup.push(() => StudentWhitelist.deleteOne({ email: importRows[0].email }));
  cleanup.push(() => JudgeWhitelist.deleteOne({ email: importRows[1].email }));
  const preview = (await check(http('post', '/admin/users/import/preview', token)
    .attach('file', file, 'acceptance.xlsx'), 200, 'IMPORT preview using the same workbook')).body.data;
  assert.equal(preview.createdCount, 2);
  assert.ok(preview.errors.some((error) => error.email === importRows[2].email));
  assert.ok(preview.coreFields.some((field) => field.key === 'citizenId'));
  assert.deepEqual(preview.extraFields.find((field) => field.key === 'customDept').sampleValues, ['Synthetic department']);
  const previewStudent = preview.rows.find((row) => row.email === importRows[0].email);
  assert.equal(previewStudent.extraData.customDept, 'Synthetic department');
  assert.equal(previewStudent.coreData.citizenId, '000000001234');
  assert.equal(previewStudent.coreData.bankAccountNumber, '00012345');
  assert.equal(previewStudent.extraData.mst, '0000987654');
  assert.equal(await User.countDocuments({ email: { $in: importRows.map((row) => row.email) } }), 0);
  await check(http('post', '/admin/users/import', owner.tokens.accessToken)
    .attach('file', file, 'acceptance.xlsx'), 403, 'IMPORT non-admin');
  const committed = (await check(http('post', '/admin/users/import', token)
    .field('selectedExtraKeys', JSON.stringify(['customDept', 'mst', 'excelText']))
    .field('customLabels', JSON.stringify({ customDept: 'Verified department label' }))
    .attach('file', file, 'acceptance.xlsx'), 201, 'IMPORT direct workbook commit')).body.data;
  assert.equal(committed.createdCount, 2);
  assert.ok(committed.errors.some((error) => error.email === importRows[2].email));
  assert.equal(await User.countDocuments({ email: importRows[2].email }), 0);
  assert.equal((await User.findOne({ email: importRows[0].email })).systemRole, 'student');
  assert.equal((await User.findOne({ email: importRows[1].email })).systemRole, 'judge');
  assert.equal((await StudentWhitelist.findOne({ email: importRows[0].email })).studentId, '00123');
  assert.ok(await JudgeWhitelist.exists({ email: importRows[1].email }));
  const importedStudent = await User.findOne({ email: importRows[0].email });
  assert.equal(importedStudent.citizenId, '000000001234');
  assert.equal(importedStudent.bankAccountNumber, '00012345');
  assert.equal(importedStudent.extraFields.get('customDept'), previewStudent.extraData.customDept);
  assert.equal(importedStudent.extraFields.get('mst'), previewStudent.extraData.mst);
  const workbookResponse = (endpoint) => http('get', endpoint, token).buffer(true).parse((res, done) => {
    const chunks = [];
    res.on('data', (chunk) => chunks.push(chunk));
    res.on('end', () => done(null, Buffer.concat(chunks)));
    res.on('error', done);
  });
  const template = await check(workbookResponse('/admin/users/import-template?type=STUDENT'), 200, 'IMPORT download template');
  assert.ok(XLSX.read(template.body).SheetNames.length > 0);
  const exportedUsers = await check(workbookResponse('/admin/users/export?keyword=' + encodeURIComponent(importRows[0].email)),
    200, 'IMPORT export persisted fields');
  const usersFile = XLSX.read(exportedUsers.body);
  const usersSheet = usersFile.Sheets[usersFile.SheetNames[0]];
  const exportedCells = Object.entries(usersSheet).filter(([key]) => !key.startsWith('!')).map(([, cell]) => cell);
  for (const value of [importRows[0].email, 'Verified department label', 'Synthetic department', '0000987654']) {
    assert.ok(exportedCells.some((cell) => cell.v === value), 'Export includes ' + value);
  }
  assert.ok(exportedCells.some((cell) => cell.t === 's' && typeof cell.v === 'string' && cell.v.endsWith('=1+1') && !cell.f),
    'Formula-like extra field is exported as text');
  await check(http('get', '/admin/users/export', owner.tokens.accessToken), 403, 'IMPORT non-admin export');
  assert.equal(importedStudent.extraFieldLabels.get('customDept'), 'Verified department label');
  assert.equal(importedStudent.extraFields.has('systemrole'), false);
  await check(http('get', '/admin/users/' + importedStudent._id, owner.tokens.accessToken), 403, 'PROFILE other student');
  await check(http('get', '/admin/users/' + importedStudent._id, mentor.tokens.accessToken), 403, 'PROFILE mentor');
  await check(http('get', '/admin/users/' + importedStudent._id, judge.tokens.accessToken), 403, 'PROFILE judge');
  const detailResponse = await check(http('get', '/admin/users/' + importedStudent._id, token), 200, 'PROFILE Admin detail');
  assert.ok(!/"(?:password|passwordHash|refreshTokens)"\s*:/.test(detailResponse.text), 'PROFILE credential fields omitted');
  console.log('PASS IMPORT: preview, direct XLSX commit, ADMIN rejected, two allowed roles persisted with whitelists');

  const year = new Date().getFullYear();
  const overview = (await check(http('get', '/admin/statistics/overview?year=' + year + '&compareYear=' + (year - 1), token),
    200, 'STATS headcounts')).body.data;
  const competitionRows = (await check(http('get', '/admin/statistics/competitions?year=' + year, token),
    200, 'STATS competitions rows')).body.data;
  assert.equal(competitionRows.find((item) => item._id === competitionId).projectCount,
    await Project.countDocuments({ competitionId }));
  assert.equal(overview.projectStatus.reduce((sum, item) => sum + item.count, 0),
    competitionRows.reduce((sum, item) => sum + item.projectCount, 0));
  assert.deepEqual([overview.students.current, overview.students.previous], [2, 0]);
  assert.equal(overview.students.isNewGrowth, true);
  const funding = (await check(http('get', '/admin/statistics/sponsors?year=' + year, token), 200, 'STATS funding detail')).body.data;
  const ranking = (await check(http('get', '/admin/statistics/sponsor-ranking?year=' + year, token), 200, 'STATS cumulative sponsor ranking')).body.data;
  assert.equal(ranking[0].sponsorName, sponsorFixtures[2].name);
  assert.equal(ranking[0].receivedCash, 2000);
  assert.equal(ranking[0].highestTier, 'GOLD');
  assert.equal(overview.outstandingCash.current, funding.reduce((sum, row) => sum + row.outstandingCash, 0));
  assert.equal(overview.outstandingCash.current, 1500);
  assert.ok(overview.judges.current >= 2);
  const report = (await check(http('get', '/admin/statistics/mentors?year=' + year, token), 200, 'STATS mentors')).body.data;
  assert.ok(report.some((row) => row.mentorName === newMentor.user.fullName && row.projectName === project.title && row.status === ASSIGNMENT_STATUS.COMPLETED));
  await check(http('get', '/admin/statistics/export-excel?year=' + year, owner.tokens.accessToken), 403, 'STATS export authorization');
  const exportResult = await check(http('get', '/admin/statistics/export-excel?year=' + year, token).buffer(true).parse((res, done) => {
    const chunks = [];
    res.on('data', (chunk) => chunks.push(chunk));
    res.on('end', () => done(null, Buffer.concat(chunks)));
  }), 200, 'STATS workbook');
  const excel = new (require('exceljs').Workbook)();
  await excel.xlsx.load(exportResult.body);
  assert.equal(excel.worksheets.length, 6);
  const competitionSheet = excel.getWorksheet('Cuoc_Thi');
  const competitionTotalRow = competitionSheet.getColumn(1).values.indexOf('Tổng cộng');
  assert.equal(competitionSheet.getRow(competitionTotalRow).getCell(5).value.result,
    competitionRows.reduce((sum, item) => sum + item.projectCount, 0));
  const overviewSheet = excel.getWorksheet('Tong_Hop_YoY');
  const studentsRow = overviewSheet.getColumn(1).values.indexOf('Sinh viên tham gia');
  assert.ok(studentsRow > 0);
  assert.equal(overviewSheet.getRow(studentsRow).getCell(2).value, overview.students.current);
  const outstandingRow = overviewSheet.getColumn(1).values.indexOf('Còn phải thu (VNĐ)');
  assert.equal(overviewSheet.getRow(outstandingRow).getCell(4).value.result, overview.outstandingCash.diff);
  const fundingSheet = excel.getWorksheet('Doi_Soat_Vinh_Danh_Tai_Tro');
  const rankingRow = fundingSheet.getColumn(1).values.indexOf(ranking[0].sponsorName);
  assert.equal(fundingSheet.getRow(rankingRow).getCell(4).value, ranking[0].receivedCash);
  const fundingTotal = fundingSheet.getColumn(1).values.indexOf('Tổng cộng');
  assert.equal(fundingSheet.getRow(fundingTotal).getCell(5).value.result, overview.outstandingCash.current);
  assert.ok(excel.getWorksheet('Vinh_Danh_Co_Van_GV').getColumn(1).values.includes(newMentor.user.fullName));
  console.log('PASS STATS: completed assignment retained, API/workbook agreement, financial export denied to Student');

  const Notification = require('../src/models/Notification');
  await check(http('get', '/notifications/events'), 401, 'SSE private stream requires authentication');
  const openNotifications = async identity => {
    const response = await fetch(apiBase + '/notifications/events', {
      headers: { Authorization: 'Bearer ' + identity.tokens.accessToken },
      signal: AbortSignal.timeout(10_000),
    });
    assert.equal(response.status, 200);
    const reader = response.body.getReader();
    assert.match(Buffer.from((await reader.read()).value).toString(), /heartbeat/);
    return reader;
  };
  const ownerEvents = await openNotifications(owner);
  const mentorEvents = await openNotifications(mentor);
  const mentorPending = mentorEvents.read();
  const ownerPending = ownerEvents.read();
  const title = 'Acceptance notification ' + runId;
  const privateNotice = (await check(http('post', '/notifications', token).send({
    recipientId: String(owner.user._id), recipientRole: 'student', title, content: 'Synthetic private notice',
  }), 201, 'NEWS direct notification')).body.data;
  cleanup.push(() => Notification.deleteOne({ _id: privateNotice._id }));
  const inbox = async (identity) => (await check(http('get', '/notifications', identity.tokens.accessToken), 200, 'NEWS inbox')).body.data;
  assert.ok((await inbox(owner)).notifications.some((item) => item._id === privateNotice._id));
  try {
    const frame = Buffer.from((await ownerPending).value).toString();
    const invalidation = JSON.parse(frame.split('data: ')[1].trim());
    assert.equal(invalidation.eventType, 'notifications.changed');
    assert.deepEqual(Object.keys(invalidation).sort(), ['eventId', 'eventType', 'occurredAt', 'resourceType']);
    assert.ok(!frame.includes(privateNotice._id) && !frame.includes(title));
    assert.equal(await Promise.race([mentorPending.then(() => false), delay(250).then(() => true)]), true);
    const unread = (await inbox(owner)).unreadCount;
    const readEvent = ownerEvents.read();
    await check(http('patch', '/notifications/' + privateNotice._id + '/read', owner.tokens.accessToken), 200, 'SSE mark read');
    assert.match(Buffer.from((await readEvent).value).toString(), /event: notifications.changed/);
    assert.equal((await inbox(owner)).unreadCount, unread - 1);
  } finally {
    await ownerEvents.cancel();
    await mentorEvents.cancel();
  }
  console.log('PASS PROTECTED SSE: scoped create and mark-read invalidate only the recipient');
  if (process.argv[3]) {
    const origin = process.env.CORS_ORIGIN;
    await browserRoleLogin(process.argv[3], root, origin, 'owner', owner, '/auth/login', '/student', password, allowedPorts,
      async ({ send, evaluate, waitFor }) => {
        await send('Page.navigate', { url: origin + '/student/notifications' });
        await waitFor(() => evaluate('document.body.innerText.includes(' + JSON.stringify(title) + ')'), 'SSE Student inbox initial');
        await evaluate('window.__inboxNotReloaded = true');
        const liveTitle = title + ' realtime';
        const startedAt = Date.now();
        const live = (await check(http('post', '/notifications', token).send({
          recipientId: String(owner.user._id), recipientRole: 'student', title: liveTitle, content: 'Synthetic realtime notice',
        }), 201, 'SSE create while inbox open')).body.data;
        cleanup.push(() => Notification.deleteOne({ _id: live._id }));
        await waitFor(() => evaluate('document.body.innerText.includes(' + JSON.stringify(liveTitle) + ')'), 'SSE Student inbox updates in place');
        assert.equal(await evaluate('window.__inboxNotReloaded'), true);
        console.log('PASS BROWSER PROTECTED SSE: inbox updated after ' + (Date.now() - startedAt) + ' ms');
      });
  }
  assert.ok(!(await inbox(member)).notifications.some((item) => item._id === privateNotice._id));
  await check(http('patch', '/notifications/' + privateNotice._id + '/read', member.tokens.accessToken), 404, 'NEWS non-recipient read');

  const broadcastTitle = title + ' broadcast';
  const broadcast = (await check(http('post', '/notifications/broadcast', token).send({
    recipientRole: 'STUDENT', title: broadcastTitle, message: 'Synthetic student broadcast', isPinned: true,
  }), 201, 'NEWS pinned broadcast')).body.data;
  cleanup.push(() => Notification.deleteMany({ title: broadcastTitle, recipientId: { $in: Object.values(identities).map(({ user }) => user._id).concat(otpUser._id) } }));
  const first = (await inbox(owner)).notifications[0];
  assert.equal(first.title, broadcastTitle);
  assert.equal(first.isPinned, true);
  assert.ok(!(await inbox(mentor)).notifications.some((item) => item.title === broadcastTitle));
  assert.ok(!(await inbox(judge)).notifications.some((item) => item.title === broadcastTitle));
  const broadcastPinUrl = '/notifications/broadcast/' + broadcast.broadcastId + '/pin';
  await check(http('patch', broadcastPinUrl, owner.tokens.accessToken).send({ isPinned: false }), 403, 'NEWS pin limited to Admin');
  const list = (await check(http('get', '/notifications/broadcast', token), 200, 'NEWS browse recent releases')).body.data;
  assert.equal(list.find((item) => item._id === broadcast.broadcastId).recipientCount, broadcast.recipientCount);
  await check(http('patch', broadcastPinUrl, token).send({ isPinned: false }), 200, 'NEWS unpin broadcast');
  assert.equal((await inbox(owner)).notifications.find((item) => item.title === broadcastTitle).isPinned, false);
  assert.equal(await Notification.countDocuments({ broadcastId: broadcast.broadcastId, isPinned: false }), broadcast.recipientCount);
  await check(http('patch', broadcastPinUrl, token).send({ isPinned: true }), 200, 'NEWS re-pin broadcast');
  assert.equal((await inbox(owner)).notifications[0].title, broadcastTitle);
  assert.ok(!(await inbox(mentor)).notifications.some((item) => item.title === broadcastTitle));
  assert.ok(!(await inbox(judge)).notifications.some((item) => item.title === broadcastTitle));
  const teacher = await User.create({
    email: 'teacher.' + runId + '@ctuet.edu.vn', password, fullName: 'Acceptance Teacher',
    role: 'teacher', status: 'ACTIVE', isEmailVerified: true,
  });
  cleanup.push(() => User.deleteOne({ _id: teacher._id }));
  const teacherLogin = await check(http('post', '/auth/login').send({ email: teacher.email, password }), 200, 'AUTH Teacher');
  await check(http('post', '/projects', teacherLogin.body.data.tokens.accessToken).send({
    title: 'Disallowed Teacher creation', category: 'IT_AI', abstract: 'Synthetic draft',
    objectives: 'Unauthorized draft', competitionId,
  }), 403, 'PROJECT creation denied to Teacher');
  for (const scope of ['MENTOR', 'ALL']) {
    const title = 'Acceptance Teacher ' + scope + ' ' + runId;
    await check(http('post', '/notifications/broadcast', token).send({ recipientRole: scope, title, message: title }),
      201, 'NEWS broadcast to Teacher through ' + scope);
    cleanup.push(() => Notification.deleteMany({ title }));
    assert.equal(await Notification.countDocuments({ title, recipientId: teacher._id }), 1);
    assert.equal(await Notification.countDocuments({ title, recipientId: owner.user._id }), scope === 'ALL' ? 1 : 0);
  }
  console.log('PASS NOTIFICATIONS: private recipient, unread count, broadcast pin/unpin and recipient isolation');

  const duplicateTitle = 'Duplicate registration ' + runId;
  const duplicates = [];
  const registrationOwners = [owner, member];
  for (const identity of registrationOwners) {
    const draft = await Project.create({
      code: 'DUP-' + runId + '-' + duplicates.length,
      title: duplicateTitle, category: 'IT_AI', objectives: 'Check identical verified team',
      abstract: 'Synthetic concurrency fixture', ownerId: identity.user._id, competitionId,
    });
    duplicates.push(draft._id);
    cleanup.push(() => Project.deleteOne({ _id: draft._id }));
    cleanup.push(() => ProjectMember.deleteMany({ projectId: draft._id }));
    cleanup.push(() => ProjectRevision.deleteMany({ projectId: draft._id }));
    await ProjectMember.create(registrationOwners.map((participant) => ({
      projectId: draft._id, userId: participant.user._id, status: 'ACCEPTED',
      role: participant === identity ? 'OWNER' : 'MEMBER',
    })));
  }
  const registrations = await Promise.all(duplicates.map((id, index) =>
    http('post', '/projects/' + id + '/submit', registrationOwners[index].tokens.accessToken)));
  assert.deepEqual(registrations.map((response) => response.status).sort(), [200, 409],
    JSON.stringify(registrations.map((response) => response.body)));
  assert.equal(registrations.find((response) => response.status === 409).body.code, 'DUPLICATE_PROJECT_REGISTRATION');
  assert.equal(await ProjectRevision.countDocuments({ projectId: { $in: duplicates } }), 1);
  assert.equal(await ProjectMember.countDocuments({ projectId: { $in: duplicates }, status: 'ACCEPTED' }), 4);
  console.log('PASS PROJECT duplicate registration concurrency');

  const ContactMessage = require('../src/models/ContactMessage');
  const contactSubject = 'Acceptance inbox ' + runId;
  const savedContact = (await check(http('post', '/public/contact').send({
    fullName: 'Acceptance Contact', email: 'contact@example.invalid', subject: contactSubject,
    message: 'Synthetic inquiry from the public portal',
  }), 201, 'CONTACT public creates message')).body.data;
  cleanup.push(() => ContactMessage.deleteOne({ _id: savedContact._id }));
  await check(http('get', '/admin/contact-messages', mentor.tokens.accessToken), 403, 'CONTACT restricted to Admin');
  await check(http('get', '/admin/health', token), 200, 'ADMIN health');
  const searchContact = '/admin/contact-messages?search=' + encodeURIComponent(contactSubject);
  const contactList = (await check(http('get', searchContact, token), 200, 'CONTACT search')).body.data;
  assert.equal(contactList.items[0]._id, savedContact._id);
  if (process.argv[3]) {
    const origin = process.env.CORS_ORIGIN;
    await browserRoleLogin(process.argv[3], root, origin, 'admin', admin, '/admin/login', '/admin', password, allowedPorts,
      async ({ send, evaluate, waitFor }) => {
        await send('Page.navigate', { url: origin + '/admin/contacts' });
        await waitFor(() => evaluate(`(() => {
          const row = [...document.querySelectorAll('tr')].find(item => item.innerText.includes(${JSON.stringify(contactSubject)}));
          const action = [...(row?.querySelectorAll('button') || [])].find(btn => btn.textContent.trim() === 'Đánh dấu đã xử lý');
          if (!action) return false;
          action.click(); return true;
        })()`), 'CONTACT Admin resolves from inbox');
        await waitFor(() => ContactMessage.exists({ _id: savedContact._id, status: 'RESOLVED' }), 'CONTACT resolved persisted');
        await send('Page.reload');
        await waitFor(() => evaluate(`[...document.querySelectorAll('tr')].some(row =>
          row.innerText.includes(${JSON.stringify(contactSubject)}) && /Đã phản hồi|Đã xử lý/.test(row.innerText))`), 'CONTACT resolved after reload');
      });
  } else {
    await check(http('patch', '/admin/contact-messages/' + savedContact._id, token)
      .send({ status: 'RESOLVED' }), 200, 'CONTACT Admin resolves');
  }
  assert.ok(await AuditLog.exists({ actorId: admin.user._id, targetId: savedContact._id, action: 'UPDATE_CONTACT_MESSAGE' }));
  console.log('PASS CONTACT: public create, Admin inbox/search, resolve, reload and audit');

  const newsEvents = await fetch(apiBase + '/news/events', { signal: AbortSignal.timeout(12_000) });
  assert.match(newsEvents.headers.get('content-type'), /^text\/event-stream/);
  const eventReader = newsEvents.body.getReader();
  const NewsEventFixture = require('../src/models/News');
  const realtimeName = 'Realtime acceptance ' + runId;
  let realtimeId;
  try {
    const heartbeat = await eventReader.read();
    assert.match(Buffer.from(heartbeat.value).toString(), /heartbeat/);
    const pendingEvent = eventReader.read();
    const draftNews = (await check(http('post', '/news', token).send({
      title: realtimeName, summary: 'Synthetic public invalidation', isPublished: false, isPinned: true,
    }), 201, 'SSE save private draft')).body.data;
    realtimeId = draftNews._id;
    cleanup.push(() => NewsEventFixture.deleteOne({ _id: realtimeId }));
    const draftWasSilent = await Promise.race([pendingEvent.then(() => false), delay(250).then(() => true)]);
    assert.equal(draftWasSilent, true, 'draft News creates no public event');
    await check(http('put', '/news/' + realtimeId, token).send({ isPublished: true }), 200, 'SSE public mutation');
    const invalidation = Buffer.from((await pendingEvent).value).toString();
    const payload = JSON.parse(invalidation.split('data: ')[1].trim());
    assert.deepEqual(Object.keys(payload).sort(), ['eventId', 'eventType', 'occurredAt', 'resourceType']);
    assert.equal(payload.eventType, 'news.changed');
    assert.ok(!invalidation.includes(realtimeId) && !invalidation.includes(realtimeName));
    console.log('PASS SSE: published invalidation contains no row data and draft creation is silent');
  } finally {
    await eventReader.cancel().catch(() => {});
  }

  if (process.argv[3]) {
    await browserRoleLogin(process.argv[3], root, process.env.CORS_ORIGIN, 'owner', owner, '/auth/login', '/student',
      password, allowedPorts, async ({ send, evaluate, waitFor }) => {
        const seesHeadline = (title) => evaluate('document.body.innerText.includes(' + JSON.stringify(title) + ')');
        await waitFor(() => seesHeadline(realtimeName), 'Realtime Student initial pinned headline');
        await evaluate('window.__newsUnreloaded = true');
        await check(http('put', '/news/' + realtimeId, token).send({ title: realtimeName + ' updated' }), 200, 'SSE Admin renames published news');
        await waitFor(() => seesHeadline(realtimeName + ' updated'), 'Realtime Student updates without reload');
        assert.equal(await evaluate('window.__newsUnreloaded'), true);
        await send('Page.navigate', { url: process.env.CORS_ORIGIN + '/news' });
        await waitFor(() => seesHeadline(realtimeName + ' updated'), 'Realtime Public list initial title');
        await evaluate('window.__newsUnreloaded = true');
        await check(http('put', '/news/' + realtimeId, token).send({ isPublished: false }), 200, 'SSE Admin unpublishes news');
        await waitFor(async () => !(await seesHeadline(realtimeName + ' updated')), 'Realtime Public removes unpublished title');
        assert.equal(await evaluate('window.__newsUnreloaded'), true);
        await check(http('put', '/news/' + realtimeId, token).send({ isPublished: true }), 200, 'SSE republish for Homepage');
        await send('Page.navigate', { url: process.env.CORS_ORIGIN + '/' });
        await waitFor(() => seesHeadline(realtimeName + ' updated'), 'Realtime homepage shows headline');
        await check(http('put', '/news/' + realtimeId, token).send({ title: realtimeName + ' final' }), 200, 'SSE Admin edits home headline');
        await waitFor(() => seesHeadline(realtimeName + ' final'), 'Realtime homepage updates headline');
        await send('Page.navigate', { url: process.env.CORS_ORIGIN + '/news/' + realtimeId });
        await waitFor(() => seesHeadline(realtimeName + ' final'), 'Realtime article initially public');
        await evaluate('window.__newsUnreloaded = true');
        await check(http('put', '/news/' + realtimeId, token).send({ isPublished: false }), 200, 'SSE unpublish opened article');
        await waitFor(async () => !(await seesHeadline(realtimeName + ' final')), 'Realtime article withdraws on unpublish');
        assert.equal(await evaluate('window.__newsUnreloaded'), true);
        console.log('PASS BROWSER SSE: Student banner, Public list, Homepage and opened article revalidate in place');
      });
  }


  if (process.argv[3]) {
    const origin = process.env.CORS_ORIGIN;
    const browserEmail = importedEmail('browser', 'student.ctuet.edu.vn');
    const browserWorkbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(browserWorkbook, XLSX.utils.json_to_sheet([{
      email: browserEmail, role: 'student', fullName: 'Browser import student',
      studentId: '0012345678', CCCD: '000000007654', 'Browser Field': 'Student project group',
      'Discard Field': 'Do not store this sample',
    }, {
      email: importRows[0].email, role: 'student', fullName: 'Should not overwrite', studentId: '0098765432',
    }]), 'Browser');
    const browserFile = path.join(root, 'users-browser.xlsx');
    XLSX.writeFile(browserWorkbook, browserFile);
    cleanup.push(() => User.deleteOne({ email: browserEmail }));
    cleanup.push(() => StudentWhitelist.deleteOne({ email: browserEmail }));
    const News = require('../src/models/News');
    const newsTitle = 'Acceptance News ' + runId;
    cleanup.push(() => News.deleteMany({ title: { $in: [newsTitle, newsTitle + ' updated'] } }));
    await browserRoleLogin(process.argv[3], root, origin, 'admin', admin, '/admin/login', '/admin', password, allowedPorts,
      async ({ send, evaluate, waitFor }) => {
        const click = (label) => waitFor(() => evaluate(`(() => {
          const button = [...document.querySelectorAll('button')].find(item =>
            !item.disabled && item.textContent.trim() === ${JSON.stringify(label)});
          if (!button) return false;
          button.click(); return true;
        })()`), 'Admin ' + label);
        const fill = (selector, value) => evaluate(`(() => {
          const field = document.querySelector(${JSON.stringify(selector)});
          if (!field) return false;
          field.value = ${JSON.stringify(value)};
          field.dispatchEvent(new Event('input', { bubbles: true }));
          return true;
        })()`);
        const newsRowAction = (title, label) => waitFor(() => evaluate(`(() => {
          const row = [...document.querySelectorAll('tbody tr')].find(item => item.innerText.includes(${JSON.stringify(title)}));
          const button = [...(row?.querySelectorAll('button') || [])].find(item => item.textContent.trim() === ${JSON.stringify(label)});
          if (!button) return false;
          button.click(); return true;
        })()`), 'Admin news ' + label);
        await send('Page.navigate', { url: origin + '/admin/news' });
        await click('Thêm tin tức');
        await fill('input[placeholder="Nhập tiêu đề tin tức"]', newsTitle);
        await fill('textarea[rows="6"]', 'Synthetic public news body');
        await click('Xuất bản');
        const publishedNews = await waitFor(() => News.findOne({ title: newsTitle, isPublished: true }), 'News created and published');
        await check(http('get', '/news/' + publishedNews._id), 200, 'NEWS public reads published item');
        await newsRowAction(newsTitle, 'Xem chi tiết');
        await fill('input[placeholder="Nhập tiêu đề tin tức"]', newsTitle + ' updated');
        await click('Cập nhật');
        await waitFor(() => News.exists({ _id: publishedNews._id, title: newsTitle + ' updated' }), 'News update persisted');
        await send('Page.reload');
        await newsRowAction(newsTitle + ' updated', 'Ghim');
        await waitFor(() => News.exists({ _id: publishedNews._id, isPinned: true }), 'News pin persisted');
        await newsRowAction(newsTitle + ' updated', 'Bỏ ghim');
        await waitFor(() => News.exists({ _id: publishedNews._id, isPinned: false }), 'News unpin persisted');
        await newsRowAction(newsTitle + ' updated', 'Xóa');
        await click('Xác nhận xóa');
        await waitFor(async () => !(await News.exists({ _id: publishedNews._id })), 'News deletion persisted');
        await check(http('get', '/news/' + publishedNews._id), 404, 'NEWS Public no longer sees deleted fixture');
        assert.ok(await AuditLog.exists({ targetId: publishedNews._id, actorId: admin.user._id }));
        console.log('PASS BROWSER NEWS: Admin creates, edits, reloads, pins, unpins and deletes; Public visibility follows');

        const CatalogItem = require('../src/models/CatalogItem');
        const catalogCode = 'UAT' + runId.slice(0, 8).toUpperCase();
        const catalogName = 'Browser Management Category';
        const catalogUrl = '/admin/catalogs/project-categories';
        cleanup.push(() => CatalogItem.deleteOne({ type: 'PROJECT_CATEGORY', code: catalogCode }));
        await send('Page.navigate', { url: origin + '/admin/catalogs' });
        await click('+ Thêm thể loại');
        await fill('input[placeholder="VD: FINTECH"]', catalogCode);
        await fill('input[placeholder="Nhập tên thể loại..."]', catalogName);
        await click('Thêm thể loại');
        const category = await waitFor(() => CatalogItem.findOne({ code: catalogCode }), 'Catalog category created');
        await newsRowAction(catalogName, 'Sửa');
        await fill('input[placeholder="Nhập tên thể loại..."]', catalogName + ' updated');
        await click('Lưu thay đổi');
        await waitFor(() => CatalogItem.exists({ _id: category._id, name: catalogName + ' updated' }), 'Catalog update persisted');
        await send('Page.reload');
        await newsRowAction(catalogName + ' updated', 'Ẩn');
        await waitFor(() => CatalogItem.exists({ _id: category._id, isActive: false }), 'Catalog inactive persisted');
        await check(http('get', catalogUrl, member.tokens.accessToken), 403, 'Catalog role guard');
        await Competition.updateOne({ _id: competitionId }, { $addToSet: { categories: catalogCode } });
        try {
          for (const [method, body] of [['delete', {}], ['put', { code: catalogCode + 'X' }]]) {
            const conflict = await check(http(method, catalogUrl + '/' + category._id, token).send(body), 409, 'Catalog preserves reference');
            assert.equal(conflict.body.code, 'CATALOG_IN_USE');
          }
        } finally {
          await Competition.updateOne({ _id: competitionId }, { $pull: { categories: catalogCode } });
        }
        await check(http('delete', catalogUrl + '/' + category._id, token), 200, 'Catalog deletes unreferenced fixture');
        assert.equal(await CatalogItem.exists({ _id: category._id }), null);
        console.log('PASS BROWSER CATALOG: Admin creates, edits, reloads and deactivates; API protects referenced category');


        const downloadPath = path.join(root, 'users-browser-downloads');
        fs.mkdirSync(downloadPath);
        await send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath });
        await send('Page.navigate', { url: origin + '/admin/users' });
        await click('Nhập từ Excel');
        await click('Tải file mẫu (.xlsx)');
        await waitFor(() => fs.readdirSync(downloadPath).some(name => name.endsWith('.xlsx')), 'Users template downloaded');
        const selector = 'input[type=file][accept=".xlsx,.xls,.csv"]';
        await waitFor(() => evaluate('Boolean(document.querySelector(' + JSON.stringify(selector + ':enabled') + '))'), 'Users file picker enabled');
        const { root: document } = await send('DOM.getDocument');
        const { nodeId } = await send('DOM.querySelector', { nodeId: document.nodeId, selector });
        await send('DOM.setFileInputFiles', { nodeId, files: [browserFile] });
        await click('Kiểm tra dữ liệu');
        await waitFor(() => evaluate(`(() => {
          const selected = [...document.querySelectorAll('input[type=text]')].find(input => input.value === 'Browser Field');
          const discard = [...document.querySelectorAll('label')].find(label =>
            label.textContent.trim() === 'Discard Field' && label.querySelector('input[type=checkbox]'));
          if (!selected || !discard) return false;
          selected.value = 'Browser label';
          selected.dispatchEvent(new Event('input', { bubbles: true }));
          discard.querySelector('input').click();
          return true;
        })()`), 'Users chooses and renames preview columns');
        assert.equal(await User.exists({ email: browserEmail }), null);
        assert.equal(await evaluate(`Boolean(document.querySelector('input[type=radio][value="update"]'))`), false);
        await click('Xác nhận nhập (1 dòng)');
        await click('Xác nhận nhập 1 tài khoản hợp lệ');
        const imported = await waitFor(() => User.findOne({ email: browserEmail }), 'Users browser commit persists');
        assert.equal(imported.extraFields.get('browserField'), 'Student project group');
        assert.equal(imported.extraFieldLabels.get('browserField'), 'Browser label');
        assert.equal(imported.extraFields.has('discardField'), false);
        assert.equal((await User.findById(importedStudent._id)).fullName, 'Imported Student');
        assert.equal(await User.countDocuments({ email: importRows[0].email }), 1);
        const studentRecord = await StudentWhitelist.findOne({ email: browserEmail });
        assert.equal(studentRecord.extraFields.get('browserField'), 'Student project group');
        const importedDirectory = (await check(http('get', '/admin/users?limit=100', token), 200, 'Users directory after import')).body.data.items;
        const importedRow = importedDirectory.find(row => row.email === browserEmail);
        assert.equal(importedRow?.extraFieldLabels?.browserField, 'Browser label');
        await click('Hoàn tất & Đóng');
        await send('Page.reload');
        await waitFor(() => evaluate(`[...document.querySelectorAll('th')].some(item => item.textContent.includes('Browser label'))`), 'Users dynamic column displayed');
        await click('Cột bổ sung');
        await waitFor(() => evaluate(`(() => {
          const label = [...document.querySelectorAll('label')].find(item =>
            item.textContent.trim() === 'Browser label' && item.querySelector('input[type=checkbox]'));
          if (!label) return false;
          label.querySelector('input').click(); return true;
        })()`), 'Users hides imported column');
        const preferenceKey = 'ctut_admin_extra_columns:' + admin.user._id;
        await waitFor(() => evaluate(`JSON.parse(localStorage.getItem(${JSON.stringify(preferenceKey)}) || '{}').browserField === false`),
          'Users preference stored for Admin account');
        await evaluate('window.__releaseBeforeReload = true');
        await send('Page.reload');
        await waitFor(() => evaluate('!window.__releaseBeforeReload && document.querySelector("#app")?.childElementCount > 0'),
          'Users new document after reload');
        await click('Cột bổ sung');
        await waitFor(() => evaluate(`[...document.querySelectorAll('label')].some(item =>
          item.textContent.trim() === 'Browser label' && item.querySelector('input[type=checkbox]')?.checked === false)`), 'Users saved column visibility survives reload');
        await click('Xuất Excel Tài khoản');
        await waitFor(() => fs.readdirSync(downloadPath).filter(name => name.endsWith('.xlsx')).length >= 2, 'Users Excel export downloaded');
        console.log('PASS BROWSER USERS: template, upload, preview, column selection, labels, commit, whitelist, visibility and export');
      });
  }




  if (process.argv[3]) {
    const browser = process.argv[3];
    const origin = process.env.CORS_ORIGIN;
    const publicHtml = await browserSnapshot(browser, root, origin + '/competitions/' + competitionId, 'public-browser');
    assert.ok(/Acceptance round 1/.test(publicHtml), 'Public competition first round rendered');
    assert.ok(/Acceptance round 2/.test(publicHtml), 'Public competition second round rendered');
    const guardedHtml = await browserSnapshot(browser, root, origin + '/admin', 'guard-browser');
    assert.ok(/type="password"/.test(guardedHtml), 'Admin login form rendered for guest');
    console.log('PASS BROWSER SMOKE: public rounds rendered and unauthenticated Admin redirected to login');
    for (const [key, loginRoute, destination] of [
      ['admin', '/admin/login', '/admin'], ['owner', '/auth/login', '/student'],
      ['mentor', '/auth/login', '/advisor'], ['judge', '/auth/login', '/judge/assignments'],
    ]) {
      await browserRoleLogin(browser, root, origin, key, identities[key], loginRoute, destination, password, allowedPorts,
        key === 'owner' ? async ({ evaluate, waitFor }) => {
          await evaluate(`(() => {
            window.__sessionRefreshAcceptance = 'pending';
            import('/src/services/http/httpClient.js').then(async ({ default: client }) => {
              const before = sessionStorage.getItem('refreshToken');
              sessionStorage.setItem('accessToken', 'expired-acceptance-token');
              const responses = await Promise.all(Array.from({ length: 4 }, () => client.get('/auth/me')));
              window.__sessionRefreshAcceptance = responses.every(response => response.status === 200) &&
                Boolean(before && sessionStorage.getItem('refreshToken') !== before) ? 'pass' : 'failed';
            }).catch(() => { window.__sessionRefreshAcceptance = 'failed'; });
            return true;
          })()`);
          await waitFor(async () => {
            const state = await evaluate('window.__sessionRefreshAcceptance');
            if (state === 'failed') throw new Error('Concurrent refresh requests did not recover');
            return state === 'pass';
          }, 'Owner concurrent refresh');
          console.log('PASS BROWSER AUTH: four concurrent requests recover after access token expiry');
        } : undefined);
    }
    const selectionTitles = [];
    for (let index = 0; index < 3; index++) {
      const title = 'Acceptance notification selection ' + index + ' ' + runId;
      selectionTitles.push(title);
      await check(http('post', '/notifications/broadcast', token)
        .send({ recipientRole: 'ALL', title, message: 'Body ' + title }), 201, 'NEWS selection fixture');
      cleanup.push(() => Notification.deleteMany({ title }));
    }
    for (const [key, destination] of [['mentor', '/advisor'], ['judge', '/judge']]) {
      const identity = identities[key];
      await browserRoleLogin(browser, root, origin, key, identity, '/auth/login', key === 'judge' ? '/judge/assignments' : destination,
        password, allowedPorts, async ({ send, evaluate, waitFor }) => {
          await send('Page.navigate', { url: origin + destination + '/notifications' });
          const unreadBefore = await Notification.countDocuments({ recipientId: identity.user._id, isRead: false });
          for (const title of [selectionTitles[1], selectionTitles[0]]) {
            await waitFor(() => evaluate(`(() => {
              const row = [...document.querySelectorAll('button')].find(button =>
                button.querySelector('h4')?.textContent === ${JSON.stringify(title)});
              if (!row) return false;
              row.click();
              return true;
            })()`), key + ' selects notification');
            await waitFor(() => evaluate(`[...document.querySelectorAll('h2')].some(el =>
              el.textContent === ${JSON.stringify(title)}) &&
              document.body.innerText.includes(${JSON.stringify('Body ' + title)})`), key + ' reads selected body');
            await waitFor(() => Notification.exists({ recipientId: identity.user._id, title, isRead: true }), key + ' read persisted');
          }
          assert.equal(await Notification.countDocuments({ recipientId: identity.user._id, isRead: false }), unreadBefore - 2);
        });
    }
    console.log('PASS BROWSER NOTIFICATIONS: Mentor and Judge select second and third messages and persist read state');
    assert.equal((await Sponsor.findById(sponsor._id)).shortName, 'ASU');
    assert.equal(await Sponsor.countDocuments({ name: /^Acceptance Sponsor/ }), 1);
  } else {
    console.log('SKIPPED BROWSER: installed browser path was not supplied');
  }
}

main().catch((error) => {
  console.error('FAIL release acceptance:', error.codeName || error.message);
  process.exitCode = 1;
});
