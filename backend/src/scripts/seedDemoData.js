const mongoose = require('mongoose');
const env = require('../config/env');
const { seedCore } = require('./demoSeed/01_core');
const { seedCompetitionsProjects } = require('./demoSeed/02_competitions_projects');
const { seedMentoringJudging } = require('./demoSeed/03_mentoring_judging');
const { seedEngagementLogs } = require('./demoSeed/04_engagement_logs');

async function main() {
  await mongoose.connect(env.mongoUri);
  console.log('[seedDemoData] Connected to MongoDB');

  try {
    let ctx = await seedCore();
    ctx = await seedCompetitionsProjects(ctx);
    ctx = await seedMentoringJudging(ctx);
    ctx = await seedEngagementLogs(ctx);

    const {
      admin,
      mentorUsers,
      judgeUsers,
      studentUsers,
      projects,
      competitions,
      rounds,
      assignments,
      milestones,
      now,
      DEMO_PASSWORD,
    } = ctx;

    console.log('\n========== THỐNG KÊ DỮ LIỆU DEMO ==========');
    console.log(`Admin: 1 (giữ nguyên admin@ctuet.edu.vn)`);
    console.log(`Giảng viên cố vấn: ${mentorUsers.length} (kèm hồ sơ Mentor)`);
    console.log(`Ban Giám khảo: ${judgeUsers.length} (đã có Whitelist + NDA)`);
    console.log(`Sinh viên: ${studentUsers.length} (mật khẩu: ${DEMO_PASSWORD})`);
    console.log(`Student Whitelist: 11 (8 đã cấp TK, 3 chưa cấp)`);
    console.log(`Judge Whitelist: 5`);
    console.log(`Cuộc thi: ${competitions.length} (SESS-2025 COMPLETED, SESS-2026 OPEN, SESS-CNTT-2026 UPCOMING)`);
    console.log(`Vòng thi: ${rounds.length} (gắn 3 Rubric chuẩn CTUT)`);
    console.log(`Dự án: ${projects.length} (rải 5+ Khoa, đủ trạng thái)`);
    console.log(`Phân công cố vấn: ${assignments.length} (5 cố vấn đang hướng dẫn)`);
    console.log(`Milestone: ${milestones.length} (~70% hoàn tất)`);
    console.log(`Hội đồng chấm: 2`);
    console.log(`Phiếu chấm: 12+ đã nộp (đủ 3 mức phổ điểm) + 2 chờ chấm cho GV demo`);
    console.log(`Override điểm: 1`);
    console.log(`Bình chọn: 1 chiến dịch ACTIVE + 50 lượt vote`);
    console.log(`Phúc khảo: 3 (PENDING/APPROVED/REJECTED)`);
    console.log(`Hồ sơ nhận giải: 4 (2 APPROVED, 2 PENDING)`);
    console.log(`Tin tức: 5 (2 published+pinned)`);
    console.log(`Hộp thư: 5 (NEW/IN_PROGRESS/RESOLVED)`);
    console.log(`Thông báo: 6 (chưa đọc cho 3 vai trò demo)`);
    console.log(`AuditLog: 24 (4 vai trò, có hôm nay, INFO/WARNING/CRITICAL)`);
    console.log(`EmailLog: 10`);

    console.log('\n========== TÀI KHOẢN DEMO SẴN SÀNG ==========');
    console.log('| Vai trò      | Email                          | Mật khẩu   | Ghi chú                            |');
    console.log('|--------------|--------------------------------|------------|------------------------------------|');
    console.log('| Admin        | admin@ctuet.edu.vn             | (giữ nguyên) | Tài khoản admin sẵn có             |');
    console.log('| Sinh viên 1  | sv1@student.ctuet.edu.vn       | Demo@2026  | Có dự án SESS-2026-001 (UNDER_MENTORSHIP) |');
    console.log('| Sinh viên 2  | sv2@student.ctuet.edu.vn       | Demo@2026  | Thành viên dự án 001               |');
    console.log('| Cố vấn       | gvcn@ctuet.edu.vn              | Demo@2026  | Đang hướng dẫn 5 dự án, có milestone comment |');
    console.log('| Giám khảo    | bgk5_dn@techhub.vn             | Demo@2026  | Có 2 phiếu chấm DRAFT chờ nộp (vòng 3)      |');
    console.log('\nChạy lại: npm run db:seed:demo (idempotent, không nhân đôi dữ liệu)');
  } finally {
    await mongoose.disconnect();
    console.log('[seedDemoData] Disconnected');
  }
}

main().catch(err => {
  console.error('[seedDemoData] FAILED:', err);
  process.exit(1);
});