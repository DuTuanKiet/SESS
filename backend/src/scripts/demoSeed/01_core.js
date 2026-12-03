const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const CatalogItem = require('../../models/CatalogItem');
const User = require('../../models/User');
const StudentWhitelist = require('../../models/StudentWhitelist');
const JudgeWhitelist = require('../../models/JudgeWhitelist');
const Mentor = require('../../models/Mentor');
const SiteContent = require('../../models/SiteContent');
const EvaluationRubric = require('../../models/EvaluationRubric');
const { USER_ROLES, USER_STATUS, AUTH_PROVIDERS, MENTOR_STATUS, RUBRIC_STATUS } = require('../../utils/constants');


const now = Date.now();
const dayMs = 24 * 60 * 60 * 1000;

async function seedCore(password) {
  const passwordHash = await bcrypt.hash(password, 10);
  const faculties = [
    { code: 'CNTT', name: 'Công nghệ Thông tin' },
    { code: 'CNTP', name: 'Công nghệ Thực phẩm & Công nghệ Sinh học' },
    { code: 'CK', name: 'Kỹ thuật Cơ khí' },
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
    { code: 'NANG_LUONG_TAI_TAO', name: 'Năng lượng tái tạo' },
  ];
  const evidenceTypes = [
    { code: 'BAO_CAO', name: 'Báo cáo văn bản (Mẫu 01)' },
    { code: 'POSTER', name: 'Poster khoa học (Mẫu 02)' },
    { code: 'THUYET_TRINH', name: 'Slide thuyết trình (Mẫu 03)' },
  ];

  const upsertCatalog = async (items, type) => {
    const res = { created: 0, updated: 0 };
    for (const [i, item] of items.entries()) {
      const doc = await CatalogItem.findOneAndUpdate(
        { type, code: item.code },
        { $setOnInsert: { ...item, type, displayOrder: i + 1, isActive: true } },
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
    { email: 'demo-admin@ctuet.edu.vn' },
    {
      $setOnInsert: {
        role: USER_ROLES.ADMIN,
        systemRole: USER_ROLES.ADMIN,
        status: USER_STATUS.ACTIVE,
        authProvider: AUTH_PROVIDERS.LOCAL,
        password: passwordHash,
        passwordHash,
        isEmailVerified: true,
        fullName: 'Quản trị viên SESS CTUT',
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  await User.updateOne({ _id: admin._id, password: null }, { $set: { password: passwordHash } });

  const mentorUsers = [];
  const mentorProfiles = [];
  const mentorData = [
    { email: 'nvminh@ctuet.edu.vn', fullName: 'TS. Nguyễn Văn Minh', faculty: 'Công nghệ Thông tin', position: 'Trưởng khoa', expertise: ['AI', 'Học máy'], fields: ['AI & Chuyển đổi số', 'Nông nghiệp thông minh'] },
    { email: 'ttthuong@ctuet.edu.vn', fullName: 'ThS. Trần Thị Thanh Hương', faculty: 'Công nghệ Thông tin', position: 'Giảng viên', expertise: ['IoT', 'Nhúng'], fields: ['Tự động hóa', 'Nông nghiệp thông minh'] },
    { email: 'lqcuong@ctuet.edu.vn', fullName: 'TS. Lê Quốc Cường', faculty: 'Công nghệ Thực phẩm & Công nghệ Sinh học', position: 'Giảng viên', expertise: ['Công nghệ sinh học', 'Công nghệ thực phẩm'], fields: ['Thủy sản & Môi trường', 'Nông nghiệp thông minh'] },
    { email: 'pdtai@ctuet.edu.vn', fullName: 'ThS. Phạm Đức Tài', faculty: 'Kỹ thuật Cơ khí', position: 'Trưởng bộ môn', expertise: ['Robotics', 'CAD'], fields: ['Tự động hóa', 'Thương mại & Du lịch ĐBSCL'] },
    { email: 'vtkngan@ctuet.edu.vn', fullName: 'ThS. Võ Thị Kim Ngân', faculty: 'Kỹ thuật Điện - Điện tử - Viễn thông', position: 'Giảng viên', expertise: ['Viễn thông', 'Mạng máy tính'], fields: ['AI & Chuyển đổi số', 'Tự động hóa'] },
  ];

  for (const [i, template] of mentorData.entries()) {
    const m = { ...template, email: `demo-mentor-${i + 1}@ctuet.edu.vn`, fullName: `Cố vấn Demo ${i + 1}` };
    const user = await User.findOneAndUpdate(
      { email: m.email },
      {
        $setOnInsert: {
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
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    mentorUsers.push(user);

    const profile = await Mentor.findOneAndUpdate(
      { userId: user._id },
      {
        $setOnInsert: {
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
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    mentorProfiles.push(profile);
  }

  const judgeUsers = [];
  const judgeData = [
    { email: 'bgk1@ctuet.edu.vn', fullName: 'TS. Nguyễn Thị Giang', faculty: 'Khoa Công nghệ Thông tin', staffCode: 'BGK001', orgType: 'school' },
    { email: 'bgk2@ctuet.edu.vn', fullName: 'TS. Lê Văn Hùng', faculty: 'Khoa Kỹ thuật Cơ khí', staffCode: 'BGK002', orgType: 'school' },
    { email: 'bgk3@ctuet.edu.vn', fullName: 'ThS. Phạm Thị Hương', faculty: 'Khoa Công nghệ Thực phẩm & Công nghệ Sinh học', staffCode: 'BGK003', orgType: 'school' },
    { email: 'bgk4_dn@cantho.gov.vn', fullName: 'Nguyễn Văn Khang', faculty: 'Sở KH&ĐT Cần Thơ', staffCode: 'BGK004', orgType: 'enterprise' },
    { email: 'bgk5_dn@techhub.vn', fullName: 'Trần Thị Lan', faculty: 'TechHub Mekong', staffCode: 'BGK005', orgType: 'enterprise' },
  ];

  for (const [i, template] of judgeData.entries()) {
    const j = { ...template, email: `demo-judge-${i + 1}@ctuet.edu.vn`, fullName: `Giám khảo Demo ${i + 1}`, faculty: `Đơn vị Demo ${i + 1}` };
    const user = await User.findOneAndUpdate(
      { email: j.email },
      {
        $setOnInsert: {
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
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    judgeUsers.push(user);

    await JudgeWhitelist.findOneAndUpdate(
      { email: j.email },
      { $setOnInsert: { fullName: j.fullName, staffCode: j.staffCode, email: j.email, phone: '', faculty: j.faculty, isImported: true, importedAt: new Date(now - 30 * dayMs), importedBy: admin._id } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  const studentUsers = [];
  const studentData = [
    { email: 'dtkietktpm2311025@student.ctuet.edu.vn', fullName: 'Dư Tuấn Kiệt', studentId: '2311025', className: 'KTPM2311', major: 'KTPM', faculty: 'Công nghệ Thông tin', advisor: 0 },
    { email: 'nmkhangcntt2211048@student.ctuet.edu.vn', fullName: 'Nguyễn Minh Khang', studentId: '2211048', className: 'CNTT2211', major: 'CNTT', faculty: 'Công nghệ Thông tin', advisor: 1 },
    { email: 'ttvyhttt2311082@student.ctuet.edu.vn', fullName: 'Trần Thảo Vy', studentId: '2311082', className: 'HTTT2311', major: 'HTTT', faculty: 'Công nghệ Thông tin', advisor: 2 },
    { email: 'vhnamkhmt2211091@student.ctuet.edu.vn', fullName: 'Võ Hoàng Nam', studentId: '2211091', className: 'KHMT2211', major: 'KHMT', faculty: 'Công nghệ Thông tin', advisor: 3 },
    { email: 'lhphuccntp2212015@student.ctuet.edu.vn', fullName: 'Lê Hoàng Phúc', studentId: '2212015', className: 'CNTP2212', major: 'CNTP', faculty: 'Công nghệ Thực phẩm & Công nghệ Sinh học', advisor: 4 },
    { email: 'pnhancnsh2312041@student.ctuet.edu.vn', fullName: 'Phạm Ngọc Hân', studentId: '2312041', className: 'CNSH2312', major: 'CNSH', faculty: 'Công nghệ Thực phẩm & Công nghệ Sinh học', advisor: 0 },
    { email: 'vqbaocdt2213019@student.ctuet.edu.vn', fullName: 'Võ Quốc Bảo', studentId: '2213019', className: 'CDT2213', major: 'CDT', faculty: 'Kỹ thuật Cơ khí', advisor: 1 },
    { email: 'ntdatckctm2313054@student.ctuet.edu.vn', fullName: 'Nguyễn Thành Đạt', studentId: '2313054', className: 'CKCTM2313', major: 'CKCTM', faculty: 'Kỹ thuật Cơ khí', advisor: 2 },
    { email: 'hmlinhqlcn2314033@student.ctuet.edu.vn', fullName: 'Huỳnh Mỹ Linh', studentId: '2314033', className: 'QLCN2314', major: 'QLCN', faculty: 'Quản lý Công nghiệp', advisor: 3 },
    { email: 'dghuylgst2214062@student.ctuet.edu.vn', fullName: 'Đặng Gia Huy', studentId: '2214062', className: 'LGST2214', major: 'LGST', faculty: 'Quản lý Công nghiệp', advisor: 4 },
    { email: 'bntanktxd2215014@student.ctuet.edu.vn', fullName: 'Bùi Nhật Tân', studentId: '2215014', className: 'KTXD2215', major: 'KTXD', faculty: 'Kỹ thuật Xây dựng', advisor: 0 },
    { email: 'nttrucktddt2316027@student.ctuet.edu.vn', fullName: 'Ngô Thanh Trúc', studentId: '2316027', className: 'KTĐĐT2316', major: 'KTĐĐT', faculty: 'Kỹ thuật Điện - Điện tử - Viễn thông', advisor: 1 },
  ];

  studentData.forEach((student, index) => Object.assign(student, {
    email: `demo-student-${index + 1}@student.ctuet.edu.vn`,
    fullName: `Sinh viên Demo ${index + 1}`,
    studentId: String(9900001 + index),
  }));
  for (const s of studentData) {
    const user = await User.findOneAndUpdate(
      { email: s.email },
      {
        $setOnInsert: {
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
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    studentUsers.push(user);
  }

  const whitelistData = [
    ...studentData.map((s, i) => ({
      email: s.email,
      studentId: s.studentId,
      fullName: s.fullName,
      className: s.className,
      faculty: s.faculty,
      advisorEmail: mentorData[s.advisor].email,
      isImported: true,
      activatedAt: new Date(now - 10 * dayMs),
    })),
    {
      email: 'dtanhktpm2311099@student.ctuet.edu.vn',
      studentId: '2311099',
      fullName: 'Đỗ Thị Lan Anh',
      className: 'KTPM2311',
      faculty: 'Công nghệ Thông tin',
      advisorEmail: mentorData[0].email,
      isImported: true,
    },
    {
      email: 'hbminhcntp2212088@student.ctuet.edu.vn',
      studentId: '2212088',
      fullName: 'Hồ Bình Minh',
      className: 'CNTP2212',
      faculty: 'Công nghệ Thực phẩm & Công nghệ Sinh học',
      advisorEmail: mentorData[4].email,
      isImported: true,
    },
    {
      email: 'ttnhungqlcn2314077@student.ctuet.edu.vn',
      studentId: '2314077',
      fullName: 'Trương Thị Hồng Nhung',
      className: 'QLCN2314',
      faculty: 'Quản lý Công nghiệp',
      advisorEmail: mentorData[2].email,
      isImported: true,
    },
  ];

  for (const [index, template] of whitelistData.entries()) {
    const w = index < studentData.length ? template : {
      ...template, email: `demo-whitelist-${index + 1}@student.ctuet.edu.vn`,
      fullName: `Sinh viên Demo ${index + 1}`, studentId: String(9900001 + index),
    };
    await StudentWhitelist.findOneAndUpdate(
      { email: w.email },
      { $setOnInsert: { ...w, activatedAt: w.activatedAt ?? null } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  const siteKeys = [
    { key: 'home', title: 'Trang chủ SESS CTUT', sections: { hero: 'Cuộc thi Khởi nghiệp Sinh viên Cấp Trường' } },
    { key: 'footer', title: 'Footer', sections: { notice: '© 2026 Trường ĐH Kỹ thuật - Công nghệ Cần Thơ' } },
    { key: 'rules', title: 'Qui định cuộc thi', sections: { text: 'Tham gia mở cho toàn thể sinh viên CTUT.' } },
    { key: 'about', title: 'Giới thiệu', sections: { text: 'SESS - sân chơi khởi nghiệp sinh viên Cần Thơ.' } },
    { key: 'support', title: 'Hỗ trợ', sections: { contact: 'support@ctuet.edu.vn' } },
    { key: 'criteria_notes', title: 'Ghi chú tiêu chí', sections: { note: 'Đánh giá theo 3 biểu mẫu: Bài viết, Poster, Thuyết trình.' } },
    { key: 'contact_info', title: 'Thông tin liên hệ', sections: { office: 'Phòng Đào tạo & Liên doanh doanh nghiệp, CTUT' } },
  ];
  for (const sc of siteKeys) {
    await SiteContent.findOneAndUpdate(
      { key: sc.key },
      { $setOnInsert: { ...sc, updatedBy: admin._id } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  const rubrics = [
    { code: 'RUB-ARTICLE-2026', formType: 'ARTICLE', name: 'Biểu mẫu chấm Bài viết (Mẫu 01)', description: 'Tiêu chí chung vòng sơ loại bài viết', criteria: [
      { code: 'C1', name: 'Nguyên tính & ý tưởng sáng tạo', weight: 25, minScore: 0, maxScore: 10 },
      { code: 'C2', name: 'Kỹ thuật & công nghệ áp dụng', weight: 25, minScore: 0, maxScore: 10 },
      { code: 'C3', name: 'Đóng góp thực tế & xã hội', weight: 20, minScore: 0, maxScore: 10 },
      { code: 'C4', name: 'Chất lượng báo cáo & tài liệu', weight: 20, minScore: 0, maxScore: 10 },
    ] },
    { code: 'RUB-POSTER-2026', formType: 'POSTER', name: 'Biểu mẫu chấm Poster (Mẫu 02)', description: 'Tiêu chí chung vòng bán kết poster', criteria: [
      { code: 'C1', name: 'Nội dung & ý tưởng', weight: 25, minScore: 0, maxScore: 10 },
      { code: 'C2', name: 'Thiết kế poster & trực quan hóa', weight: 30, minScore: 0, maxScore: 10 },
      { code: 'C3', name: 'Kinh nghiệm thực nghiệm', weight: 25, minScore: 0, maxScore: 10 },
      { code: 'C4', name: 'Kết quả & khả năng mở rộng', weight: 20, minScore: 0, maxScore: 10 },
    ] },
    { code: 'RUB-PITCHING-2026', formType: 'PITCHING', name: 'Biểu mẫu chấm Thuyết trình (Mẫu 03)', description: 'Tiêu chí chung vòng chung kết thuyết trình', criteria: [
      { code: 'C1', name: 'Ý tưởng & bản mô tả ngắn gọn', weight: 20, minScore: 0, maxScore: 10 },
      { code: 'C2', name: 'Đối tượng & thị trường', weight: 20, minScore: 0, maxScore: 10 },
      { code: 'C3', name: 'Demo / mô hình công nghệ', weight: 25, minScore: 0, maxScore: 10 },
      { code: 'C4', name: 'Đội nhóm & kinh nghiệm', weight: 15, minScore: 0, maxScore: 10 },
      { code: 'C5', name: 'Kế hoạch triển khai', weight: 20, minScore: 0, maxScore: 10 },
    ] },
  ];
  for (const rb of rubrics) {
    await EvaluationRubric.findOneAndUpdate(
      { code: rb.code },
      { $setOnInsert: { ...rb, version: 1, status: RUBRIC_STATUS.ACTIVE, maxTotalScore: 100, createdBy: admin._id } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  const ctx = {
    admin,
    mentorUsers,
    mentorProfiles,
    judgeUsers,
    studentUsers,
    whitelistData,
    passwordHash,
    now,
    dayMs,
  };

  console.log('[01_core] Completed core entities');
  return ctx;
}

module.exports = { seedCore };
