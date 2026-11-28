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
      assignments,
      milestones,
      evaluations,
      DEMO_PASSWORD,
    } = ctx;

    const submittedEvals = evaluations.filter(e => e.status === 'SUBMITTED').length;
    const draftEvals = evaluations.filter(e => e.status === 'DRAFT').length;

    console.log('\n========== THỐNG KÊ DỮ LIỆU DEMO ==========');
    console.log(`Admin: 1 (giữ nguyên admin@ctuet.edu.vn)`);
    console.log(`Giảng viên cố vấn: ${mentorUsers.length} (${mentorUsers.map(m => m.email).join(', ')})`);
    console.log(`Ban Giám khảo: ${judgeUsers.length} (${judgeUsers.map(j => j.email).join(', ')})`);
    console.log(`Sinh viên: ${studentUsers.length} (email chuẩn CTUT, mật khẩu: ${DEMO_PASSWORD})`);
    console.log(`Student Whitelist: 15 (12 đã cấp TK, 3 chưa cấp)`);
    console.log(`Judge Whitelist: 5`);
    console.log(`Danh mục: 6 Khoa, 6 Lĩnh vực, 3 Loại minh chứng`);
    console.log(`Nội dung CMS: 7 trang SiteContent (giữ nguyên)`);
    console.log(`Biểu mẫu đánh giá: 3 Rubric Active (ARTICLE/POSTER/PITCHING chuẩn CTUT)`);
    console.log(`Cuộc thi: ${competitions.length} (SESS-2025 COMPLETED, SESS-2026 OPEN, SESS-CNTT-2026 UPCOMING)`);
    console.log(`Vòng thi: 7 (gắn 3 Rubric chuẩn CTUT)`);
    console.log(`Dự án: ${projects.length} (rải đều 6 Khoa, đủ trạng thái DRAFT..REJECTED)`);
    console.log(`Phân công cố vấn: ${assignments.length} (5 cố vấn đang hướng dẫn)`);
    console.log(`Milestone: ${milestones.length} (~10 đánh giá của cố vấn)`);
    console.log(`Hội đồng chấm: 2`);
    console.log(`Phiếu chấm: ${submittedEvals} đã nộp (đủ 3 mức phổ điểm) + ${draftEvals} chờ chấm cho Giám khảo demo`);
    console.log(`Override điểm: 1`);
    console.log(`Bình chọn: 1 chiến dịch ACTIVE + 50 lượt vote`);
    console.log(`Phúc khảo: 3 (PENDING/APPROVED/REJECTED)`);
    console.log(`Hồ sơ nhận giải: 4 (2 APPROVED, 2 PENDING)`);
    console.log(`Tin tức: 5`);
    console.log(`Hộp thư liên hệ: 5 (NEW/IN_PROGRESS/RESOLVED)`);
    console.log(`Thông báo: 6 (chưa đọc cho 3 vai trò demo)`);
    console.log(`AuditLog: 24 (4 vai trò, có hôm nay, INFO/WARNING/CRITICAL)`);
    console.log(`EmailLog: 10`);
    console.log(`Dự án rác TEST-SPEC-*: đã dọn`);

    console.log('\n========== TÀI KHOẢN DEMO SẴN SÀNG ==========');
    console.log('| Vai trò      | Email                                        | Mật khẩu    | Ghi chú                                                    |');
    console.log('|--------------|----------------------------------------------|-------------|------------------------------------------------------------|');
    console.log('| Admin        | admin@ctuet.edu.vn                           | (giữ nguyên)| Tài khoản admin sẵn có                                     |');
    console.log(`| Sinh viên 1  | ${studentUsers[0].email} | Demo@2026  | Chủ dự án SESS-2026-001 (UNDER_MENTORSHIP)                 |`);
    console.log(`| Sinh viên 2  | ${studentUsers[1].email} | Demo@2026  | Thành viên dự án SESS-2026-001                             |`);
    console.log(`| Cố vấn       | ${mentorUsers[0].email} | Demo@2026  | Cố vấn SESS-2026-001, có bình luận mốc tiến độ             |`);
    console.log(`| Giám khảo    | ${judgeUsers[4].email} | Demo@2026  | ${draftEvals} phiếu chấm DRAFT chờ nộp (vòng Chung kết)    |`);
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
