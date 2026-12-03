const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { createHash, randomBytes } = require('node:crypto');
const { pathToFileURL } = require('node:url');
const { setTimeout: delay } = require('node:timers/promises');

const workspace = path.resolve(__dirname, '../..');
const root = path.join(workspace, '.sess-demo');
const legacy = path.join(workspace, 'backend/node_modules/.cache/sess-demo-v54-final');
const stateFile = path.join(root, 'running.json');
const stopFile = path.join(root, 'stop');
const host = '127.0.0.1';
const mongoPort = 37155;
const backendPort = Number(process.env.SESS_DEMO_BACKEND_PORT || 35154);
const frontendPort = Number(process.env.SESS_DEMO_FRONTEND_PORT || 35155);
const origin = `http://${host}:${frontendPort}`;
const api = `http://${host}:${backendPort}`;
const demoEmail = /^demo-[a-z0-9-]+@(?:student\.)?ctuet\.edu\.vn$/i;
const otpPath = (email) => path.join(root, 'otp-' + createHash('sha256').update(email.toLowerCase()).digest('hex') + '.json');

function credentials() {
  const values = JSON.parse(fs.readFileSync(path.join(root, 'local-credentials.json'), 'utf8'));
  const uri = new URL(values.uri);
  if (uri.protocol !== 'mongodb:' || uri.hostname !== host || uri.port !== String(mongoPort) ||
      uri.pathname !== '/sess_demo' || uri.searchParams.get('authSource') !== 'sess_demo' ||
      !uri.username || !uri.password || typeof values.accountPassword !== 'string') {
    throw Error('Invalid isolated Demo credentials.');
  }
  return values;
}

function readState() {
  if (!fs.existsSync(stateFile)) return null;
  return JSON.parse(fs.readFileSync(stateFile, 'utf8'));
}

function launchMongo(data) {
  const binary = process.env.SESS_DEMO_MONGOD || 'C:\\Program Files\\MongoDB\\Server\\8.2\\bin\\mongod.exe';
  return spawn(binary, ['--auth', '--bind_ip', host, '--port', String(mongoPort),
    '--dbpath', data, '--logpath', path.join(root, 'mongod.log')], { windowsHide: true, stdio: 'ignore' });
}

async function assertPortFree(port) {
  const probe = require('node:net').createServer();
  probe.listen(port, host);
  await once(probe, 'listening');
  await new Promise((resolve) => probe.close(resolve));
}

async function recoverStoppedSession(state) {
  if (!Number.isSafeInteger(state.pid) || state.pid < 1) {
    throw Error('Invalid Demo session record.');
  }
  try {
    process.kill(state.pid, 0);
    return false;
  } catch (error) {
    if (error.code !== 'ESRCH') throw error;
  }
  for (const port of [mongoPort, Number(new URL(state.api).port), Number(new URL(state.origin).port)]) {
    await assertPortFree(port);
  }
  if (readState()?.instance !== state.instance) return false;
  fs.rmSync(stopFile, { force: true });
  fs.rmSync(stateFile, { force: true });
  return true;
}

async function waitFor(test, message) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (await test()) return;
    await delay(250);
  }
  throw Error(message);
}

async function verify(state = readState()) {
  if (!state) throw Error('Demo is stopped. Run the start command first.');
  const status = await fetch(state.api + '/demo-runtime', { signal: AbortSignal.timeout(2000) });
  const body = await status.json();
  if (!status.ok || body.database !== 'sess_demo' || body.instance !== state.instance ||
      !(await fetch(state.origin, { signal: AbortSignal.timeout(2000) })).ok) {
    throw Error('Demo runtime identity could not be verified.');
  }
  console.log(`Demo ${state.origin} | ${body.database} | ${body.sponsors} sponsors | ${body.sponsorships} sponsorships`);
}

async function prepare() {
  fs.mkdirSync(root, { recursive: true });
  const data = path.join(root, 'db');
  if (!fs.existsSync(data)) {
    if (!fs.existsSync(path.join(legacy, 'db', 'WiredTiger'))) throw Error('Missing Demo database source.');
    await assertPortFree(mongoPort);
    const staging = fs.mkdtempSync(path.join(root, 'copy-'));
    fs.cpSync(path.join(legacy, 'db'), staging, { recursive: true });
    fs.copyFileSync(path.join(legacy, 'local-credentials.json'), path.join(root, 'local-credentials.json'));
    fs.renameSync(staging, data);
  }
  credentials();
}

async function initialize() {
  fs.mkdirSync(root, { recursive: true });
  const data = path.join(root, 'db');
  const config = path.join(root, 'local-credentials.json');
  if (readState() || fs.existsSync(data) || fs.existsSync(config) || fs.existsSync(path.join(legacy, 'db', 'WiredTiger'))) {
    throw Error('Existing Demo data found. Use start to preserve it.');
  }
  await assertPortFree(mongoPort);
  const staging = fs.mkdtempSync(path.join(root, 'initializing-'));
  const mongo = launchMongo(staging);
  let failed = false;
  mongo.on('error', () => { failed = true; });
  const closed = once(mongo, 'close').catch(() => {});
  const { MongoClient } = require('mongoose').mongo;
  const base = `mongodb://${host}:${mongoPort}`;
  const options = { directConnection: true, serverSelectionTimeoutMS: 750 };
  const setupPassword = randomBytes(24).toString('hex');
  const writerPassword = randomBytes(24).toString('hex');
  const bootstrap = new MongoClient(base, options);
  const setup = new MongoClient(base, { ...options, authSource: 'admin', auth: { username: 'setup', password: setupPassword } });
  try {
    await waitFor(async () => {
      if (failed || mongo.exitCode !== null) throw Error('Demo MongoDB failed to start.');
      const client = new MongoClient(base, options);
      try { await client.db('admin').command({ ping: 1 }); return true; }
      catch { return false; }
      finally { await client.close(); }
    }, 'Demo MongoDB initialization timed out.');
    await bootstrap.db('admin').command({ createUser: 'setup', pwd: setupPassword, roles: ['userAdminAnyDatabase'] });
    await setup.db('sess_demo').command({ createUser: 'demo_writer', pwd: writerPassword, roles: ['readWrite'] });
  } finally {
    await setup.close();
    await bootstrap.close();
    if (mongo.exitCode === null) mongo.kill();
    await closed;
  }
  fs.writeFileSync(config, JSON.stringify({
    uri: `mongodb://demo_writer:${writerPassword}@${host}:${mongoPort}/sess_demo?authSource=sess_demo`,
    accountPassword: randomBytes(24).toString('hex'),
  }), { flag: 'wx' });
  fs.renameSync(staging, data);
  console.log('Demo initialized. Run start and then seed.');
}

async function run() {
  const values = credentials();
  const instance = randomBytes(16).toString('hex');
  const state = { pid: process.pid, origin, api, instance };
  fs.writeFileSync(stateFile, JSON.stringify(state), { flag: 'wx' });
  const mongo = launchMongo(path.join(root, 'db'));
  let mongoError = false;
  mongo.on('error', () => { mongoError = true; });
  const mongoClosed = once(mongo, 'close').catch(() => {});
  for (const key of Object.keys(process.env)) {
    if (/^(MAIL_|SMTP_|GOOGLE_|STORAGE_|REDIS_|VITE_|RECAPTCHA_|OTP_)/i.test(key)) delete process.env[key];
  }
  Object.assign(process.env, {
    NODE_ENV: 'development', MONGO_URI: values.uri, MONGODB_URI: '',
    REDIS_ENABLED: 'false', REDIS_QUEUE_ENABLED: 'false', STORAGE_PROVIDER: 'dev',
    STORAGE_PUBLIC_DOMAIN: api, UPLOADS_DIR: path.join(root, 'uploads'),
    PRIVATE_UPLOADS_DIR: path.join(root, 'private'), CORS_ORIGIN: origin,
    VITE_API_BASE_URL: api + '/api/v1', JWT_ACCESS_SECRET: randomBytes(32).toString('hex'),
    JWT_REFRESH_SECRET: randomBytes(32).toString('hex'), RECAPTCHA_ENABLED: 'false',
  });
  require('./testDatabaseGuard').blockDotenvConfig();
  const nodemailer = require('nodemailer');
  const createTransport = nodemailer.createTransport;
  nodemailer.createTransport = (options) => {
    if (!options.jsonTransport) throw Error('Demo requires JSON mail transport.');
    const transport = createTransport(options);
    const send = transport.sendMail.bind(transport);
    transport.sendMail = async (message) => {
      const delivered = await send(message);
      const email = message.headers?.['X-Intended-Recipient'];
      const code = message.subject === 'SESS - Mã xác minh tài khoản của bạn' &&
        String(message.text).match(/^\s{8}(\d{6})\s*$/m)?.[1];
      if (code && demoEmail.test(email)) {
        fs.writeFileSync(otpPath(email), JSON.stringify({ code, createdAt: Date.now() }), { mode: 0o600 });
      }
      return delivered;
    };
    return transport;
  };
  const mongoose = require('mongoose');
  let server;
  let vite;
  try {
    await waitFor(async () => {
      if (mongoError || mongo.exitCode !== null) throw Error('Demo MongoDB failed to start.');
      try {
        await mongoose.connect(values.uri, { directConnection: true, serverSelectionTimeoutMS: 750 });
        return true;
      } catch {
        return false;
      }
    }, 'Demo MongoDB startup timed out.');
    if (mongoose.connection.name !== 'sess_demo') throw Error('Wrong Demo database.');
    const adminAccess = await mongoose.connection.client.db('admin').collection('system.users').findOne()
      .then(() => true, (error) => { if (error.code === 13) return false; throw error; });
    if (adminAccess) throw Error('Demo database credential has administrator access.');
    const app = require('../src/app');
    const express = require('express');
    const runtime = express();
    runtime.get('/demo-runtime', async (_request, response) => {
      const db = mongoose.connection.db;
      response.json({ database: db.databaseName, instance,
        sponsors: await db.collection('sponsors').countDocuments(),
        sponsorships: await db.collection('sponsor_competitions').countDocuments() });
    });
    runtime.use(app);
    server = runtime.listen(backendPort, host);
    await once(server, 'listening');
    const frontend = path.join(workspace, 'frontend');
    const { createServer } = await import(pathToFileURL(path.join(frontend, 'node_modules/vite/dist/node/index.js')));
    vite = await createServer({
      root: frontend, envDir: root, cacheDir: path.join(root, 'vite'),
      plugins: [{ name: 'local-demo-label', transformIndexHtml: (html) => html.replace('</body>',
        '<div style="position:fixed;bottom:8px;right:8px;z-index:10000;background:#0b2545;color:white;padding:3px 8px;border-radius:4px;pointer-events:none;font:12px system-ui">DEMO · sess_demo</div></body>') }],
      server: { host, port: frontendPort, strictPort: true },
    });
    await vite.listen();
    while (!fs.existsSync(stopFile) && mongo.exitCode === null) await delay(300);
  } finally {
    if (vite) await vite.close();
    if (server?.listening) {
      require('../src/services/publicNewsEvents').closeStreams();
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
    if (mongo.exitCode === null) mongo.kill();
    await mongoClosed;
    fs.rmSync(stopFile, { force: true });
    fs.rmSync(stateFile, { force: true });
  }
}

async function copySecret(value) {
  const child = spawn('powershell.exe', ['-NoProfile', '-Command', 'Set-Clipboard -Value ([Console]::In.ReadToEnd())'],
    { windowsHide: true, stdio: ['pipe', 'ignore', 'ignore'] });
  child.stdin.end(value);
  const [code] = await once(child, 'exit');
  if (code !== 0) throw Error('Could not copy to the local clipboard.');
  console.log('Copied to the local clipboard.');
}

async function main(command, email) {
  if (command === 'init') return initialize();
  if (command === 'copy-password') return copySecret(credentials().accountPassword);
  if (command === 'copy-otp') {
    if (!demoEmail.test(email)) throw Error('Provide a Demo email address.');
    const file = otpPath(email);
    if (!fs.existsSync(file)) throw Error('Request a new code from the Demo UI first.');
    const entry = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (Date.now() - entry.createdAt > 300000) throw Error('Request a fresh Demo code.');
    await copySecret(entry.code);
    fs.rmSync(file, { force: true });
    return;
  }
  if (command === 'run') return run();
  if (command === 'verify') return verify();
  if (command === 'stop') {
    const state = readState();
    if (!state || await recoverStoppedSession(state)) return console.log('Demo is stopped.');
    fs.writeFileSync(stopFile, '');
    await waitFor(() => !readState(), 'Demo shutdown timed out.');
    return console.log('Demo stopped.');
  }
  if (command === 'seed') {
    const state = readState();
    await verify(state);
    const values = credentials();
    const child = spawn(process.execPath, [path.join(workspace, 'backend/src/scripts/seedDemoData.js')], {
      stdio: 'inherit', windowsHide: true, env: { ...process.env, NODE_ENV: 'development',
        SESS_DEMO_MONGO_URI: values.uri, SESS_DEMO_ACCOUNT_PASSWORD: values.accountPassword },
    });
    const [code] = await once(child, 'exit');
    if (code !== 0) throw Error('Demo seed failed.');
    return;
  }
  if (command !== 'start') throw Error('Use init, start, stop, verify, seed, copy-password or copy-otp.');
  const existing = readState();
  if (existing && !(await recoverStoppedSession(existing))) return verify(existing);
  await prepare();
  const log = fs.openSync(path.join(root, 'runtime.log'), 'a');
  try {
    const child = spawn(process.execPath, [__filename, 'run'], {
      detached: true, windowsHide: true, stdio: ['ignore', log, log],
    });
    child.unref();
  } finally {
    fs.closeSync(log);
  }
  await waitFor(async () => {
    try { await verify(); return true; } catch { return false; }
  }, 'Demo startup failed. Inspect .sess-demo/runtime.log and check available ports.');
}

main(process.argv[2], process.argv[3]).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
