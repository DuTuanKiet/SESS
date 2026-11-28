const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const CatalogItem = require('../../models/CatalogItem');
const User = require('../../models/User');
const StudentWhitelist = require('../../models/StudentWhitelist');
const JudgeWhitelist = require('../../models/JudgeWhitelist');
const Mentor = require('../../models/Mentor');
const Project = require('../../models/Project');
const SiteContent = require('../../models/SiteContent');
const EvaluationRubric = require('../../models/EvaluationRubric');
const {
  USER_ROLES,
  USER_STATUS,
  AUTH_PROVIDERS,
  MENTOR_STATUS,
} = require('../../utils/constants');

const DEMO_PASSWORD = 'Demo@2026';
const passwordHash = bcrypt.hashSync(DEMO_PASSWORD, 10);

const now = new Date();
const dayMs = 24 * 60 * 60 * 1000;

async function seedCore() {
  await Project.deleteMany({ code: { $regex: /^TEST-SPEC-/i } });

  const faculties = [
    { code: 'CNTP', name: 'Công nghệ Thông tin' },
    { code: 'CK', name: 'Kỹ thuật Cơ khí' },
    { code: 'CNTPSH', name: 'Công nghệ Thực phẩm & Công nghệ Sinh học' },
    { code: 'KXD', name: 'Kỹ thuật Xây dựng' },
    { code: 'QLCN', name: 'Quản lý Công nghiệp' },
    { code: 'KDDVT', name: 'Kỹ thuật Điện - Điện tử - Viễn thông' },
  ];
  const domains = [
    { code: 'NONG_NGHIEP_TM', name: 'Nông nghiệp thông minh' },
    { code: 'THUY_SAN_MT', name: 'Thủy sản & Môi trường' },
    { code: 'AI_CDS', name: 'AI & Chuyển đổi số' },
    { code: 'TM_DL_DSCL', name: 'Thương mại & Du lịch ĐBSCL' },
    { code: 'TU_DONG_HOA', name: 'Tự động hóa' },
  ];
  const evidenceTypes = [
    { code: 'BAO_CAO', name: 'Báo cáo văn bản (Mẫu 01)' },
    { code: 'POSTER', name: 'Poster khoa học (Mẫu 02)' },
    { code: 'THUYET_TRINH', name: 'Slide thuyết trình (Mẫu 03)' },
    { code: 'VIDEO_DEMO', name: 'Video demo sản phẩm' },
  ];

  const upsertCatalog = async (items, type) => {
    const res = { created: 0, updated: 0 };
    for (const [i, item] of items.entries()) {
      const doc = await CatalogItem.findOneAndUpdate(
        { type, code: item.code },
        { ...item, type, displayOrder: i + 1, isActive: true },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
      doc.isNew ? res.created++ : res.updated++;
    }
    return res;
  };

  await upsertCatalog(faculties, 'FACULTY');
  await upsertCatalog(domains, 'PROJECT_CATEGORY');
  await upsertCatalog(evidenceTypes, 'EVIDENCE_TYPE');

  const admin = await User.findOneAndUpdate(
    { email: 'admin@ctuet.edu.vn' },
    {
      role: USER_ROLES.ADMIN,
      systemRole: USER_ROLES.ADMIN,
      status: USER_STATUS.ACTIVE,
      authProvider: AUTH_PROVIDERS.LOCAL,
      isEmailVerified: true,
      fullName: 'Quản trị viên SESS CTUT',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  const mentorUsers = [];
  const mentorProfiles = [];
  const mentorData = [
    { email: 'gvcn@ctuet.edu.vn', fullName: 'TS. Nguyễn Văn An', faculty: 'Công nghệ Thông tin', position: 'Trưởng khoa', expertise: ['AI', 'ML'], fields: ['AI & Chuyển đổi số', 'Nông nghiệp thông minh'] },
    { email: 'gvck@ctuet.edu.vn', fullName: 'TS. Trần Thị Bình', faculty: 'Kỹ thuật Cơ khí', position: 'Giảng viên', expertise: ['Robotics', 'IoT'], fields: ['Tự động hóa', 'Nông nghiệp thông minh'] },
    { email: 'gvcn_tp@ctuet.edu.vn', fullName: 'ThS. Lê Văn Cường', faculty: 'Công nghệ Thực phẩm & Sinh học', position: 'Giảng viên', expertise: ['BioTech', 'FoodTech'], fields: ['Thủy sản & Môi trường', 'Nông nghiệp thông minh'] },
    { email: 'gvxd@ctuet.edu.vn', fullName: 'TS. Phạm Thị Dung', faculty: 'Kỹ thuật Xây dựng', position: 'Trưởng bộ môn', expertise: ['Smart City', 'BIM'], fields: ['Thương mại & Du lịch ĐBSCL', 'Tự động hóa'] },
    { email: 'gvdd@ctuet.edu.vn', fullName: 'ThS. Hoàng Văn Em', faculty: 'Kỹ thuật Điện - Điện tử - VT', position: 'Giảng viên', expertise: ['Embedded', 'Viễn thông'], fields: ['AI & Chuyển đổi số', 'Tự động hóa'] },
  ];

  for (const [i, m] of mentorData.entries()) {
    const user = await User.findOneAndUpdate(
      { email: m.email },
      {
        email: m.email,
        password: passwordHash,
        role: USER_ROLES.MENTOR,
        systemRole: USER_ROLES.MENTOR,
        status: USER_STATUS.ACTIVE,
        authProvider: AUTH_PROVIDERS.LOCAL,
        isEmailVerified: true,
        fullName: m.fullName,
        faculty: m.faculty,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    mentorUsers.push(user);

    const profile = await Mentor.findOneAndUpdate(
      { userId: user._id },
      {
        userId: user._id,
        email: user.email,
        fullName: user.fullName,
        expertise: m.expertise,
        fields: m.fields,
        maxProjects: 2,
        status: MENTOR_STATUS.ACTIVE,
        staffCode: `GV${String(i + 1).padStart(3, '0')}`,
        faculty: m.faculty,
        position: m.position,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    mentorProfiles.push(profile);
  }

  const judgeUsers = [];
  const judgeData = [
    { email: 'bgk1@ctuet.edu.vn', fullName: 'TS. Nguyễn Thị Giang', faculty: 'Công nghệ Thông tin', staffCode: 'BGK001', orgType: 'school' },
    { email: 'bgk2@ctuet.edu.vn', fullName: 'TS. Lê Văn Hùng', faculty: 'Kỹ thuật Cơ khí', staffCode: 'BGK002', orgType: 'school' },
    { email: 'bgk3@ctuet.edu.vn', fullName: 'ThS. Phạm Thị Hương', faculty: 'Công nghệ Thực phẩm & Sinh học', staffCode: 'BGK003', orgType: 'school' },
    { email: 'bgk4_dn@cantho.gov.vn', fullName: 'Anh Nguyễn Văn Khang', faculty: 'Sở KH&ĐT Cần Thơ', staffCode: 'BGK004', orgType: 'enterprise' },
    { email: 'bgk5_dn@techhub.vn', fullName: 'Chị Trần Thị Lan', faculty: 'TechHub Mekong', staffCode: 'BGK005', orgType: 'enterprise' },
  ];

  for (const [i, j] of judgeData.entries()) {
    const user = await User.findOneAndUpdate(
      { email: j.email },
      {
        email: j.email,
        password: passwordHash,
        role: USER_ROLES.JUDGE,
        systemRole: USER_ROLES.JUDGE,
        status: USER_STATUS.ACTIVE,
        authProvider: AUTH_PROVIDERS.LOCAL,
        isEmailVerified: true,
        fullName: j.fullName,
        faculty: j.faculty,
        isJudgeApproved: true,
        ndaAccepted: true,
        ndaAcceptedAt: new Date(now - 30 * dayMs),
        ndaVersion: '2025.1',
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    judgeUsers.push(user);

    await JudgeWhitelist.findOneAndUpdate(
      { email: j.email },
      {
        fullName: j.fullName,
        staffCode: j.staffCode,
        email: j.email,
        phone: '',
        faculty: j.faculty,
        isImported: true,
        importedAt: new Date(now - 30 * dayMs),
        importedBy: admin._id,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  const studentUsers = [];
  const studentData = [
    { email: 'sv1@student.ctuet.edu.vn', fullName: 'Nguyễn Văn Alpha', studentId: 'KTPM2311001', className: 'KTPM2311', faculty: 'Công nghệ Thông tin' },
    { email: 'sv2@student.ctuet.edu.vn', fullName: 'Trần Thị Beta', studentId: 'KTPM2311002', className: 'KTPM2311', faculty: 'Công nghệ Thông tin' },
    { email: 'sv3@student.ctuet.edu.vn', fullName: 'Lê Văn Gamma', studentId: 'HTTT2311001', className: 'HTTT2311', faculty: 'Công nghệ Thông tin' },
    { email: 'sv4@student.ctuet.edu.vn', fullName: 'Phạm Thị Delta', studentId: 'CK2311001', className: 'CK2311', faculty: 'Kỹ thuật Cơ khí' },
    { email: 'sv5@student.ctuet.edu.vn', fullName: 'Hoàng Văn Epsilon', studentId: 'CK2311002', className: 'CK2311', faculty: 'Kỹ thuật Cơ khí' },
    { email: 'sv6@student.ctuet.edu.vn', fullName: 'Vũ Thị Zeta', studentId: 'CNTP2311001', className: 'CNTP2311', faculty: 'Công nghệ Thực phẩm & Sinh học' },
    { email: 'sv7@student.ctuet.edu.vn', fullName: 'Đặng Văn Eta', studentId: 'CNTP2311002', className: 'CNTP2311', faculty: 'Công nghệ Thực phẩm & Sinh học' },
    { email: 'sv8@student.ctuet.edu.vn', fullName: 'Bùi Thị Theta', studentId: 'KXD2311001', className: 'KXD2311', faculty: 'Kỹ thuật Xây dựng' },
    { email: 'sv9@student.ctuet.edu.vn', fullName: 'Ngô Văn Iota', studentId: 'QLCN2311001', className: 'QLCN2311', faculty: 'Quản lý Công nghiệp' },
    { email: 'sv10@student.ctuet.edu.vn', fullName: 'Dương Thị Kappa', studentId: 'KDDVT2311001', className: 'KDDVT2311', faculty: 'Kỹ thuật Điện - Điện tử - VT' },
    { email: 'sv11@student.ctuet.edu.vn', fullName: 'Lý Văn Lambda', studentId: 'KTPM2311003', className: 'KTPM2311', faculty: 'Công nghệ Thông tin' },
    { email: 'sv12@student.ctuet.edu.vn', fullName: 'Mai Thị Mu', studentId: 'HTTT2311002', className: 'HTTT2311', faculty: 'Công nghệ Thông tin' },
  ];

  for (const s of studentData) {
    const user = await User.findOneAndUpdate(
      { email: s.email },
      {
        email: s.email,
        password: passwordHash,
        role: USER_ROLES.STUDENT,
        systemRole: USER_ROLES.STUDENT,
        status: USER_STATUS.ACTIVE,
        authProvider: AUTH_PROVIDERS.LOCAL,
        isEmailVerified: true,
        fullName: s.fullName,
        studentId: s.studentId,
        className: s.className,
        faculty: s.faculty,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    studentUsers.push(user);
  }

  const whitelistData = [
    ...studentData.slice(0, 8).map((s, i) => ({
      ...s,
      advisorEmail: i < 4 ? 'gvcn@ctuet.edu.vn' : i < 6 ? 'gvck@ctuet.edu.vn' : 'gvcn_tp@ctuet.edu.vn',
      isImported: true,
    })),
    {
      email: 'sv13@student.ctuet.edu.vn',
      studentId: 'KTPM2311004',
      fullName: 'Trần Văn Chưa Cấp',
      className: 'KTPM2311',
      faculty: 'Công nghệ Thông tin',
      advisorEmail: 'gvcn@ctuet.edu.vn',
      isImported: true,
    },
    {
      email: 'sv14@student.ctuet.edu.vn',
      studentId: 'CK2311003',
      fullName: 'Lê Thị Chưa Cấp 2',
      className: 'CK2311',
      faculty: 'Kỹ thuật Cơ khí',
      advisorEmail: 'gvck@ctuet.edu.vn',
      isImported: true,
    },
    {
      email: 'sv15@student.ctuet.edu.vn',
      studentId: 'CNTP2311003',
      fullName: 'Phạm Văn Chưa Cấp 3',
      className: 'CNTP2311',
      faculty: 'Công nghệ Thực phẩm & Sinh học',
      advisorEmail: 'gvcn_tp@ctuet.edu.vn',
      isImported: true,
    },
  ];

  for (const w of whitelistData) {
    await StudentWhitelist.findOneAndUpdate(
      { email: w.email },
      { ...w, activatedAt: w.studentId.startsWith('KTPM') ? new Date(now - 10 * dayMs) : null },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  const ctx = {
    admin,
    mentorUsers,
    mentorProfiles,
    judgeUsers,
    studentUsers,
    passwordHash,
    DEMO_PASSWORD,
    now,
    dayMs,
  };

  console.log('[01_core] Completed core entities');
  return ctx;
}

module.exports = { seedCore };