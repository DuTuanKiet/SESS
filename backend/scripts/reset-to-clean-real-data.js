/**
 * reset-to-clean-real-data.js
 *
 * Mục đích: Xóa sạch dữ liệu demo/test/seed trong sess_db để chuyển sang
 * vận hành dữ liệu thật 100%, NHƯNG bảo toàn:
 *   - Tài khoản Admin thật (role: 'admin') đang dùng để đăng nhập.
 *   - CatalogItem chuẩn của CTUT (Khoa, Lĩnh vực dự án, Loại minh chứng) nếu
 *     dữ liệu đã đúng tiếng Việt UTF-8.
 *
 * An toàn:
 *   - KHÔNG xóa collection users ngoài filter role != 'admin'.
 *   - KHÔNG xóa catalogitems có name hợp lệ UTF-8 (chỉ xóa bản ghi lỗi encoding).
 *   - In báo cáo trước/sau khi chạy.
 *
 * Cách dùng: node scripts/reset-to-clean-real-data.js
 */
require('dotenv').config();
const mongoose = require('mongoose');

const uri = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/sess_db';

// Các collection giao dịch/demo/seed -> xóa sạch toàn bộ.
const TRANSACTION_COLLECTIONS = [
  'projects',
  'evaluations',
  'evaluation_submissions',
  'evaluationrounds',
  'voting_campaigns',
  'votes',
  'project_votes',
  'news',
  'competitions',
  'projectmilestones',
  'projectfeedbacks',
  'feedbacks',
  'appeals',
  'project_reward_claims',
  'rewardclaims',
  'notifications',
  'mentorassignments',
  'assignmentcancellationrequests',
  'assignment_cancellation_requests',
  'project_cancellation_requests',
  'projectcancellationrequests',
  'memberchangerequests',
  'project_member_change_requests',
  'honorhistories',
  'honorhistoary',
  'scoreoverrides',
  'score_overrides',
  'emergencyjudgereassignments',
  'emergency_judge_reassignments',
  'auditlogs',
  'audit_logs',
  'emaillogs',
  'email_logs',
  'milestonecomments',
  'milestone_comments',
  'otps',
  'userprofiles',
  'user_profiles',
  'cloud_file_uploads',
  'humanmentevaluations',
  'humanmentevaluation',
  'humanevaluations',
  'projectmembers',
  'project_members',
  'projectrevisions',
  'project_revisions',
];

// Catalog chuẩn của CTUT (giữ lại nếu name hợp lệ).
const CATALOG_KEEP_CODES = {
  PROJECT_CATEGORY: ['IT_AI', 'AGRI', 'ECOM', 'EDU', 'ENV_TOUR'],
  EVIDENCE_TYPE: ['PITCH_DECK', 'VIDEO_PITCH', 'POSTER', 'FINANCIAL'],
  FACULTY: ['CNTT', 'CK', 'DDT', 'QTKD'],
};

// Pattern nhận diện text lỗi encoding (ký tự thay thế U+FFFD hoặc '?' giữa chữ).
const REPLACEMENT_CHAR = /\uFFFD/;

// Dấu tiếng Việt hợp lệ (nếu name mất hết dấu -> nghi lỗi encoding).
const VIETNAMESE_DIACRITICS = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;

function isVietnameseTextBroken(name) {
  const n = String(name || '');
  if (!n) return true;
  // Ký tự thay thế -> hỏng nặng.
  if (REPLACEMENT_CHAR.test(n)) return true;
  // "Tiu ch mc dnh" (mất hết dấu) -> không có ký tự có dấu nào và độ dài đủ lớn.
  if (n.length > 8 && !VIETNAMESE_DIACRITICS.test(n)) return true;
  return false;
}

async function countAll(db) {
  const cols = await db.listCollections().toArray();
  const result = {};
  for (const c of cols) {
    result[c.name] = await db.collection(c.name).countDocuments();
  }
  return result;
}

async function main() {
  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  console.log('DB:', db.databaseName);
  console.log('=== TRUOC KHI DON ===');
  const before = await countAll(db);
  console.log(JSON.stringify(before, null, 2));

  // 1. Xóa sạch các collection giao dịch/demo.
  for (const name of TRANSACTION_COLLECTIONS) {
    const exists = (await db.listCollections({ name }).toArray()).length > 0;
    if (!exists) continue;
    const r = await db.collection(name).deleteMany({});
    console.log(`[DELETE] ${name}: ${r.deletedCount}`);
  }

  // 2. users: chỉ giữ lại tài khoản role 'admin'.
  const usersCol = db.collection('users');
  const adminUsers = await usersCol.find({ role: 'admin' }).toArray();
  const adminIds = adminUsers.map((u) => String(u._id));
  if (adminIds.length === 0) {
    console.warn('[WARN] Không tìm thấy tài khoản admin nào! GIỮ NGUYÊN toàn bộ users để tránh mất quyền.');
  } else {
    const r = await usersCol.deleteMany({ role: { $ne: 'admin' } });
    console.log(`[DELETE] users (giữ admin ${adminIds.length}): ${r.deletedCount}`);
  }

  // 3. studentwhitelists: chỉ giữ email của admin + whitelist của admin (nếu có).
  const swCol = db.collection('student_whitelists');
  if ((await db.listCollections({ name: 'student_whitelists' }).toArray()).length) {
    const adminEmails = adminUsers.map((u) => String(u.email || '').toLowerCase());
    const r = await swCol.deleteMany({ email: { $nin: adminEmails } });
    console.log(`[DELETE] student_whitelists: ${r.deletedCount}`);
  }

  // 4. judgewhitelists: giữ email của admin.
  const jwCol = db.collection('judge_whitelists');
  if ((await db.listCollections({ name: 'judge_whitelists' }).toArray()).length) {
    const adminEmails = adminUsers.map((u) => String(u.email || '').toLowerCase());
    const r = await jwCol.deleteMany({ email: { $nin: adminEmails } });
    console.log(`[DELETE] judge_whitelists: ${r.deletedCount}`);
  }

  // 5. mentors: giữ mentor có userId thuộc admin (thực tế admin hiếm khi là mentor).
  const mCol = db.collection('mentors');
  if ((await db.listCollections({ name: 'mentors' }).toArray()).length) {
    const r = await mCol.deleteMany({ userId: { $nin: adminIds } });
    console.log(`[DELETE] mentors: ${r.deletedCount}`);
  }

  // 6. catalogitems: xóa bản ghi lỗi encoding HOẶC không thuộc danh sách chuẩn.
  const cCol = db.collection('catalogitems');
  if ((await db.listCollections({ name: 'catalogitems' }).toArray()).length) {
    const all = await cCol.find({}).toArray();
    let removed = 0;
    for (const item of all) {
      const name = String(item.name || '');
      const keepCode = (CATALOG_KEEP_CODES[item.type] || []).includes(item.code);
      const broken = REPLACEMENT_CHAR.test(name) || /\?/.test(name.replace(/\?(\s|$)/g, ''));
      if (!keepCode || broken) {
        await cCol.deleteOne({ _id: item._id });
        removed += 1;
      }
    }
    console.log(`[DELETE] catalogitems: ${removed}`);
  }

  // 7. evaluationrubrics: xóa bản ghi lỗi encoding HOẶC có code __qa_e2e__.
  const eCol = db.collection('evaluationrubrics');
  if ((await db.listCollections({ name: 'evaluationrubrics' }).toArray()).length) {
    const all = await eCol.find({}).toArray();
    let removed = 0;
    for (const r of all) {
      const name = String(r.name || '');
      const code = String(r.code || '');
      const broken = isVietnameseTextBroken(name) || /__qa_e2e__|test|demo/i.test(code);
      if (broken) {
        await eCol.deleteOne({ _id: r._id });
        removed += 1;
      }
    }
    console.log(`[DELETE] evaluationrubrics: ${removed}`);
  }

  // Báo cáo sau.
  console.log('=== SAU KHI DON ===');
  const after = await countAll(db);
  console.log(JSON.stringify(after, null, 2));

  // In ra admin còn lại.
  const remainingAdmins = await usersCol.find({ role: 'admin' }).project({ email: 1, fullName: 1, status: 1 }).toArray();
  console.log('=== ADMIN GIU LAI ===');
  console.log(JSON.stringify(remainingAdmins, null, 2));

  const remainingCatalogs = await cCol.countDocuments();
  console.log('=== CATALOG CON LAI:', remainingCatalogs, 'ban ghi ===');
  await cCol.find({}).project({ type: 1, code: 1, name: 1 }).forEach((c) => console.log('  ', JSON.stringify(c)));

  await mongoose.disconnect();
  console.log('[Reset] Done');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});