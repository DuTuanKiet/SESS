require('dotenv').config({ path: require('node:path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const env = require('../src/config/env');

const User = require('../src/models/User');
const UserProfile = require('../src/models/UserProfile');

const PROTECTED_EMAILS = [
  'admin@ctuet.edu.vn', // Tài khoản Admin chủ dự án (ADMIN_EMAIL trong .env) - TUYỆT ĐỐI giữ nguyên
  'admin.sess@ctuet.edu.vn',
  'sv.nguyenvanan@student.ctuet.edu.vn',
  'sv.tranthibich@student.ctuet.edu.vn',
  'sv.leminhhoang@student.ctuet.edu.vn',
  'mentor.phamquocbao@ctuet.edu.vn',
  'mentor.nguyenthilan@ctuet.edu.vn',
  'judge.huynhminhtri@ctuet.edu.vn',
  'judge.vothithao@ctuet.edu.vn',
];

// 8 tài khoản chuẩn CTUT cùng Khoa / Đơn vị thực tế (đồng bộ với init-official-ctut-workspace.js)
const CTUT_FACULTIES = {
  'admin.sess@ctuet.edu.vn': 'Bộ Xử lý Điều hành',
  'sv.nguyenvanan@student.ctuet.edu.vn': 'Khoa Công nghệ Thông tin',
  'sv.tranthibich@student.ctuet.edu.vn': 'Khoa Kỹ thuật - Công nghệ',
  'sv.leminhhoang@student.ctuet.edu.vn': 'Khoa Quản lý Công nghiệp',
  'mentor.phamquocbao@ctuet.edu.vn': 'Khoa Công nghệ Thông tin',
  'mentor.nguyenthilan@ctuet.edu.vn': 'Khoa Kỹ thuật - Công nghệ',
  'judge.huynhminhtri@ctuet.edu.vn': 'Hội đồng Giám khảo CTUT',
  'judge.vothithao@ctuet.edu.vn': 'Hội đồng Giám khảo CTUT',
};

const JUNK_EMAIL_REGEX = /(^|[._-])(link|existing|google)@/i;
const JUNK_NAME_REGEX = /google user|existing/i;
const JUNK_STUDENT_IDS = ['8888888', '9999996', '9999997', '9999999'];

async function main() {
  await mongoose.connect(env.mongoUri);
  console.log(`[DB] ${mongoose.connection.db.databaseName} tại ${env.mongoUri}`);

  // ============ 1. XÉT DUYỆT CÁC BẢN GHI USER CẦN XÓA ============
  const allUsers = await User.find({}).lean();
  const toDelete = allUsers.filter(
    (u) =>
      !PROTECTED_EMAILS.includes(u.email) &&
      (JUNK_EMAIL_REGEX.test(u.email || '') ||
        JUNK_NAME_REGEX.test(u.fullName || '') ||
        JUNK_STUDENT_IDS.includes(String(u.studentId || '')))
  );
  const junkEmails = toDelete.map((u) => u.email);

  console.log(`[SCAN] Tổng users: ${allUsers.length}; cần xóa rác: ${junkEmails.length}`);
  for (const u of toDelete) {
    console.log(`  [XÓA-USER] ${u.email} | ${u.fullName || ''} | MSSV ${u.studentId || '-'} | ${u.authProvider} | role ${u.role}`);
  }

  // ============ 2. XÓA USER + USERPROFILE LIÊN QUAN ============
  if (junkEmails.length > 0) {
    const delUser = await User.deleteMany({ email: { $in: junkEmails } });
    const delProfile = await UserProfile.deleteMany({ email: { $in: junkEmails } });
    console.log(`[DELETE] User: ${delUser.deletedCount}, UserProfile: ${delProfile.deletedCount}`);
  } else {
    console.log('[DELETE] Không có bản ghi rác nào cần xóa.');
  }

  // ============ 3. XÓA WHITELIST LIÊN QUAN TẢI KHOẢNG RÁC (nếu có) ============
  const studentWhitelistCol = mongoose.connection.collection('student_whitelists');
  const judgeWhitelistCol = mongoose.connection.collection('judge_whitelists');
  const delSW = await studentWhitelistCol.deleteMany({
    email: { $in: junkEmails },
    $or: [
      { email: JUNK_EMAIL_REGEX },
      { studentId: { $in: JUNK_STUDENT_IDS } },
    ],
  });
  const delJW = await judgeWhitelistCol.deleteMany({
    email: { $in: junkEmails },
    $or: [{ email: JUNK_EMAIL_REGEX }],
  });
  console.log(`[DELETE] StudentWhitelist: ${delSW.deletedCount}, JudgeWhitelist: ${delJW.deletedCount}`);

  // ============ 4. ĐIỀN ĐỦ KHOA / ĐƠN VỊ THỰC TẾ CHO 8 TÀI KHOẢN CTUT CHUẨN ============
  for (const [email, faculty] of Object.entries(CTUT_FACULTIES)) {
    const user = await User.findOneAndUpdate(
      { email },
      { $set: { faculty } },
      { new: true }
    );
    if (user) {
      await UserProfile.findOneAndUpdate(
        { email },
        { $set: { faculty } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      console.log(`[FACULTY] ${email} -> ${faculty}`);
    } else {
      console.log(`[FACULTY] KHÔNG TÌM THẤY ${email}`);
    }
  }

  // ============ 5. BÁO CÁO TÀI KHOẢN CÒN LẠI ============
  const remaining = await User.find(
    {},
    { email: 1, fullName: 1, role: 1, faculty: 1, studentId: 1, authProvider: 1, googleId: 1 }
  ).lean();
  console.log(`\n========== TÀI KHOẢN CÒN LẠI TRONG DB (${remaining.length}) ==========`);
  for (const u of remaining.sort((a, b) => a.email.localeCompare(b.email))) {
    console.log(
      `  ${u.email.padEnd(46)} | ${(u.fullName || '').padEnd(30)} | ${u.role.padEnd(10)} | ${u.authProvider} | MSSV ${u.studentId || '-'} | Khoa: ${u.faculty || 'Chưa cập nhật'} | googleId ${u.googleId || '-'}`
    );
  }
  console.log('===============================================================');

  await mongoose.disconnect();
}

main().catch((error) => {
  console.error('[LỖI]', error.message);
  process.exit(1);
});
