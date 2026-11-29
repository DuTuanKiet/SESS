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
const SiteContent = require('../src/models/SiteContent');
const { DEFAULT_SITE_CONTENT } = require('../src/constants/defaultSiteContent');

const {
  USER_ROLES, USER_STATUS, AUTH_PROVIDERS, PROJECT_STATUS, PROJECT_LEVEL,
  MILESTONE_STATUS, ASSIGNMENT_STATUS, RUBRIC_STATUS,
} = require('../src/utils/constants');

const PASSWORD = 'Ctut@2026';
const NOW = new Date();

const upsert = (Model, filter, doc) =>
  Model.findOneAndUpdate(filter, { $set: doc }, { upsert: true, new: true, setDefaultsOnInsert: true });

const ensureUser = async (data) => {
  let user = await User.findOne({ email: data.email.toLowerCase() });
  const isNew = !user;
  if (!user) {
    user = new User({ email: data.email.toLowerCase(), authProvider: AUTH_PROVIDERS.LOCAL });
  }
  user.role = data.role;
  user.systemRole = data.role;
  user.status = USER_STATUS.ACTIVE;
  user.isEmailVerified = true;
  // Chỉ set password nếu chưa có (tránh double-hash khi chạy lại script)
  if (!user.password) {
    user.password = PASSWORD;
  }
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
  console.log(`[DB] Kết nối ${dbName} tại ${env.mongoUri}`);

  // ============ 1. TÀI KHOẢN 4 VAI TRO ============
  const adminNew = await ensureUser({
    email: 'admin.sess@ctuet.edu.vn', role: USER_ROLES.ADMIN, fullName: 'Quản trị viên SESS CTUT',
    faculty: 'Bộ Xử lý Điều hành', className: '', advisorEmail: '',
  });
  const sv1 = await ensureUser({
    email: 'sv.nguyenvanan@student.ctuet.edu.vn', role: USER_ROLES.STUDENT, fullName: 'Nguyễn Văn An',
    studentId: '2200101', className: 'CNTT K22A', faculty: 'Khoa Công nghệ Thông tin',
    advisorEmail: 'cvht.cntt@ctuet.edu.vn',
  });
  const sv2 = await ensureUser({
    email: 'sv.tranthibich@student.ctuet.edu.vn', role: USER_ROLES.STUDENT, fullName: 'Trần Thị Bích Ngọc',
    studentId: '2200205', className: 'KTCT K22B', faculty: 'Khoa Kỹ thuật - Công nghệ',
    advisorEmail: 'cvht.ktct@ctuet.edu.vn',
  });
  const sv3 = await ensureUser({
    email: 'sv.leminhhoang@student.ctuet.edu.vn', role: USER_ROLES.STUDENT, fullName: 'Lê Minh Hoàng',
    studentId: '2200318', className: 'QLCT K22C', faculty: 'Khoa Quản lý Công nghiệp',
    advisorEmail: 'cvht.qlct@ctuet.edu.vn',
  });
  const mentor1 = await ensureUser({
    email: 'mentor.phamquocbao@ctuet.edu.vn', role: USER_ROLES.MENTOR, fullName: 'TS. Phạm Quốc Bảo',
    faculty: 'Khoa Công nghệ Thông tin', advisorEmail: '',
  });
  const mentor2 = await ensureUser({
    email: 'mentor.nguyenthilan@ctuet.edu.vn', role: USER_ROLES.MENTOR, fullName: 'ThS. Nguyễn Thị Lan',
    faculty: 'Khoa Kỹ thuật - Công nghệ', advisorEmail: '',
  });
  const judge1 = await ensureUser({
    email: 'judge.huynhminhtri@ctuet.edu.vn', role: USER_ROLES.JUDGE, fullName: 'PGS.TS. Huỳnh Minh Trí',
    ndaAccepted: true, ndaVersion: 'NDA-CTUT-v1.0',
  });
  const judge2 = await ensureUser({
    email: 'judge.vothithao@ctuet.edu.vn', role: USER_ROLES.JUDGE, fullName: 'ThS. Võ Thị Thanh Thảo',
    ndaAccepted: false,
  });

  // ============ LIÊN KẾT TÀI KHOẢN GOOGLE (tất cả vai trò) ============
  // Tìm tài khoản đã đăng nhập Google trước đó (có googleId nhưng chưa có password)
  // và gán mật khẩu Ctut@2026 để chủ dự án có thể đăng nhập cả 2 cách.
  const googleUsersNoPassword = await User.find({ googleId: { $exists: true, $ne: null }, password: { $exists: false } });
  for (const googleUser of googleUsersNoPassword) {
    googleUser.password = PASSWORD;
    await googleUser.save();
    console.log(`[USER] Đã gán mật khẩu thủ công cho tài khoản Google: ${googleUser.email} (${googleUser.role})`);
  }
  // Cũng kiểm tra tài khoản KHÔNG có password (bất kể googleId) - đồng bộ cho 4 vai trò chính
  const rolesToSync = [USER_ROLES.ADMIN, USER_ROLES.MENTOR, USER_ROLES.JUDGE, USER_ROLES.STUDENT];
  for (const role of rolesToSync) {
    const noPasswordUsers = await User.find({ role, password: { $exists: false } });
    for (const user of noPasswordUsers) {
      user.password = PASSWORD;
      await user.save();
      console.log(`[USER] Đã gán mật khẩu thủ công cho ${role} (thiếu password): ${user.email}`);
    }
  }

  await ensureProfile(adminNew, { fullName: 'Quản trị viên SESS CTUT' });
  await ensureProfile(sv1, { fullName: 'Nguyễn Văn An', studentId: '2200101', className: 'CNTT K22A', faculty: 'Khoa Công nghệ Thông tin', advisorEmail: 'cvht.cntt@ctuet.edu.vn', bio: 'Sinh viên nam khoa Công nghệ Thông tin, dự án IoT nông nghiệp.', phone: '0901000101' });
  await ensureProfile(sv2, { fullName: 'Trần Thị Bích Ngọc', studentId: '2200205', className: 'KTCT K22B', faculty: 'Khoa Kỹ thuật - Công nghệ', advisorEmail: 'cvht.ktct@ctuet.edu.vn', bio: 'Sinh viên nữ khoa Kỹ thuật Công nghệ, dự án blockchain nguồn gốc nông sản.', phone: '0901000205' });
  await ensureProfile(sv3, { fullName: 'Lê Minh Hoàng', studentId: '2200318', className: 'QLCT K22C', faculty: 'Khoa Quản lý Công nghiệp', advisorEmail: 'cvht.qlct@ctuet.edu.vn', bio: 'Sinh viên khoa Quản lý Công nghiệp, dự án sào năng lượng mặt trời.', phone: '0901000318' });
  await ensureProfile(mentor1, { fullName: 'TS. Phạm Quốc Bảo', faculty: 'Khoa Công nghệ Thông tin', bio: 'Chuyên môn: IoT, hệ nhúng, nông nghiệp thông minh.', phone: '0911000101' });
  await ensureProfile(mentor2, { fullName: 'ThS. Nguyễn Thị Lan', faculty: 'Khoa Kỹ thuật - Công nghệ', bio: 'Chuyên môn: Blockchain, nguồn gốc hàng hóa, an toàn thông tin.', phone: '0911000205' });
  await ensureProfile(judge1, { fullName: 'PGS.TS. Huỳnh Minh Trí', bio: 'Giám khoa Kiến trúc Thông tin, đã ký NDA.', phone: '0921000001' });
  await ensureProfile(judge2, { fullName: 'ThS. Võ Thị Thanh Thảo', bio: 'Chuyên môn: AI, phân loại rác thai, chưa ký NDA.', phone: '0921000002' });

  await ensureWhitelistStudent({ email: 'sv.nguyenvanan@student.ctuet.edu.vn', studentId: '2200101', fullName: 'Nguyễn Văn An', className: 'CNTT K22A', faculty: 'Khoa Công nghệ Thông tin', advisorEmail: 'cvht.cntt@ctuet.edu.vn', isImported: true });
  await ensureWhitelistStudent({ email: 'sv.tranthibich@student.ctuet.edu.vn', studentId: '2200205', fullName: 'Trần Thị Bích Ngọc', className: 'KTCT K22B', faculty: 'Khoa Kỹ thuật - Công nghệ', advisorEmail: 'cvht.ktct@ctuet.edu.vn', isImported: true });
  await ensureWhitelistStudent({ email: 'sv.leminhhoang@student.ctuet.edu.vn', studentId: '2200318', fullName: 'Lê Minh Hoàng', className: 'QLCT K22C', faculty: 'Khoa Quản lý Công nghiệp', advisorEmail: 'cvht.qlct@ctuet.edu.vn', isImported: true });
  await ensureWhitelistJudge({ email: 'judge.huynhminhtri@ctuet.edu.vn', staffCode: 'GV-HMT-01', fullName: 'PGS.TS. Huỳnh Minh Trí', faculty: 'Khoa Kiến trúc Thông tin', phone: '0921000001', isImported: true });
  await ensureWhitelistJudge({ email: 'judge.vothithao@ctuet.edu.vn', staffCode: 'GV-VTT-02', fullName: 'ThS. Võ Thị Thanh Thảo', faculty: 'Khoa Công nghệ Thông tin', phone: '0921000002', isImported: true });

  await ensureMentor(mentor1, { fullName: 'TS. Phạm Quốc Bảo', expertise: ['IoT', 'Hệ nhúng', 'Nông nghiệp thông minh'], fields: ['CNTT', 'Nông nghiệp'], staffCode: 'GV-PQB-01', faculty: 'Khoa Công nghệ Thông tin', position: 'Trưởng khoa Công nghệ Thông tin' });
  await ensureMentor(mentor2, { fullName: 'ThS. Nguyễn Thị Lan', expertise: ['Blockchain', 'Nguồn gốc hàng hóa'], fields: ['KTCT', 'Thương mại điện tử'], staffCode: 'GV-NTL-02', faculty: 'Khoa Kỹ thuật - Công nghệ', position: 'Phó khoa Kỹ thuật Công nghệ' });

  // ============ 2. DANH MỤC ============
  const catalogs = [
    { type: 'PROJECT_CATEGORY', code: 'IT_AI', name: 'CNTT & AI', description: 'Dự án thuộc lĩnh vực công nghệ thông tin và trí tuệ nhân tạo.', displayOrder: 1 },
    { type: 'PROJECT_CATEGORY', code: 'AGRI', name: 'Nông nghiệp công nghệ cao', description: 'Dự án ứng dụng công nghệ cao vào sản xuất nông nghiệp.', displayOrder: 2 },
    { type: 'PROJECT_CATEGORY', code: 'ECOM', name: 'Thương mại điện tử', description: 'Dự án sàn thương mại điện tử, bán hàng và dịch vụ trực tuyến.', displayOrder: 3 },
    { type: 'PROJECT_CATEGORY', code: 'EDU', name: 'Giáo dục', description: 'Dự án công nghệ giáo dục và học tập trực tuyến.', displayOrder: 4 },
    { type: 'PROJECT_CATEGORY', code: 'ENV_TOUR', name: 'Môi trường & Du lịch', description: 'Dự án bảo vệ môi trường và du lịch bên veng.', displayOrder: 5 },
    { type: 'FACULTY', code: 'CNTT', name: 'Khoa Công nghệ Thông tin', description: 'Khoa Công nghệ Thông tin.', displayOrder: 1 },
    { type: 'FACULTY', code: 'CK', name: 'Khoa Cơ Khí', description: 'Khoa Cơ Khí.', displayOrder: 2 },
    { type: 'FACULTY', code: 'DDT', name: 'Khoa Điện - Điện tử', description: 'Khoa Điện - Điện tử.', displayOrder: 3 },
    { type: 'FACULTY', code: 'QTKD', name: 'Khoa Quản trị Kinh Doanh', description: 'Khoa Quản trị Kinh Doanh.', displayOrder: 4 },
    { type: 'FACULTY', code: 'QLCT', name: 'Khoa Quản lý Công nghiệp', description: 'Khoa Quản lý Công nghiệp.', displayOrder: 5 },
    { type: 'FACULTY', code: 'KTCT', name: 'Khoa Kỹ thuật - Công nghệ', description: 'Khoa Kỹ thuật - Công nghệ.', displayOrder: 6 },
    { type: 'EVIDENCE_TYPE', code: 'PITCH_DECK', name: 'Pitch Deck PDF', description: 'Bình luận minh bạch dự án dùng file PDF.', allowedExtensions: ['pdf'], maxSizeMb: 10, displayOrder: 1 },
    { type: 'EVIDENCE_TYPE', code: 'VIDEO_PITCH', name: 'Video Pitching', description: 'Video giới thiệu và pitch dự án khởi nghiệp.', allowedExtensions: ['mp4', 'mov'], maxSizeMb: 100, displayOrder: 2 },
    { type: 'EVIDENCE_TYPE', code: 'POSTER', name: 'Poster di thi', description: 'Bảng poster giới thiệu dự án thi đấu.', allowedExtensions: ['png', 'jpg', 'pdf'], maxSizeMb: 20, displayOrder: 3 },
    { type: 'EVIDENCE_TYPE', code: 'FINANCIAL', name: 'Kế hoạch tài chính', description: 'Tài liệu dự toán và kế hoạch tài chính dự án.', allowedExtensions: ['xlsx', 'pdf'], maxSizeMb: 20, displayOrder: 4 },
  ];
  for (const c of catalogs) await upsert(CatalogItem, { type: c.type, code: c.code }, { ...c, createdBy: adminNew._id, updatedBy: adminNew._id });
  console.log('[CATALOG] Upsert', catalogs.length, 'danh mục');

  // ============ 3. BỘ TIÊU CHÍ ============
  // 3.1. Bộ tiêu chí mẫu cũ (đang dính phiếu chấm cũ) -> chuyển Deprecated để giữ nguyên dữ liệu lịch sử
  let rubric = await upsert(EvaluationRubric, { name: 'Tiêu chí đánh giá dự án khởi nghiệp CTUT' }, {
    name: 'Tiêu chí đánh giá dự án khởi nghiệp CTUT',
    description: 'Bộ tiêu chí đánh giá toàn diện cho các dự án khởi nghiệp sinh viên tham gia SESS CTUT.',
    version: 1,
    status: RUBRIC_STATUS.DEPRECATED,
    criteria: [
      { name: 'Ý tưởng', description: 'Tính mới mẻ và đột phá của ý tưởng khởi nghiệp.', weight: 25, minScore: 0, maxScore: 10, order: 1 },
      { name: 'Kỹ thuật', description: 'Chất lượng và khả năng thực hiện của giải pháp kỹ thuật.', weight: 25, minScore: 0, maxScore: 10, order: 2 },
      { name: 'Thực tế', description: 'Tính khả thi và ứng dụng thực tế của dự án.', weight: 20, minScore: 0, maxScore: 10, order: 3 },
      { name: 'Trình bày', description: 'Chất lượng trình bày, pitch deck và tài liệu đính kèm.', weight: 15, minScore: 0, maxScore: 10, order: 4 },
      { name: 'Tác động xã hội', description: 'Tác động và lớp kết quả mang lại cho cộng đồng.', weight: 15, minScore: 0, maxScore: 10, order: 5 },
    ],
    totalWeight: 100,
    createdBy: adminNew._id,
  });
  if (!rubric.rootRubricId) {
    rubric.rootRubricId = rubric._id;
    await rubric.save();
  }
  const criterionIds = rubric.criteria.map((c) => c._id);
  console.log('[RUBRIC] Giữ bộ tiêu chí cũ (Deprecated) cho phiếu chấm lịch sử, trọng số =', rubric.criteria.reduce((s, c) => s + c.weight, 0), '%');

  // 3.2. Nạp NGUYÊN VĂN 3 bộ tiêu chí chính thức của CTUT (mỗi bộ tổng đúng 100 điểm)
  const officialRubrics = [
    {
      code: 'MAU_01_BAI_VIET',
      formType: 'ARTICLE',
      name: 'Mẫu 01 — Phiếu đánh giá Bài viết',
      description: 'Phiếu đánh giá chính thức của CTUT dành cho phần thi Bài viết (tổng 100 điểm).',
      criteria: [
        { code: '1.1', groupNo: 1, groupTitle: 'Nhóm 1 (TT 1)', name: 'Sự cần thiết của sản phẩm, dịch vụ đối với nhu cầu thị trường', description: '', weight: 10, minScore: 0, maxScore: 10, order: 1 },
        { code: '1.2', groupNo: 1, groupTitle: 'Nhóm 1 (TT 1)', name: 'Giá trị của sản phẩm, dịch vụ đem lại cho khách hàng, cộng đồng và xã hội', description: '', weight: 5, minScore: 0, maxScore: 5, order: 2 },
        { code: '1.3', groupNo: 1, groupTitle: 'Nhóm 1 (TT 1)', name: 'Xác định và đánh giá đúng đối tượng, phân khúc khách hàng mục tiêu của sản phẩm, dịch vụ', description: '', weight: 10, minScore: 0, maxScore: 10, order: 3 },
        { code: '2.1', groupNo: 2, groupTitle: 'Nhóm 2 (TT 2)', name: 'Tính độc đáo, sáng tạo của sản phẩm, dịch vụ so với các sản phẩm đã có trên thị trường', description: '', weight: 10, minScore: 0, maxScore: 10, order: 4 },
        { code: '2.2', groupNo: 2, groupTitle: 'Nhóm 2 (TT 2)', name: 'Lợi thế cạnh tranh của sản phẩm, dịch vụ', description: '', weight: 5, minScore: 0, maxScore: 5, order: 5 },
        { code: '3.1', groupNo: 3, groupTitle: 'Nhóm 3 (TT 3)', name: 'Tính khả thi trong sản xuất, kinh doanh', description: '', weight: 5, minScore: 0, maxScore: 5, order: 6 },
        { code: '3.2', groupNo: 3, groupTitle: 'Nhóm 3 (TT 3)', name: 'Tính hiệu quả của dự án bao gồm cơ cấu chi phí, giá thành cạnh tranh so với các loại sản phẩm, dịch vụ đã có trên thị trường', description: '', weight: 5, minScore: 0, maxScore: 5, order: 7 },
        { code: '4.1', groupNo: 4, groupTitle: 'Nhóm 4 (TT 4)', name: 'Kế hoạch sản xuất, kinh doanh', description: '', weight: 5, minScore: 0, maxScore: 5, order: 8 },
        { code: '4.2', groupNo: 4, groupTitle: 'Nhóm 4 (TT 4)', name: 'Phân tích, đánh giá rủi ro và kế hoạch ứng phó rủi ro', description: '', weight: 10, minScore: 0, maxScore: 10, order: 9 },
        { code: '4.3', groupNo: 4, groupTitle: 'Nhóm 4 (TT 4)', name: 'Giải pháp xây dựng các kênh phân phối hàng hóa/ dịch vụ', description: '', weight: 10, minScore: 0, maxScore: 10, order: 10 },
        { code: '4.4', groupNo: 4, groupTitle: 'Nhóm 4 (TT 4)', name: 'Kế hoạch phát triển, mở rộng thị trường', description: '', weight: 5, minScore: 0, maxScore: 5, order: 11 },
        { code: '5.1', groupNo: 5, groupTitle: 'Nhóm 5 (TT 5)', name: 'Kết quả của dự án: doanh thu, lợi nhuận dự kiến', description: '', weight: 5, minScore: 0, maxScore: 5, order: 12 },
        { code: '5.2', groupNo: 5, groupTitle: 'Nhóm 5 (TT 5)', name: 'Khả năng tăng trưởng, tốc độ phát triển dự án', description: '', weight: 5, minScore: 0, maxScore: 5, order: 13 },
        { code: '6.1', groupNo: 6, groupTitle: 'Nhóm 6 (TT 6)', name: 'Đánh giá nguồn lực thực hiện: Tính sẵn sàng tham gia của đội ngũ nhân sự, cơ cấu tổ chức bộ máy nhân sự cho dự án; Các đối tác chính', description: '', weight: 5, minScore: 0, maxScore: 5, order: 14 },
        { code: '6.2', groupNo: 6, groupTitle: 'Nhóm 6 (TT 6)', name: 'Giải pháp huy động vốn để triển khai dự án', description: '', weight: 5, minScore: 0, maxScore: 5, order: 15 },
      ],
    },
    {
      code: 'MAU_02_POSTER',
      formType: 'POSTER',
      name: 'Mẫu 02 — Phiếu đánh giá Poster',
      description: 'Phiếu đánh giá chính thức của CTUT dành cho phần thi Poster (tổng 100 điểm).',
      criteria: [
        { code: '1.1', groupNo: 1, groupTitle: 'Nhóm 1 — Nội dung và kiến thức (30đ)', name: 'Thể hiện được nội dung chính của ý tưởng/dự án', description: '', weight: 15, minScore: 0, maxScore: 15, order: 1 },
        { code: '1.2', groupNo: 1, groupTitle: 'Nhóm 1 — Nội dung và kiến thức (30đ)', name: 'Thể hiện được những giá trị mà ý tưởng/dự án mang lại cho khách hàng, cộng đồng và xã hội', description: '', weight: 15, minScore: 0, maxScore: 15, order: 2 },
        { code: '2.1', groupNo: 2, groupTitle: 'Nhóm 2 — Tính sáng tạo (30đ)', name: 'Có nhiều điểm mới lạ, sáng tạo', description: '', weight: 15, minScore: 0, maxScore: 15, order: 3 },
        { code: '2.2', groupNo: 2, groupTitle: 'Nhóm 2 — Tính sáng tạo (30đ)', name: 'Có sử dụng phương pháp độc đáo trong trình bày', description: '', weight: 15, minScore: 0, maxScore: 15, order: 4 },
        { code: '3.1', groupNo: 3, groupTitle: 'Nhóm 3 — Hiệu quả truyền đạt và thông điệp (20đ)', name: 'Có thông điệp rõ ràng, dễ hiểu', description: '', weight: 10, minScore: 0, maxScore: 10, order: 5 },
        { code: '3.2', groupNo: 3, groupTitle: 'Nhóm 3 — Hiệu quả truyền đạt và thông điệp (20đ)', name: 'Có hình ảnh, bảng biểu minh họa phù hợp với nội dung của ý tưởng/dự án', description: '', weight: 10, minScore: 0, maxScore: 10, order: 6 },
        { code: '4.1', groupNo: 4, groupTitle: 'Nhóm 4 — Tính cân đối, hài hòa trong thiết kế và trình bày (20đ)', name: 'Màu sắc, hình ảnh phù hợp, có tính thẩm mỹ', description: '', weight: 10, minScore: 0, maxScore: 10, order: 7 },
        { code: '4.2', groupNo: 4, groupTitle: 'Nhóm 4 — Tính cân đối, hài hòa trong thiết kế và trình bày (20đ)', name: 'Bố cục hợp lý, dễ nhìn, tạo sự thu hút từ xa', description: '', weight: 10, minScore: 0, maxScore: 10, order: 8 },
      ],
    },
    {
      code: 'MAU_03_THUYET_TRINH',
      formType: 'PITCHING',
      name: 'Mẫu 03 — Phiếu đánh giá Phần thi Thuyết trình và Phản biện',
      description: 'Phiếu đánh giá chính thức của CTUT dành cho phần thi Thuyết trình và Phản biện (tổng 100 điểm).',
      criteria: [
        { code: '1', groupNo: 1, groupTitle: 'Nội dung trình bày', name: 'Nội dung trình bày: đúng tên dự án, trình bày logic, đầy đủ thông tin về dự án và sản phẩm của dự án.', description: '', weight: 25, minScore: 0, maxScore: 25, order: 1 },
        { code: '2', groupNo: 2, groupTitle: 'Hình thức trình bày', name: 'Hình thức trình bày: các slide có nhiều hình ảnh thực tế trong quá trình xây dựng dự án, phát triển sản phẩm.', description: '', weight: 25, minScore: 0, maxScore: 25, order: 2 },
        { code: '3', groupNo: 3, groupTitle: 'Kỹ năng thuyết trình', name: 'Kỹ năng thuyết trình: tự tin, lưu loát, có sử dụng kết hợp điệu bộ, nét mặt, cử chỉ... phù hợp với nội dung trình bày, ngữ điệu và âm điệu hài hòa tạo cảm giác dễ chịu và thu hút người nghe.', description: '', weight: 20, minScore: 0, maxScore: 20, order: 3 },
        { code: '4', groupNo: 4, groupTitle: 'Kỹ năng trả lời', name: 'Kỹ năng trả lời: trả lời mạch lạc, rõ ràng, dễ hiểu và thuyết phục.', description: '', weight: 20, minScore: 0, maxScore: 20, order: 4 },
        { code: '5', groupNo: 5, groupTitle: 'Kỹ năng làm việc nhóm', name: 'Kỹ năng làm việc nhóm: có sự phân công, phối hợp tốt giữa các thành viên trong lúc thuyết trình; đảm bảo đúng thời gian quy định', description: '', weight: 10, minScore: 0, maxScore: 10, order: 5 },
      ],
    },
  ];

  for (const item of officialRubrics) {
    const total = item.criteria.reduce((s, c) => s + c.weight, 0);
    if (total !== 100) {
      throw new Error(`Bộ tiêu chí ${item.code} có tổng trọng số ${total} != 100. Dừng để đảm bảo chuẩn CTUT.`);
    }
    const existing = await EvaluationRubric.findOne({ code: item.code });
    const doc = {
      code: item.code,
      formType: item.formType,
      name: item.name,
      description: item.description,
      version: 1,
      status: RUBRIC_STATUS.ACTIVE,
      criteria: item.criteria,
      totalWeight: 100,
      maxTotalScore: 100,
      createdBy: adminNew._id,
    };
    let saved;
    if (existing) {
      saved = await EvaluationRubric.findOneAndUpdate({ code: item.code }, { $set: doc }, { new: true });
    } else {
      saved = await EvaluationRubric.create(doc);
      saved.rootRubricId = saved._id;
      await saved.save();
    }
    console.log(`[RUBRIC] ${item.code} (${item.formType}) ACTIVE - ${saved.criteria.length} tiêu chí, tổng = ${saved.criteria.reduce((s, c) => s + c.weight, 0)} điểm`);
  }

  // 3.3. Chuyển các bộ tiêu chí mẫu cũ (không có code chính thức) sang Deprecated,
  //      giữ lại 3 mẫu CTUT ACTIVE. Không xóa để tránh vỡ phiếu chấm lịch sử.
  const legacyRubrics = await EvaluationRubric.find({ code: { $in: ['', null] } });
  for (const legacy of legacyRubrics) {
    if (legacy.status !== RUBRIC_STATUS.DEPRECATED) {
      legacy.status = RUBRIC_STATUS.DEPRECATED;
      await legacy.save();
      console.log(`[RUBRIC] Chuyển bộ tiêu chí mẫu cũ «${legacy.name}» sang Deprecated`);
    }
  }

  // ============ 4. CUỘC THI ============
   const comp2025 = await upsert(Competition, { code: 'SESS-2025' }, {

    code: 'SESS-2025',
    name: 'Cuộc thi Ý tưởng Khởi nghiệp Sinh viên CTUT 2025',
    slug: 'sess-2025',
    season: '2025-2026',
    status: 'COMPLETED',
    level: PROJECT_LEVEL.NATIONAL,
    isPublic: true,
    description: 'Cuộc thi Ý tưởng Khởi nghiệp Sinh viên CTUT 2025 đã chốt kết, vinh danh các dự án xuất sắc của mục giải.',
    rules: 'Đội nhóm 2-5 sinh viên, nộp hồ sơ dự án theo quy trình, tham gia vòng sơ khảo và vòng chung kết.',
    categories: ['IT_AI', 'AGRI', 'ECOM', 'EDU', 'ENV_TOUR'],
    prizes: [
      { rank: 'Giải Nhất', name: 'Giải Nhất', cashAmount: 30000000, description: 'Tiền thưởng và giấy chứng nhận.' },
      { rank: 'Giải Nhì', name: 'Giải Nhì', cashAmount: 20000000, description: 'Tiền thưởng và giấy chứng nhận.' },
      { rank: 'Giải Ba', name: 'Giải Ba', cashAmount: 10000000, description: 'Tiền thưởng và giấy chứng nhận.' },
    ],
    registrationOpenAt: date('2025-01-10'), registrationCloseAt: date('2025-06-30'),
    votingOpenAt: date('2025-07-01'), votingCloseAt: date('2025-08-31'),
    resultAnnouncedAt: date('2025-09-15'),
    createdBy: adminNew._id, updatedBy: adminNew._id,
  });
  const comp2026 = await upsert(Competition, { code: 'SESS-2026' }, {
    code: 'SESS-2026',
    name: 'Cuộc thi Khởi nghiệp Đổi mới Sáng tạo Sinh viên CTUT 2026',
    slug: 'sess-2026',
    season: '2026-2027',
    status: 'OPEN',
    level: PROJECT_LEVEL.UNIVERSITY,
    isPublic: true,
    description: 'Cuộc thi Khởi nghiệp Đổi mới Sáng tạo Sinh viên CTUT 2026 là sân chơi cho các nhóm sinh viên độc lập, xây dựng mô hình và pitch dự án khởi nghiệp.',
    rules: 'Đội nhóm 2-5 sinh viên, nộp hồ sơ dự án theo quy trình, tham gia vòng sơ khảo và vòng chung kết.',
    categories: ['IT_AI', 'AGRI', 'ECOM', 'EDU', 'ENV_TOUR'],
    prizes: [
      { rank: 'Giải Nhất', name: 'Giải Nhất', cashAmount: 30000000, description: 'Tiền thưởng và giấy chứng nhận.' },
      { rank: 'Giải Nhì', name: 'Giải Nhì', cashAmount: 20000000, description: 'Tiền thưởng và giấy chứng nhận.' },
      { rank: 'Giải Ba', name: 'Giải Ba', cashAmount: 10000000, description: 'Tiền thưởng và giấy chứng nhận.' },
    ],
    registrationOpenAt: date('2026-01-10'), registrationCloseAt: date('2026-06-30'),
    votingOpenAt: date('2026-10-01'), votingCloseAt: date('2026-12-31'),
    resultAnnouncedAt: null,
    createdBy: adminNew._id, updatedBy: adminNew._id,
  });
  await upsert(Competition, { code: 'SESS-KHOA-2026' }, {
    code: 'SESS-KHOA-2026',
    name: 'Cuộc thi Ý tưởng Công nghệ Xanh cấp Khoa CTUT 2026',
    slug: 'sess-khoa-2026',
    season: '2026-2027',
    status: 'UPCOMING',
    level: PROJECT_LEVEL.FACULTY,
    isPublic: true,
    description: 'Cuộc thi Ý tưởng Công nghệ Xanh cấp Khoa CTUT 2026 cho các dự án cấp khoa.',
    rules: 'Đội nhóm sinh viên cùng khoa, nộp ý tưởng, đánh giá ở cấp khoa tiến lên cấp trường.',
    categories: ['IT_AI', 'AGRI', 'ECOM', 'EDU', 'ENV_TOUR'],
    prizes: [],
    registrationOpenAt: date('2027-01-05'), registrationCloseAt: date('2027-02-28'),
    votingOpenAt: null, votingCloseAt: null,
    resultAnnouncedAt: null,
    createdBy: adminNew._id, updatedBy: adminNew._id,
  });
  console.log('[COMPETITION] Upsert 3 cuộc thi: SESS-2025 COMPLETED, SESS-2026 OPEN, SESS-KHOA-2026 UPCOMING');

  // ============ 5. DỰ ÁN SESS-2026 ============
  const projDoc = (code, data) => ({
    code, title: data.title, name: data.title, category: data.category, field: data.category,
    abstract: data.abstract, description: data.abstract, problemStatement: data.problemStatement || '', solution: data.solution || '',
    businessModel: data.businessModel || '', faculty: data.faculty, competitionId: data.competitionId, competitionTitle: data.competitionTitle,
    currentVersion: data.version || 1, version: data.version || 1, status: data.status, level: data.level,
    ownerId: data.ownerId, judges: data.judges || [], needsAdminReview: data.needsAdminReview || false,
    adminReviewReason: data.adminReviewReason || '', award: data.award || null, finalScore: data.finalScore || 0,
    leaderInfo: data.leaderInfo || {},
    advisorInfo: data.advisorInfo || {},
  });

  const p1 = await upsert(Project, { code: 'SESS-2026-001' }, projDoc('SESS-2026-001', {
    title: 'Hệ thống IoT Quản lý Độ ẩm và Tưới thông minh vùng Đồng Bằng Sông Cửu Long',
    category: 'AGRI', faculty: 'Khoa Công nghệ Thông tin',
    abstract: 'Hệ thống cảm biến độ ẩm, độ mặn và tưới thông minh ứng dụng IoT cho vùng Đồng Bằng Sông Cửu Long.',
    problemStatement: 'Nông dân vùng Đồng Bằng Sông Cửu Long gặp khó khăn trong quản lý độ ẩm nước và tưới cây gia đình.',
    solution: 'Mạng cảm biến IoT kết nối trung tâm điều khiển hệ thống tưới động kèm ứng dụng di động.',
    businessModel: 'Bán cảm biến và dịch vụ kết nối thuê gia nông dân.',
    competitionId: 'SESS-2026', competitionTitle: 'Cuộc thi Khởi nghiệp Đổi mới Sáng tạo Sinh viên CTUT 2026',
    version: 2, status: PROJECT_STATUS.APPROVED, level: PROJECT_LEVEL.UNIVERSITY,
    ownerId: sv1._id,
    judges: [judge1._id, judge2._id],
    leaderInfo: { fullName: 'Nguyễn Văn An', studentId: '2200101', className: 'CNTT K22A', faculty: 'Khoa Công nghệ Thông tin', email: 'sv.nguyenvanan@student.ctuet.edu.vn' },
    advisorInfo: { hasAdvisor: true, fullName: 'TS. Phạm Quốc Bảo', email: 'mentor.phamquocbao@ctuet.edu.vn' },
  }));
  const p2 = await upsert(Project, { code: 'SESS-2026-002' }, projDoc('SESS-2026-002', {
    title: 'Nền tảng Truy xuất Nguồn gốc Nông sản Cần Thơ bằng QR & Blockchain',
    category: 'AGRI', faculty: 'Khoa Kỹ thuật - Công nghệ',
    abstract: 'Nền tảng kiểm tra nguồn gốc nông sản Cần Thơ bằng mã QR và chuỗi Blockchain.',
    problemStatement: 'Tiêu đường không rõ nguồn gốc, khách hàng khó kiểm tra chất lượng nông sản.',
    solution: 'Thể hiện QR code tương ứng với ghi khối lưu thông tin trên Blockchain.',
    businessModel: 'Phí dịch vụ kiểm tra nguồn gốc cho cơ sở xúc tiến.',
    competitionId: 'SESS-2026', competitionTitle: 'Cuộc thi Khởi nghiệp Đổi mới Sáng tạo Sinh viên CTUT 2026',
    version: 1, status: PROJECT_STATUS.APPROVED, level: PROJECT_LEVEL.UNIVERSITY,
    ownerId: sv2._id,
    judges: [judge1._id],
    leaderInfo: { fullName: 'Trần Thị Bích Ngọc', studentId: '2200205', className: 'KTCT K22B', faculty: 'Khoa Kỹ thuật - Công nghệ', email: 'sv.tranthibich@student.ctuet.edu.vn' },
    advisorInfo: { hasAdvisor: true, fullName: 'ThS. Nguyễn Thị Lan', email: 'mentor.nguyenthilan@ctuet.edu.vn' },
  }));
  const p3 = await upsert(Project, { code: 'SESS-2026-003' }, projDoc('SESS-2026-003', {
    title: 'Ứng dụng AI Phân loại Rác thai Nhựa Học đường EcoCTUT',
    category: 'ENV_TOUR', faculty: 'Khoa Công nghệ Thông tin',
    abstract: 'Ứng dụng nhận dạng hình ảnh AI phân loại rác thai nhựa ở trường học.',
    problemStatement: 'Rác thai nhựa ở trường học chưa được phân loại chính xác, đổ trộn chung.',
    solution: 'Mạng AI nhận dạng hình ảnh phân loại rác thai, kế hoạch giải nhựa.',
    businessModel: 'Hợp đồng dịch vụ với các trường học.',
    competitionId: 'SESS-2026', competitionTitle: 'Cuộc thi Khởi nghiệp Đổi mới Sáng tạo Sinh viên CTUT 2026',
    version: 1, status: PROJECT_STATUS.APPROVED, level: PROJECT_LEVEL.UNIVERSITY,
    ownerId: sv1._id,
    judges: [judge1._id],
    leaderInfo: { fullName: 'Nguyễn Văn An', studentId: '2200101', className: 'CNTT K22A', faculty: 'Khoa Công nghệ Thông tin', email: 'sv.nguyenvanan@student.ctuet.edu.vn' },
    advisorInfo: { hasAdvisor: true, fullName: 'TS. Phạm Quốc Bảo', email: 'mentor.phamquocbao@ctuet.edu.vn' },
  }));
  const p4 = await upsert(Project, { code: 'SESS-2026-004' }, projDoc('SESS-2026-004', {
    title: 'Thiết bị Sấy Nông sản Năng lượng Mặt trời Thông minh',
    category: 'AGRI', faculty: 'Khoa Quản lý Công nghiệp',
    abstract: 'Thiết bị sấy nông sản sử dụng năng lượng mặt trời, điều khiển thông minh.',
    problemStatement: 'Nông dân thiếu thiết bị sấy nông sản giá rẻ, tiêu năng lượng.',
    solution: 'Sấy năng lượng mặt trời điều khiển nhiệt độ độ ẩm tự động.',
    businessModel: 'Bán thiết bị và bảo trì cho nông dân.',
    competitionId: 'SESS-2026', competitionTitle: 'Cuộc thi Khởi nghiệp Đổi mới Sáng tạo Sinh viên CTUT 2026',
    version: 1, status: PROJECT_STATUS.SUBMITTED, level: PROJECT_LEVEL.FACULTY,
    ownerId: sv3._id,
    needsAdminReview: true,
    adminReviewReason: 'Hồ sơ mới nộp, chưa duyệt. Admin sẽ sớm kiểm tra duyệt hồ sơ.',
    leaderInfo: { fullName: 'Lê Minh Hoàng', studentId: '2200318', className: 'QLCT K22C', faculty: 'Khoa Quản lý Công nghiệp', email: 'sv.leminhhoang@student.ctuet.edu.vn' },
    advisorInfo: { hasAdvisor: false },
  }));
  console.log('[PROJECT] Upsert 4 dự án SESS-2026 (P1 APPROVED, P2 APPROVED, P3 APPROVED, P4 SUBMITTED chờ duyệt)');

  // DỰ ÁN SESS-2025 (đã chốt giải)
  const s1 = await upsert(Project, { code: 'SESS-2025-001' }, projDoc('SESS-2025-001', {
    title: 'Sàn Nông Sạch Kết nối Nông dân Cần Thơ',
    category: 'AGRI', faculty: 'Khoa Công nghệ Thông tin',
    abstract: 'Sàn giao dịch kết nối nông sản sạch nông dân Cần Thơ với tiêu dùng.',
    problemStatement: 'Nông sản sạch khó tiêu thụ, nông dân bán kém.',
    solution: 'Sàn web/app hỗ trợ traceability, kết nối trực tiếp nông dân và người tiêu dùng.',
    businessModel: 'Phí giao dịch sàn và dịch vụ kết nối.',
    competitionId: comp2025._id, competitionTitle: 'Cuộc thi Ý tưởng Khởi nghiệp Sinh viên CTUT 2025',
    version: 1, status: PROJECT_STATUS.COMPLETED, level: PROJECT_LEVEL.UNIVERSITY,
    ownerId: sv1._id,
    award: { rank: 'Giải Nhất', prizeName: 'Giải Nhất Cuộc thi SESS 2025', cashAmount: 30000000, certificateCode: 'CTUT-2025-GN-001', awardedAt: date('2025-09-15'), decisionNumber: 'QD-01/2025/CTUT' },
    finalScore: 9.2,
    leaderInfo: { fullName: 'Nguyễn Văn An', studentId: '2200101', className: 'CNTT K22A', faculty: 'Khoa Công nghệ Thông tin', email: 'sv.nguyenvanan@student.ctuet.edu.vn' },
  }));
  const s2 = await upsert(Project, { code: 'SESS-2025-002' }, projDoc('SESS-2025-002', {
    title: 'Quản lý Nhà máy Sấy Nông sản Nhỏ bằng IoT',
    category: 'AGRI', faculty: 'Khoa Kỹ thuật - Công nghệ',
    abstract: 'Giải pháp quản lý nhà máy sấy nông sản nhỏ bằng cảm biến IoT.',
    problemStatement: 'Nhà máy sấy nhỏ không có hệ thống quản lý nhiệt độ độ ẩm tự động.',
    solution: 'Cảm biến IoT điều khiển máy sấy, báo cáo số liệu thực tế.',
    businessModel: 'Bán thiết bị và dịch vụ lắp đặt.',
    competitionId: comp2025._id, competitionTitle: 'Cuộc thi Ý tưởng Khởi nghiệp Sinh viên CTUT 2025',
    version: 1, status: PROJECT_STATUS.COMPLETED, level: PROJECT_LEVEL.UNIVERSITY,
    ownerId: sv2._id,
    award: { rank: 'Giải Nhì', prizeName: 'Giải Nhì Cuộc thi SESS 2025', cashAmount: 20000000, certificateCode: 'CTUT-2025-GN-002', awardedAt: date('2025-09-15'), decisionNumber: 'QD-01/2025/CTUT' },
    finalScore: 8.7,
    leaderInfo: { fullName: 'Trần Thị Bích Ngọc', studentId: '2200205', className: 'KTCT K22B', faculty: 'Khoa Kỹ thuật - Công nghệ', email: 'sv.tranthibich@student.ctuet.edu.vn' },
  }));
  const s3 = await upsert(Project, { code: 'SESS-2025-003' }, projDoc('SESS-2025-003', {
    title: 'Thiết bị Bón Phân Tự động Cho Vườn Nhà Ở',
    category: 'ENV_TOUR', faculty: 'Khoa Quản lý Công nghiệp',
    abstract: 'Thiết bị bón phân tự động nhỏ cho vườn nhà ở.',
    problemStatement: 'Gia đình không có thiết bị bón phân tự động cho cây cảnh nhà ở.',
    solution: 'Thiết bị bón phân tự động điều khiển qua app di động.',
    businessModel: 'Bán thiết bị gia đình.',
    competitionId: comp2025._id, competitionTitle: 'Cuộc thi Ý tưởng Khởi nghiệp Sinh viên CTUT 2025',
    version: 1, status: PROJECT_STATUS.COMPLETED, level: PROJECT_LEVEL.UNIVERSITY,
    ownerId: sv3._id,
    award: { rank: 'Giải Ba', prizeName: 'Giải Ba Cuộc thi SESS 2025', cashAmount: 10000000, certificateCode: 'CTUT-2025-GN-003', awardedAt: date('2025-09-15'), decisionNumber: 'QD-01/2025/CTUT' },
    finalScore: 8.3,
    leaderInfo: { fullName: 'Lê Minh Hoàng', studentId: '2200318', className: 'QLCT K22C', faculty: 'Khoa Quản lý Công nghiệp', email: 'sv.leminhhoang@student.ctuet.edu.vn' },
  }));
  console.log('[PROJECT] Upsert 3 dự án SESS-2025 COMPLETED (Giải Nhất/Nhì/Ba)');

  // ============ 6. THÀNH VIÊN DỰ ÁN ============
  const ensureMember = async (project, user, role) => {
    const exists = await ProjectMember.findOne({ projectId: project._id, userId: user._id });
    const doc = { projectId: project._id, userId: user._id, email: user.email, role, status: 'ACCEPTED', invitedBy: adminNew._id, joinedAt: NOW };
    if (exists) await ProjectMember.findOneAndUpdate({ projectId: project._id, userId: user._id }, { $set: doc }, { new: true });
    else await ProjectMember.create(doc);
    console.log(`[MEMBER] ${exists ? 'Cập nhật' : 'Tạo'}: ${user.email} -> ${project.code} (${role})`);
  };
  await ensureMember(p1, sv1, 'OWNER');
  await ensureMember(p1, sv3, 'MEMBER');
  await ensureMember(p2, sv2, 'OWNER');
  await ensureMember(p3, sv1, 'OWNER');
  await ensureMember(p4, sv3, 'OWNER');
  await ensureMember(s1, sv1, 'OWNER');
  await ensureMember(s2, sv2, 'OWNER');
  await ensureMember(s3, sv3, 'OWNER');

  // ============ 7. PHÂN CÔNG MENTOR ============
  const ensureAssignment = async (project, mentor, assignedBy) => {
    const exists = await MentorAssignment.findOne({ projectId: project._id, mentorId: mentor._id });
    const doc = { projectId: project._id, mentorId: mentor._id, assignedBy: assignedBy._id, status: ASSIGNMENT_STATUS.ASSIGNED, assignedAt: NOW, startedAt: NOW, note: '' };
    if (exists) await MentorAssignment.findOneAndUpdate({ projectId: project._id, mentorId: mentor._id }, { $set: doc }, { new: true });
    else await MentorAssignment.create(doc);
    console.log(`[ASSIGNMENT] ${exists ? 'Cập nhật' : 'Tạo'}: ${mentor.email} -> ${project.code}`);
  };
  await ensureAssignment(p1, mentor1, adminNew);
  await ensureAssignment(p2, mentor2, adminNew);
  await ensureAssignment(p3, mentor1, adminNew);

  // ============ 8. MỐC TIẾN ĐỘ + MINH CHỨNG + GÓP Ý ============
  const ensureMilestone = async (project, creator, data) => {
    const exists = await ProjectMilestone.findOne({ projectId: project._id, title: data.title });
    const doc = {
      projectId: project._id, createdBy: creator._id, title: data.title, description: data.description,
      startDate: data.startDate, dueDate: data.dueDate, status: data.status || MILESTONE_STATUS.COMPLETED,
      evidence: data.evidence || {},
    };
    if (exists) await ProjectMilestone.findOneAndUpdate({ projectId: project._id, title: data.title }, { $set: doc }, { new: true });
    else await ProjectMilestone.create(doc);
    console.log(`[MILESTONE] ${exists ? 'Cập nhật' : 'Tạo'}: ${data.title} (${project.code})`);
  };
  const ensureFeedback = async (project, mentor, content) => {
    const exists = await ProjectFeedback.findOne({ projectId: project._id, mentorId: mentor._id, content });
    if (exists) { console.log(`[FEEDBACK] Đã có: ${project.code}`); return; }
    await ProjectFeedback.create({ projectId: project._id, mentorId: mentor._id, content });
    console.log('[FEEDBACK] Tạo góp ý mentor cho', project.code);
  };

  await ensureMilestone(p1, sv1, {
    title: 'Lắp đặt hệ thống cảm biến độ ẩm và kết nối IoT trung tâm',
    description: 'Lắp cảm biến độ ẩm, độ mặn, kết nối trung tâm điều khiển IoT.',
    startDate: date('2026-09-01'), dueDate: date('2026-10-05'),
    status: MILESTONE_STATUS.COMPLETED,
    evidence: { submittedBy: sv1._id, url: 'https://drive.ctut.edu.vn/ev/sess2026-p1-m1.pdf', fileName: 'bao-cao-moc-1.pdf', note: 'Minh chứng lắp đặt cảm biến xong', submittedAt: date('2026-10-06'), isLate: false },
  });
  await ensureMilestone(p1, sv1, {
    title: 'Phát hành ứng dụng điều khiển tưới thông minh',
    description: 'Ứng dụng di động điều khiển hệ thống tưới theo độ ẩm nước thực tế.',
    startDate: date('2026-10-07'), dueDate: date('2026-10-25'),
    status: MILESTONE_STATUS.COMPLETED,
    evidence: { submittedBy: sv1._id, url: 'https://drive.ctut.edu.vn/ev/sess2026-p1-m2.apk', fileName: 'app-tuoi.apk', note: 'Minh chứng app điều khiển tưới', submittedAt: date('2026-10-26'), isLate: false },
  });
  await ensureFeedback(p1, mentor1, 'Minh chứng 2 mốc chuẩn, có thể chạy thực tế trực tiếp. Đề nghị cập nhật tài liệu kế hoạch kinh doanh.');
  await ensureFeedback(p1, mentor1, 'Cảm ơn đội đã hoàn thành mạng demo. Đề nghị sửa lỗi mất mạng cảm biến ở giai đoạn 2.');

  await ensureMilestone(p2, sv2, {
    title: 'Xây dựng mã QR và ghi nguồn gốc Blockchain',
    description: 'Sinh mã QR với trang thông tin, lưu nguồn gốc lên chuỗi Blockchain.',
    startDate: date('2026-09-10'), dueDate: date('2026-10-20'),
    status: MILESTONE_STATUS.COMPLETED,
    evidence: { submittedBy: sv2._id, url: 'https://drive.ctut.edu.vn/ev/sess2026-p2-m1.pdf', fileName: 'blockchain-demo.pdf', note: 'Minh chứng demo blockchain', submittedAt: date('2026-10-21'), isLate: false },
  });
  await ensureFeedback(p2, mentor2, 'Demo Blockchain chuẩn, có thể tính tiền mở rộng nguồn gốc.');

  await ensureMilestone(p3, sv1, {
    title: 'Tập huấn mô hình AI phân loại rác thai',
    description: 'Tập huấn mô hình nhận dạng hình ảnh phân loại rác thai nhựa.',
    startDate: date('2026-09-15'), dueDate: date('2026-10-18'),
    status: MILESTONE_STATUS.COMPLETED,
    evidence: { submittedBy: sv1._id, url: 'https://drive.ctut.edu.vn/ev/sess2026-p3-m1.ipynb', fileName: 'ai-training.ipynb', note: 'Minh chứng mô hình AI đã tập huấn', submittedAt: date('2026-10-19'), isLate: false },
  });
  await ensureFeedback(p3, mentor1, 'Mô hình AI có chuẩn độ chính xác, đề nghị bổ sung tập dữ liệu rác nhựa trường học.');

  // ============ 9. VÒNG ĐÁNH GIÁ + PHIẾU CHẤM ============
  const round = await upsert(EvaluationRound, { roundNumber: 1, roundName: 'Vòng chung kết SESS 2026' }, {
    roundNumber: 1,
    roundName: 'Vòng chung kết SESS 2026',
    rubricId: rubric._id,
    competitionId: comp2026._id,
    stageType: 'FINAL',
    status: 'CLOSED',
    description: 'Vòng chung kết đánh giá 3 dự án duyệt của SESS 2026.',
    submissionOpenAt: date('2026-08-01'), submissionCloseAt: date('2026-10-31'),
    scoringOpenAt: date('2026-10-01'), scoringCloseAt: date('2026-11-20'),
    isActive: false, isPublished: true, publishedAt: date('2026-11-21'),
    createdBy: adminNew._id, updatedBy: adminNew._id,
  });
  console.log('[ROUND] Tạo vòng chung kết SESS 2026');

  const scores1 = [
    { criterionId: criterionIds[0], score: 8.5, comment: 'Ý tưởng mới mẻ, phù hợp vùng Đồng Bằng.' },
    { criterionId: criterionIds[1], score: 9.0, comment: 'Hệ thống IoT chất lượng cao, demo tốt.' },
    { criterionId: criterionIds[2], score: 8.0, comment: 'Thực tế tốt, có thể mở rộng.' },
    { criterionId: criterionIds[3], score: 8.5, comment: 'Trình bày rõ ràng, deck chuẩn.' },
    { criterionId: criterionIds[4], score: 7.5, comment: 'Tác động xã hội trung bình trở lên cao.' },
  ];
  const scores2 = [
    { criterionId: criterionIds[0], score: 8.0, comment: 'Ý tưởng nguồn gốc có ý nghĩa.' },
    { criterionId: criterionIds[1], score: 7.5, comment: 'Blockchain demo chưa đầy đủ.' },
    { criterionId: criterionIds[2], score: 8.5, comment: 'Thực tế cao người tiêu dùng quan tâm.' },
    { criterionId: criterionIds[3], score: 6.5, comment: 'Trình bày cần sửa đổi thêm.' },
    { criterionId: criterionIds[4], score: 7.0, comment: 'Tác động xã hội trung bình.' },
  ];
  const scores3 = [
    { criterionId: criterionIds[0], score: 7.5, comment: 'Ý tưởng AI phù hợp trường học.' },
    { criterionId: criterionIds[1], score: 8.0, comment: 'Mô hình nhận dạng chuẩn.' },
    { criterionId: criterionIds[2], score: 7.0, comment: 'Thực tế của bộ học đường trung bình.' },
    { criterionId: criterionIds[3], score: 8.0, comment: 'Trình bày tốt, ứng dụng di động.' },
    { criterionId: criterionIds[4], score: 6.0, comment: 'Tác động xã hội hợp lý.' },
  ];

  const ensureEval = async (project, evaluator, scores, total, feedback) => {
    const exists = await HumanEvaluation.findOne({ evaluationRoundId: round._id, projectId: project._id, evaluatorId: evaluator._id });
    const doc = {
      evaluationRoundId: round._id, projectId: project._id, evaluatorId: evaluator._id, rubricVersionId: rubric._id,
      scores, totalScore: total, generalFeedback: feedback, status: 'SUBMITTED', submittedAt: NOW,
    };
    if (exists) await HumanEvaluation.findOneAndUpdate({ evaluationRoundId: round._id, projectId: project._id, evaluatorId: evaluator._id }, { $set: doc }, { new: true });
    else await HumanEvaluation.create(doc);
    console.log(`[EVAL] ${exists ? 'Cập nhật' : 'Tạo'}: phiếu chấm ${evaluator.fullName} cho ${project.code} (${total})`);
  };
  await ensureEval(p1, judge1, scores1, 41.5, 'Dự án xuất sắc, đứng nhất giải SESS 2026.');
  await ensureEval(p2, judge1, scores2, 37.5, 'Có tiềm năng, cần hoàn thiện trình bày.');
  await ensureEval(p3, judge1, scores3, 36.5, 'Tốt cho mô trường học, đề nghị bổ sung thêm dữ liệu.');
  console.log('[JUDGE2] Phan công chưa chấm (được thêm vào mảng project.judges, chưa có phiếu chấm)');

  // ============ 10. CHIẾN DỊCH BÌNH CHỌN ============
  await upsert(VotingCampaign, { slug: 'binh-chon-sess-2026' }, {
    title: 'Bình chọn Dự án Khởi nghiệp SESS 2026',
    slug: 'binh-chon-sess-2026',
    description: 'Chiến dịch bình công công khai các dự án khởi nghiệp sinh viên của Cuộc thi SESS 2026. Mỗi người được bình chọn một lần cho dự án yêu thích.',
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
  console.log('[BÌNH CHỌN] Tạo chiến dịch ACTIVE showRealtimeResults=true; phiếu: P1=42, P2=29, P3=18');

  await upsert(VotingCampaign, { slug: 'binh-chon-sess-2025' }, {
    title: 'Bình chọn Dự án Khởi nghiệp SESS 2025',
    slug: 'binh-chon-sess-2025',
    description: 'Chiến dịch bình chọn công khai các dự án khởi nghiệp sinh viên của Cuộc thi SESS 2025.',
    competitionId: comp2025._id,
    projectIds: [s1._id, s2._id, s3._id],
    voteType: 'PROJECT',
    status: 'CLOSED',
    isPublic: true,
    startAt: date('2025-07-01'), endAt: date('2025-08-31'),
    maxVotesPerVoter: 1,
    showRealtimeResults: true,
    createdBy: adminNew._id, updatedBy: adminNew._id,
  });
  await ProjectVote.deleteMany({ voterKey: /^ctut:seed2025:/ });
  const votes2025 = [];
  const addVotes2025 = (projectId, count) => {
    for (let i = 1; i <= count; i += 1) votes2025.push({ projectId, voterKey: `ctut:seed2025:${projectId}:voter${String(i).padStart(3, '0')}`, option: 'vote-project', comment: '', recaptchaScore: 0.9, recaptchaAction: 'login', ipHash: `seed2025-hash-${i}` });
  };
  addVotes2025(s1._id, 35);
  addVotes2025(s2._id, 25);
  addVotes2025(s3._id, 15);
  await ProjectVote.insertMany(votes2025, { ordered: false });
  console.log('[BÌNH CHỌN 2025] Tạo chiến dịch CLOSED; phiếu: S1=35, S2=25, S3=15');

  // ============ 11. PHÚC KHÁNG + NHẬN THƯỞNG ============
  const appeal = await upsert(Appeal, { projectId: s2._id, submittedBy: sv2._id }, {
    projectId: s2._id, evaluationRoundId: round._id, submittedBy: sv2._id,
    reason: 'Điểm chấm vòng chung kết không phản ánh chất lượng mô hình đã triển khai ở trường. Đề nghị quyết định đánh giá lại.',
    evidenceUrls: [],
    status: 'PENDING',
  });
  console.log('[APPEAL] Tạo yêu cầu phúc kháng của SV 2 trên dự án SESS-2025-002 (Giải Nhì)');

  await upsert(RewardClaim, { projectId: s1._id, submittedBy: sv1._id }, {
    projectId: s1._id, submittedBy: sv1._id, status: 'PENDING',
    bankName: 'Ngân hàng TMCP Nông nghiệp và Phát triển Nông thôn Việt Nam - Agribank Chi nhánh Cần Thơ',
    accountNumber: '1234567890123',
    accountHolder: 'Nguyễn Văn An',
    taxCode: '', idCardNumber: '', submittedAt: date('2025-09-20'),
    note: 'Nhận tiền thưởng Giải Nhất của mục giải SESS 2025.',
  });
  console.log('[REWARD] Tạo yêu cầu nhận thưởng dự án Giải Nhất SESS 2025');

  // ============ 12. TIN TỨC ============
  const newsItems = [
    { title: 'Kế hoạch tổ chức Cuộc thi Khởi nghiệp Đổi mới Sáng tạo Sinh viên CTUT 2026', slug: 'ke-hoach-to-chuc-sess-2026', summary: 'Ban Tổ chức công bố kế hoạch, thể lệ và tiến độ Cuộc thi SESS-CTUT 2026, mở đăng ký từ 10/01 đến 30/06/2026.', content: '<p>Ban Tổ chức Cuộc thi SESS-CTUT trân trọng công bố kế hoạch tổ chức Cuộc thi Khởi nghiệp Đổi mới Sáng tạo Sinh viên năm 2026. Thời gian nhận đăng ký từ ngày 10/01/2026 đến hết ngày 30/06/2026. Đề nghị các nhóm sinh viên theo dõi và đăng ký tham dự đúng thời hạn.</p>', category: 'Thông báo', publishedAt: date('2026-01-10') },
    { title: 'Hướng dẫn nộp bài viết và Poster dự án theo 03 mẫu phiếu đánh giá', slug: 'huong-dan-nop-bai-viet-poster-sess-2026', summary: 'Hướng dẫn các nhóm hoàn thiện và nộp bài viết tổng hợp, poster dự án theo 03 mẫu phiếu đánh giá quy định.', content: '<p>Ban Tổ chức hướng dẫn các nhóm nộp bài viết tổng hợp và poster dự án theo đúng 03 mẫu phiếu đánh giá: phiếu chấm chuyên môn, phiếu đánh giá của Giảng viên cố vấn và phiếu bình chọn cộng đồng. Hồ sơ được nộp trực tuyến trên hệ thống trước thời hạn quy định.</p>', category: 'Hướng dẫn', publishedAt: date('2026-11-01') },
    { title: 'Lịch tập huấn Pitching và Cố vấn dự án SESS 2026', slug: 'lich-tap-huan-pitching-co-van-sess-2026', summary: 'Thông báo lịch tập huấn Pitching và cố vấn dự án dành cho các nhóm và Giảng viên cố vấn SESS 2026.', content: '<p>Ban Tổ chức thông báo lịch tập huấn Pitching và cố vấn dự án dành cho các nhóm tham gia SESS 2026. Thời gian: 15/11/2026, 13:30. Địa điểm: Hội trường A - Cơ sở Cần Thơ. Kính đề nghị các nhóm và Giảng viên cố vấn tham dự đầy đủ, đúng giờ.</p>', category: 'Sự kiện', publishedAt: date('2026-11-05') },
    { title: 'Thông báo mở bình chọn cộng đồng dự án khởi nghiệp SESS 2026', slug: 'mo-binh-chon-cong-dong-sess-2026', summary: 'Cổng bình chọn cộng đồng chính thức mở, mỗi người bình chọn một lần cho dự án yêu thích từ 01/11 đến 30/11/2026.', content: '<p>Ban Tổ chức thông báo chính thức mở cổng bình chọn cộng đồng dành cho các dự án khởi nghiệp SESS 2026. Mỗi người bình chọn một lần cho dự án yêu thích. Thời gian bình chọn từ ngày 01/11/2026 đến hết ngày 30/11/2026 trên Cổng thông tin của Trường.</p>', category: 'Thông báo', publishedAt: date('2026-11-01') },
  ];
  for (const n of newsItems) {
    await upsert(News, { slug: n.slug }, { ...n, isPublished: true, authorId: adminNew._id });
  }
  console.log('[NEWS] Upsert 4 bài tin PUBLISHED');

  // ============ 13. NỘI DUNG TRANG CÔNG KHAI (SiteContent) ============
  const siteContentKeys = ['home', 'footer', 'rules', 'about', 'support', 'criteria_notes', 'contact_info'];
  for (const key of siteContentKeys) {
    const defaults = DEFAULT_SITE_CONTENT[key];
    if (defaults) {
      await SiteContent.findOneAndUpdate({ key }, { $setOnInsert: { ...defaults, createdBy: adminNew._id, updatedBy: adminNew._id } }, { upsert: true, new: true, setDefaultsOnInsert: true });
    }
  }
  console.log('[SITE_CONTENT] Upsert 5 mục nội dung trang công khai');

  // ============ 14. THÔNG BÁO (dùng collection thuần để bỏ lỗi hook validate của Model) ============
  const notifsCol = mongoose.connection.collection('notifications');
  await notifsCol.deleteMany({ 'metadata.seed': 'init-official-ctut' });
  const notifDocs = [
    { recipientId: sv1._id, recipientRole: 'student', title: '[Thông báo chính thức] Kế hoạch tổ chức Cuộc thi Khởi nghiệp SESS-CTUT 2026', content: 'Ban Tổ chức Cuộc thi SESS-CTUT thông báo kế hoạch tổ chức Cuộc thi Khởi nghiệp Đổi mới Sáng tạo Sinh viên năm 2026, dự kiến khai mạc ngày 10/01/2026 và bế mạc trao giải tháng 12/2026. Đề nghị các nhóm sinh viên theo dõi và đăng ký tham dự đúng thời hạn.', type: 'info', isRead: false, link: '/competitions', relatedEvaluationId: null, relatedProjectId: null, userId: sv1._id, read: false, metadata: { seed: 'init-official-ctut' }, createdAt: NOW, updatedAt: NOW },
    { recipientId: sv2._id, recipientRole: 'student', title: '[Hướng dẫn] Nộp bài viết và Poster theo 03 mẫu phiếu đánh giá', content: 'Ban Tổ chức hướng dẫn các nhóm nộp bài viết tổng hợp và poster dự án theo đúng 03 mẫu phiếu đánh giá (phiếu chấm chuyên môn, phiếu đánh giá cố vấn và phiếu bình chọn cộng đồng). Đề nghị hoàn thiện và nộp trực tuyến trên hệ thống trước thời hạn quy định.', type: 'info', isRead: false, link: '/projects', relatedEvaluationId: null, relatedProjectId: null, userId: sv2._id, read: false, metadata: { seed: 'init-official-ctut' }, createdAt: NOW, updatedAt: NOW },
    { recipientId: mentor1._id, recipientRole: 'mentor', title: '[Lịch trình & Thời hạn] Lịch tập huấn và cố vấn dự án SESS-CTUT', content: 'Ban Tổ chức thông báo lịch tập huấn và cố vấn dành cho Giảng viên cố vấn cùng các nhóm dự án. Thời gian: 15/11/2026, 13:30. Địa điểm: Hội trường A - Cơ sở Cần Thơ. Kính đề nghị Quý Thầy/Cô bố trí thời gian tham dự đầy đủ, đúng giờ.', type: 'warning', isRead: false, link: '/mentor/projects', relatedEvaluationId: null, relatedProjectId: p1._id, userId: mentor1._id, read: false, metadata: { seed: 'init-official-ctut' }, createdAt: NOW, updatedAt: NOW },
    { recipientId: sv1._id, recipientRole: 'student', title: '[Thông báo chính thức] Mở bình chọn cộng đồng dự án khởi nghiệp SESS 2026', content: 'Ban Tổ chức thông báo chính thức mở cổng bình chọn cộng đồng dành cho các dự án khởi nghiệp SESS 2026. Mỗi người bình chọn một lần cho dự án yêu thích. Thời gian bình chọn từ ngày 01/11/2026 đến hết ngày 30/11/2026.', type: 'info', isRead: false, link: '/', relatedEvaluationId: null, relatedProjectId: null, userId: sv1._id, read: false, metadata: { seed: 'init-official-ctut' }, createdAt: NOW, updatedAt: NOW },
    { recipientId: judge1._id, recipientRole: 'judge', title: '[Phân công chuyên môn] Phân công chấm điểm vòng Chung kết SESS 2026', content: 'Ban Tổ chức phân công Quý Thầy/Cô phụ trách chấm điểm các dự án tại vòng Chung kết Cuộc thi SESS-CTUT 2026. Kính đề nghị truy cập hệ thống để xác nhận và triển khai chấm điểm theo đúng tiến độ quy định.', type: 'info', isRead: false, link: '/judge/evaluations', relatedEvaluationId: null, relatedProjectId: null, userId: judge1._id, read: false, metadata: { seed: 'init-official-ctut' }, createdAt: NOW, updatedAt: NOW },
    { recipientId: adminNew._id, recipientRole: 'admin', title: '[Chờ phê duyệt] Có hồ sơ dự án mới cần thẩm định', content: 'Hồ sơ dự án «Thiết bị Sấy Nông sản Năng lượng Mặt trời Thông minh» (Mã: SESS-2026-004) đã được nộp và đang chờ Ban Tổ chức phê duyệt. Đề nghị Quý cán bộ truy cập hệ thống để thẩm định và xử lý theo quy trình.', type: 'warning', isRead: false, link: '/admin/projects/' + p4._id, relatedEvaluationId: null, relatedProjectId: p4._id, userId: adminNew._id, read: false, metadata: { seed: 'init-official-ctut' }, createdAt: NOW, updatedAt: NOW },
  ];
  await notifsCol.insertMany(notifDocs, { ordered: false });
  console.log('[NOTIFICATION] Tạo', notifDocs.length, 'thông báo cho Student/Mentor/Judge/Admin');

  // ============ BÁO CÁO ============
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
    sitecontents: await SiteContent.countDocuments(),
  };
  console.log('========== TỔNG SỐ BẢN GHI ĐÃ NẠP ==========');
  for (const [key, val] of Object.entries(counts)) console.log(`  ${key}: ${val}`);
  console.log('===========================================');
  console.log('[HOÀN TẤT] Đã nạp dữ liệu chính thức CTUT (idempotent, có chạy lại được).');
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error('[LỖI]', error.message);
  process.exit(1);
});
