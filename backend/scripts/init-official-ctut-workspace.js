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
const ProjectFeedback = require('../src/models/ProjectFeedback');
const EvaluationRound = require('../src/models/EvaluationRound');
const HumanEvaluation = require('../src/models/HumanEvaluation');
const VotingCampaign = require('../src/models/VotingCampaign');
const ProjectVote = require('../src/models/ProjectVote');
const News = require('../src/models/News');
const Appeal = require('../src/models/Appeal');
const RewardClaim = require('../src/models/RewardClaim');
const Notification = require('../src/models/Notification');

const {
  USER_ROLES, USER_STATUS, AUTH_PROVIDERS, PROJECT_STATUS, PROJECT_LEVEL,
  MILESTONE_STATUS, ASSIGNMENT_STATUS, RUBRIC_STATUS,
} = require('../src/utils/constants');

const PASSWORD = 'Ctut@2026';
const NOW = new Date();

const upsert = (Model, filter, doc) =>
  Model.findOneAndUpdate(filter, { $set: doc }, { upsert: true, new: true, setDefaultsOnInsert: true });

const ensureUser = async (data) => {
  let user = await User.findOne({ email: data.email });
  const isNew = !user;
  if (!user) user = new User({ email: data.email, authProvider: AUTH_PROVIDERS.LOCAL });
  user.role = data.role;
  user.systemRole = data.role;
  user.status = USER_STATUS.ACTIVE;
  user.isEmailVerified = true;
  user.password = PASSWORD;
  user.fullName = data.fullName;
  if (data.studentId) user.studentId = data.studentId; else user.studentId = undefined;
  user.className = data.className || '';
  user.faculty = data.faculty || '';
  if (data.advisorEmail) user.advisorEmail = data.advisorEmail;
  if (data.ndaAccepted !== undefined) {
    user.ndaAccepted = data.ndaAccepted;
    user.ndaAcceptedAt = data.ndaAccepted ? NOW : null;
  }
  if (data.ndaVersion) user.ndaVersion = data.ndaVersion;
  await user.save();
  console.log(`[USER] ${isNew ? 'Tạo' : 'Cập nhật'} ${data.role}: ${data.email}`);
  return user;
};

const ensureProfile = async (user, data) => {
  const doc = {
    userId: user._id,
    email: user.email,
    fullName: data.fullName || user.fullName,
    studentId: data.studentId || '',
    className: data.className || '',
    faculty: data.faculty || '',
    advisorEmail: data.advisorEmail || '',
    bio: data.bio || '',
    phone: data.phone || '',
  };
  await UserProfile.findOneAndUpdate({ userId: user._id }, { $set: doc }, { upsert: true, new: true, setDefaultsOnInsert: true });
};

const ensureWhitelistStudent = async (data) => {
  const exists = await StudentWhitelist.findOne({ email: data.email });
  const doc = { ...data, email: data.email.toLowerCase() };
  if (exists) await StudentWhitelist.findOneAndUpdate({ email: data.email }, { $set: doc }, { new: true });
  else await StudentWhitelist.create(doc);
  console.log(`[WHITELIST-STUDENT] ${exists ? 'Cập nhật' : 'Tạo'}: ${data.email} (MSSV ${data.studentId})`);
};

const ensureWhitelistJudge = async (data) => {
  const exists = await JudgeWhitelist.findOne({ email: data.email });
  const doc = { ...data, email: data.email.toLowerCase(), staffCode: String(data.staffCode).toUpperCase() };
  if (exists) await JudgeWhitelist.findOneAndUpdate({ email: data.email }, { $set: doc }, { new: true });
  else await JudgeWhitelist.create(doc);
  console.log(`[WHITELIST-JUDGE] ${exists ? 'Cập nhật' : 'Tạo'}: ${data.email} (Mã CB ${data.staffCode})`);
};

const ensureMentor = async (user, data) => {
  const exists = await Mentor.findOne({ userId: user._id });
  const doc = { userId: user._id, email: user.email, fullName: data.fullName || user.fullName, expertise: data.expertise || [], fields: data.fields || [], maxProjects: data.maxProjects || 2, status: 'ACTIVE', staffCode: data.staffCode || '', faculty: data.faculty || '', phone: data.phone || '', position: data.position || '' };
  if (exists) await Mentor.findOneAndUpdate({ userId: user._id }, { $set: doc }, { new: true });
  else await Mentor.create(doc);
  console.log(`[MENTOR] ${exists ? 'Cập nhật' : 'Tạo'}: ${user.email}`);
};

const date = (iso) => new Date(iso);

async function main() {
  await mongoose.connect(env.mongoUri);
  const dbName = mongoose.connection.db.databaseName;
  console.log(`[DB] Ket noi ${dbName} tai ${env.mongoUri}`);

  // ============ 1. TAI KHOAN 4 VAI TRO ============
  const adminNew = await ensureUser({
    email: 'admin.sess@ctuet.edu.vn', role: USER_ROLES.ADMIN, fullName: 'Quan tri vien SESS CTUT',
    faculty: 'Bo Xu ly Dieu hanh', className: '', advisorEmail: '',
  });
  const sv1 = await ensureUser({
    email: 'sv.nguyenvanan@student.ctuet.edu.vn', role: USER_ROLES.STUDENT, fullName: 'Nguyen Van An',
    studentId: '2200101', className: 'CNTT K22A', faculty: 'Khoa Cong nghe Thong tin',
    advisorEmail: 'cvht.cntt@ctuet.edu.vn',
  });
  const sv2 = await ensureUser({
    email: 'sv.tranthibich@student.ctuet.edu.vn', role: USER_ROLES.STUDENT, fullName: 'Tran Thi Bich Ngoc',
    studentId: '2200205', className: 'KTCT K22B', faculty: 'Khoa Ky thuat - Cong nghe',
    advisorEmail: 'cvht.ktct@ctuet.edu.vn',
  });
  const sv3 = await ensureUser({
    email: 'sv.leminhhoang@student.ctuet.edu.vn', role: USER_ROLES.STUDENT, fullName: 'Le Minh Hoang',
    studentId: '2200318', className: 'QLCT K22C', faculty: 'Khoa Quan ly Cong nghiep',
    advisorEmail: 'cvht.qlct@ctuet.edu.vn',
  });
  const mentor1 = await ensureUser({
    email: 'mentor.phamquocbao@ctuet.edu.vn', role: USER_ROLES.MENTOR, fullName: 'TS. Pham Quoc Bao',
    faculty: 'Khoa Cong nghe Thong tin', advisorEmail: '',
  });
  const mentor2 = await ensureUser({
    email: 'mentor.nguyenthilan@ctuet.edu.vn', role: USER_ROLES.MENTOR, fullName: 'ThS. Nguyen Thi Lan',
    faculty: 'Khoa Ky thuat - Cong nghe', advisorEmail: '',
  });
  const judge1 = await ensureUser({
    email: 'judge.huynhminhtri@ctuet.edu.vn', role: USER_ROLES.JUDGE, fullName: 'PGS.TS. Huynh Minh Tri',
    ndaAccepted: true, ndaVersion: 'NDA-CTUT-v1.0',
  });
  const judge2 = await ensureUser({
    email: 'judge.vothithao@ctuet.edu.vn', role: USER_ROLES.JUDGE, fullName: 'ThS. Vo Thi Thanh Thao',
    ndaAccepted: false,
  });

  await ensureProfile(adminNew, { fullName: 'Quan tri vien SESS CTUT' });
  await ensureProfile(sv1, { fullName: 'Nguyen Van An', studentId: '2200101', className: 'CNTT K22A', faculty: 'Khoa Cong nghe Thong tin', advisorEmail: 'cvht.cntt@ctuet.edu.vn', bio: 'Sinh vien nam khoa Cong nghe Thong tin, du an IoT nong nghiep.', phone: '0901000101' });
  await ensureProfile(sv2, { fullName: 'Tran Thi Bich Ngoc', studentId: '2200205', className: 'KTCT K22B', faculty: 'Khoa Ky thuat - Cong nghe', advisorEmail: 'cvht.ktct@ctuet.edu.vn', bio: 'Sinh vien nu khoa Ky thuat Cong nghe, du an blockchain nguon goc nong san.', phone: '0901000205' });
  await ensureProfile(sv3, { fullName: 'Le Minh Hoang', studentId: '2200318', className: 'QLCT K22C', faculty: 'Khoa Quan ly Cong nghiep', advisorEmail: 'cvht.qlct@ctuet.edu.vn', bio: 'Sinh vien khoa Quan ly Cong nghiep, du an sao nang luong mat troi.', phone: '0901000318' });
  await ensureProfile(mentor1, { fullName: 'TS. Pham Quoc Bao', faculty: 'Khoa Cong nghe Thong tin', bio: 'Chuyen mon: IoT, he nhung, nong nghiep thong minh.', phone: '0911000101' });
  await ensureProfile(mentor2, { fullName: 'ThS. Nguyen Thi Lan', faculty: 'Khoa Ky thuat - Cong nghe', bio: 'Chuyen mon: Blockchain, nguon goc hang hoa, an toan thong tin.', phone: '0911000205' });
  await ensureProfile(judge1, { fullName: 'PGS.TS. Huynh Minh Tri', bio: 'Giam khoa Kien truc Thong tin, da ky NDA.', phone: '0921000001' });
  await ensureProfile(judge2, { fullName: 'ThS. Vo Thi Thanh Thao', bio: 'Chuyen mon: AI, phan loai rac thai, chua ky NDA.', phone: '0921000002' });

  await ensureWhitelistStudent({ email: 'sv.nguyenvanan@student.ctuet.edu.vn', studentId: '2200101', fullName: 'Nguyen Van An', className: 'CNTT K22A', faculty: 'Khoa Cong nghe Thong tin', advisorEmail: 'cvht.cntt@ctuet.edu.vn', isImported: true });
  await ensureWhitelistStudent({ email: 'sv.tranthibich@student.ctuet.edu.vn', studentId: '2200205', fullName: 'Tran Thi Bich Ngoc', className: 'KTCT K22B', faculty: 'Khoa Ky thuat - Cong nghe', advisorEmail: 'cvht.ktct@ctuet.edu.vn', isImported: true });
  await ensureWhitelistStudent({ email: 'sv.leminhhoang@student.ctuet.edu.vn', studentId: '2200318', fullName: 'Le Minh Hoang', className: 'QLCT K22C', faculty: 'Khoa Quan ly Cong nghiep', advisorEmail: 'cvht.qlct@ctuet.edu.vn', isImported: true });
  await ensureWhitelistJudge({ email: 'judge.huynhminhtri@ctuet.edu.vn', staffCode: 'GV-HMT-01', fullName: 'PGS.TS. Huynh Minh Tri', faculty: 'Khoa Kien truc Thong tin', phone: '0921000001', isImported: true });
  await ensureWhitelistJudge({ email: 'judge.vothithao@ctuet.edu.vn', staffCode: 'GV-VTT-02', fullName: 'ThS. Vo Thi Thanh Thao', faculty: 'Khoa Cong nghe Thong tin', phone: '0921000002', isImported: true });

  await ensureMentor(mentor1, { fullName: 'TS. Pham Quoc Bao', expertise: ['IoT', 'He nhung', 'Nong nghiep thong minh'], fields: ['CNTT', 'Nong nghiep'], staffCode: 'GV-PQB-01', faculty: 'Khoa Cong nghe Thong tin', position: 'Truong khoa Cong nghe Thong tin' });
  await ensureMentor(mentor2, { fullName: 'ThS. Nguyen Thi Lan', expertise: ['Blockchain', 'Nguon goc hang hoa'], fields: ['KTCT', 'Thương mai dien tu'], staffCode: 'GV-NTL-02', faculty: 'Khoa Ky thuat - Cong nghe', position: 'Pho khoa Ky thuat Cong nghe' });

  // ============ 2. DANH MUC ============
  const catalogs = [
    { type: 'PROJECT_CATEGORY', code: 'IT_AI', name: 'CNTT & AI', description: 'Du an thuoc linh va cong nghe thong tin va tri tue nhan tao.', displayOrder: 1 },
    { type: 'PROJECT_CATEGORY', code: 'AGRI', name: 'Nong nghiep cong nghe cao', description: 'Du an ung dung cong nghe cao vao san xuat nong nghiep.', displayOrder: 2 },
    { type: 'PROJECT_CATEGORY', code: 'ECOM', name: 'Thuong mai dien tu', description: 'Du an san thuong mai dien tu, ban hang va dich vu truc tuyen.', displayOrder: 3 },
    { type: 'PROJECT_CATEGORY', code: 'EDU', name: 'Giao duc', description: 'Du an cong nghe giao duc va hoc tap truc tuyen.', displayOrder: 4 },
    { type: 'PROJECT_CATEGORY', code: 'ENV_TOUR', name: 'Môi trường & Du lịch', description: 'Du an bao ve moi truong va du lich ben vung.', displayOrder: 5 },
    { type: 'FACULTY', code: 'CNTT', name: 'Khoa Cong nghe Thong tin', description: 'Khoa Cong nghe Thong tin.', displayOrder: 1 },
    { type: 'FACULTY', code: 'CK', name: 'Khoa Co Khi', description: 'Khoa Co Khi.', displayOrder: 2 },
    { type: 'FACULTY', code: 'DDT', name: 'Khoa Dien - Dien tu', description: 'Khoa Dien - Dien tu.', displayOrder: 3 },
    { type: 'FACULTY', code: 'QTKD', name: 'Khoa Quan tri Kinh Doanh', description: 'Khoa Quan tri Kinh Doanh.', displayOrder: 4 },
    { type: 'FACULTY', code: 'QLCT', name: 'Khoa Quan ly Cong nghiep', description: 'Khoa Quan ly Cong nghiep.', displayOrder: 5 },
    { type: 'FACULTY', code: 'KTCT', name: 'Khoa Ky thuat - Cong nghe', description: 'Khoa Ky thuat - Cong nghe.', displayOrder: 6 },
    { type: 'EVIDENCE_TYPE', code: 'PITCH_DECK', name: 'Pitch Deck PDF', description: 'Binh luan thuan minh du an dung file PDF.', allowedExtensions: ['pdf'], maxSizeMb: 10, displayOrder: 1 },
    { type: 'EVIDENCE_TYPE', code: 'VIDEO_PITCH', name: 'Video Pitching', description: 'Video gioi thieu va pitch du an khoi nghiep.', allowedExtensions: ['mp4', 'mov'], maxSizeMb: 100, displayOrder: 2 },
    { type: 'EVIDENCE_TYPE', code: 'POSTER', name: 'Poster di thi', description: 'Bang poster gioi thieu du an thi dau.', allowedExtensions: ['png', 'jpg', 'pdf'], maxSizeMb: 20, displayOrder: 3 },
    { type: 'EVIDENCE_TYPE', code: 'FINANCIAL', name: 'Kế hoạch tài chính', description: 'Tai lieu du toan va ke hoach tai chinh du an.', allowedExtensions: ['xlsx', 'pdf'], maxSizeMb: 20, displayOrder: 4 },
  ];
  for (const c of catalogs) await upsert(CatalogItem, { type: c.type, code: c.code }, { ...c, createdBy: adminNew._id, updatedBy: adminNew._id });
  console.log('[CATALOG] Upsert', catalogs.length, 'danh muc');

  // ============ 3. BO TIEU CHI ============
  let rubric = await upsert(EvaluationRubric, { name: 'Tieu chi danh gia du an khoi nghiep CTUT' }, {
    name: 'Tieu chi danh gia du an khoi nghiep CTUT',
    description: 'Bo tieu chi danh gia toan dien cho cac du an khoi nghiep sinh vien tham gia SESS CTUT.',
    version: 1,
    status: RUBRIC_STATUS.ACTIVE,
    criteria: [
      { name: 'Y tuong', description: 'Tinh moi me va dot pha cua y tuong khoi nghiep.', weight: 25, minScore: 0, maxScore: 10, order: 1 },
      { name: 'Ky thuat', description: 'Chat luong va khang nang thuc hien cua giai phap ky thuat.', weight: 25, minScore: 0, maxScore: 10, order: 2 },
      { name: 'Thuc te', description: 'Tinh khang thi va ung dung thuc te cua du an.', weight: 20, minScore: 0, maxScore: 10, order: 3 },
      { name: 'Trinh bay', description: 'Chat luong trinh bay, pitch deck va tai lieu dinh kem.', weight: 15, minScore: 0, maxScore: 10, order: 4 },
      { name: 'Tac dong xa hoi', description: 'Tac dong va lop ket qua mang lai cho cong dong.', weight: 15, minScore: 0, maxScore: 10, order: 5 },
    ],
    totalWeight: 100,
    createdBy: adminNew._id,
  });
  if (!rubric.rootRubricId) {
    rubric.rootRubricId = rubric._id;
    await rubric.save();
  }
  const criterionIds = rubric.criteria.map((c) => c._id);
  console.log('[RUBRIC] Tao bo tieu chi ACTIVE, trong so =', rubric.criteria.reduce((s, c) => s + c.weight, 0), '%');

  // ============ 4. CUOC THI ============
  await upsert(Competition, { code: 'SESS-2025' }, {
    code: 'SESS-2025',
    name: 'Cuong thi Y tuong Khoi nghiep Sinh vien CTUT 2025',
    slug: 'sess-2025',
    season: '2025-2026',
    status: PROJECT_STATUS.COMPLETED,
    isPublic: true,
    description: 'Cuong thi Y tuong Khoi nghiep Sinh vien CTUT 2025 da chot ket, vinh danh cac duan xuat sac cua muc giai.',
    rules: 'Doi nhom 2-5 sinh vien, nop ho so du an theo quy trinh, tham gia vong so khoi va vong chung ket.',
    categories: ['IT_AI', 'AGRI', 'ECOM', 'EDU', 'ENV_TOUR'],
    prizes: [
      { rank: 'Giai Nhất', name: 'Giai Nhất', cashAmount: 30000000, description: 'Tien thuong va giay chung nhan.' },
      { rank: 'Giai Nhi', name: 'Giai Nhi', cashAmount: 20000000, description: 'Tien thuong va giay chung nhan.' },
      { rank: 'Giai Ba', name: 'Giai Ba', cashAmount: 10000000, description: 'Tien thuong va giay chung nhan.' },
    ],
    registrationOpenAt: date('2025-01-10'), registrationCloseAt: date('2025-06-30'),
    votingOpenAt: date('2025-07-01'), votingCloseAt: date('2025-08-31'),
    resultAnnouncedAt: date('2025-09-15'),
    createdBy: adminNew._id, updatedBy: adminNew._id,
  });
  const comp2026 = await upsert(Competition, { code: 'SESS-2026' }, {    code: 'SESS-2026',
    name: 'Cuong thi Khoi nghiep Doi moi Sang tao Sinh vien CTUT 2026',
    slug: 'sess-2026',
    season: '2026-2027',
    status: PROJECT_STATUS.OPEN,
    isPublic: true,
    description: 'Cuong thi Khoi nghiep Doi moi Sang tao Sinh vien CTUT 2026 la san choi cho cac nhom sinh vien do tuong, xay dang mo hinh va pitch du an khoi nghiep.',
    rules: 'Doi nhom 2-5 sinh vien, nop ho so du an theo quy trinh, tham gia vong so khoi va vong chung ket.',
    categories: ['IT_AI', 'AGRI', 'ECOM', 'EDU', 'ENV_TOUR'],
    prizes: [
      { rank: 'Giai Nhất', name: 'Giai Nhất', cashAmount: 30000000, description: 'Tien thuong va giay chung nhan.' },
      { rank: 'Giai Nhi', name: 'Giai Nhi', cashAmount: 20000000, description: 'Tien thuong va giay chung nhan.' },
      { rank: 'Giai Ba', name: 'Giai Ba', cashAmount: 10000000, description: 'Tien thuong va giay chung nhan.' },
    ],
    registrationOpenAt: date('2026-01-10'), registrationCloseAt: date('2026-06-30'),
    votingOpenAt: date('2026-10-01'), votingCloseAt: date('2026-12-31'),
    resultAnnouncedAt: null,
    createdBy: adminNew._id, updatedBy: adminNew._id,
  });
  await upsert(Competition, { code: 'SESS-KHOA-2026' }, {
    code: 'SESS-KHOA-2026',
    name: 'Cuong thi Y tuong Cong nghe Xanh cap Khoa CTUT 2026',
    slug: 'sess-khoa-2026',
    season: '2026-2027',
    status: PROJECT_STATUS.UPCOMING,
    isPublic: true,
    description: 'Cuong thi Y tuong Cong nghe Xanh cap Khoa CTUT 2026 cho cac du an cap khoa.',
    rules: 'Doi nhom sinh vien cung khoa, nop y tuong, danh gia o cap khoa trinh tien cap truong.',
    categories: ['IT_AI', 'AGRI', 'ECOM', 'EDU', 'ENV_TOUR'],
    prizes: [],
    registrationOpenAt: date('2027-01-05'), registrationCloseAt: date('2027-02-28'),
    votingOpenAt: null, votingCloseAt: null,
    resultAnnouncedAt: null,
    createdBy: adminNew._id, updatedBy: adminNew._id,
  });
  console.log('[COMPETITION] Upsert 3 cuong thi: SESS-2025 COMPLETED, SESS-2026 OPEN, SESS-KHOA-2026 UPCOMING');

  // ============ 5. DU AN SESS-2026 ============
  const projDoc = (code, data) => ({
    code, title: data.title, name: data.title, category: data.category, field: data.category,
    abstract: data.abstract, description: data.abstract, problemStatement: data.problemStatement || '', solution: data.solution || '',
    businessModel: data.businessModel || '', faculty: data.faculty, competitionId: data.competitionId, competitionTitle: data.competitionTitle,
    currentVersion: data.version || 1, version: data.version || 1, status: data.status, level: data.level,
    ownerId: data.ownerId, judges: data.judges || [], needsAdminReview: data.needsAdminReview || false,
    adminReviewReason: data.adminReviewReason || '', leaderInfo: data.leaderInfo || {},
    advisorInfo: data.advisorInfo || {},
  });

  const p1 = await upsert(Project, { code: 'SESS-2026-001' }, projDoc('SESS-2026-001', {
    title: 'He thong IoT Quan trac Do man va Tuoi thong minh vung Dong Bang Song Cuu Long',
    category: 'AGRI', faculty: 'Khoa Cong nghe Thong tin',
    abstract: 'He thong cam bien do nuong, do man va tuoi thong minh ung dung IoT cho vung Dong Bang Song Cuu Long.',
    problemStatement: 'Nong dan vung Dong Bang Song Cuu Long gap kho khan trong quan tac do man nuong va tuoi cay gia dinh.',
    solution: 'Mang cam bien IoT ket noi trung dam dieu khien he thong tuoi dong goi ung dung di dong.',
    businessModel: 'Ban cam ben va dich vu ket noi thu gia nong dan.',
    competitionId: 'SESS-2026', competitionTitle: 'Cuong thi Khoi nghiep Doi moi Sang tao Sinh vien CTUT 2026',
    version: 2, status: PROJECT_STATUS.APPROVED, level: PROJECT_LEVEL.UNIVERSITY,
    ownerId: sv1._id,
    judges: [judge1._id, judge2._id],
    leaderInfo: { fullName: 'Nguyen Van An', studentId: '2200101', className: 'CNTT K22A', faculty: 'Khoa Cong nghe Thong tin', email: 'sv.nguyenvanan@student.ctuet.edu.vn' },
    advisorInfo: { hasAdvisor: true, fullName: 'TS. Pham Quoc Bao', email: 'mentor.phamquocbao@ctuet.edu.vn' },
  }));
  const p2 = await upsert(Project, { code: 'SESS-2026-002' }, projDoc('SESS-2026-002', {
    title: 'Nền tảng Truy xuất Nguồn gốc Nông sản Cần Thơ bằng QR & Blockchain',
    category: 'AGRI', faculty: 'Khoa Ky thuat - Cong nghe',
    abstract: 'Nen platfrom kiem tra nguon goc nong san Can Tho bang ma QR va chuoi Blockchain.',
    problemStatement: 'Tieu duong khong ro nguon goc, khach hang kho kiem tra chat luong nong san.',
    solution: 'The hien QR code tuong ung voi ghi khoi luu thong tin tren Blockchain.',
    businessModel: 'Phi dich vu kiem tra nguon goc cho co so xuc tien.',
    competitionId: 'SESS-2026', competitionTitle: 'Cuong thi Khoi nghiep Doi moi Sang tao Sinh vien CTUT 2026',
    version: 1, status: PROJECT_STATUS.APPROVED, level: PROJECT_LEVEL.UNIVERSITY,
    ownerId: sv2._id,
    judges: [judge1._id],
    leaderInfo: { fullName: 'Tran Thi Bich Ngoc', studentId: '2200205', className: 'KTCT K22B', faculty: 'Khoa Ky thuat - Cong nghe', email: 'sv.tranthibich@student.ctuet.edu.vn' },
    advisorInfo: { hasAdvisor: true, fullName: 'ThS. Nguyen Thi Lan', email: 'mentor.nguyenthilan@ctuet.edu.vn' },
  }));
  const p3 = await upsert(Project, { code: 'SESS-2026-003' }, projDoc('SESS-2026-003', {
    title: 'Ung dung AI Phan loai Rac thai Nhua Hoc duong EcoCTUT',
    category: 'ENV_TOUR', faculty: 'Khoa Cong nghe Thong tin',
    abstract: 'Ung dung nhan dang hinh anh AI phan loai rac thai nhua o truong hoc.',
    problemStatement: 'Rac thai nhua o truong hoc chua duoc phan loai chinh xac, tai phai tai chai.',
    solution: 'Mang AI nhan dang hinh anh phan loai rac thai, ke hoach giai nhua.',
    businessModel: 'Hop dong dich vu voi cac truong hoc.',
    competitionId: 'SESS-2026', competitionTitle: 'Cuong thi Khoi nghiep Doi moi Sang tao Sinh vien CTUT 2026',
    version: 1, status: PROJECT_STATUS.APPROVED, level: PROJECT_LEVEL.UNIVERSITY,
    ownerId: sv1._id,
    judges: [judge1._id],
    leaderInfo: { fullName: 'Nguyen Van An', studentId: '2200101', className: 'CNTT K22A', faculty: 'Khoa Cong nghe Thong tin', email: 'sv.nguyenvanan@student.ctuet.edu.vn' },
    advisorInfo: { hasAdvisor: true, fullName: 'TS. Pham Quoc Bao', email: 'mentor.phamquocbao@ctuet.edu.vn' },
  }));
  const p4 = await upsert(Project, { code: 'SESS-2026-004' }, projDoc('SESS-2026-004', {
    title: 'Thiet bi Say Nong san Nang luong Mat troi Thong minh',
    category: 'AGRI', faculty: 'Khoa Quan ly Cong nghiep',
    abstract: 'Thiet bi say nong san su dung nang luong mat troi, dieu khien thong minh.',
    problemStatement: 'Nong dan thieu thiet bi say nong san gia re, tieu nang luong.',
    solution: 'Say nang luong mat troi dieu khien nhiet do do am tu dong.',
    businessModel: 'Ban thiet bi va bao tri cho nong dan.',
    competitionId: 'SESS-2026', competitionTitle: 'Cuong thi Khoi nghiep Doi moi Sang tao Sinh vien CTUT 2026',
    version: 1, status: PROJECT_STATUS.SUBMITTED, level: PROJECT_LEVEL.FACULTY,
    ownerId: sv3._id,
    needsAdminReview: true,
    adminReviewReason: 'Ho so moi nop, chua duyet. Admin chuan hien thoi thu tet duyet ho so.',
    leaderInfo: { fullName: 'Le Minh Hoang', studentId: '2200318', className: 'QLCT K22C', faculty: 'Khoa Quan ly Cong nghiep', email: 'sv.leminhhoang@student.ctuet.edu.vn' },
    advisorInfo: { hasAdvisor: false },
  }));
  console.log('[PROJECT] Upsert 4 du an SESS-2026 (P1 APPROVED, P2 APPROVED, P3 APPROVED, P4 SUBMITTED cho duyet)');

  // DU AN SESS-2025 (da chot giai)
  const s1 = await upsert(Project, { code: 'SESS-2025-001' }, projDoc('SESS-2025-001', {
    title: 'San Nong san Sach Ket noi Nong dan Can Tho',
    category: 'AGRI', faculty: 'Khoa Cong nghe Thong tin',
    abstract: 'San giao dich ket noi nong san sach nong dan Can Tho voi tieu su dung.',
    problemStatement: 'Nong san sach kho tien tieu su, nong dan ban yeu kiep.',
    solution: 'San web/app ho tro traceability, ket truc tiep nong dan va nguoi tieu dung.',
    businessModel: 'Phi giao dich san va dich vu ket noi.',
    competitionId: 'SESS-2025', competitionTitle: 'Cuong thi Y tuong Khoi nghiep Sinh vien CTUT 2025',
    version: 1, status: PROJECT_STATUS.COMPLETED, level: PROJECT_LEVEL.UNIVERSITY,
    ownerId: sv1._id,
    award: { rank: 'Giai Nhất', prizeName: 'Giai Nhất Cuong thi SESS 2025', cashAmount: 30000000, certificateCode: 'CTUT-2025-GN-001', awardedAt: date('2025-09-15'), decisionNumber: 'QD-01/2025/CTUT' },
    leaderInfo: { fullName: 'Nguyen Van An', studentId: '2200101', className: 'CNTT K22A', faculty: 'Khoa Cong nghe Thong tin', email: 'sv.nguyenvanan@student.ctuet.edu.vn' },
  }));
  const s2 = await upsert(Project, { code: 'SESS-2025-002' }, projDoc('SESS-2025-002', {
    title: 'Quan ly Nha may Say Nong san Nho bang IoT',
    category: 'AGRI', faculty: 'Khoa Ky thuat - Cong nghe',
    abstract: 'Giai phap quan ly nha may say nong san nho bang cam bien IoT.',
    problemStatement: 'Nha may say nho khong co he thong quan ly nhiet do do am tu dong.',
    solution: 'Cam bien IoT dieu khien may say, bao cao so lieu thuc te.',
    businessModel: 'Ban thiet bi va dich vu lap dat.',
    competitionId: 'SESS-2025', competitionTitle: 'Cuong thi Y tuong Khoi nghiep Sinh vien CTUT 2025',
    version: 1, status: PROJECT_STATUS.COMPLETED, level: PROJECT_LEVEL.UNIVERSITY,
    ownerId: sv2._id,
    award: { rank: 'Giai Nhi', prizeName: 'Giai Nhi Cuong thi SESS 2025', cashAmount: 20000000, certificateCode: 'CTUT-2025-GN-002', awardedAt: date('2025-09-15'), decisionNumber: 'QD-01/2025/CTUT' },
    leaderInfo: { fullName: 'Tran Thi Bich Ngoc', studentId: '2200205', className: 'KTCT K22B', faculty: 'Khoa Ky thuat - Cong nghe', email: 'sv.tranthibich@student.ctuet.edu.vn' },
  }));
  const s3 = await upsert(Project, { code: 'SESS-2025-003' }, projDoc('SESS-2025-003', {
    title: 'Thiet bi Bon Phan Tu dong Cho Vuon Nha O',
    category: 'ENV_TOUR', faculty: 'Khoa Quan ly Cong nghiep',
    abstract: 'Thiet bo bon phan tu dong nho cho vườn nha o.',
    problemStatement: 'Gia dinh khong co thiet bi bon phan tu dong cho cau cay nha o.',
    solution: 'Thiet bo bon phan tu dong dieu khien qua app di dong.',
    businessModel: 'Ban thiet bo gia dinh.',
    competitionId: 'SESS-2025', competitionTitle: 'Cuong thi Y tuong Khoi nghiep Sinh vien CTUT 2025',
    version: 1, status: PROJECT_STATUS.COMPLETED, level: PROJECT_LEVEL.UNIVERSITY,
    ownerId: sv3._id,
    award: { rank: 'Giai Ba', prizeName: 'Giai Ba Cuong thi SESS 2025', cashAmount: 10000000, certificateCode: 'CTUT-2025-GN-003', awardedAt: date('2025-09-15'), decisionNumber: 'QD-01/2025/CTUT' },
    leaderInfo: { fullName: 'Le Minh Hoang', studentId: '2200318', className: 'QLCT K22C', faculty: 'Khoa Quan ly Cong nghiep', email: 'sv.leminhhoang@student.ctuet.edu.vn' },
  }));
  console.log('[PROJECT] Upsert 3 du an SESS-2025 COMPLETED (Giai Nhat/Nhi/Ba)');

  // ============ 6. THANH VIEN DU AN ============
  const ensureMember = async (project, user, role) => {
    const exists = await ProjectMember.findOne({ projectId: project._id, userId: user._id });
    const doc = { projectId: project._id, userId: user._id, email: user.email, role, status: 'ACCEPTED', invitedBy: adminNew._id, joinedAt: NOW };
    if (exists) await ProjectMember.findOneAndUpdate({ projectId: project._id, userId: user._id }, { $set: doc }, { new: true });
    else await ProjectMember.create(doc);
    console.log(`[MEMBER] ${exists ? 'Cap nhat' : 'Tao'}: ${user.email} -> ${project.code} (${role})`);
  };
  await ensureMember(p1, sv1, 'OWNER');
  await ensureMember(p1, sv3, 'MEMBER');
  await ensureMember(p2, sv2, 'OWNER');
  await ensureMember(p3, sv1, 'OWNER');
  await ensureMember(p4, sv3, 'OWNER');
  await ensureMember(s1, sv1, 'OWNER');
  await ensureMember(s2, sv2, 'OWNER');
  await ensureMember(s3, sv3, 'OWNER');

  // ============ 7. PHAN CONG MENTOR ============
  const ensureAssignment = async (project, mentor, assignedBy) => {
    const exists = await MentorAssignment.findOne({ projectId: project._id, mentorId: mentor._id });
    const doc = { projectId: project._id, mentorId: mentor._id, assignedBy: assignedBy._id, status: ASSIGNMENT_STATUS.ASSIGNED, assignedAt: NOW, startedAt: NOW, note: '' };
    if (exists) await MentorAssignment.findOneAndUpdate({ projectId: project._id, mentorId: mentor._id }, { $set: doc }, { new: true });
    else await MentorAssignment.create(doc);
    console.log(`[ASSIGNMENT] ${exists ? 'Cap nhat' : 'Tao'}: ${mentor.email} -> ${project.code}`);
  };
  await ensureAssignment(p1, mentor1, adminNew);
  await ensureAssignment(p2, mentor2, adminNew);
  await ensureAssignment(p3, mentor1, adminNew);

  // ============ 8. MOC TIEN DO + MINH CHUNG + GOP Y ============
  const ensureMilestone = async (project, creator, data) => {
    const exists = await ProjectMilestone.findOne({ projectId: project._id, title: data.title });
    const doc = {
      projectId: project._id, createdBy: creator._id, title: data.title, description: data.description,
      startDate: data.startDate, dueDate: data.dueDate, status: data.status || MILESTONE_STATUS.COMPLETED,
      evidence: data.evidence || {},
    };
    if (exists) await ProjectMilestone.findOneAndUpdate({ projectId: project._id, title: data.title }, { $set: doc }, { new: true });
    else await ProjectMilestone.create(doc);
    console.log(`[MILESTONE] ${exists ? 'Cap nhat' : 'Tao'}: ${data.title} (${project.code})`);
  };
  const ensureFeedback = async (project, mentor, content) => {
    const exists = await ProjectFeedback.findOne({ projectId: project._id, mentorId: mentor._id, content });
    if (exists) { console.log(`[FEEDBACK] Da co: ${project.code}`); return; }
    await ProjectFeedback.create({ projectId: project._id, mentorId: mentor._id, content });
    console.log('[FEEDBACK] Tao gop y mentor cho', project.code);
  };

  await ensureMilestone(p1, sv1, {
    title: 'Lap dat he thong cam bien do man va ket noi IoT trung tam',
    description: 'Lap cam bien do nuong, do man, ket noi trung dam dieu khien IoT.',
    startDate: date('2026-09-01'), dueDate: date('2026-10-05'),
    status: MILESTONE_STATUS.COMPLETED,
    evidence: { submittedBy: sv1._id, url: 'https://drive.ctut.edu.vn/ev/sess2026-p1-m1.pdf', fileName: 'bao-cao-moc-1.pdf', note: 'Minh chung lap dat cam bien xong', submittedAt: date('2026-10-06'), isLate: false },
  });
  await ensureMilestone(p1, sv1, {
    title: 'Phat tai ung dung dieu khien tuoi thong minh',
    description: 'Ung dung di dong dieu khien he thong tuoi theo do am nuong thuc te.',
    startDate: date('2026-10-07'), dueDate: date('2026-10-25'),
    status: MILESTONE_STATUS.COMPLETED,
    evidence: { submittedBy: sv1._id, url: 'https://drive.ctut.edu.vn/ev/sess2026-p1-m2.apk', fileName: 'app-tuoi.apk', note: 'Minh chung app dieu khien tuoi', submittedAt: date('2026-10-26'), isLate: false },
  });
  await ensureFeedback(p1, mentor1, 'Minh chung 2 moc chuan, co the chay thuc te muc tiep. De nghi cap nhat tai lieu ke hoach kinh doanh.');
  await ensureFeedback(p1, mentor1, 'Cam on doi da hoan thanh mang demo. De nghi sua loi mat mang cam bien o giai doan 2.');

  await ensureMilestone(p2, sv2, {
    title: 'Xay dung ma QR va ghi nguon goc Blockchain',
    description: 'Sinh ma QR voi trang thong tin, luu nguon goc len chuoi Blockchain.',
    startDate: date('2026-09-10'), dueDate: date('2026-10-20'),
    status: MILESTONE_STATUS.COMPLETED,
    evidence: { submittedBy: sv2._id, url: 'https://drive.ctut.edu.vn/ev/sess2026-p2-m1.pdf', fileName: 'blockchain-demo.pdf', note: 'Minh chung demo blockchain', submittedAt: date('2026-10-21'), isLate: false },
  });
  await ensureFeedback(p2, mentor2, 'Demo Blockchain chuan, co the tinh tien mo rong nguon goc.');

  await ensureMilestone(p3, sv1, {
    title: 'Tap huan mo hinh AI phan loai rac thai',
    description: 'Tap huan mo hinh nhan dang hinh anh phan loai rac thai nhua.',
    startDate: date('2026-09-15'), dueDate: date('2026-10-18'),
    status: MILESTONE_STATUS.COMPLETED,
    evidence: { submittedBy: sv1._id, url: 'https://drive.ctut.edu.vn/ev/sess2026-p3-m1.ipynb', fileName: 'ai-training.ipynb', note: 'Minh chung mo hinh AI da tap huan', submittedAt: date('2026-10-19'), isLate: false },
  });
  await ensureFeedback(p3, mentor1, 'Mo hinh AI co chuan do chinh xac, de nghia bo sung tap du lieu rac nhua truong hoc.');

  // ============ 9. VONG DANH GIA + PHIEU CHAM ============
  const round = await upsert(EvaluationRound, { roundNumber: 1, roundName: 'Vong chung ket SESS 2026' }, {
    roundNumber: 1,
    roundName: 'Vong chung ket SESS 2026',
    rubricId: rubric._id,
    competitionId: comp2026._id,
    stageType: 'FINAL',
    status: 'CLOSED',
    description: 'Vong chung ket danh gia 3 duan duyet cua SESS 2026.',
    submissionOpenAt: date('2026-08-01'), submissionCloseAt: date('2026-10-31'),
    scoringOpenAt: date('2026-10-01'), scoringCloseAt: date('2026-11-20'),
    isActive: false, isPublished: true, publishedAt: date('2026-11-21'),
    createdBy: adminNew._id, updatedBy: adminNew._id,
  });
  console.log('[ROUND] Tao vong chung ket SESS 2026');

  const scores1 = [
    { criterionId: criterionIds[0], score: 8.5, comment: 'Y tuong moi me, phu hop vung Dong Bang.' },
    { criterionId: criterionIds[1], score: 9.0, comment: 'He thong IoT chat luong cao, demo tot.' },
    { criterionId: criterionIds[2], score: 8.0, comment: 'Thuc te tot, co the mo rong.' },
    { criterionId: criterionIds[3], score: 8.5, comment: 'Trinh bay ro rang, deck chuuan.' },
    { criterionId: criterionIds[4], score: 7.5, comment: 'Tac dong xa hoi trung binh tro len cao.' },
  ];
  const scores2 = [
    { criterionId: criterionIds[0], score: 8.0, comment: 'Y tuong nguon goc co y nghia.' },
    { criterionId: criterionIds[1], score: 7.5, comment: 'Blockchain demo chua day du.' },
    { criterionId: criterionIds[2], score: 8.5, comment: 'Thuc te cao nguoi tieu dung quan tam.' },
    { criterionId: criterionIds[3], score: 6.5, comment: 'Trinh bay can sua doi them.' },
    { criterionId: criterionIds[4], score: 7.0, comment: 'Tac dong xa hoi trung binh.' },
  ];
  const scores3 = [
    { criterionId: criterionIds[0], score: 7.5, comment: 'Y tuong AI phu hop truong hoc.' },
    { criterionId: criterionIds[1], score: 8.0, comment: 'Mo hinh nhan dang chuan.' },
    { criterionId: criterionIds[2], score: 7.0, comment: 'Thuc te cua bo hoc duong trung binh.' },
    { criterionId: criterionIds[3], score: 8.0, comment: 'Trinh bay tot, ung dung di dong.' },
    { criterionId: criterionIds[4], score: 6.0, comment: 'Tac dong xa hoi hop ly.' },
  ];

  const ensureEval = async (project, evaluator, scores, total, feedback) => {
    const exists = await HumanEvaluation.findOne({ evaluationRoundId: round._id, projectId: project._id, evaluatorId: evaluator._id });
    const doc = {
      evaluationRoundId: round._id, projectId: project._id, evaluatorId: evaluator._id, rubricVersionId: rubric._id,
      scores, totalScore: total, generalFeedback: feedback, status: 'SUBMITTED', submittedAt: NOW,
    };
    if (exists) await HumanEvaluation.findOneAndUpdate({ evaluationRoundId: round._id, projectId: project._id, evaluatorId: evaluator._id }, { $set: doc }, { new: true });
    else await HumanEvaluation.create(doc);
    console.log(`[EVAL] ${exists ? 'Cap nhat' : 'Tao'}: phieu cham ${evaluator.fullName} cho ${project.code} (${total})`);
  };
  await ensureEval(p1, judge1, scores1, 41.5, 'Du an xuat sac, de nhat giai SESS 2026.');
  await ensureEval(p2, judge1, scores2, 37.5, 'Co nang, can hoan thien trinh bay.');
  await ensureEval(p3, judge1, scores3, 36.5, 'Tot cho mo truong hoc, de nhat gop y them du lieu.');
  console.log('[JUDGE2] Phan cong chua cham (duoc them vao mang project.judges, chua co phieu cham)');

  // ============ 10. CHIEN DICH BINH CHON ============
  await upsert(VotingCampaign, { slug: 'binh-chon-sess-2026' }, {
    title: 'Binh chon Du an Khoi nghiep SESS 2026',
    slug: 'binh-chon-sess-2026',
    description: 'Chien dich binh cong cong khai cac du an khoi nghiep sinh vien cua Cuong thi SESS 2026. Moi nguoc duoc binh chon mot lan cho duan yeu thich.',
    competitionId: comp2026._id,
    projectIds: [p1._id, p2._id, p3._id],
    voteType: 'PROJECT',
    status: 'ACTIVE',
    isPublic: true,
    startAt: date('2026-10-01'), endAt: date('2026-12-31'),
    maxVotesPerVoter: 1,
    showRealtimeResults: true,
    createdBy: adminNew._id, updatedBy: adminNew._id,
  });
  await ProjectVote.deleteMany({ voterKey: /^ctut:seed:/ });
  const votes = [];
  const addVotes = (projectId, count) => {
    for (let i = 1; i <= count; i += 1) votes.push({ projectId, voterKey: `ctut:seed:${projectId}:voter${String(i).padStart(3, '0')}`, option: 'vote-project', comment: '', recaptchaScore: 0.9, recaptchaAction: 'login', ipHash: `seed-hash-${i}` });
  };
  addVotes(p1._id, 42);
  addVotes(p2._id, 29);
  addVotes(p3._id, 18);
  await ProjectVote.insertMany(votes, { ordered: false });
  console.log('[VOTING] Tao cuoc dich ACTIVE showRealtimeResults=true; phieu: P1=42, P2=29, P3=18');

  // ============ 11. PHUC KHAO + NHAN THUONG ============
  const appeal = await upsert(Appeal, { projectId: s2._id, submittedBy: sv2._id }, {
    projectId: s2._id, evaluationRoundId: round._id, submittedBy: sv2._id,
    reason: 'Diem cham vong chung ket khong pha anh chat luong mo hinh da trien khai o truong. De quyet dinh danh gia lai.',
    evidenceUrls: [],
    status: 'PENDING',
  });
  console.log('[APPEAL] Tao yeu cau phuc khoa cua SV 2 tren duan SESS-2025-002 (Giai Nhi)');

  await upsert(RewardClaim, { projectId: s1._id, submittedBy: sv1._id }, {
    projectId: s1._id, submittedBy: sv1._id, status: 'PENDING',
    bankName: 'Ngan hang TMCP Nong nghiep va Phat trien Nong thon Viet Nam - Agribank Chi nhanh Can Tho',
    accountNumber: '1234567890123',
    accountHolder: 'Nguyen Van An',
    taxCode: '', idCardNumber: '', submittedAt: date('2025-09-20'),
    note: 'Nhan tien thuong Giai Nhất cua muc giai SESS 2025.',
  });
  console.log('[REWARD] Tao yeu cau nhan thuong duan Giai Nhất SESS 2025');

  // ============ 12. TIN TUC ============
  const newsItems = [
    { title: 'Thong bao phat dong Cuong thi Khoi nghiep Doi moi Sang tao Sinh vien CTUT 2026', slug: 'thong-bao-phat-dong-sess-2026', summary: 'Cuong thi Khoi nghiep Doi moi Sang tao Sinh vien CTUT 2026 chinh thuc khai mac, mo dang ky tu 10/01 den 30/06/2026.', content: '<p>Ban To chuc thong bao phat dong Cuong thi Khoi nghiep Doi moi Sang tao Sinh vien CTUT 2026. Dang ky tu ngay 10/01/2026 den 30/06/2026.</p>', category: 'Thong bao', publishedAt: date('2026-01-10') },
    { title: 'Lich tap huon Pitching va Co van SESS 2026', slug: 'lich-tap-huon-pitching-co-van-sess-2026', summary: 'Buoi tap huon Pitching va co van cho cac doi nhom tham gia SESS 2026 buoi 15/11/2026.', content: '<p>Lich tap huon Pitching va Co van SESS 2026 duoc thong bao chi tiet.</p>', category: 'Su kien', publishedAt: date('2026-11-05') },
    { title: 'Huong dan binh chon truc tuyen duan SESS 2026', slug: 'huong-dan-binh-chon-truc-tuyen-sess-2026', summary: 'Huong dan cach binh chon duan yeu thich o trang chu trong che do Dang binh chon.', content: '<p>Huong dan binh chon truc tuyen duan SESS 2026.</p>', category: 'Huong dan', publishedAt: date('2026-11-01') },
    { title: 'Tong ket vinh danh Cuong thi Khoi nghiep Sinh vien CTUT 2025', slug: 'tong-ket-vinh-danh-sess-2025', summary: 'Cong bo Top 3 Giai Nhat Nhi Ba cua muc giai SESS 2025 va cac du an xuat sac.', content: '<p>Tong ket vinh danh muc giai SESS 2025.</p>', category: 'Tin tuc', publishedAt: date('2025-09-15') },
  ];
  for (const n of newsItems) {
    await upsert(News, { slug: n.slug }, { ...n, isPublished: true, authorId: adminNew._id });
  }
  console.log('[NEWS] Upsert 4 bai tin PUBLISHED');

  // ============ 13. THONG BAO (dung collection thuan de bo loi hook validate cua Model) ============
  const notifsCol = mongoose.connection.collection('notifications');
  await notifsCol.deleteMany({ 'metadata.seed': 'init-official-ctut' });
  const notifDocs = [
    { recipientId: sv1._id, recipientRole: 'student', title: 'Du an cua ban da duoc duyet tham gia SESS 2026', content: 'Du an He thong IoT Quan trac Do man cua ban da duoc Admin duyet trang thai APPROVED.', type: 'success', isRead: false, link: '/projects/' + p1._id, relatedEvaluationId: null, relatedProjectId: p1._id, userId: sv1._id, read: false, metadata: { seed: 'init-official-ctut' }, createdAt: NOW, updatedAt: NOW },
    { recipientId: mentor1._id, recipientRole: 'mentor', title: 'Ban duoc phan cong co van du an', content: 'Ban duoc phan cong co van du an He thong IoT SESS-2026-001.', type: 'info', isRead: false, link: '/projects/' + p1._id, relatedEvaluationId: null, relatedProjectId: p1._id, userId: mentor1._id, read: false, metadata: { seed: 'init-official-ctut' }, createdAt: NOW, updatedAt: NOW },
    { recipientId: judge1._id, recipientRole: 'judge', title: 'Co du an moi can cham diem', content: 'Vong chung ket SESS 2026 co 3 duan can ban cham tieu chi.', type: 'info', isRead: false, link: '/evaluate/' + round._id, relatedEvaluationId: null, relatedProjectId: null, userId: judge1._id, read: false, metadata: { seed: 'init-official-ctut' }, createdAt: NOW, updatedAt: NOW },
    { recipientId: judge2._id, recipientRole: 'judge', title: 'Ban duoc phan cong lam giam coi chua ky NDA', content: 'Ban duoc them vao du an SESS-2026-001 chua cham. Vui long ky NDA trc khi cham diem.', type: 'warning', isRead: false, link: '/nda-accept', relatedEvaluationId: null, relatedProjectId: null, userId: judge2._id, read: false, metadata: { seed: 'init-official-ctut' }, createdAt: NOW, updatedAt: NOW },
    { recipientId: sv2._id, recipientRole: 'student', title: 'Yeu cau phuc khoa cua ban da duoc nhan', content: 'Yeu cau phuc khoa cua ban tren duan Quan ly Nha may Say da duoc nhan, trang thai PENDING.', type: 'info', isRead: false, link: '/appeals/' + appeal._id, relatedEvaluationId: null, relatedProjectId: s2._id, userId: sv2._id, read: false, metadata: { seed: 'init-official-ctut' }, createdAt: NOW, updatedAt: NOW },
    { recipientId: adminNew._id, recipientRole: 'admin', title: 'Co ho so du an moi cho duyet', content: 'Du an Thiet bi Say Nong san (SESS-2026-004) da nop, dang cho Admin duyet ho so.', type: 'warning', isRead: false, link: '/admin/projects/' + p4._id, relatedEvaluationId: null, relatedProjectId: p4._id, userId: adminNew._id, read: false, metadata: { seed: 'init-official-ctut' }, createdAt: NOW, updatedAt: NOW },
  ];
  await notifsCol.insertMany(notifDocs, { ordered: false });
  console.log('[NOTIFICATION] Tao', notifDocs.length, 'thong bao cho Student/Mentor/Judge/Admin');

  // ============ BAO CAO ============
  const counts = {
    users: await User.countDocuments(),
    userprofiles: await UserProfile.countDocuments(),
    mentors: await Mentor.countDocuments(),
    studentwhitelists: await StudentWhitelist.countDocuments(),
    judgewhitelists: await JudgeWhitelist.countDocuments(),
    catalogitems: await CatalogItem.countDocuments(),
    evaluationrubrics: await EvaluationRubric.countDocuments(),
    competitions: await Competition.countDocuments(),
    projects: await Project.countDocuments(),
    projectmembers: await ProjectMember.countDocuments(),
    mentorassignments: await MentorAssignment.countDocuments(),
    projectmilestones: await ProjectMilestone.countDocuments(),
    projectfeedbacks: await ProjectFeedback.countDocuments(),
    evaluationrounds: await EvaluationRound.countDocuments(),
    humanevaluations: await HumanEvaluation.countDocuments(),
    votingcampaigns: await VotingCampaign.countDocuments(),
    projectvotes: await ProjectVote.countDocuments(),
    appeals: await Appeal.countDocuments(),
    rewardclaims: await RewardClaim.countDocuments(),
    news: await News.countDocuments(),
    notifications: await Notification.countDocuments(),
  };
  console.log('========== TONG SO BAN GHI DA NAP ==========');
  for (const [key, val] of Object.entries(counts)) console.log(`  ${key}: ${val}`);
  console.log('===========================================');
  console.log('[HOAN TAT] Da nap du lieu chinh thuc CTUT (idempotent, co chay lai duoc).');
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error('[LỖI]', error.message);
  process.exit(1);
});
