require('dotenv').config();
const mongoose = require('mongoose');

const uri = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/sess_db';

async function upsert(collection, filter, doc) {
  const existing = await collection.findOne(filter);
  if (existing) return existing;
  const r = await collection.insertOne({ ...doc, createdAt: new Date(), updatedAt: new Date() });
  return { _id: r.insertedId, ...doc };
}

async function main() {
  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  console.log('DB:', db.databaseName);

  const users = db.collection('users');
  const catalog = db.collection('catalogitems');
  const competitions = db.collection('competitions');
  const rubrics = db.collection('evaluationrubrics');
  const news = db.collection('news');

  const catalogs = [
    { type: 'PROJECT_CATEGORY', code: 'IT_AI', name: 'Công nghệ thông tin & Trí tuệ nhân tạo' },
    { type: 'PROJECT_CATEGORY', code: 'AGRI', name: 'Nông nghiệp & Công nghệ cao' },
    { type: 'PROJECT_CATEGORY', code: 'ECOM', name: 'Thương mại điện tử' },
    { type: 'FACULTY', code: 'CNTT', name: 'Khoa Công nghệ thông tin' },
    { type: 'FACULTY', code: 'QTKD', name: 'Khoa Quản trị kinh doanh' },
    { type: 'EVIDENCE_TYPE', code: 'PITCH_DECK', name: 'Bản trình bày (Pitch Deck)' },
    { type: 'EVIDENCE_TYPE', code: 'VIDEO_PITCH', name: 'Video thuyết trình' },
  ];
  for (const c of catalogs) await upsert(catalog, { type: c.type, code: c.code }, c);

  await upsert(rubrics, { code: 'SESS-RUBRIC-2026' }, {
    code: 'SESS-RUBRIC-2026',
    name: 'Bộ tiêu chí chấm điểm SESS 2026',
    status: 'ACTIVE',
    criteria: [
      { name: 'Tính mới và sáng tạo', weight: 20 },
      { name: 'Tính khả thi', weight: 20 },
      { name: 'Giá trị thực tiễn', weight: 20 },
      { name: 'Năng lực đội ngũ', weight: 20 },
      { name: 'Kế hoạch tài chính', weight: 20 },
    ],
  });

  const demoUsers = [
    { email: 'student.demo@ctut.edu.vn', password: 'Demo@123', role: 'student', fullName: 'Sinh viên Demo SESS' },
    { email: 'mentor.demo@ctut.edu.vn', password: 'Demo@123', role: 'mentor', fullName: 'Giảng viên Cố vấn Demo' },
    { email: 'judge.demo@ctut.edu.vn', password: 'Demo@123', role: 'judge', fullName: 'Chuyên gia Phản biện Demo' },
  ];
  for (const u of demoUsers) await upsert(users, { email: u.email }, u);

  await upsert(competitions, { code: 'SESS-2026' }, {
    code: 'SESS-2026',
    name: 'Cuộc thi Ý tưởng Khởi nghiệp Sinh viên CTUT 2026',
    status: 'OPEN',
    isPublic: true,
    description: 'Cuộc thi ý tưởng khởi nghiệp dành cho sinh viên CTUT năm 2026.',
    registrationOpenAt: new Date('2026-01-01'),
    registrationCloseAt: new Date('2026-03-01'),
    resultAnnouncedAt: new Date('2026-04-01'),
  });
  await upsert(competitions, { code: 'SESS-2025' }, {
    code: 'SESS-2025',
    name: 'Cuộc thi Khởi nghiệp Đổi mới Sáng tạo CTUT 2025',
    status: 'COMPLETED',
    isPublic: true,
    description: 'Cuộc thi khởi nghiệp đổi mới sáng tạo CTUT năm 2025 đã công bố kết quả.',
    registrationOpenAt: new Date('2025-01-01'),
    registrationCloseAt: new Date('2025-03-01'),
    resultAnnouncedAt: new Date('2025-04-01'),
  });

  const newsItems = [
    { title: 'Phát động SESS 2026', content: 'Ban tổ chức phát động cuộc thi SESS 2026.', isPublished: true },
    { title: 'Tập huấn kỹ năng thuyết trình gọi vốn', content: 'Workshop kỹ năng pitch cho sinh viên.', isPublished: true },
    { title: 'Hướng dẫn bình chọn trực tuyến', content: 'Hướng dẫn tham gia bình chọn trực tuyến.', isPublished: true },
  ];
  for (const n of newsItems) await upsert(news, { title: n.title }, n);

  console.log('=== TAI KHOAN TRINH DIEN ===');
  console.log('student.demo@ctut.edu.vn / Demo@123');
  console.log('mentor.demo@ctut.edu.vn / Demo@123');
  console.log('judge.demo@ctut.edu.vn / Demo@123');
  console.log('[Seed] Done');
  await mongoose.disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
