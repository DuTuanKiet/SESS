/* eslint-disable no-console */
/**
 * populate-ctut-live-data.js
 * Nạp bộ dữ liệu vận hành thực tế đầy đủ 100% trạng thái & luồng nghiệp vụ CTUT
 * trực tiếp vào MongoDB thật (sess_db). Idempotent: dọn dữ liệu cũ rồi nạp lại.
 *
 * Mật khẩu hash chuẩn qua User pre('save') (bcrypt), KHÔNG double-hash.
 */
require('dotenv').config({ path: require('node:path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const env = require('../src/config/env');

const User = require('../src/models/User');
const UserProfile = require('../src/models/UserProfile');
const Mentor = require('../src/models/Mentor');
const StudentWhitelist = require('../src/models/StudentWhitelist');
const JudgeWhitelist = require('../src/models/JudgeWhitelist');
const CatalogItem = require('../src/models/CatalogItem');
const EvaluationRubric = require('../src/models/EvaluationRubric');
const Competition = require('../src/models/Competition');
const Project = require('../src/models/Project');
const ProjectMember = require('../src/models/ProjectMember');
const MentorAssignment = require('../src/models/MentorAssignment');
const ProjectMilestone = require('../src/models/ProjectMilestone');
const MilestoneComment = require('../src/models/MilestoneComment');
const ProjectFeedback = require('../src/models/ProjectFeedback');
const EvaluationRound = require('../src/models/EvaluationRound');
const HumanEvaluation = require('../src/models/HumanEvaluation');
const EvaluationSubmission = require('../src/models/EvaluationSubmission');
const VotingCampaign = require('../src/models/VotingCampaign');
const ProjectVote = require('../src/models/ProjectVote');
const News = require('../src/models/News');
const Appeal = require('../src/models/Appeal');
const ContactMessage = require('../src/models/ContactMessage');
const RewardClaim = require('../src/models/RewardClaim');
const Notification = require('../src/models/Notification');
const SiteContent = require('../src/models/SiteContent');
const AuditLog = require('../src/models/AuditLog');
const ProjectMemberChangeRequest = require('../src/models/ProjectMemberChangeRequest');
const AssignmentCancellationRequest = require('../src/models/AssignmentCancellationRequest');
const JudgingCouncil = require('../src/models/JudgingCouncil');
const { DEFAULT_SITE_CONTENT } = require('../src/constants/defaultSiteContent');

const {
  USER_ROLES, USER_STATUS, AUTH_PROVIDERS, PROJECT_STATUS, PROJECT_LEVEL,
  MILESTONE_STATUS, ASSIGNMENT_STATUS, RUBRIC_STATUS, PROJECT_MEMBER_ROLES,
  PROJECT_MEMBER_STATUS, MEMBER_CHANGE_REQUEST_TYPE, MEMBER_CHANGE_REQUEST_STATUS,
  AUDIT_ACTIONS, AUDIT_ENTITIES, AUDIT_SEVERITY,
} = require('../src/utils/constants');

const NOW = new Date();
const d = (iso) => new Date(iso);
const daysAgo = (n) => new Date(Date.now() - n * 86400000);

const STUDENT_PW = 'Dtk@2005';
const ADMIN_PW = 'Ctut@2026';
const MENTOR_PW = 'Ctut@2026';
const JUDGE_PW = 'Ctut@2026';

async function cleanAll() {
  console.log('[CLEAN] Xoa du lieu cu (chi trong sess_db)...');
  await Promise.all([
    User.deleteMany({}), UserProfile.deleteMany({}), Mentor.deleteMany({}),
    StudentWhitelist.deleteMany({}), JudgeWhitelist.deleteMany({}),
    CatalogItem.deleteMany({}), EvaluationRubric.deleteMany({}),
    Competition.deleteMany({}), Project.deleteMany({}), ProjectMember.deleteMany({}),
    MentorAssignment.deleteMany({}), ProjectMilestone.deleteMany({}),
    MilestoneComment.deleteMany({}), ProjectFeedback.deleteMany({}),
    EvaluationRound.deleteMany({}), HumanEvaluation.deleteMany({}),
    EvaluationSubmission.deleteMany({}), VotingCampaign.deleteMany({}),
    ProjectVote.deleteMany({}), News.deleteMany({}), Appeal.deleteMany({}),
    ContactMessage.deleteMany({}), RewardClaim.deleteMany({}), Notification.deleteMany({}),
    SiteContent.deleteMany({}), AuditLog.deleteMany({}),
    ProjectMemberChangeRequest.deleteMany({}), AssignmentCancellationRequest.deleteMany({}),
    JudgingCouncil.deleteMany({}),
  ]);
  console.log('[CLEAN] Hoan tat.');
}

async function main() {
  await mongoose.connect(env.mongoUri);
  console.log(`[DB] Da ket noi ${mongoose.connection.db.databaseName} tai ${env.mongoUri}`);
  await cleanAll();

  // ============ 1. TAI KHOAN ============
  const ensureUser = async (data) => {
    const user = new User({
      email: data.email.toLowerCase(),
      authProvider: AUTH_PROVIDERS.LOCAL,
      password: data.password,
      role: data.role,
      systemRole: data.role,
      status: USER_STATUS.ACTIVE,
      isEmailVerified: true,
      fullName: data.fullName,
      studentId: data.studentId || undefined,
      className: data.className || '',
      faculty: data.faculty || '',
      advisorEmail: data.advisorEmail || '',
      profile: { fullName: data.fullName, bio: data.bio || '', field: data.faculty || '' },
      isJudgeApproved: data.isJudgeApproved || false,
      ndaAccepted: data.ndaAccepted || false,
      ndaAcceptedAt: data.ndaAccepted ? NOW : null,
      ndaVersion: data.ndaVersion || '',
      lastLoginAt: data.lastLoginAt || null,
    });
    await user.save();
    console.log(`[USER] Tao ${data.role}: ${data.email}`);
    return user;
  };

  // Tai khoan sinh vien chinh cua nguoi dung (UU TIEN CAO NHAT)
  const kiet = await ensureUser({
    email: 'dtkietktpm2311025@student.ctuet.edu.vn', password: STUDENT_PW,
    role: USER_ROLES.STUDENT, fullName: 'Du Tuấn Kiệt', studentId: '2311025',
    className: 'KTPM2311', faculty: 'Khoa Công nghệ Thông tin',
    advisorEmail: 'cvht.cntt@ctuet.edu.vn', bio: 'Sinh viên lớp KTPM2311, Trưởng nhóm dự án truy xuất nguồn gốc nông sản ĐBSCL.',
    lastLoginAt: daysAgo(1),
  });

  const admin = await ensureUser({
    email: 'admin.sess@ctuet.edu.vn', password: ADMIN_PW,
    role: USER_ROLES.ADMIN, fullName: 'Quản trị viên SESS CTUT',
    faculty: 'Bộ Xử lý Điều hành', bio: 'Quản trị viên hệ thống SESS CTUT.',
    lastLoginAt: daysAgo(0.2),
  });

  // 8 sinh vien CTUT khac (trai deu cac khoa)
  const svSeed = [
    { email: 'sv.nguyenvanan@student.ctuet.edu.vn', fullName: 'Nguyễn Văn An', studentId: '2200101', className: 'CNTT K22A', faculty: 'Khoa Công nghệ Thông tin' },
    { email: 'sv.tranthibich@student.ctuet.edu.vn', fullName: 'Trần Thị Bích Ngọc', studentId: '2200205', className: 'KTCT K22B', faculty: 'Khoa Kỹ thuật - Công nghệ' },
    { email: 'sv.leminhhoang@student.ctuet.edu.vn', fullName: 'Lê Minh Hoàng', studentId: '2200318', className: 'QLCT K22C', faculty: 'Khoa Quản lý Công nghiệp' },
    { email: 'sv.phamthuha@student.ctuet.edu.vn', fullName: 'Phạm Thu Hà', studentId: '2200422', className: 'QTKD K22D', faculty: 'Khoa Quản trị Kinh Doanh' },
    { email: 'sv.dangquanghuy@student.ctuet.edu.vn', fullName: 'Đặng Quang Huy', studentId: '2200533', className: 'CK K22E', faculty: 'Khoa Cơ Khí' },
    { email: 'sv.buichinhthuan@student.ctuet.edu.vn', fullName: 'Bùi Chính Thuận', studentId: '2200644', className: 'DDT K22F', faculty: 'Khoa Điện - Điện tử' },
    { email: 'sv.hoangmyduyen@student.ctuet.edu.vn', fullName: 'Hoàng Mỹ Duyên', studentId: '2311099', className: 'KTPM2311', faculty: 'Khoa Công nghệ Thông tin' },
    { email: 'sv.ngotienphat@student.ctuet.edu.vn', fullName: 'Ngô Tiến Phát', studentId: '2311188', className: 'KTPM2311', faculty: 'Khoa Công nghệ Thông tin' },
  ];
  const svs = [];
  for (const s of svSeed) {
    svs.push(await ensureUser({ ...s, password: 'Ctut@2026', role: USER_ROLES.STUDENT, advisorEmail: 'cvht.ctut@ctuet.edu.vn', lastLoginAt: daysAgo(Math.random() * 5) }));
  }
  const [an, ngoc, hoang, ha, huy, thuan, duyen, phat] = svs;

  // 2 sinh vien du dieu kien CHUA kich hoat tai khoan (khong tao User, chi co whitelist)
  const pendingStudents = [
    { email: 'sv.vohoangnam@student.ctuet.edu.vn', studentId: '2311300', fullName: 'Võ Hoàng Nam', className: 'KTPM2311', faculty: 'Khoa Công nghệ Thông tin' },
    { email: 'sv.tranminhchau@student.ctuet.edu.vn', studentId: '2311301', fullName: 'Trần Minh Châu', className: 'KTPM2311', faculty: 'Khoa Công nghệ Thông tin' },
  ];

  // 5 giang vien co van (MENTOR)
  const mentorSeed = [
    { email: 'mentor.phamquocbao@ctuet.edu.vn', fullName: 'TS. Phạm Quốc Bảo', faculty: 'Khoa Công nghệ Thông tin', expertise: ['IoT', 'Hệ nhúng', 'Nông nghiệp thông minh'], fields: ['CNTT', 'Nông nghiệp'], staffCode: 'GV-PQB-01', position: 'Trưởng khoa Công nghệ Thông tin' },
    { email: 'mentor.nguyenthilan@ctuet.edu.vn', fullName: 'ThS. Nguyễn Thị Lan', faculty: 'Khoa Kỹ thuật - Công nghệ', expertise: ['Blockchain', 'An toàn thông tin'], fields: ['KTCT', 'Thương mại điện tử'], staffCode: 'GV-NTL-02', position: 'Phó khoa Kỹ thuật Công nghệ' },
    { email: 'mentor.tranvanminh@ctuet.edu.vn', fullName: 'TS. Trần Văn Minh', faculty: 'Khoa Quản trị Kinh Doanh', expertise: ['Khởi nghiệp', 'Chiến lược kinh doanh'], fields: ['QTKD', 'Fintech'], staffCode: 'GV-TVM-03', position: 'Giảng viên Bộ môn Quản trị' },
    { email: 'mentor.ledangthuy@ctuet.edu.vn', fullName: 'ThS. Lê Đăng Thủy', faculty: 'Khoa Cơ Khí', expertise: ['Cơ khí chính xác', 'Tự động hóa'], fields: ['CK', 'Cơ điện tử'], staffCode: 'GV-LDT-04', position: 'Giảng viên Bộ môn Cơ khí' },
    { email: 'mentor.nguyentuananh@ctuet.edu.vn', fullName: 'TS. Nguyễn Tuấn Anh', faculty: 'Khoa Điện - Điện tử', expertise: ['Năng lượng tái tạo', 'Điện tử'], fields: ['DDT', 'Năng lượng'], staffCode: 'GV-NTA-05', position: 'Giảng viên Bộ môn Điện tử' },
  ];
  const mentors = [];
  for (const m of mentorSeed) {
    const u = await ensureUser({ ...m, password: MENTOR_PW, role: USER_ROLES.MENTOR });
    mentors.push(u);
  }
  const [mqbao, nthilan, tvminh, ldthuy, nta] = mentors;
  for (const m of mentors) {
    const seed = mentorSeed.find((s) => s.email === m.email);
    await Mentor.create({ userId: m._id, email: m.email, fullName: m.fullName, expertise: seed.expertise, fields: seed.fields, maxProjects: 2, status: 'ACTIVE', staffCode: seed.staffCode, faculty: seed.faculty, position: seed.position });
  }

  // 5 ban giam khao (JUDGE): 4 da ky NDA, 1 chua ky; 3 giang vien CTUT + 2 dai dien doanh nghiep Can Tho
  const judgeSeed = [
    { email: 'judge.huynhminhtri@ctuet.edu.vn', fullName: 'PGS.TS. Huỳnh Minh Trí', faculty: 'Khoa Công nghệ Thông tin', staffCode: 'GV-HMT-01', ndaAccepted: true, isJudgeApproved: true },
    { email: 'judge.vothithao@ctuet.edu.vn', fullName: 'ThS. Võ Thị Thanh Thảo', faculty: 'Khoa Kỹ thuật - Công nghệ', staffCode: 'GV-VTT-02', ndaAccepted: true, isJudgeApproved: true },
    { email: 'judge.phanvankhoa@ctuet.edu.vn', fullName: 'TS. Phan Văn Khoa', faculty: 'Khoa Quản trị Kinh Doanh', staffCode: 'GV-PVK-03', ndaAccepted: true, isJudgeApproved: true },
    { email: 'judge.dn.tranquoctrung@fptcantho.com.vn', fullName: 'Ông Trần Quốc Trung', faculty: 'Doanh nghiệp - FPT Software Cần Thơ', staffCode: 'DN-FPT-01', ndaAccepted: true, isJudgeApproved: true },
    { email: 'judge.dn.levanphong@lscanttho.vn', fullName: 'Ông Lê Văn Phong', faculty: 'Doanh nghiệp - Lộc Sắc Cần Thơ', staffCode: 'DN-LSC-01', ndaAccepted: false, isJudgeApproved: true },
  ];
  const judges = [];
  for (const j of judgeSeed) {
    judges.push(await ensureUser({ ...j, password: JUDGE_PW, role: USER_ROLES.JUDGE, ndaVersion: j.ndaAccepted ? 'NDA-CTUT-v1.0' : '', lastLoginAt: daysAgo(Math.random() * 4) }));
  }
  const [jtri, jthao, jkhoa, jtrung, jphong] = judges;

  // UserProfile cho tat ca
  const allUsers = [kiet, admin, ...svs, ...mentors, ...judges];
  for (const u of allUsers) {
    await UserProfile.create({ userId: u._id, email: u.email, fullName: u.fullName, studentId: u.studentId || '', className: u.className || '', faculty: u.faculty || '', advisorEmail: u.advisorEmail || '', bio: u.profile?.bio || '', phone: '' });
  }

  // Whitelist sinh vien (admin, 8 SV, 2 SV chua kich hoat) - kich hoat da dang nhap
  const wlStudents = [
    { email: kiet.email, studentId: kiet.studentId, fullName: kiet.fullName, className: kiet.className, faculty: kiet.faculty, advisorEmail: kiet.advisorEmail, activatedAt: daysAgo(1) },
    ...svSeed.map((s, i) => ({ ...s, advisorEmail: 'cvht.ctut@ctuet.edu.vn', activatedAt: daysAgo(i % 5) })),
    ...pendingStudents.map((s) => ({ ...s, advisorEmail: 'cvht.ctut@ctuet.edu.vn', activatedAt: null })),
  ];
  for (const s of wlStudents) {
    await StudentWhitelist.create({ ...s, email: s.email.toLowerCase(), isImported: true });
  }
  // Whitelist BGK
  for (const j of judgeSeed) {
    await JudgeWhitelist.create({ fullName: j.fullName, staffCode: j.staffCode, email: j.email.toLowerCase(), faculty: j.faculty, isImported: true });
  }
  console.log('[WHITELIST] Sinh vien:', wlStudents.length, '| BGK:', judgeSeed.length);

  // ============ 2. DANH MUC + RUBRIC ============
  const catalogs = [
    { type: 'PROJECT_CATEGORY', code: 'IT_AI', name: 'Công nghệ thông tin & Trí tuệ nhân tạo', description: 'Dự án thuộc lĩnh vực công nghệ thông tin và trí tuệ nhân tạo.', displayOrder: 1 },
    { type: 'PROJECT_CATEGORY', code: 'AGRI', name: 'Nông nghiệp công nghệ cao', description: 'Dự án ứng dụng công nghệ cao vào sản xuất nông nghiệp.', displayOrder: 2 },
    { type: 'PROJECT_CATEGORY', code: 'ECOM', name: 'Thương mại điện tử', description: 'Dự án sàn thương mại điện tử, bán hàng và dịch vụ trực tuyến.', displayOrder: 3 },
    { type: 'PROJECT_CATEGORY', code: 'EDU', name: 'Giáo dục', description: 'Dự án công nghệ giáo dục và học tập trực tuyến.', displayOrder: 4 },
    { type: 'PROJECT_CATEGORY', code: 'ENV_TOUR', name: 'Môi trường & Du lịch', description: 'Dự án bảo vệ môi trường và du lịch bền vững.', displayOrder: 5 },
    { type: 'PROJECT_CATEGORY', code: 'FIN', name: 'Tài chính - Ngân hàng', description: 'Dự án ứng dụng công nghệ tài chính, ngân hàng số.', displayOrder: 6 },
    { type: 'FACULTY', code: 'CNTT', name: 'Khoa Công nghệ Thông tin', description: 'Khoa Công nghệ Thông tin.', displayOrder: 1 },
    { type: 'FACULTY', code: 'CK', name: 'Khoa Cơ Khí', description: 'Khoa Cơ Khí.', displayOrder: 2 },
    { type: 'FACULTY', code: 'DDT', name: 'Khoa Điện - Điện tử', description: 'Khoa Điện - Điện tử.', displayOrder: 3 },
    { type: 'FACULTY', code: 'QTKD', name: 'Khoa Quản trị Kinh Doanh', description: 'Khoa Quản trị Kinh Doanh.', displayOrder: 4 },
    { type: 'FACULTY', code: 'QLCT', name: 'Khoa Quản lý Công nghiệp', description: 'Khoa Quản lý Công nghiệp.', displayOrder: 5 },
    { type: 'FACULTY', code: 'KTCT', name: 'Khoa Kỹ thuật - Công nghệ', description: 'Khoa Kỹ thuật - Công nghệ.', displayOrder: 6 },
    { type: 'EVIDENCE_TYPE', code: 'PITCH_DECK', name: 'Pitch Deck PDF', description: 'Bản thuyết minh dự án dạng PDF.', allowedExtensions: ['pdf'], maxSizeMb: 10, displayOrder: 1 },
    { type: 'EVIDENCE_TYPE', code: 'VIDEO_PITCH', name: 'Video Pitching', description: 'Video giới thiệu và pitch dự án.', allowedExtensions: ['mp4', 'mov'], maxSizeMb: 100, displayOrder: 2 },
    { type: 'EVIDENCE_TYPE', code: 'POSTER', name: 'Poster dự thi', description: 'Bảng poster giới thiệu dự án.', allowedExtensions: ['png', 'jpg', 'pdf'], maxSizeMb: 20, displayOrder: 3 },
    { type: 'EVIDENCE_TYPE', code: 'FINANCIAL', name: 'Kế hoạch tài chính', description: 'Tài liệu dự toán và kế hoạch tài chính.', allowedExtensions: ['xlsx', 'pdf'], maxSizeMb: 20, displayOrder: 4 },
  ];
  for (const c of catalogs) {
    await CatalogItem.create({ ...c, createdBy: admin._id, updatedBy: admin._id });
  }
  console.log('[CATALOG] Tao', catalogs.length, 'danh muc');

  // 3 bo tieu chi chinh thuc CTUT (100 diem/bo)
  const officialRubrics = [
    {
      code: 'MAU_01_BAI_VIET', formType: 'ARTICLE', name: 'Mẫu 01 — Phiếu đánh giá Bài viết',
      description: 'Phiếu đánh giá chính thức của CTUT dành cho phần thi Bài viết (tổng 100 điểm).',
      criteria: [
        { code: '1.1', groupNo: 1, groupTitle: 'Nhóm 1 (TT 1)', name: 'Sự cần thiết của sản phẩm, dịch vụ đối với nhu cầu thị trường', weight: 10, minScore: 0, maxScore: 10, order: 1 },
        { code: '1.2', groupNo: 1, groupTitle: 'Nhóm 1 (TT 1)', name: 'Giá trị của sản phẩm, dịch vụ đem lại cho khách hàng, cộng đồng và xã hội', weight: 5, minScore: 0, maxScore: 5, order: 2 },
        { code: '1.3', groupNo: 1, groupTitle: 'Nhóm 1 (TT 1)', name: 'Xác định và đánh giá đúng đối tượng, phân khúc khách hàng mục tiêu của sản phẩm, dịch vụ', weight: 10, minScore: 0, maxScore: 10, order: 3 },
        { code: '2.1', groupNo: 2, groupTitle: 'Nhóm 2 (TT 2)', name: 'Tính độc đáo, sáng tạo của sản phẩm, dịch vụ so với các sản phẩm đã có trên thị trường', weight: 10, minScore: 0, maxScore: 10, order: 4 },
        { code: '2.2', groupNo: 2, groupTitle: 'Nhóm 2 (TT 2)', name: 'Lợi thế cạnh tranh của sản phẩm, dịch vụ', weight: 5, minScore: 0, maxScore: 5, order: 5 },
        { code: '3.1', groupNo: 3, groupTitle: 'Nhóm 3 (TT 3)', name: 'Tính khả thi trong sản xuất, kinh doanh', weight: 5, minScore: 0, maxScore: 5, order: 6 },
        { code: '3.2', groupNo: 3, groupTitle: 'Nhóm 3 (TT 3)', name: 'Tính hiệu quả của dự án bao gồm cơ cấu chi phí, giá thành cạnh tranh so với các loại sản phẩm, dịch vụ đã có trên thị trường', weight: 5, minScore: 0, maxScore: 5, order: 7 },
        { code: '4.1', groupNo: 4, groupTitle: 'Nhóm 4 (TT 4)', name: 'Kế hoạch sản xuất, kinh doanh', weight: 5, minScore: 0, maxScore: 5, order: 8 },
        { code: '4.2', groupNo: 4, groupTitle: 'Nhóm 4 (TT 4)', name: 'Phân tích, đánh giá rủi ro và kế hoạch ứng phó rủi ro', weight: 10, minScore: 0, maxScore: 10, order: 9 },
        { code: '4.3', groupNo: 4, groupTitle: 'Nhóm 4 (TT 4)', name: 'Giải pháp xây dựng các kênh phân phối hàng hóa/ dịch vụ', weight: 10, minScore: 0, maxScore: 10, order: 10 },
        { code: '4.4', groupNo: 4, groupTitle: 'Nhóm 4 (TT 4)', name: 'Kế hoạch phát triển, mở rộng thị trường', weight: 5, minScore: 0, maxScore: 5, order: 11 },
        { code: '5.1', groupNo: 5, groupTitle: 'Nhóm 5 (TT 5)', name: 'Kết quả của dự án: doanh thu, lợi nhuận dự kiến', weight: 5, minScore: 0, maxScore: 5, order: 12 },
        { code: '5.2', groupNo: 5, groupTitle: 'Nhóm 5 (TT 5)', name: 'Khả năng tăng trưởng, tốc độ phát triển dự án', weight: 5, minScore: 0, maxScore: 5, order: 13 },
        { code: '6.1', groupNo: 6, groupTitle: 'Nhóm 6 (TT 6)', name: 'Đánh giá nguồn lực thực hiện: Tính sẵn sàng tham gia của đội ngũ nhân sự, cơ cấu tổ chức bộ máy nhân sự cho dự án; Các đối tác chính', weight: 5, minScore: 0, maxScore: 5, order: 14 },
        { code: '6.2', groupNo: 6, groupTitle: 'Nhóm 6 (TT 6)', name: 'Giải pháp huy động vốn để triển khai dự án', weight: 5, minScore: 0, maxScore: 5, order: 15 },
      ],
    },
    {
      code: 'MAU_02_POSTER', formType: 'POSTER', name: 'Mẫu 02 — Phiếu đánh giá Poster',
      description: 'Phiếu đánh giá chính thức của CTUT dành cho phần thi Poster (tổng 100 điểm).',
      criteria: [
        { code: '1.1', groupNo: 1, groupTitle: 'Nhóm 1 — Nội dung và kiến thức (30đ)', name: 'Thể hiện được nội dung chính của ý tưởng/dự án', weight: 15, minScore: 0, maxScore: 15, order: 1 },
        { code: '1.2', groupNo: 1, groupTitle: 'Nhóm 1 — Nội dung và kiến thức (30đ)', name: 'Thể hiện được những giá trị mà ý tưởng/dự án mang lại cho khách hàng, cộng đồng và xã hội', weight: 15, minScore: 0, maxScore: 15, order: 2 },
        { code: '2.1', groupNo: 2, groupTitle: 'Nhóm 2 — Tính sáng tạo (30đ)', name: 'Có nhiều điểm mới lạ, sáng tạo', weight: 15, minScore: 0, maxScore: 15, order: 3 },
        { code: '2.2', groupNo: 2, groupTitle: 'Nhóm 2 — Tính sáng tạo (30đ)', name: 'Có sử dụng phương pháp độc đáo trong trình bày', weight: 15, minScore: 0, maxScore: 15, order: 4 },
        { code: '3.1', groupNo: 3, groupTitle: 'Nhóm 3 — Hiệu quả truyền đạt và thông điệp (20đ)', name: 'Có thông điệp rõ ràng, dễ hiểu', weight: 10, minScore: 0, maxScore: 10, order: 5 },
        { code: '3.2', groupNo: 3, groupTitle: 'Nhóm 3 — Hiệu quả truyền đạt và thông điệp (20đ)', name: 'Có hình ảnh, bảng biểu minh họa phù hợp với nội dung của ý tưởng/dự án', weight: 10, minScore: 0, maxScore: 10, order: 6 },
        { code: '4.1', groupNo: 4, groupTitle: 'Nhóm 4 — Tính cân đối, hài hòa trong thiết kế và trình bày (20đ)', name: 'Màu sắc, hình ảnh phù hợp, có tính thẩm mỹ', weight: 10, minScore: 0, maxScore: 10, order: 7 },
        { code: '4.2', groupNo: 4, groupTitle: 'Nhóm 4 — Tính cân đối, hài hòa trong thiết kế và trình bày (20đ)', name: 'Bố cục hợp lý, dễ nhìn, tạo sự thu hút từ xa', weight: 10, minScore: 0, maxScore: 10, order: 8 },
      ],
    },
    {
      code: 'MAU_03_THUYET_TRINH', formType: 'PITCHING', name: 'Mẫu 03 — Phiếu đánh giá Phần thi Thuyết trình và Phản biện',
      description: 'Phiếu đánh giá chính thức của CTUT dành cho phần thi Thuyết trình và Phản biện (tổng 100 điểm).',
      criteria: [
        { code: '1', groupNo: 1, groupTitle: 'Nội dung trình bày', name: 'Nội dung trình bày: đúng tên dự án, trình bày logic, đầy đủ thông tin về dự án và sản phẩm của dự án.', weight: 25, minScore: 0, maxScore: 25, order: 1 },
        { code: '2', groupNo: 2, groupTitle: 'Hình thức trình bày', name: 'Hình thức trình bày: các slide có nhiều hình ảnh thực tế trong quá trình xây dựng dự án, phát triển sản phẩm.', weight: 25, minScore: 0, maxScore: 25, order: 2 },
        { code: '3', groupNo: 3, groupTitle: 'Kỹ năng thuyết trình', name: 'Kỹ năng thuyết trình: tự tin, lưu loát, có sử dụng kết hợp điệu bộ, nét mặt, cử chỉ phù hợp với nội dung trình bày, ngữ điệu và âm điệu hài hòa tạo cảm giác dễ chịu và thu hút người nghe.', weight: 20, minScore: 0, maxScore: 20, order: 3 },
        { code: '4', groupNo: 4, groupTitle: 'Kỹ năng trả lời', name: 'Kỹ năng trả lời: trả lời mạch lạc, rõ ràng, dễ hiểu và thuyết phục.', weight: 20, minScore: 0, maxScore: 20, order: 4 },
        { code: '5', groupNo: 5, groupTitle: 'Kỹ năng làm việc nhóm', name: 'Kỹ năng làm việc nhóm: có sự phân công, phối hợp tốt giữa các thành viên trong lúc thuyết trình; đảm bảo đúng thời gian quy định', weight: 10, minScore: 0, maxScore: 10, order: 5 },
      ],
    },
  ];
  const rubrics = {};
  for (const item of officialRubrics) {
    const total = item.criteria.reduce((s, c) => s + c.weight, 0);
    if (total !== 100) throw new Error(`Rubric ${item.code} tổng ${total} != 100`);
    const r = await EvaluationRubric.create({ code: item.code, formType: item.formType, name: item.name, description: item.description, version: 1, status: RUBRIC_STATUS.ACTIVE, criteria: item.criteria, totalWeight: 100, maxTotalScore: 100, createdBy: admin._id });
    r.rootRubricId = r._id;
    await r.save();
    rubrics[item.formType] = r;
    console.log(`[RUBRIC] ${item.code} (${item.formType}) ACTIVE - ${r.criteria.length} tieu chi, tong 100 diem`);
  }

  // ============ 3. CUOC THI ============
  const comp2025 = await Competition.create({
    code: 'CTUT-STARTUP-II-2025', name: 'CTUT Startup lần II - Năm 2025', slug: 'ctut-startup-lan-ii-2025',
    season: '2024-2025', status: 'COMPLETED', level: PROJECT_LEVEL.UNIVERSITY, isPublic: true,
    description: 'Cuộc thi CTUT Startup lần II - Năm 2025 đã hoàn tất, vinh danh các dự án xuất sắc.',
    rules: 'Đội nhóm 2-5 sinh viên, nộp hồ sơ dự án theo quy trình, tham gia vòng sơ khảo và chung kết.',
    categories: ['IT_AI', 'AGRI', 'ECOM', 'EDU', 'ENV_TOUR', 'FIN'],
    awards: [
      { rank: 'Giải Nhất', quantity: 1, cashAmount: 30000000, perk: 'Tiền thưởng và giấy chứng nhận' },
      { rank: 'Giải Nhì', quantity: 1, cashAmount: 20000000, perk: 'Tiền thưởng và giấy chứng nhận' },
      { rank: 'Giải Ba', quantity: 2, cashAmount: 10000000, perk: 'Tiền thưởng và giấy chứng nhận' },
    ],
    prizes: [
      { rank: 'Giải Nhất', name: 'Giải Nhất', cashAmount: 30000000, description: 'Tiền thưởng và giấy chứng nhận.' },
      { rank: 'Giải Nhì', name: 'Giải Nhì', cashAmount: 20000000, description: 'Tiền thưởng và giấy chứng nhận.' },
      { rank: 'Giải Ba', name: 'Giải Ba', cashAmount: 10000000, description: 'Tiền thưởng và giấy chứng nhận.' },
    ],
    registrationOpenAt: d('2025-01-10'), registrationCloseAt: d('2025-06-30'),
    votingOpenAt: d('2025-07-01'), votingCloseAt: d('2025-08-31'), resultAnnouncedAt: d('2025-09-15'),
    createdBy: admin._id, updatedBy: admin._id,
  });
  const comp2026 = await Competition.create({
    code: 'CTUT-STARTUP-III-2026', name: 'Ý tưởng Khởi nghiệp, Đổi mới Sáng tạo CTUT Startup lần III - Năm 2026', slug: 'ctut-startup-lan-iii-2026',
    season: '2026-2027', status: 'OPEN', level: PROJECT_LEVEL.UNIVERSITY, isPublic: true,
    description: 'Cuộc thi CTUT Startup lần III - Năm 2026 đang mở vận hành, sân chơi khởi nghiệp đổi mới sáng tạo cho sinh viên.',
    rules: 'Đội nhóm 2-5 sinh viên, nộp hồ sơ theo 3 vòng thi, tham gia bình chọn cộng đồng và chung kết.',
    categories: ['IT_AI', 'AGRI', 'ECOM', 'EDU', 'ENV_TOUR', 'FIN'],
    awards: [
      { rank: 'Giải Nhất', quantity: 1, cashAmount: 30000000, perk: 'Tiền thưởng và giấy chứng nhận' },
      { rank: 'Giải Nhì', quantity: 1, cashAmount: 20000000, perk: 'Tiền thưởng và giấy chứng nhận' },
      { rank: 'Giải Ba', quantity: 2, cashAmount: 10000000, perk: 'Tiền thưởng và giấy chứng nhận' },
    ],
    registrationOpenAt: d('2026-01-10'), registrationCloseAt: d('2026-06-30'),
    votingOpenAt: d('2026-10-01'), votingCloseAt: d('2026-12-31'), resultAnnouncedAt: null,
    createdBy: admin._id, updatedBy: admin._id,
  });
  const comp2027 = await Competition.create({
    code: 'CTUT-XANH-2027', name: 'Khởi nghiệp Xanh Sinh viên CTUT 2027', slug: 'khoi-nghiep-xanh-sinh-vien-ctut-2027',
    season: '2027-2028', status: 'UPCOMING', level: PROJECT_LEVEL.UNIVERSITY, isPublic: true,
    description: 'Cuộc thi Khởi nghiệp Xanh Sinh viên CTUT 2027 sắp mở, tập trung các dự án phát triển bền vững.',
    rules: 'Đội nhóm sinh viên, nộp ý tưởng dự án xanh, đánh giá theo bộ tiêu chí chính thức.',
    categories: ['AGRI', 'ENV_TOUR', 'IT_AI'], awards: [],
    registrationOpenAt: d('2027-01-05'), registrationCloseAt: d('2027-02-28'),
    votingOpenAt: null, votingCloseAt: null, resultAnnouncedAt: null,
    createdBy: admin._id, updatedBy: admin._id,
  });
  console.log('[COMPETITION] 3 cuoc thi: 2025 COMPLETED, 2026 OPEN, 2027 UPCOMING');

  // 3 vong thi cua comp2026 gan 3 bo tieu chi
  const round1 = await EvaluationRound.create({ roundNumber: 1, roundName: 'Vòng 1 - Sơ khảo Bài viết', rubricId: rubrics.ARTICLE._id, competitionId: comp2026._id, rubricName: rubrics.ARTICLE.name, stageType: 'PRELIM', status: 'CLOSED', description: 'Vòng sơ khảo chấm bài viết theo Mẫu 01.', submissionOpenAt: d('2026-03-01'), submissionCloseAt: d('2026-04-15'), scoringOpenAt: d('2026-04-01'), scoringCloseAt: d('2026-04-30'), isActive: false, isPublished: true, publishedAt: d('2026-05-01'), createdBy: admin._id });
  const round2 = await EvaluationRound.create({ roundNumber: 2, roundName: 'Vòng 2 - Bán kết Poster', rubricId: rubrics.POSTER._id, competitionId: comp2026._id, rubricName: rubrics.POSTER.name, stageType: 'SEMI', status: 'CLOSED', description: 'Vòng bán kết chấm poster theo Mẫu 02.', submissionOpenAt: d('2026-08-01'), submissionCloseAt: d('2026-09-15'), scoringOpenAt: d('2026-09-01'), scoringCloseAt: d('2026-09-30'), isActive: false, isPublished: true, publishedAt: d('2026-10-01'), createdBy: admin._id });
  const round3 = await EvaluationRound.create({ roundNumber: 3, roundName: 'Vòng 3 - Chung kết Thuyết trình & Phản biện', rubricId: rubrics.PITCHING._id, competitionId: comp2026._id, rubricName: rubrics.PITCHING.name, stageType: 'FINAL', status: 'OPEN', description: 'Vòng chung kết chấm thuyết trình và phản biện theo Mẫu 03.', submissionOpenAt: d('2026-10-01'), submissionCloseAt: d('2026-11-15'), scoringOpenAt: d('2026-11-01'), scoringCloseAt: d('2026-11-30'), isActive: true, isPublished: false, createdBy: admin._id });
  console.log('[ROUND] 3 vong thi comp2026 gan 3 bo tieu chi chinh thuc');

  // ============ 4. DU AN (10 du an phu kin moi trang thai) ============
  const projDoc = (code, data) => ({
    code, title: data.title, name: data.title, category: data.category, field: data.category,
    abstract: data.abstract, description: data.abstract, problemStatement: data.problemStatement || '',
    solution: data.solution || '', businessModel: data.businessModel || '', objectives: data.objectives || '',
    faculty: data.faculty, competitionId: data.competitionId, competitionTitle: data.competitionTitle,
    currentRound: data.currentRound || 1, version: data.version || 1, currentVersion: data.version || 1,
    status: data.status, level: data.level || PROJECT_LEVEL.UNIVERSITY,
    ownerId: data.ownerId, judges: data.judges || [], needsAdminReview: data.needsAdminReview || false,
    adminReviewReason: data.adminReviewReason || '', award: data.award || null, finalScore: data.finalScore || 0,
    leaderInfo: data.leaderInfo || {}, advisorInfo: data.advisorInfo || {},
    milestones: data.milestones || [], lastSubmittedAt: data.lastSubmittedAt || null,
  });
  const leader = (u) => ({ fullName: u.fullName, studentId: u.studentId || '', className: u.className || '', faculty: u.faculty || '', email: u.email });
  const advisor = (m) => ({ hasAdvisor: true, fullName: m.fullName, email: m.email, department: m.faculty, academicRank: m.fullName.split(' ')[0] });

  // 1) Du an cua Du Tuan Kiet - CTUT-2026-01 (UNDER_MENTORSHIP, co mentor, milestone, bai viet/poster, diem)
  const pKiet = await Project.create(projDoc('CTUT-2026-01', {
    title: 'Hệ thống truy xuất nguồn gốc và kết nối tiêu thụ nông sản ĐBSCL ứng dụng AI & mã QR',
    category: 'AGRI', faculty: 'Khoa Công nghệ Thông tin',
    abstract: 'Hệ thống truy xuất nguồn gốc và kết nối tiêu thụ nông sản vùng Đồng Bằng Sông Cửu Long ứng dụng trí tuệ nhân tạo và mã QR, giúp người tiêu dùng kiểm chứng nguồn gốc và kết nối nông dân với thị trường.',
    problemStatement: 'Nông sản ĐBSCL dồi dào nhưng thiếu minh bạch nguồn gốc, nông dân khó tiếp cận thị trường tiêu thụ ổn định.',
    solution: 'Mỗi lô nông sản được gán mã QR truy xuất nguồn gốc, dữ liệu lưu trên nền tảng AI; sàn kết nối tiêu thụ trực tiếp giữa nông dân và doanh nghiệp.',
    businessModel: 'Phí dịch vụ truy xuất và hoa hồng giao dịch trên sàn kết nối tiêu thụ.',
    objectives: 'Minh bạch nguồn gốc nông sản, tăng thu nhập cho nông dân ĐBSCL.',
    competitionId: comp2026._id, competitionTitle: comp2026.name, currentRound: 2,
    version: 2, status: PROJECT_STATUS.UNDER_MENTORSHIP, level: PROJECT_LEVEL.UNIVERSITY,
    ownerId: kiet._id, judges: [jtri._id, jthao._id],
    leaderInfo: leader(kiet), advisorInfo: advisor(mqbao),
    lastSubmittedAt: daysAgo(10),
  }));

  // 9 du an khac phu cac trang thai
  const pDraft = await Project.create(projDoc('CTUT-2026-02', {
    title: 'Ứng dụng đặt lịch khám bệnh trực tuyến cho sinh viên Cần Thơ', category: 'EDU', faculty: 'Khoa Công nghệ Thông tin',
    abstract: 'Ứng dụng đặt lịch khám bệnh trực tuyến, giảm thời gian chờ cho sinh viên.', problemStatement: 'Sinh viên chờ khám lâu, khó đặt lịch.', solution: 'App đặt lịch, nhắc lịch, hồ sơ bệnh án điện tử.', businessModel: 'Phí dịch vụ thu từ cơ sở y tế.',
    competitionId: comp2026._id, competitionTitle: comp2026.name, status: PROJECT_STATUS.DRAFT, ownerId: an._id, leaderInfo: leader(an), advisorInfo: { hasAdvisor: false },
  }));
  const pSub1 = await Project.create(projDoc('CTUT-2026-03', {
    title: 'Nền tảng học tiếng Anh giao tiếp với AI cho học sinh THPT', category: 'EDU', faculty: 'Khoa Kỹ thuật - Công nghệ',
    abstract: 'Nền tảng luyện nói tiếng Anh với trợ lý AI, chấm phát âm tự động.', problemStatement: 'Học sinh thiếu môi trường luyện nói.', solution: 'Trợ lý AI hội thoại, chấm điểm phát âm.', businessModel: 'Thuê bao tháng cho học sinh.',
    competitionId: comp2026._id, competitionTitle: comp2026.name, status: PROJECT_STATUS.SUBMITTED, ownerId: ngoc._id, leaderInfo: leader(ngoc), advisorInfo: { hasAdvisor: false }, lastSubmittedAt: daysAgo(3), needsAdminReview: true, adminReviewReason: 'Hồ sơ mới nộp, chờ thẩm định.',
  }));
  const pSub2 = await Project.create(projDoc('CTUT-2026-04', {
    title: 'Hệ thống quản lý kho thông minh cho doanh nghiệp nhỏ ĐBSCL', category: 'IT_AI', faculty: 'Khoa Quản lý Công nghiệp',
    abstract: 'Hệ thống quản lý kho dùng RFID và AI dự báo tồn kho.', problemStatement: 'Doanh nghiệp nhỏ quản lý kho thủ công, thất thoát.', solution: 'Cảm biến RFID, dashboard AI dự báo.', businessModel: 'Bán phần mềm theo gói.',
    competitionId: comp2026._id, competitionTitle: comp2026.name, status: PROJECT_STATUS.SUBMITTED, ownerId: hoang._id, leaderInfo: leader(hoang), advisorInfo: { hasAdvisor: false }, lastSubmittedAt: daysAgo(2), needsAdminReview: true, adminReviewReason: 'Hồ sơ mới nộp, chờ thẩm định.',
  }));
  const pNeed1 = await Project.create(projDoc('CTUT-2026-05', {
    title: 'Thiết bị đo chất lượng nước sông tự động bằng IoT', category: 'ENV_TOUR', faculty: 'Khoa Điện - Điện tử',
    abstract: 'Thiết bị IoT đo chất lượng nước sông, cảnh báo ô nhiễm.', problemStatement: 'Nước sông ĐBSCL ô nhiễm, thiếu giám sát.', solution: 'Cảm biến IoT, cảnh báo thời gian thực.', businessModel: 'Bán thiết bị và dịch vụ giám sát.',
    competitionId: comp2026._id, competitionTitle: comp2026.name, status: PROJECT_STATUS.NEED_REVISION, ownerId: thuan._id, leaderInfo: leader(thuan), advisorInfo: { hasAdvisor: false }, lastSubmittedAt: daysAgo(8),
    adminReviewReason: 'Bổ sung thêm số liệu khảo sát thực tế và kế hoạch tài chính chi tiết.',
  }));
  const pMent1 = await Project.create(projDoc('CTUT-2026-06', {
    title: 'Cổng thông tin việc làm bán thời gian cho sinh viên Cần Thơ', category: 'ECOM', faculty: 'Khoa Quản trị Kinh Doanh',
    abstract: 'Cổng kết nối việc làm bán thời gian cho sinh viên với doanh nghiệp địa phương.', problemStatement: 'Sinh viên khó tìm việc làm thêm uy tín.', solution: 'Nền tảng匹配 việc làm bán thời gian, xác thực doanh nghiệp.', businessModel: 'Phí đăng tin từ doanh nghiệp.',
    competitionId: comp2026._id, competitionTitle: comp2026.name, status: PROJECT_STATUS.UNDER_MENTORSHIP, ownerId: ha._id, leaderInfo: leader(ha), advisorInfo: advisor(tvminh), version: 2,
  }));
  const pMent2 = await Project.create(projDoc('CTUT-2026-07', {
    title: 'Robot hỗ trợ chăm sóc cây cảnh đô thị', category: 'AGRI', faculty: 'Khoa Cơ Khí',
    abstract: 'Robot tự động tưới, bón phân cây cảnh đô thị.', problemStatement: 'Người đô thị bận rộn, không chăm cây.', solution: 'Robot cơ khí nhỏ, điều khiển qua app.', businessModel: 'Bán robot cho hộ gia đình.',
    competitionId: comp2026._id, competitionTitle: comp2026.name, status: PROJECT_STATUS.UNDER_MENTORSHIP, ownerId: huy._id, leaderInfo: leader(huy), advisorInfo: advisor(ldthuy), version: 2,
  }));
  const pEval1 = await Project.create(projDoc('CTUT-2026-08', {
    title: 'Nền tảng thanh toán không tiền mặt cho chợ truyền thống', category: 'FIN', faculty: 'Khoa Kỹ thuật - Công nghệ',
    abstract: 'Nền tảng QR thanh toán không tiền mặt cho tiểu thương chợ truyền thống.', problemStatement: 'Chợ truyền thống chưa có thanh toán số.', solution: 'Mã QR thanh toán, đối soát tự động.', businessModel: 'Phí giao dịch nhỏ.',
    competitionId: comp2026._id, competitionTitle: comp2026.name, status: PROJECT_STATUS.EVALUATED, ownerId: phat._id, leaderInfo: leader(phat), advisorInfo: advisor(nthilan), version: 3, currentRound: 3, judges: [jtri._id, jthao._id, jkhoa._id], finalScore: 8.4,
  }));
  const pEval2 = pKiet; // pKiet UNDER_MENTORSHIP; ta tao them 1 du an EVALUATED khac de du 2 trang thai danh gia
  const pEval2b = await Project.create(projDoc('CTUT-2026-09', {
    title: 'Ứng dụng du lịch cộng đồng ĐBSCL trải nghiệm thực tế ảo VR', category: 'ENV_TOUR', faculty: 'Khoa Công nghệ Thông tin',
    abstract: 'Ứng dụng du lịch cộng đồng kết hợp thực tế ảo VR giới thiệu văn hóa ĐBSCL.', problemStatement: 'Du lịch cộng đồng thiếu quảng bá số.', solution: 'Trải nghiệm VR, đặt tour trực tuyến.', businessModel: 'Hoa hồng đặt tour.',
    competitionId: comp2026._id, competitionTitle: comp2026.name, status: PROJECT_STATUS.EVALUATED, ownerId: duyen._id, leaderInfo: leader(duyen), advisorInfo: advisor(mqbao), version: 3, currentRound: 3, judges: [jtri._id, jkhoa._id], finalScore: 8.8,
  }));
  const pDone1 = await Project.create(projDoc('CTUT-2025-01', {
    title: 'Sàn Nông Sạch Kết nối Nông dân Cần Thơ', category: 'AGRI', faculty: 'Khoa Công nghệ Thông tin',
    abstract: 'Sàn giao dịch kết nối nông sản sạch nông dân Cần Thơ với người tiêu dùng.', problemStatement: 'Nông sản sạch khó tiêu thụ.', solution: 'Sàn web/app truy xuất nguồn gốc, kết nối trực tiếp.', businessModel: 'Phí giao dịch sàn.',
    competitionId: comp2025._id, competitionTitle: comp2025.name, status: PROJECT_STATUS.COMPLETED, ownerId: an._id, leaderInfo: leader(an), advisorInfo: advisor(mqbao), version: 1, finalScore: 9.2,
    award: { rank: 'Giải Nhất', prizeName: 'Giải Nhất CTUT Startup II 2025', cashAmount: 30000000, certificateCode: 'CTUT-2025-GN-001', awardedAt: d('2025-09-15'), decisionNumber: 'QD-01/2025/CTUT' },
  }));
  const pDone2 = await Project.create(projDoc('CTUT-2025-02', {
    title: 'Quản lý Nhà máy Sấy Nông sản Nhỏ bằng IoT', category: 'AGRI', faculty: 'Khoa Kỹ thuật - Công nghệ',
    abstract: 'Giải pháp quản lý nhà máy sấy nông sản nhỏ bằng cảm biến IoT.', problemStatement: 'Nhà máy sấy nhỏ thiếu quản lý tự động.', solution: 'Cảm biến IoT điều khiển máy sấy.', businessModel: 'Bán thiết bị và lắp đặt.',
    competitionId: comp2025._id, competitionTitle: comp2025.name, status: PROJECT_STATUS.COMPLETED, ownerId: ngoc._id, leaderInfo: leader(ngoc), advisorInfo: advisor(nthilan), version: 1, finalScore: 8.7,
    award: { rank: 'Giải Nhì', prizeName: 'Giải Nhì CTUT Startup II 2025', cashAmount: 20000000, certificateCode: 'CTUT-2025-GN-002', awardedAt: d('2025-09-15'), decisionNumber: 'QD-01/2025/CTUT' },
  }));
  const pRej = await Project.create(projDoc('CTUT-2026-10', {
    title: 'Máy bán hàng tự động tích hợp ví điện tử', category: 'ECOM', faculty: 'Khoa Quản trị Kinh Doanh',
    abstract: 'Máy bán hàng tự động tích hợp ví điện tử cho khu vực trường học.', problemStatement: 'Thiếu máy bán hàng tự động hiện đại.', solution: 'Máy bán hàng tự động, thanh toán ví điện tử.', businessModel: 'Bán máy và hoa hồng bán hàng.',
    competitionId: comp2026._id, competitionTitle: comp2026.name, status: PROJECT_STATUS.REJECTED, ownerId: ha._id, leaderInfo: leader(ha), advisorInfo: { hasAdvisor: false }, version: 1,
    adminReviewReason: 'Hồ sơ không đáp ứng yêu cầu về tính khả thi và mô hình tài chính, không được duyệt tham gia.',
  }));

  const allProjects = [pKiet, pDraft, pSub1, pSub2, pNeed1, pMent1, pMent2, pEval1, pEval2b, pDone1, pDone2, pRej];
  console.log('[PROJECT] Tao', allProjects.length, 'du an phu kin cac trang thai');

  // Thanh vien du an
  const ensureMember = async (project, user, role, status = PROJECT_MEMBER_STATUS.ACCEPTED) => {
    await ProjectMember.create({ projectId: project._id, userId: user._id, email: user.email, role, status, invitedBy: kiet._id, joinedAt: daysAgo(20) });
  };
  await ensureMember(pKiet, kiet, PROJECT_MEMBER_ROLES.OWNER);
  await ensureMember(pKiet, duyen, PROJECT_MEMBER_ROLES.MEMBER);
  await ensureMember(pKiet, phat, PROJECT_MEMBER_ROLES.MEMBER);
  await ensureMember(pDraft, an, PROJECT_MEMBER_ROLES.OWNER);
  await ensureMember(pSub1, ngoc, PROJECT_MEMBER_ROLES.OWNER);
  await ensureMember(pSub2, hoang, PROJECT_MEMBER_ROLES.OWNER);
  await ensureMember(pNeed1, thuan, PROJECT_MEMBER_ROLES.OWNER);
  await ensureMember(pMent1, ha, PROJECT_MEMBER_ROLES.OWNER);
  await ensureMember(pMent2, huy, PROJECT_MEMBER_ROLES.OWNER);
  await ensureMember(pEval1, phat, PROJECT_MEMBER_ROLES.OWNER);
  await ensureMember(pEval2b, duyen, PROJECT_MEMBER_ROLES.OWNER);
  await ensureMember(pDone1, an, PROJECT_MEMBER_ROLES.OWNER);
  await ensureMember(pDone2, ngoc, PROJECT_MEMBER_ROLES.OWNER);
  await ensureMember(pRej, ha, PROJECT_MEMBER_ROLES.OWNER);
  // 1 thanh vien duoc moi (INVITED) o du an Kiet
  await ensureMember(pKiet, phat, PROJECT_MEMBER_ROLES.MEMBER, PROJECT_MEMBER_STATUS.INVITED).catch(() => {});
  console.log('[MEMBER] Da tao thanh vien cho cac du an');

  // Phan cong mentor
  const assign = async (project, mentor) => {
    await MentorAssignment.create({ projectId: project._id, mentorId: mentor._id, assignedBy: admin._id, status: ASSIGNMENT_STATUS.ASSIGNED, assignedAt: daysAgo(12), startedAt: daysAgo(12), note: 'Phân công cố vấn chuyên môn.' });
  };
  await assign(pKiet, mqbao);
  await assign(pMent1, tvminh);
  await assign(pMent2, ldthuy);
  await assign(pEval1, nthilan);
  await assign(pEval2b, mqbao);
  await assign(pDone1, mqbao);
  console.log('[ASSIGNMENT] 6 phan cong mentor');

  // Milestone (12-15 muc) + minh chung + gop y
  const mile = async (project, creator, data) => {
    const created = await ProjectMilestone.create({ projectId: project._id, createdBy: creator._id, title: data.title, description: data.description, startDate: data.startDate, dueDate: data.dueDate, status: data.status, evidence: data.evidence || {} });
    if (data.comment) await MilestoneComment.create({ milestoneId: created._id, authorId: creator._id, content: data.comment });
    return created;
  };
  const m1 = await mile(pKiet, mqbao, { title: 'Khảo sát và thu thập dữ liệu nông sản ĐBSCL', description: 'Khảo sát 3 tỉnh Tiền Giang, Vĩnh Long, Cần Thơ, thu thập dữ liệu 50 hộ nông dân.', startDate: daysAgo(40), dueDate: daysAgo(25), status: MILESTONE_STATUS.COMPLETED, evidence: { submittedBy: kiet._id, url: 'https://drive.ctut.edu.vn/ev/ctut2026-01-m1.pdf', fileName: 'bao-cao-khao-sat.pdf', note: 'Đã khảo sát xong 50 hộ.', submittedAt: daysAgo(26), isLate: false }, comment: 'Dữ liệu khảo sát đầy đủ, có số liệu thực tế tốt.' });
  const m2 = await mile(pKiet, mqbao, { title: 'Xây dựng mô hình AI nhận diện nông sản', description: 'Huấn luyện mô hình AI nhận diện 20 loại nông sản ĐBSCL.', startDate: daysAgo(24), dueDate: daysAgo(10), status: MILESTONE_STATUS.COMPLETED, evidence: { submittedBy: kiet._id, url: 'https://github.com/ctut/agri-ai', fileName: 'model-ai.ipynb', note: 'Mô hình đạt độ chính xác 92%.', submittedAt: daysAgo(11), isLate: false }, comment: 'Mô hình AI đạt chuẩn, đề nghị bổ sung dữ liệu mùa vụ.' });
  const m3 = await mile(pKiet, mqbao, { title: 'Hoàn thiện hệ thống QR truy xuất nguồn gốc', description: 'Tích hợp sinh mã QR và trang thông tin nguồn gốc.', startDate: daysAgo(9), dueDate: daysAgo(-5), status: MILESTONE_STATUS.IN_PROGRESS });
  await mile(pKiet, mqbao, { title: 'Nộp bài viết và poster dự án', description: 'Hoàn thiện bài viết theo Mẫu 01 và poster theo Mẫu 02.', startDate: daysAgo(20), dueDate: daysAgo(5), status: MILESTONE_STATUS.COMPLETED, evidence: { submittedBy: kiet._id, url: 'https://drive.ctut.edu.vn/ev/ctut2026-01-poster.png', fileName: 'poster-du-an.png', note: 'Đã nộp bài viết và poster.', submittedAt: daysAgo(6), isLate: false } });
  // cac milestone cho du an khac
  await mile(pMent1, tvminh, { title: 'Nghiên cứu thị trường việc làm bán thời gian', description: 'Khảo sát nhu cầu 200 sinh viên.', startDate: daysAgo(30), dueDate: daysAgo(15), status: MILESTONE_STATUS.COMPLETED, evidence: { submittedBy: ha._id, url: 'https://drive.ctut.edu.vn/ev/ctut2026-06-m1.pdf', fileName: 'khao-sat.pdf', note: 'Đã khảo sát.', submittedAt: daysAgo(16), isLate: false }, comment: 'Khảo sát tốt, triển khai tiếp phần MVP.' });
  await mile(pMent1, tvminh, { title: 'Phát triển MVP cổng việc làm', description: 'Xây dựng bản MVP đăng tin và匹配.', startDate: daysAgo(14), dueDate: daysAgo(-3), status: MILESTONE_STATUS.IN_PROGRESS });
  await mile(pMent2, ldthuy, { title: 'Thiết kế cơ khí robot chăm cây', description: 'Thiết kế 3D và mô phỏng robot.', startDate: daysAgo(28), dueDate: daysAgo(12), status: MILESTONE_STATUS.COMPLETED, evidence: { submittedBy: huy._id, url: 'https://drive.ctut.edu.vn/ev/ctut2026-07-m1.pdf', fileName: 'thiet-ke-3d.pdf', note: 'Đã hoàn thiện thiết kế.', submittedAt: daysAgo(13), isLate: true }, comment: 'Thiết kế khả thi, cần tính toán lại tải trọng.' });
  await mile(pMent2, ldthuy, { title: 'Chế tạo và thử nghiệm robot', description: 'Chế tạo prototype và thử nghiệm thực tế.', startDate: daysAgo(11), dueDate: daysAgo(-6), status: MILESTONE_STATUS.IN_PROGRESS });
  await mile(pEval1, nthilan, { title: 'Hoàn thiện hệ thống thanh toán QR', description: 'Tích hợp QR và đối soát.', startDate: daysAgo(35), dueDate: daysAgo(18), status: MILESTONE_STATUS.COMPLETED, evidence: { submittedBy: phat._id, url: 'https://drive.ctut.edu.vn/ev/ctut2026-08-m1.pdf', fileName: 'bao-cao.pdf', note: 'Đã tích hợp.', submittedAt: daysAgo(19), isLate: false } });
  await mile(pEval2b, mqbao, { title: 'Xây dựng nội dung VR du lịch', description: 'Số hóa 5 điểm du lịch ĐBSCL.', startDate: daysAgo(33), dueDate: daysAgo(16), status: MILESTONE_STATUS.COMPLETED, evidence: { submittedBy: duyen._id, url: 'https://drive.ctut.edu.vn/ev/ctut2026-09-m1.zip', fileName: 'vr-tour.zip', note: 'Đã số hóa.', submittedAt: daysAgo(17), isLate: false }, comment: 'Nội dung VR phong phú, tốt.' });
  await mile(pDone1, mqbao, { title: 'Hoàn thiện sàn nông sạch', description: 'Đưa sàn vào vận hành thử.', startDate: daysAgo(120), dueDate: daysAgo(100), status: MILESTONE_STATUS.COMPLETED, evidence: { submittedBy: an._id, url: 'https://sannongsach.vn', fileName: 'san-demo.pdf', note: 'Đã vận hành.', submittedAt: daysAgo(101), isLate: false } });
  await mile(pDone2, nthilan, { title: 'Lắp đặt hệ thống IoT sấy', description: 'Lắp đặt và hiệu chỉnh.', startDate: daysAgo(118), dueDate: daysAgo(98), status: MILESTONE_STATUS.COMPLETED, evidence: { submittedBy: ngoc._id, url: 'https://drive.ctut.edu.vn/ev/ctut2025-02-m1.pdf', fileName: 'lap-dat.pdf', note: 'Đã lắp đặt.', submittedAt: daysAgo(99), isLate: false } });
  await mile(pSub1, admin, { title: 'Nộp hồ sơ dự án vòng sơ khảo', description: 'Nộp hồ sơ đăng ký.', startDate: daysAgo(5), dueDate: daysAgo(-2), status: MILESTONE_STATUS.PENDING });
  console.log('[MILESTONE] Da tao 15 mốc tiến độ + nhận xét chuyên môn');

  // Phan cong BGK (tieu ban) - judges cho pEval1, pEval2b, pKiet
  // (da gan judges trong projDoc)

  // ============ 5. PHIẾU CHẤM (HumanEvaluation) ============
  // 3 pho diem: <7.0, 7.0-7.9, >=8.0 + 3-4 phieu cho cham (DRAFT)
  const crit = (rubric, idx) => String(rubric.criteria[idx]._id);
  const mkEval = async (round, project, evaluator, rubric, scoreList, total, feedback, status = 'SUBMITTED') => {
    return HumanEvaluation.create({ evaluationRoundId: round._id, projectId: project._id, evaluatorId: evaluator._id, rubricVersionId: rubric._id, scores: scoreList, totalScore: total, generalFeedback: feedback, status, submittedAt: status === 'SUBMITTED' ? daysAgo(2) : null });
  };
  // pEval1 - diem thap (<7.0)
  await mkEval(round3, pEval1, jtri, rubrics.PITCHING, [
    { criterionId: crit(rubrics.PITCHING, 0), score: 15, comment: 'Nội dung còn sơ sài.' },
    { criterionId: crit(rubrics.PITCHING, 1), score: 14, comment: 'Slide chưa đủ hình ảnh thực tế.' },
    { criterionId: crit(rubrics.PITCHING, 2), score: 12, comment: 'Thuyết trình còn lúng túng.' },
    { criterionId: crit(rubrics.PITCHING, 3), score: 13, comment: 'Trả lời phản biện chưa thuyết phục.' },
    { criterionId: crit(rubrics.PITCHING, 4), score: 6, comment: 'Phối hợp nhóm chưa tốt.' },
  ], 60, 'Điểm tổng 6.0 - Dự án cần cải thiện nhiều về nội dung và thuyết trình.');
  // pEval1 - diem trung binh (7.0-7.9)
  await mkEval(round3, pEval1, jthao, rubrics.PITCHING, [
    { criterionId: crit(rubrics.PITCHING, 0), score: 19, comment: 'Nội dung khá đầy đủ.' },
    { criterionId: crit(rubrics.PITCHING, 1), score: 18, comment: 'Slide có hình ảnh minh họa.' },
    { criterionId: crit(rubrics.PITCHING, 2), score: 15, comment: 'Thuyết trình tự tin hơn.' },
    { criterionId: crit(rubrics.PITCHING, 3), score: 15, comment: 'Trả lời ổn.' },
    { criterionId: crit(rubrics.PITCHING, 4), score: 7, comment: 'Phối hợp nhóm chấp nhận được.' },
  ], 74, 'Điểm tổng 7.4 - Dự án khá, cần hoàn thiện thêm.');
  // pEval2b - diem cao (>=8.0)
  await mkEval(round3, pEval2b, jtri, rubrics.PITCHING, [
    { criterionId: crit(rubrics.PITCHING, 0), score: 23, comment: 'Nội dung xuất sắc, logic.' },
    { criterionId: crit(rubrics.PITCHING, 1), score: 23, comment: 'Slide nhiều hình ảnh thực tế.' },
    { criterionId: crit(rubrics.PITCHING, 2), score: 18, comment: 'Thuyết trình cuốn hút.' },
    { criterionId: crit(rubrics.PITCHING, 3), score: 18, comment: 'Trả lời phản biện xuất sắc.' },
    { criterionId: crit(rubrics.PITCHING, 4), score: 9, comment: 'Phối hợp nhóm rất tốt.' },
  ], 91, 'Điểm tổng 9.1 - Dự án xuất sắc.');
  // 3-4 phieu dang cho cham (DRAFT)
  await mkEval(round3, pEval1, jkhoa, rubrics.PITCHING, [
    { criterionId: crit(rubrics.PITCHING, 0), score: 18, comment: '' },
    { criterionId: crit(rubrics.PITCHING, 1), score: 17, comment: '' },
    { criterionId: crit(rubrics.PITCHING, 2), score: 14, comment: '' },
    { criterionId: crit(rubrics.PITCHING, 3), score: 14, comment: '' },
    { criterionId: crit(rubrics.PITCHING, 4), score: 7, comment: '' },
  ], 70, '', 'DRAFT');
  await mkEval(round3, pEval2b, jthao, rubrics.PITCHING, [
    { criterionId: crit(rubrics.PITCHING, 0), score: 21, comment: '' },
    { criterionId: crit(rubrics.PITCHING, 1), score: 20, comment: '' },
    { criterionId: crit(rubrics.PITCHING, 2), score: 16, comment: '' },
    { criterionId: crit(rubrics.PITCHING, 3), score: 16, comment: '' },
    { criterionId: crit(rubrics.PITCHING, 4), score: 8, comment: '' },
  ], 81, '', 'DRAFT');
  await mkEval(round3, pKiet, jtri, rubrics.PITCHING, [], 0, '', 'DRAFT');
  await mkEval(round2, pEval1, jkhoa, rubrics.POSTER, [], 0, '', 'DRAFT');
  // EvaluationSubmission (phieu chấm chi tiet theo tieu chi) - 1 phan
  await EvaluationSubmission.create({ projectId: pEval1._id, rubricId: rubrics.PITCHING._id, criterionId: crit(rubrics.PITCHING, 0), judgeId: jtri._id, score: 15, comment: 'Nội dung sơ sài.', submittedAt: daysAgo(2) });
  await EvaluationSubmission.create({ projectId: pEval2b._id, rubricId: rubrics.PITCHING._id, criterionId: crit(rubrics.PITCHING, 0), judgeId: jtri._id, score: 23, comment: 'Xuất sắc.', submittedAt: daysAgo(2) });
  console.log('[EVAL] 7 phieu HumanEvaluation (3 pho diem + 4 cho cham) + 2 phieu chi tiet');

  // ============ BINH CHON CONG DONG ============
  const campaign = await VotingCampaign.create({ title: 'Bình chọn Dự án Khởi nghiệp CTUT Startup III 2026', slug: 'binh-chon-ctut-startup-iii-2026', description: 'Chiến dịch bình chọn công khai các dự án khởi nghiệp sinh viên CTUT Startup lần III. Mỗi người bình chọn một lần cho dự án yêu thích.', competitionId: comp2026._id, projectIds: [pKiet._id, pEval1._id, pEval2b._id, pMent1._id], voteType: 'PROJECT', status: 'ACTIVE', isPublic: true, startAt: daysAgo(10), endAt: daysAgo(-20), maxVotesPerVoter: 1, showRealtimeResults: true, createdBy: admin._id });
  const votes = [];
  const addVotes = (pid, count) => { for (let i = 1; i <= count; i += 1) votes.push({ projectId: pid, voterKey: `ctut:live:${pid}:voter${String(i).padStart(3, '0')}`, option: 'vote-project', comment: '', recaptchaScore: 0.9, recaptchaAction: 'vote', ipHash: `live-hash-${pid}-${i}` }); };
  addVotes(pKiet._id, 57); addVotes(pEval1._id, 33); addVotes(pEval2b._id, 41); addVotes(pMent1._id, 22);
  await ProjectVote.insertMany(votes, { ordered: false });
  console.log('[VOTE] 1 chien dich ACTIVE + 153 luot binh chon that');

  // ============ PHUC KHAO ============
  await Appeal.create({ projectId: pEval1._id, evaluationRoundId: round3._id, submittedBy: phat._id, reason: 'Điểm chấm vòng chung kết chưa phản ánh đúng chất lượng mô hình thanh toán QR đã triển khai thực tế tại chợ. Đề nghị Ban Tổ chức xem xét đánh giá lại.', evidenceUrls: ['https://drive.ctut.edu.vn/appeal/ctut2026-08.pdf'], status: 'PENDING' });
  await Appeal.create({ projectId: pDone2._id, evaluationRoundId: round3._id, submittedBy: ngoc._id, reason: 'Đề nghị phúc khảo điểm số do có sai sót trong tổng hợp điểm các tiêu chí.', status: 'APPROVED', adminResponse: 'Đã rà soát và điều chỉnh điểm tổng hợp, thông báo kết quả lại cho nhóm.', reviewedBy: admin._id, reviewedAt: daysAgo(30) });
  console.log('[APPEAL] 2 phuc khao (1 PENDING, 1 APPROVED)');

  // ============ YEU CAU DOI THANH VIEN / HUY PHAN CONG ============
  await ProjectMemberChangeRequest.create({ projectId: pKiet._id, requesterId: kiet._id, targetUserId: phat._id, type: MEMBER_CHANGE_REQUEST_TYPE.ADD, status: MEMBER_CHANGE_REQUEST_STATUS.PENDING, reason: 'Bổ sung thành viên phụ trách phần mềm QR cho dự án.' });
  await ProjectMemberChangeRequest.create({ projectId: pMent1._id, requesterId: ha._id, targetUserId: duyen._id, type: MEMBER_CHANGE_REQUEST_TYPE.ADD, status: MEMBER_CHANGE_REQUEST_STATUS.APPROVED, reason: 'Bổ sung thành viên thiết kế giao diện.', responseReason: 'Phù hợp với kế hoạch dự án.', respondedBy: admin._id, respondedAt: daysAgo(4), executedAt: daysAgo(4) });
  await AssignmentCancellationRequest.create({ mentorId: nthilan._id, projectId: pEval1._id, reason: 'Giảng viên quá tải, đề nghị hủy phân công để phân công lại.', status: 'pending' });
  console.log('[REQUEST] 2 doi thanh vien + 1 huy phan cong');

  // ============ HOP THU LIEN HE ============
  await ContactMessage.create({ fullName: 'Phụ huynh Nguyễn Văn Bảy', email: 'phuhuynh.bay@gmail.com', subject: 'Thắc mắc về điều kiện tham gia cuộc thi', message: 'Kính mong Ban Tổ chức cho biết điều kiện tham gia cuộc thi CTUT Startup lần III dành cho sinh viên năm nhất.', status: 'NEW' });
  await ContactMessage.create({ fullName: 'Sinh viên Trần Thị Út', email: 'sv.tran_ut@student.ctuet.edu.vn', subject: 'Không đăng nhập được tài khoản', message: 'Tôi không đăng nhập được tài khoản sinh viên, báo lỗi chưa xác thực email. Mong nhà trường hỗ trợ.', status: 'IN_PROGRESS', adminNote: 'Đang kiểm tra và gửi lại OTP.' });
  await ContactMessage.create({ fullName: 'Doanh nghiệp Lộc Sắc', email: 'tuyendung@lscanttho.vn', subject: 'Hợp tác tài trợ cuộc thi', message: 'Công ty chúng tôi muốn tìm hiểu cơ hội tài trợ và tham gia Ban Giám khảo cuộc thi năm nay.', status: 'RESOLVED', adminNote: 'Đã liên hệ và xác nhận tham gia tài trợ.', resolvedBy: admin._id, resolvedAt: daysAgo(3) });
  console.log('[CONTACT] 3 hop thu (NEW, IN_PROGRESS, RESOLVED)');

  // ============ NHAN THUONG ============
  await RewardClaim.create({ projectId: pDone1._id, submittedBy: an._id, status: 'PENDING', bankName: 'Ngân hàng TMCP Nông nghiệp và Phát triển Nông thôn Việt Nam - Agribank Chi nhánh Cần Thơ', accountNumber: '1234567890123', accountHolder: 'Nguyễn Văn An', submittedAt: daysAgo(40), note: 'Nhận tiền thưởng Giải Nhất CTUT Startup II 2025.' });
  await RewardClaim.create({ projectId: pDone2._id, submittedBy: ngoc._id, status: 'PAID', bankName: 'Ngân hàng TMCP Á Châu - ACB Chi nhánh Cần Thơ', accountNumber: '9876543210987', accountHolder: 'Trần Thị Bích Ngọc', submittedAt: daysAgo(45), note: 'Nhận tiền thưởng Giải Nhì.', reviewedBy: admin._id, reviewedAt: daysAgo(38), reviewNote: 'Đã chi trả.' });
  console.log('[REWARD] 2 nhan thuong (PENDING, PAID)');

  // ============ TIN TUC ============
  const newsItems = [
    { title: 'Kế hoạch tổ chức Cuộc thi Khởi nghiệp Đổi mới Sáng tạo Sinh viên CTUT Startup lần III - Năm 2026', slug: 'ke-hoach-to-chuc-ctut-startup-iii-2026', summary: 'Ban Tổ chức công bố kế hoạch, thể lệ và tiến độ Cuộc thi CTUT Startup lần III, mở đăng ký từ 10/01 đến 30/06/2026.', content: '<p>Ban Tổ chức Cuộc thi trân trọng công bố kế hoạch tổ chức Cuộc thi Khởi nghiệp Đổi mới Sáng tạo Sinh viên CTUT Startup lần III - Năm 2026. Thời gian nhận đăng ký từ ngày 10/01/2026 đến hết ngày 30/06/2026. Đề nghị các nhóm sinh viên theo dõi và đăng ký tham dự đúng thời hạn.</p>', category: 'Thông báo', publishedAt: d('2026-01-10') },
    { title: 'Hướng dẫn nộp bài viết và Poster dự án theo 03 mẫu phiếu đánh giá chính thức', slug: 'huong-dan-nop-bai-viet-poster-2026', summary: 'Hướng dẫn các nhóm hoàn thiện và nộp bài viết tổng hợp, poster dự án theo 03 mẫu phiếu đánh giá quy định.', content: '<p>Ban Tổ chức hướng dẫn các nhóm nộp bài viết tổng hợp và poster dự án theo đúng 03 mẫu phiếu đánh giá chính thức của Trường. Hồ sơ được nộp trực tuyến trên hệ thống trước thời hạn quy định.</p>', category: 'Hướng dẫn', publishedAt: d('2026-09-01') },
    { title: 'Lịch tập huấn Pitching và Cố vấn dự án CTUT Startup 2026', slug: 'lich-tap-huan-pitching-2026', summary: 'Thông báo lịch tập huấn Pitching và cố vấn dự án dành cho các nhóm và Giảng viên cố vấn.', content: '<p>Ban Tổ chức thông báo lịch tập huấn Pitching và cố vấn dự án dành cho các nhóm tham gia CTUT Startup 2026. Thời gian: 15/11/2026, 13:30. Địa điểm: Hội trường A - Cơ sở Cần Thơ. Kính đề nghị các nhóm và Giảng viên cố vấn tham dự đầy đủ, đúng giờ.</p>', category: 'Sự kiện', publishedAt: d('2026-11-05') },
    { title: 'Thông báo mở bình chọn cộng đồng dự án khởi nghiệp CTUT Startup 2026', slug: 'mo-binh-chon-cong-dong-2026', summary: 'Cổng bình chọn cộng đồng chính thức mở, mỗi người bình chọn một lần cho dự án yêu thích.', content: '<p>Ban Tổ chức thông báo chính thức mở cổng bình chọn cộng đồng dành cho các dự án khởi nghiệp CTUT Startup 2026. Mỗi người bình chọn một lần cho dự án yêu thích. Thời gian bình chọn từ ngày 01/11/2026 đến hết ngày 30/11/2026 trên Cổng thông tin của Trường.</p>', category: 'Thông báo', publishedAt: d('2026-11-01') },
  ];
  for (const n of newsItems) await News.create({ ...n, isPublished: true, authorId: admin._id });
  console.log('[NEWS] 4 bai tin PUBLISHED');

  // ============ NOI DUNG CONG KHAI (7 vung) ============
  for (const key of Object.keys(DEFAULT_SITE_CONTENT)) {
    const def = DEFAULT_SITE_CONTENT[key];
    await SiteContent.create({ key, title: def.title || '', subtitle: def.subtitle || '', sections: def.sections || {}, updatedBy: admin._id });
  }
  console.log('[SITE_CONTENT] 7 vung noi dung cong khai');

  // ============ THONG BAO ============
  const notifs = [
    { recipientId: kiet._id, recipientRole: 'student', title: '[Thông báo chính thức] Kế hoạch tổ chức CTUT Startup lần III - Năm 2026', content: 'Ban Tổ chức thông báo kế hoạch tổ chức Cuộc thi Khởi nghiệp Đổi mới Sáng tạo Sinh viên CTUT Startup lần III - Năm 2026, dự kiến khai mạc ngày 10/01/2026 và bế mạc trao giải tháng 12/2026. Đề nghị nhóm sinh viên theo dõi và đăng ký tham dự đúng thời hạn.', type: 'info', isRead: false, link: '/competitions', relatedProjectId: pKiet._id, userId: kiet._id, read: false, metadata: { seed: 'ctut-live' } },
    { recipientId: kiet._id, recipientRole: 'student', title: '[Cố vấn] Mốc tiến độ mới được phân công', content: 'Giảng viên cố vấn TS. Phạm Quốc Bảo đã phân công mốc tiến độ mới cho dự án CTUT-2026-01. Đề nghị nhóm cập nhật tiến độ và nộp minh chứng đúng hạn.', type: 'warning', isRead: false, link: '/student/projects', relatedProjectId: pKiet._id, userId: kiet._id, read: false, metadata: { seed: 'ctut-live' } },
    { recipientId: mqbao._id, recipientRole: 'mentor', title: '[Lịch trình] Lịch tập huấn và cố vấn dự án CTUT Startup', content: 'Ban Tổ chức thông báo lịch tập huấn và cố vấn dành cho Giảng viên cố vấn cùng các nhóm dự án. Thời gian: 15/11/2026, 13:30. Địa điểm: Hội trường A - Cơ sở Cần Thơ.', type: 'warning', isRead: false, link: '/mentor/projects', relatedProjectId: pKiet._id, userId: mqbao._id, read: false, metadata: { seed: 'ctut-live' } },
    { recipientId: jtri._id, recipientRole: 'judge', title: '[Phân công] Phân công chấm điểm vòng Chung kết CTUT Startup 2026', content: 'Ban Tổ chức phân công Quý Thầy/Cô phụ trách chấm điểm các dự án tại vòng Chung kết Cuộc thi CTUT Startup 2026. Kính đề nghị truy cập hệ thống để xác nhận và triển khai chấm điểm theo đúng tiến độ.', type: 'info', isRead: false, link: '/judge/evaluations', relatedProjectId: pEval1._id, userId: jtri._id, read: false, metadata: { seed: 'ctut-live' } },
    { recipientId: admin._id, recipientRole: 'admin', title: '[Chờ phê duyệt] Có hồ sơ dự án mới cần thẩm định', content: 'Hồ sơ dự án CTUT-2026-03 và CTUT-2026-04 đã được nộp và đang chờ Ban Tổ chức phê duyệt. Đề nghị Quý cán bộ truy cập hệ thống để thẩm định và xử lý theo quy trình.', type: 'warning', isRead: false, link: '/admin/projects', relatedProjectId: pSub1._id, userId: admin._id, read: false, metadata: { seed: 'ctut-live' } },
  ];
  const notifCol = mongoose.connection.collection('notifications');
  await notifCol.insertMany(notifs.map((n) => ({ ...n, createdAt: NOW, updatedAt: NOW })), { ordered: false });
  console.log('[NOTIFICATION] 5 thong bao cho 4 vai tro');

  // ============ HOI DONG GIAM KHAO ============
  await JudgingCouncil.create({ name: 'Hội đồng Giám khảo Vòng Chung kết CTUT Startup III 2026', decisionNumber: 'QD-HD-01/2026/CTUT', competitionId: comp2026._id, roundNumber: 3, chairEmail: jtri.email, secretaryEmail: jthao.email, memberEmails: [jkhoa.email, jtrung.email], status: 'ACTIVE', note: 'Hội đồng chấm vòng chung kết.', createdBy: admin._id });
  console.log('[COUNCIL] 1 hoi dong giam khao');

  // ============ AUDIT LOG (25-30 ban ghi, 4 vai tro, 7 ngay gan nhat) ============
  const audit = [];
  const pushAudit = (actor, action, entity, targetId, reason, severity = AUDIT_SEVERITY.INFO, days = 1) => {
    audit.push({ actorId: actor._id, userId: actor._id, actorEmail: actor.email, actorRole: actor.role, action, targetEntity: entity, targetId: targetId || null, reason, severity, ipAddress: '127.0.0.1', timestamp: daysAgo(days), createdAt: daysAgo(days) });
  };
  // ADMIN
  pushAudit(admin, AUDIT_ACTIONS.LOGIN, AUDIT_ENTITIES.USERS, admin._id, 'Đăng nhập vào hệ thống', AUDIT_SEVERITY.INFO, 0.2);
  pushAudit(admin, AUDIT_ACTIONS.CREATE_PROJECT, AUDIT_ENTITIES.PROJECTS, pKiet._id, 'Tạo dự án CTUT-2026-01', AUDIT_SEVERITY.INFO, 6);
  pushAudit(admin, AUDIT_ACTIONS.CHANGE_PROJECT_STATUS, AUDIT_ENTITIES.PROJECTS, pSub1._id, 'Chuyển trạng thái dự án CTUT-2026-03 sang chờ duyệt', AUDIT_SEVERITY.INFO, 3);
  pushAudit(admin, AUDIT_ACTIONS.ASSIGN_MENTOR, AUDIT_ENTITIES.MENTOR_ASSIGNMENTS, pKiet._id, 'Phân công Giảng viên cố vấn cho dự án CTUT-2026-01', AUDIT_SEVERITY.INFO, 5);
  pushAudit(admin, AUDIT_ACTIONS.CREATE_COMPETITION, AUDIT_ENTITIES.COMPETITIONS, comp2026._id, 'Tạo cuộc thi CTUT Startup lần III - Năm 2026', AUDIT_SEVERITY.INFO, 7);
  pushAudit(admin, AUDIT_ACTIONS.CHANGE_RUBRIC, AUDIT_ENTITIES.EVALUATION_RUBRICS, rubrics.ARTICLE._id, 'Kích hoạt bộ tiêu chí Mẫu 01', AUDIT_SEVERITY.INFO, 6.5);
  pushAudit(admin, AUDIT_ACTIONS.CREATE_NEWS, AUDIT_ENTITIES.NEWS, null, 'Đăng tin tức kế hoạch tổ chức cuộc thi', AUDIT_SEVERITY.INFO, 2);
  pushAudit(admin, AUDIT_ACTIONS.SEND_NOTIFICATION, AUDIT_ENTITIES.NOTIFICATIONS, kiet._id, 'Gửi thông báo cho sinh viên', AUDIT_SEVERITY.INFO, 1);
  // STUDENT (ke ca Du Tuan Kiet)
  pushAudit(kiet, AUDIT_ACTIONS.LOGIN, AUDIT_ENTITIES.USERS, kiet._id, 'Đăng nhập vào hệ thống', AUDIT_SEVERITY.INFO, 1);
  pushAudit(kiet, AUDIT_ACTIONS.CREATE_PROJECT, AUDIT_ENTITIES.PROJECTS, pKiet._id, 'Tạo dự án truy xuất nguồn gốc nông sản ĐBSCL', AUDIT_SEVERITY.INFO, 6);
  pushAudit(kiet, AUDIT_ACTIONS.CHANGE_PROJECT_STATUS, AUDIT_ENTITIES.PROJECTS, pKiet._id, 'Nộp hồ sơ dự án CTUT-2026-01', AUDIT_SEVERITY.INFO, 4);
  pushAudit(kiet, AUDIT_ACTIONS.SUBMIT_EVIDENCE, AUDIT_ENTITIES.PROJECT_MILESTONES, m1._id, 'Nộp minh chứng mốc khảo sát nông sản', AUDIT_SEVERITY.INFO, 3);
  pushAudit(kiet, AUDIT_ACTIONS.REQUEST_MEMBER_CHANGE, AUDIT_ENTITIES.PROJECTS, pKiet._id, 'Gửi yêu cầu bổ sung thành viên', AUDIT_SEVERITY.INFO, 1.5);
  pushAudit(an, AUDIT_ACTIONS.LOGIN, AUDIT_ENTITIES.USERS, an._id, 'Đăng nhập vào hệ thống', AUDIT_SEVERITY.INFO, 2);
  pushAudit(ngoc, AUDIT_ACTIONS.CREATE_PROJECT, AUDIT_ENTITIES.PROJECTS, pSub1._id, 'Tạo dự án học tiếng Anh với AI', AUDIT_SEVERITY.INFO, 5);
  pushAudit(ha, AUDIT_ACTIONS.CREATE_PROJECT, AUDIT_ENTITIES.PROJECTS, pMent1._id, 'Tạo dự án cổng việc làm bán thời gian', AUDIT_SEVERITY.INFO, 4.5);
  // MENTOR
  pushAudit(mqbao, AUDIT_ACTIONS.LOGIN, AUDIT_ENTITIES.USERS, mqbao._id, 'Đăng nhập vào hệ thống', AUDIT_SEVERITY.INFO, 1);
  pushAudit(mqbao, AUDIT_ACTIONS.CREATE_MILESTONE, AUDIT_ENTITIES.PROJECT_MILESTONES, m1._id, 'Tạo mốc tiến độ khảo sát nông sản', AUDIT_SEVERITY.INFO, 4);
  pushAudit(mqbao, AUDIT_ACTIONS.UPDATE_MILESTONE, AUDIT_ENTITIES.PROJECT_MILESTONES, m3._id, 'Cập nhật mốc hoàn thiện hệ thống QR', AUDIT_SEVERITY.INFO, 2);
  pushAudit(tvminh, AUDIT_ACTIONS.UPDATE_MILESTONE, AUDIT_ENTITIES.PROJECT_MILESTONES, null, 'Góp ý mốc MVP cổng việc làm', AUDIT_SEVERITY.INFO, 3);
  pushAudit(ldthuy, AUDIT_ACTIONS.CREATE_MILESTONE, AUDIT_ENTITIES.PROJECT_MILESTONES, null, 'Tạo mốc thiết kế robot chăm cây', AUDIT_SEVERITY.INFO, 5);
  // JUDGE
  pushAudit(jtri, AUDIT_ACTIONS.LOGIN, AUDIT_ENTITIES.USERS, jtri._id, 'Đăng nhập vào hệ thống', AUDIT_SEVERITY.INFO, 1);
  pushAudit(jtri, AUDIT_ACTIONS.SUBMIT_EVALUATION_SCORE, AUDIT_ENTITIES.EVALUATION_SUBMISSIONS, pEval1._id, 'Nộp phiếu chấm dự án CTUT-2026-08', AUDIT_SEVERITY.INFO, 2);
  pushAudit(jthao, AUDIT_ACTIONS.SUBMIT_EVALUATION_SCORE, AUDIT_ENTITIES.EVALUATION_SUBMISSIONS, pEval1._id, 'Nộp phiếu chấm dự án CTUT-2026-08', AUDIT_SEVERITY.INFO, 2);
  pushAudit(jkhoa, AUDIT_ACTIONS.ACCEPT_NDA, AUDIT_ENTITIES.USERS, jkhoa._id, 'Đồng ý cam kết bảo mật thông tin', AUDIT_SEVERITY.INFO, 6);
  pushAudit(jtrung, AUDIT_ACTIONS.LOGIN, AUDIT_ENTITIES.USERS, jtrung._id, 'Đăng nhập vào hệ thống', AUDIT_SEVERITY.INFO, 3);
  pushAudit(jphong, AUDIT_ACTIONS.LOGIN, AUDIT_ENTITIES.USERS, jphong._id, 'Đăng nhập vào hệ thống', AUDIT_SEVERITY.INFO, 4);
  await AuditLog.insertMany(audit, { ordered: false });
  console.log('[AUDIT] Da tao', audit.length, 'ban ghi nhat ky tu du 4 vai tro trong 7 ngay gan nhat');

  // ============ TONG KET ============
  const counts = {
    users: await User.countDocuments(), userprofiles: await UserProfile.countDocuments(),
    mentors: await Mentor.countDocuments(), studentwhitelists: await StudentWhitelist.countDocuments(),
    judgewhitelists: await JudgeWhitelist.countDocuments(), catalogitems: await CatalogItem.countDocuments(),
    evaluationrubrics: await EvaluationRubric.countDocuments(), competitions: await Competition.countDocuments(),
    evaluationrounds: await EvaluationRound.countDocuments(), projects: await Project.countDocuments(),
    projectmembers: await ProjectMember.countDocuments(), mentorassignments: await MentorAssignment.countDocuments(),
    projectmilestones: await ProjectMilestone.countDocuments(), milestonecomments: await MilestoneComment.countDocuments(),
    humanevaluations: await HumanEvaluation.countDocuments(), evaluationsubmissions: await EvaluationSubmission.countDocuments(),
    votingcampaigns: await VotingCampaign.countDocuments(), projectvotes: await ProjectVote.countDocuments(),
    appeals: await Appeal.countDocuments(), contactmessages: await ContactMessage.countDocuments(),
    rewardclaims: await RewardClaim.countDocuments(), news: await News.countDocuments(),
    sitecontents: await SiteContent.countDocuments(), notifications: await Notification.countDocuments(),
    judgingcouncils: await JudgingCouncil.countDocuments(), auditlogs: await AuditLog.countDocuments(),
    memberchangerequests: await ProjectMemberChangeRequest.countDocuments(),
    assignmentcancellations: await AssignmentCancellationRequest.countDocuments(),
  };
  console.log('========== TONG SO BAN GHI DA NAP ==========');
  for (const [k, v] of Object.entries(counts)) console.log(`  ${k}: ${v}`);
  console.log('===========================================');
  console.log('[HOAN TAT] Da nap bo du lieu van hanh thuc te CTUT vao sess_db.');
  await mongoose.disconnect();
}

main().catch((e) => { console.error('[LOI]', e); process.exit(1); });