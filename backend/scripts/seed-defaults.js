const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const env = require('../src/config/env');
const CatalogItem = require('../src/models/CatalogItem');
const Competition = require('../src/models/Competition');
const EvaluationRubric = require('../src/models/EvaluationRubric');
const VotingCampaign = require('../src/models/VotingCampaign');
const News = require('../src/models/News');
const Project = require('../src/models/Project');
const User = require('../src/models/User');
const { RUBRIC_STATUS } = require('../src/utils/constants');

const upsert = (Model, filter, doc) =>
  Model.findOneAndUpdate(filter, { $set: doc }, { upsert: true, new: true });

// Làm sạch văn bản bị hỏng encoding: xóa ký tự thay thế \uFFFD và dấu '?' trong giữa chữ.
const REPLACEMENT_CHAR = /\uFFFD/g;
const BROKEN_QUESTION = /[A-Za-z\u00C0-\u024F\uFFFD]\?[A-Za-z\u00C0-\u024F\uFFFD]/g;
function cleanText(value) {
  if (typeof value !== 'string') return value;
  let cleaned = value.replace(REPLACEMENT_CHAR, '');
  cleaned = cleaned.replace(BROKEN_QUESTION, (m) => m[0] + m[2]);
  return cleaned.replace(/\s+/g, ' ').trim();
}

// Quy tắc thu thập các trường chuỗi bị hỏng để update bằng $set (không xóa dữ liệu khác).
function collectDirty(obj, prefix, out) {
  if (obj === null || obj === undefined) return;
  if (typeof obj === 'string') {
    const cleaned = cleanText(obj);
    if (cleaned !== obj) out[prefix] = cleaned;
    return;
  }
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => collectDirty(v, `${prefix}.${i}`, out));
    return;
  }
  if (typeof obj === 'object') {
    for (const key of Object.keys(obj)) {
      collectDirty(obj[key], prefix ? `${prefix}.${key}` : key, out);
    }
  }
}

async function sanitizeDbCollections() {
  const collections = [News, VotingCampaign, Competition, CatalogItem, EvaluationRubric, Project];
  let totalFixed = 0;
  for (const Model of collections) {
    const cursor = Model.find({}).lean();
    for (const doc of await cursor) {
      const dirty = {};
      collectDirty(doc, '', dirty);
      const changedKeys = Object.keys(dirty).filter((k) => k !== '__v' && !k.startsWith('_id'));
      if (changedKeys.length > 0) {
        const set = {};
        for (const k of changedKeys) set[k] = dirty[k];
        await Model.updateOne({ _id: doc._id }, { $set: set });
        totalFixed += changedKeys.length;
      }
    }
  }
  console.log(`[Sanitize] Đã làm sạch ${totalFixed} trường văn bản hỏng trong sess_db.`);
}

const main = async () => {
  await mongoose.connect(env.mongoUri);

  const admin = await User.findOne({ role: 'ADMIN' }) || await User.findOne();
  const createdBy = admin ? admin._id : new mongoose.Types.ObjectId();

  // --- CatalogItem: 3 nhóm có tên + mô tả tiếng Việt chuẩn ---
  const catalogs = [
    { type: 'PROJECT_CATEGORY', code: 'IT_AI', name: 'CNTT & AI', description: 'Dự án thuộc lĩnh vực công nghệ thông tin và trí tuệ nhân tạo.', displayOrder: 1 },
    { type: 'PROJECT_CATEGORY', code: 'AGRI', name: 'Nông nghiệp công nghệ cao', description: 'Dự án ứng dụng công nghệ cao vào sản xuất nông nghiệp.', displayOrder: 2 },
    { type: 'PROJECT_CATEGORY', code: 'ECOM', name: 'Thương mại điện tử', description: 'Dự án sàn thương mại điện tử, bán hàng và dịch vụ trực tuyến.', displayOrder: 3 },
    { type: 'PROJECT_CATEGORY', code: 'EDU', name: 'Giáo dục', description: 'Dự án công nghệ giáo dục và học tập trực tuyến.', displayOrder: 4 },
    { type: 'PROJECT_CATEGORY', code: 'ENV_TOUR', name: 'Môi trường & Du lịch', description: 'Dự án bảo vệ môi trường và du lịch bền vững.', displayOrder: 5 },
    { type: 'EVIDENCE_TYPE', code: 'PITCH_DECK', name: 'Pitch Deck PDF', description: 'Bình luận thuyết minh dự án dùng file PDF.', allowedExtensions: ['pdf'], maxSizeMb: 10, displayOrder: 1 },
    { type: 'EVIDENCE_TYPE', code: 'VIDEO_PITCH', name: 'Video Pitching', description: 'Video giới thiệu và pitch dự án khởi nghiệp.', allowedExtensions: ['mp4', 'mov'], maxSizeMb: 100, displayOrder: 2 },
    { type: 'EVIDENCE_TYPE', code: 'POSTER', name: 'Poster dì thi', description: 'Bảng posters giới thiệu dự án thi đấu.', allowedExtensions: ['png', 'jpg', 'pdf'], maxSizeMb: 20, displayOrder: 3 },
    { type: 'EVIDENCE_TYPE', code: 'FINANCIAL', name: 'Kế hoạch tài chính', description: 'Tài liệu dự toán và kế hoạch tài chính dự án.', allowedExtensions: ['xlsx', 'pdf'], maxSizeMb: 20, displayOrder: 4 },
    { type: 'FACULTY', code: 'CNTT', name: 'Khoa Công nghệ Thông tin', description: 'Khoa Công nghệ Thông tin.', displayOrder: 1 },
    { type: 'FACULTY', code: 'CK', name: 'Khoa Cơ Khí', description: 'Khoa Cơ Khí.', displayOrder: 2 },
    { type: 'FACULTY', code: 'DDT', name: 'Khoa Điện - Điện tử.', description: 'Khoa Điện - Điện tử.', displayOrder: 3 },
    { type: 'FACULTY', code: 'QTKD', name: 'Khoa Quản trị kinh doanh', description: 'Khoa Quản Trị Kinh Doanh.', displayOrder: 4 },
  ];
  for (const c of catalogs) await upsert(CatalogItem, { type: c.type, code: c.code }, c);

  // --- Competition: SESS-2026 ---
  await upsert(Competition, { code: 'SESS-2026' }, {
    code: 'SESS-2026',
    name: 'Cuộc thi Khởi nghiệp Sinh viên CTUT - SESS 2026',
    slug: 'sess-2026',
    season: '2026-2027',
    status: 'OPEN',
    isPublic: true,
    description: 'Cuộc thi Khởi nghiệp Sinh viên CTUT - SESS 2026 là sân chơi cho các nhóm sinh viên đổ ý tưởng, xây dựng mô hình và pitch dự án khởi nghiệp.',
    rules: 'Đội nhóm gồm 2-5 sinh viên, nộp hồ sơ dự án theo quy trình, tham gia vòng sơ khảo và vòng chung kết.',
    categories: ['IT_AI', 'AGRI', 'ECOM', 'EDU', 'ENV_TOUR'],
    prizes: [
      { rank: 'Giải nhất', name: 'Giải Nhất', cashAmount: 30000000, description: 'Tiền thưởng và giấy chứng nhận.' },
      { rank: 'Giải nhì', name: 'Giải Nhì', cashAmount: 20000000, description: 'Tiền thưởng và giấy chứng nhận.' },
      { rank: 'Giải ba', name: 'Giải Ba', cashAmount: 10000000, description: 'Tiền thưởng và giấy chứng nhận.' },
    ],
    registrationOpenAt: new Date('2026-01-10'),
    registrationCloseAt: new Date('2026-06-30'),
    votingOpenAt: new Date('2026-07-01'),
    votingCloseAt: new Date('2026-08-31'),
    resultAnnouncedAt: new Date('2026-09-15'),
    createdBy,
    updatedBy: createdBy,
  });

  // --- VotingCampaign: liên kết SESS-2026 ---
  const comp = await Competition.findOne({ code: 'SESS-2026' });
  const projectIds = (await Project.find({}).select('_id').limit(50).lean()).map((p) => p._id);
  await upsert(VotingCampaign, { slug: 'binh-chon-sess-2026' }, {
    title: 'Bình chọn Dự án Khởi nghiệp SESS 2026',
    slug: 'binh-chon-sess-2026',
    description: 'Chiến dịch bình chọn công khai các dự án khởi nghiệp sinh viên của Cuộc thi SESS 2026. Mỗi người được bình chọn một lần cho dự án yêu thích.',
    competitionId: comp ? comp._id : null,
    projectIds,
    voteType: 'PROJECT',
    status: 'ACTIVE',
    isPublic: true,
    startAt: new Date('2026-07-01'),
    endAt: new Date('2026-08-31'),
    maxVotesPerVoter: 3,
    showRealtimeResults: true,
    createdBy,
    updatedBy: createdBy,
  });

  // --- News: tối thiểu 3 bài đã xuất bản ---
  const now = new Date();
  await upsert(News, { slug: 'thong-bao-khai-mac-sess-2026' }, {
    title: 'Thông báo khai mạc Cuộc thi Khởi nghiệp Sinh viên CTUT - SESS 2026',
    slug: 'thong-bao-khai-mac-sess-2026',
    summary: 'Cuộc thi Khởi nghiệp Sinh viên CTUT - SESS 2026 chính thức khai mạc, mở đăng ký từ ngày 10/01/2026.',
    content: '<p>Ban Tổ chức thông báo khai mạc Cuộc thi Khởi nghiệp Sinh viên CTUT - SESS 2026. Đăng ký từ 10/01 đến 30/06/2026.</p>',
    thumbnailUrl: '',
    category: 'Thông báo',
    isPublished: true,
    publishedAt: new Date('2026-01-10'),
    authorId: createdBy,
  });
  await upsert(News, { slug: 'su-kien-hoi-thao-khoi-nghiep-sess-2026' }, {
    title: 'Sự kiện Hội thảo Khởi nghiệp SESS 2026',
    slug: 'su-kien-hoi-thao-khoi-nghiep-sess-2026',
    summary: 'Hội thảo Khởi nghiệp SESS 2026 tập hợp các diễn giả chuyên gia chia sẻ kinh nghiệm thực tiễn.',
    content: '<p>Hội thảo Khởi nghiệp SESS 2026 sẽ diễn ra tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ.</p>',
    thumbnailUrl: '',
    category: 'Sự kiện',
    isPublished: true,
    publishedAt: new Date('2026-02-15'),
    authorId: createdBy,
  });
  await upsert(News, { slug: 'tin-tuc-don-vi-tham-gia-tang' }, {
    title: 'Tin tức: Số đơn vị đăng ký tham gia SESS 2026 tăng mạnh',
    slug: 'tin-tuc-don-vi-tham-gia-tang',
    summary: 'Sau nửa tháng khai mạc, số đơn vị sinh viên đăng ký tham gia SESS 2026 đã đạt mức ưu việt.',
    content: '<p>Số lượng nhóm sinh viên đăng ký tham gia Cuộc thi SESS 2026 tăng mạnh sau nửa tháng khai mạc.</p>',
    thumbnailUrl: '',
    category: 'Tin tức',
    isPublished: true,
    publishedAt: new Date('2026-01-25'),
    authorId: createdBy,
  });

  // --- EvaluationRubric: 1 bộ ACTIVE, tổng trọng số 100% ---
  await upsert(EvaluationRubric, { name: 'Tiêu chí đánh giá khởi nghiệp sinh viên' }, {
    name: 'Tiêu chí đánh giá khởi nghiệp sinh viên',
    description: 'Bộ tiêu chí đánh giá toàn diện cho các dự án khởi nghiệp sinh viên tham gia SESS 2026.',
    version: 1,
    status: RUBRIC_STATUS.ACTIVE,
    criteria: [
      { name: 'Ý tưởng', description: 'Tính mới mẻ và đột phá của ý tưởng khởi nghiệp.', weight: 25, minScore: 0, maxScore: 10, order: 1 },
      { name: 'Kỹ thuật', description: 'Chất lượng và khả năng thực hiện của giải pháp kỹ thuật.', weight: 25, minScore: 0, maxScore: 10, order: 2 },
      { name: 'Thực tế', description: 'Tính khả thi và ứng dụng thực tế của dự án.', weight: 25, minScore: 0, maxScore: 10, order: 3 },
      { name: 'Trình bày', description: 'Chất lượng trình bày, pitch deck và tài liệu đính kèm.', weight: 25, minScore: 0, maxScore: 10, order: 4 },
    ],
    totalWeight: 100,
    createdBy,
  });

  // Làm sạch dữ liệu seed còn lại trong sess_db (không xóa dữ liệu hợp lệ khác).
  await sanitizeDbCollections();

  console.log('[Seed] Done');
  await mongoose.disconnect();
};

main().catch((e) => { console.error(e.message); process.exit(1); });
