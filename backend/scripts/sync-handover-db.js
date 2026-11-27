/**
 * Script đồng bộ dữ liệu handover cho collection `site_contents` (model SiteContent)
 * trong cơ sở dữ liệu `sess_db`.
 *
 * Usage:
 *   node scripts/sync-handover-db.js export   -> xuất site_contents ra scripts/site_content_export.json
 *   node scripts/sync-handover-db.js import   -> ghi đè site_contents từ file export (upsert)
 *
 * Không được gọi tự động khi khởi động server (xem server.js).
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');
const env = require('../src/config/env');

require('../src/models/SiteContent');
const SiteContent = mongoose.model('SiteContent');

const EXPORT_FILE = path.resolve(__dirname, 'site_content_export.json');

async function connect() {
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10000, retryWrites: false });
}

async function cmdExport() {
  await connect();
  const docs = await SiteContent.find({}).lean();
  await mongoose.disconnect();
  fs.writeFileSync(EXPORT_FILE, JSON.stringify({ exportedAt: new Date().toISOString(), count: docs.length, data: docs }, null, 2), 'utf8');
  console.log(`[db:export] Đã xuất ${docs.length} bản ghi SiteContent ra ${EXPORT_FILE}`);
  process.exit(0);
}

async function cmdImport() {
  await connect();
  if (!fs.existsSync(EXPORT_FILE)) {
    console.error(`[db:import] Không tìm thấy file ${EXPORT_FILE}`);
    await mongoose.disconnect();
    process.exit(1);
  }
  const payload = JSON.parse(fs.readFileSync(EXPORT_FILE, 'utf8'));
  const data = Array.isArray(payload) ? payload : payload.data || [];
  let ok = 0;
  for (const doc of data) {
    await SiteContent.findOneAndUpdate({ key: doc.key }, { $set: { title: doc.title, subtitle: doc.subtitle, sections: doc.sections, updatedBy: doc.updatedBy } }, { upsert: true, new: true });
    ok++;
  }
  await mongoose.disconnect();
  console.log(`[db:import] Đã nhập ${ok}/${data.length} bản ghi SiteContent.`);
  process.exit(0);
}

const cmd = process.argv[2];
if (cmd === 'export') cmdExport();
else if (cmd === 'import') cmdImport();
else {
  console.error('Cú pháp: node scripts/sync-handover-db.js export | import');
  process.exit(1);
}
