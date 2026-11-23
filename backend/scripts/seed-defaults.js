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
  Model.findOneAndUpdate(filter, { $setOnInsert: doc }, { upsert: true, new: true });

const main = async () => {
  await mongoose.connect(env.mongoUri);

  const catalogs = [
    { type: 'PROJECT_CATEGORY', code: 'IT_AI', name: 'CNTT & AI', displayOrder: 1 },
    { type: 'PROJECT_CATEGORY', code: 'AGRI', name: 'Nông nghi?p CNC', displayOrder: 2 },
    { type: 'PROJECT_CATEGORY', code: 'ECOM', name: 'Thuong m?i di?n t?', displayOrder: 3 },
    { type: 'PROJECT_CATEGORY', code: 'EDU', name: 'Giáo d?c', displayOrder: 4 },
    { type: 'PROJECT_CATEGORY', code: 'ENV_TOUR', name: 'Môi tru?ng & Du l?ch', displayOrder: 5 },
    { type: 'EVIDENCE_TYPE', code: 'PITCH_DECK', name: 'Pitch Deck PDF', allowedExtensions: ['pdf'], displayOrder: 1 },
    { type: 'EVIDENCE_TYPE', code: 'VIDEO_PITCH', name: 'Video Pitching', allowedExtensions: ['mp4', 'mov'], displayOrder: 2 },
    { type: 'EVIDENCE_TYPE', code: 'POSTER', name: 'Poster d? thi', allowedExtensions: ['png', 'jpg', 'pdf'], displayOrder: 3 },
    { type: 'EVIDENCE_TYPE', code: 'FINANCIAL', name: 'K? ho?ch tài chính', allowedExtensions: ['xlsx', 'pdf'], displayOrder: 4 },
    { type: 'FACULTY', code: 'CNTT', name: 'Khoa Công ngh? thông tin', displayOrder: 1 },
    { type: 'FACULTY', code: 'CK', name: 'Khoa Co khí', displayOrder: 2 },
    { type: 'FACULTY', code: 'DDT', name: 'Khoa Ði?n - Ði?n t?', displayOrder: 3 },
    { type: 'FACULTY', code: 'QTKD', name: 'Khoa Qu?n tr? kinh doanh', displayOrder: 4 },
  ];
  for (const c of catalogs) await upsert(CatalogItem, { type: c.type, code: c.code }, c);

  await upsert(Competition, { code: 'SESS-2026-001' }, {
    code: 'SESS-2026-001', name: 'SESS 2026', slug: 'sess-2026',
    season: '2026-2027', status: 'OPEN', isPublic: true,
    registrationOpenAt: new Date('2026-01-01'), registrationCloseAt: new Date('2026-12-31'),
    votingOpenAt: new Date('2026-01-01'), votingCloseAt: new Date('2026-12-31'),
  });

  const admin = await User.findOne({ role: 'ADMIN' }) || await User.findOne();
  await upsert(EvaluationRubric, { name: 'Tiêu chí m?c d?nh' }, {
    name: 'Tiêu chí m?c d?nh', version: 1, status: RUBRIC_STATUS.ACTIVE,
    criteria: [
      { name: 'Ý tu?ng', weight: 25, minScore: 0, maxScore: 10, order: 1 },
      { name: 'K? thu?t', weight: 25, minScore: 0, maxScore: 10, order: 2 },
      { name: 'Th? tru?ng', weight: 25, minScore: 0, maxScore: 10, order: 3 },
      { name: 'Trình bày', weight: 25, minScore: 0, maxScore: 10, order: 4 },
    ],
    totalWeight: 100, createdBy: admin ? admin._id : new mongoose.Types.ObjectId(),
  });

  const projectIds = (await Project.find({}).select('_id').limit(10).lean()).map((p) => p._id);
  const comp = await Competition.findOne({ code: 'SESS-2026-001' });
  await upsert(VotingCampaign, { slug: 'binh-chon-sess-2026' }, {
    title: 'Bình ch?n SESS 2026', slug: 'binh-chon-sess-2026',
    competitionId: comp._id, projectIds, voteType: 'PROJECT', status: 'ACTIVE',
    isPublic: true, startAt: new Date('2026-01-01'), endAt: new Date('2026-12-31'),
  });

  await upsert(News, { slug: 'chao-mung-sess-2026' }, {
    title: 'Chào m?ng SESS 2026', slug: 'chao-mung-sess-2026',
    summary: 'Cu?c thi kh?i d?ng', content: 'N?i dung demo', isPublished: true,
    publishedAt: new Date(), category: 'Thông báo',
  });

  console.log('[Seed] Done');
  await mongoose.disconnect();
};

main().catch((e) => { console.error(e.message); process.exit(1); });
