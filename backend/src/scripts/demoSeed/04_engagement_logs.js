const mongoose = require('mongoose');
const VotingCampaign = require('../../models/VotingCampaign');
const ProjectVote = require('../../models/ProjectVote');
const Appeal = require('../../models/Appeal');
const RewardClaim = require('../../models/RewardClaim');
const News = require('../../models/News');
const ContactMessage = require('../../models/ContactMessage');
const Notification = require('../../models/Notification');
const AuditLog = require('../../models/AuditLog');
const EmailLog = require('../../models/EmailLog');
const Project = require('../../models/Project');
const Sponsor = require('../../models/Sponsor');
const SponsorCompetition = require('../../models/SponsorCompetition');
const SponsorDeliverable = require('../../models/SponsorDeliverable');
const SponsorContactLog = require('../../models/SponsorContactLog');
const { AUDIT_ACTIONS, AUDIT_ENTITIES, AUDIT_TARGETS, AUDIT_SEVERITY, USER_ROLES } = require('../../utils/constants');

async function seedEngagementLogs(ctx) {
  const { admin, mentorUsers, judgeUsers, studentUsers, projects, competitions, now, dayMs } = ctx;

  const sess2026 = competitions.find(c => c.code === 'SESS-2026');
  const sess2026Projects = projects.filter(p => p.code.startsWith('SESS-2026') && ['UNDER_MENTORSHIP', 'APPROVED', 'COMPLETED', 'EVALUATED'].includes(p.status));

  const campaign = await VotingCampaign.findOneAndUpdate(
    { slug: 'sess-2026-community-vote' },
    {
      $setOnInsert: {
        title: 'Bình chọn cộng đồng SESS 2026 - Dự án ấn tượng nhất',
        slug: 'sess-2026-community-vote',
        description: 'Hãy bình chọn cho dự án bạn thấy tiềm năng và ấn tượng nhất trong SESS 2026!',
        competitionId: sess2026._id,
        projectIds: sess2026Projects.map(p => p._id),
        voteType: 'PROJECT',
        status: 'ACTIVE',
        startAt: new Date(now - 5 * dayMs),
        endAt: new Date(now + 25 * dayMs),
        maxVotesPerVoter: 3,
        showRealtimeResults: true,
        isPublic: true,
        createdBy: admin._id,
        updatedBy: admin._id,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  const voterIps = Array.from({ length: 50 }, (_, i) => `192.168.1.${100 + i}`);
  const voteDistribution = [
    { projectIdx: 0, count: 18 },
    { projectIdx: 1, count: 14 },
    { projectIdx: 2, count: 10 },
    { projectIdx: 3, count: 8 },
  ];
  let voteIdx = 0;
  for (const dist of voteDistribution) {
    const proj = sess2026Projects[dist.projectIdx];
    if (!proj) continue;
    for (let i = 0; i < dist.count; i++) {
      const ip = voterIps[voteIdx++ % voterIps.length];
      await ProjectVote.findOneAndUpdate(
        { projectId: proj._id, voterKey: `hash_${ip}_ua` },
        { $setOnInsert: { projectId: proj._id, voterKey: `hash_${ip}_ua`, option: 'LIKE', comment: i % 3 === 0 ? 'Dự án rất hay, áp dụng thực tế cao!' : i % 3 === 1 ? 'Hóng kết quả triển khai' : 'Chúc nhóm thành công!', recaptchaScore: 0.9, recaptchaAction: 'vote', ipHash: `hash_${ip}` } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
    }
  }

  const appealProjects = sess2026Projects.slice(0, 3);
  const appealData = [
    { projectIdx: 0, reason: 'Điểm tiêu chí "Khả năng thương mại hóa" thấp hơn thực tế; demo đã có khách hàng thử dùng 3 đơn vị.', status: 'PENDING' },
    { projectIdx: 1, reason: 'Giám khảo chấm nhầm tiêu chí "Độ mới" - giải pháp blockchain truy xuất nguồn gốc là mới tại VN.', status: 'APPROVED' },
    { projectIdx: 2, reason: 'Yêu cầu xem lại điểm "Tính khả thi" - prototype đã chạy ổn định 2 tháng tại vườn demo.', status: 'REJECTED' },
  ];
  for (const ad of appealData) {
    const proj = appealProjects[ad.projectIdx];
    if (!proj) continue;
    await Appeal.findOneAndUpdate(
      { projectId: proj._id, submittedBy: studentUsers[ad.projectIdx]._id },
      {
        $setOnInsert: { projectId: proj._id, evaluationRoundId: null, submittedBy: studentUsers[ad.projectIdx]._id, reason: ad.reason, evidenceUrls: [], status: ad.status },
        adminResponse: ad.status !== 'PENDING' ? (ad.status === 'APPROVED' ? 'Đồng ý phúc khảo, yêu cầu hội đồng chấm lại' : 'Không chấp nhận, điểm chấm đã chính xác') : '',
        reviewedBy: ad.status !== 'PENDING' ? admin._id : null,
        reviewedAt: ad.status !== 'PENDING' ? new Date(now - 2 * dayMs) : null,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  const completed2025 = projects.filter(p => p.code.startsWith('SESS-2025') && p.status === 'COMPLETED');
  const rewardProj5 = projects.find(p => p.code === 'SESS-2026-005');
  const rewardData = [
    { project: completed2025[0], submitterIdx: 0, rank: 'Giải Nhất', cash: 10000000, decision: '842/QĐ-ĐHKTCN', status: 'APPROVED' },
    { project: completed2025[1], submitterIdx: 1, rank: 'Giải Nhì', cash: 7000000, decision: '842/QĐ-ĐHKTCN', status: 'APPROVED' },
    { project: completed2025[2], submitterIdx: 2, rank: 'Giải Ba', cash: 5000000, decision: '842/QĐ-ĐHKTCN', status: 'PENDING' },
    { project: rewardProj5, submitterIdx: 6, rank: 'Giải Khuyến khích', cash: 3000000, decision: '843/QĐ-ĐHKTCN', status: 'PENDING' },
  ];
  for (const rd of rewardData) {
    if (!rd.project) continue;
    await RewardClaim.findOneAndUpdate(
      { projectId: rd.project._id, submittedBy: studentUsers[rd.submitterIdx]._id },
      {
        $setOnInsert: {
          projectId: rd.project._id,
          submittedBy: studentUsers[rd.submitterIdx]._id,
          status: rd.status,
          bankName: 'Ngân hàng Demo',
          accountNumber: `DEMO-${rd.submitterIdx + 1}`,
          accountHolder: studentUsers[rd.submitterIdx].fullName,
          taxCode: '',
          idCardNumber: `092${String(100000 + rd.submitterIdx).padStart(6, '0')}`,
          submittedAt: new Date(now - 20 * dayMs),
          note: `Nhận thưởng ${rd.rank} cuộc thi SESS`,
        },
        reviewedBy: rd.status === 'APPROVED' ? admin._id : null,
        reviewedAt: rd.status === 'APPROVED' ? new Date(now - 10 * dayMs) : null,
        reviewNote: rd.status === 'APPROVED' ? 'Đã xác minh thông tin, chuyển bộ phận tài chính thanh toán' : '',
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  const newsData = [
    {
      title: 'Khai mạc Cuộc thi Khởi nghiệp Sinh viên Cấp Trường 2026 (SESS 2026)',
      slug: 'khai-mac-sess-2026',
      summary: 'Ngày 15/01/2026, Trường ĐH Kỹ thuật - Công nghệ Cần Thơ khai mạc SESS 2026 với quà tặng tổng giá trị lên đến 500 triệu đồng.',
      content: `<p>Buổi sáng 15/01/2026, tại Hội trường A1, Trường ĐH Kỹ thuật - Công nghệ Cần Thơ (CTUT) đã tổ chức Lễ khai mạc Cuộc thi Khởi nghiệp Sinh viên Cấp Trường năm 2026 (SESS 2026).</p><p>Cuộc thi năm nay có sự tham gia của 6 khoa, tổng quà tặng giá trị hơn 500 triệu đồng. BTC mong muốn SESS 2026 tiếp tục là sân chơi hữu ích, khơi dậy tinh thần khởi nghiệp, sáng tạo trong cộng đồng sinh viên CTUT.</p>`,
      category: 'Thong bao',
      isPublished: true,
      publishedAt: new Date(now - 10 * dayMs),
      authorId: admin._id,
    },
    {
      title: 'Thông báo danh sách dự án đạt giải Cuộc thi SESS 2025',
      slug: 'danh-sach-giai-sess-2025',
      summary: 'Công bố 11 dự án đạt giải Nhất, Nhì, Ba và Khuyến khích SESS 2025. Lễ trao giải dự kiến ngày 20/02/2026.',
      content: `<p>Ban Tổ chức Cuộc thi SESS 2025 công bố danh sách 11 dự án đạt giải:</p><ul><li>Giải Nhất: 01 dự án</li><li>Giải Nhì: 02 dự án</li><li>Giải Ba: 03 dự án</li><li>Giải Khuyến khích: 05 dự án</li></ul><p>Lễ trao giải chính thức sẽ diễn ra vào ngày 20/02/2026 tại Hội trường A1.</p>`,
      category: 'Thong bao',
      isPublished: true,
      publishedAt: new Date(now - 30 * dayMs),
      authorId: admin._id,
    },
    {
      title: 'Workshop "AI trong Nông nghiệp thông minh" - Cơ hội cho sinh viên CTUT',
      slug: 'workshop-ai-nong-nghiep',
      summary: 'Ngày 25/01/2026, Khoa CNTT phối hợp với TechHub Mekong tổ chức workshop chia sẻ xu hướng AI ứng dụng trong nông nghiệp.',
      content: `<p>Workshop thu hút 200+ sinh viên các khoa. Các chuyên gia từ TechHub Mekong, Sở KH&ĐT Cần Thơ chia sẻ về: Computer Vision bệnh cây, IoT tưới tiêu tự động, Blockchain truy xuất nguồn gốc.</p>`,
      category: 'Su kien',
      isPublished: true,
      publishedAt: new Date(now - 3 * dayMs),
      authorId: admin._id,
    },
    {
      title: 'Hướng dẫn nộp hồ sơ nhận giải thưởng SESS 2025',
      slug: 'huong-dan-nhan-giai-sess-2025',
      summary: 'Các nhóm đạt giải SESS 2025 vui lòng nộp hồ sơ nhận thưởng qua hệ thống trước 10/02/2026.',
      content: `<p>Yêu cầu hồ sơ: (1) Bản claim nhận thưởng ký tên trưởng nhóm, (2) Sao TK ngân hàng, (3) CCCD/CMND, (4) MST cá nhân (nếu có).</p><p>Nộp qua menu "Hồ sơ nhận giải" trên hệ thống SESS.</p>`,
      category: 'Huong dan',
      isPublished: true,
      publishedAt: new Date(now - 15 * dayMs),
      authorId: admin._id,
    },
    {
      title: 'Mở rộng danh sách Lĩnh vực dự thi SESS 2026',
      slug: 'mo-rong-linh-vuc-sess-2026',
      summary: 'BTC SESS 2026 bổ sung 2 lĩnh vực mới: "Năng lượng tái tạo" và "Giáo dục công nghệ".',
      content: `<p>Để đáp ứng xu hướng, BTC quyết định bổ sung 2 lĩnh vực dự thi mới cho SESS 2026. Sinh viên các khoa có thể đăng ký theo nhóm đa ngành.</p>`,
      category: 'Thong bao',
      isPublished: false,
      publishedAt: null,
      authorId: admin._id,
    },
  ];

  for (const nd of newsData) {
    await News.findOneAndUpdate(
      { slug: nd.slug },
      nd,
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  const contactData = [
    { fullName: 'Nguyễn Văn Khách', email: 'khach1@gmail.com', subject: 'Hỏi về điều kiện tham gia SESS 2026', message: 'Em là sinh viên năm 2, chưa có ý tưởng cụ thể. Có thể đăng ký thành nhóm 3 người khác khoa không ạ?', status: 'NEW' },
    { fullName: 'Trần Thị Vãng', email: 'vang2@yahoo.com', subject: 'Khiếu nại quy trình chấm điểm', message: 'Nhóm em cảm thấy điểm vòng sơ loại không công bằng. Mong BTC xem lại phiếu chấm của giám khảo 002.', status: 'NEW' },
    { fullName: 'Lê Văn Đối Tác', email: 'doitac@techhub.vn', subject: 'Đề xuất tài trợ SESS 2027', message: 'Công ty em muốn tài trợ 100 triệu cho SESS 2027. Mong liên hệ trao đổi chi tiết.', status: 'IN_PROGRESS' },
    { fullName: 'Phạm Thị Hỏi', email: 'ttvyhttt2311082@student.ctuet.edu.vn', subject: 'Xin cấp lại mật khẩu tài khoản', message: 'Em quên mật khẩu và không nhận được OTP qua email sinh viên. Mong admin hỗ trợ reset.', status: 'IN_PROGRESS' },
    { fullName: 'Giảng viên Cố vấn A', email: 'nvminh@ctuet.edu.vn', subject: 'Phản hồi về tính năng mới', message: 'Tính năng phân công milestone rất tốt. Đề xuất thêm nhắc nhở tự động trước deadline 2 ngày.', status: 'RESOLVED' },
  ];

  for (const [index, template] of contactData.entries()) {
    const cd = { ...template, email: `demo-contact-${index + 1}@example.invalid`, fullName: `Liên hệ Demo ${index + 1}` };
    await ContactMessage.findOneAndUpdate(
      { email: cd.email, subject: cd.subject },
      cd,
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  const notifications = [];
  const demoStudent = studentUsers[0];
  const demoMentor = mentorUsers[0];
  const demoJudge = judgeUsers[4];

  const notifData = [
    { recipient: demoStudent, role: 'student', title: 'Đề xuất của bạn đã được duyệt', content: 'Dự án "Hệ thống tưới tiêu thông minh" đã chuyển sang trạng thái Đang cố vấn.', link: '/student/projects/SESS-2026-001', type: 'success' },
    { recipient: demoStudent, role: 'student', title: 'Mốc tiến độ sắp đến hạn', content: 'Mốc "Phát triển Core Module" hết hạn sau 3 ngày. Vui lòng nộp minh chứng kịp thời.', link: '/student/milestones', type: 'warning' },
    { recipient: demoMentor, role: 'mentor', title: 'Sinh viên nộp minh chứng mới', content: 'Nhóm dự án "Robot thu hoạch" đã nộp minh chứng mốc 3. Vui lòng xem và góp ý.', link: '/mentor/projects/SESS-2026-003/milestones', type: 'info' },
    { recipient: demoMentor, role: 'mentor', title: 'Phân công cố vấn mới', content: 'Bạn được phân công cố vấn cho dự án "App kết nối freelancer miền Tây".', link: '/mentor/projects/SESS-2025-002', type: 'success' },
    { recipient: demoJudge, role: 'judge', title: 'Phân công chấm điểm vòng Chung kết', content: 'Bạn được giao chấm 2 dự án ở vòng Chung kết SESS 2026. Deadline nộp phiếu: 3 ngày tới.', link: '/judge/evaluations', type: 'warning' },
    { recipient: demoJudge, role: 'judge', title: 'Có 2 phiếu chấm đang chờ bạn nộp', content: 'Dự án "Chất bảo quản sinh học" và "Nền tảng AI pháp lý" đang chờ bạn chấm điểm.', link: '/judge/evaluations/pending', type: 'info' },
  ];

  for (const nd of notifData) {
    const notif = await Notification.findOneAndUpdate(
      { recipientId: nd.recipient._id, title: nd.title },
      {
        $setOnInsert: {
          recipientId: nd.recipient._id,
          recipientRole: nd.role,
          title: nd.title,
          content: nd.content,
          type: nd.type,
          isRead: false,
          link: nd.link,
          relatedProjectId: null,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    notifications.push(notif);
  }

  const auditData = [
    { actor: admin, role: 'admin', action: AUDIT_ACTIONS.CREATE_COMPETITION, entity: AUDIT_ENTITIES.COMPETITIONS, targetId: competitions[1]._id, severity: AUDIT_SEVERITY.INFO, reason: 'Tạo SESS 2026', before: {}, after: { code: 'SESS-2026', status: 'OPEN' } },
    { actor: admin, role: 'admin', action: AUDIT_ACTIONS.CHANGE_COMPETITION_STATUS, entity: AUDIT_ENTITIES.COMPETITIONS, targetId: competitions[1]._id, severity: AUDIT_SEVERITY.INFO, reason: 'Mở đăng ký SESS 2026', before: { status: 'DRAFT' }, after: { status: 'OPEN' } },
    { actor: admin, role: 'admin', action: AUDIT_ACTIONS.ASSIGN_MENTOR, entity: AUDIT_ENTITIES.MENTOR_ASSIGNMENTS, targetId: null, severity: AUDIT_SEVERITY.INFO, reason: 'Phân công 5 cố vấn', before: {}, after: { count: 5 } },
    { actor: mentorUsers[0], role: 'mentor', action: AUDIT_ACTIONS.MENTOR_REVIEW_PROGRESS, entity: AUDIT_ENTITIES.PROJECT_MILESTONES, targetId: null, severity: AUDIT_SEVERITY.INFO, reason: 'Góp ý mốc 3 dự án 001', before: { status: 'InProgress' }, after: { status: 'Completed', comment: 'Hoàn thành tốt' } },
    { actor: mentorUsers[1], role: 'mentor', action: AUDIT_ACTIONS.MENTOR_REVIEW_PROGRESS, entity: AUDIT_ENTITIES.PROJECT_MILESTONES, targetId: null, severity: AUDIT_SEVERITY.INFO, reason: 'Góp ý mốc 2 dự án 003', before: { status: 'InProgress' }, after: { status: 'Completed', comment: 'Cần bổ sung test' } },
    { actor: judgeUsers[0], role: 'judge', action: AUDIT_ACTIONS.EVALUATION_SUBMIT, entity: AUDIT_ENTITIES.EVALUATION_SUBMISSIONS, targetId: null, severity: AUDIT_SEVERITY.INFO, reason: 'Nộp phiếu chấm vòng 3 dự án 001', before: { status: 'DRAFT' }, after: { status: 'SUBMITTED', totalScore: 87.5 } },
    { actor: judgeUsers[1], role: 'judge', action: AUDIT_ACTIONS.EVALUATION_SUBMIT, entity: AUDIT_ENTITIES.EVALUATION_SUBMISSIONS, targetId: null, severity: AUDIT_SEVERITY.INFO, reason: 'Nộp phiếu chấm vòng 3 dự án 002', before: { status: 'DRAFT' }, after: { status: 'SUBMITTED', totalScore: 82.0 } },
    { actor: judgeUsers[2], role: 'judge', action: AUDIT_ACTIONS.JUDGE_COI_DECLARE, entity: AUDIT_ENTITIES.USERS, targetId: judgeUsers[2]._id, severity: AUDIT_SEVERITY.WARNING, reason: 'Khai báo COI: là người quen trưởng nhóm dự án 004', before: { ndaAccepted: true }, after: { ndaAccepted: true, coiDeclared: true } },
    { actor: admin, role: 'admin', action: AUDIT_ACTIONS.CREATE_SCORE_OVERRIDE, entity: AUDIT_ENTITIES.SCORE_OVERRIDES, targetId: null, severity: AUDIT_SEVERITY.CRITICAL, reason: 'Override điểm tiêu chí triển khai', before: { score: 8 }, after: { score: 9.5, overridePoints: 1.5 } },
    { actor: studentUsers[0], role: 'student', action: AUDIT_ACTIONS.PROJECT_CREATE, entity: AUDIT_ENTITIES.PROJECTS, targetId: projects[0]._id, severity: AUDIT_SEVERITY.INFO, reason: 'Tạo dự án mới', before: {}, after: { code: 'SESS-2026-001' } },
    { actor: studentUsers[1], role: 'student', action: AUDIT_ACTIONS.PROJECT_SUBMIT, entity: AUDIT_ENTITIES.PROJECTS, targetId: projects[3]._id, severity: AUDIT_SEVERITY.INFO, reason: 'Nộp dự án vòng sơ loại', before: { status: 'DRAFT' }, after: { status: 'SUBMITTED' } },
    { actor: studentUsers[2], role: 'student', action: AUDIT_ACTIONS.PROJECT_INVITE_MEMBER, entity: AUDIT_TARGETS.PROJECT_MEMBER, targetId: null, severity: AUDIT_SEVERITY.INFO, reason: 'Mời thành viên mới', before: {}, after: { invitedEmail: 'vhnamkhmt2211091@student.ctuet.edu.vn' } },
    { actor: admin, role: 'admin', action: AUDIT_ACTIONS.CREATE_NEWS, entity: AUDIT_ENTITIES.NEWS, targetId: null, severity: AUDIT_SEVERITY.INFO, reason: 'Đăng tin khai mạc SESS 2026', before: {}, after: { slug: 'khai-mac-sess-2026' } },
    { actor: admin, role: 'admin', action: AUDIT_ACTIONS.UPDATE_CONTACT_MESSAGE, entity: AUDIT_ENTITIES.CONTACT_MESSAGES, targetId: null, severity: AUDIT_SEVERITY.INFO, reason: 'Xử lý tin nhắn liên hệ', before: { status: 'NEW' }, after: { status: 'IN_PROGRESS' } },
    { actor: admin, role: 'admin', action: AUDIT_ACTIONS.SEND_NOTIFICATION, entity: AUDIT_ENTITIES.NOTIFICATIONS, targetId: null, severity: AUDIT_SEVERITY.INFO, reason: 'Gửi thông báo phân công chấm', before: {}, after: { sentTo: 'judge', count: 5 } },
    { actor: admin, role: 'admin', action: AUDIT_ACTIONS.SEND_EMAIL, entity: AUDIT_ENTITIES.EMAIL_LOGS, targetId: null, severity: AUDIT_SEVERITY.INFO, reason: 'Gửi email OTP xác thực', before: {}, after: { to: 'dtkietktpm2311025@student.ctuet.edu.vn', type: 'OTP' } },
    { actor: mentorUsers[0], role: 'mentor', action: AUDIT_ACTIONS.MENTOR_CANCEL_REQUEST, entity: AUDIT_ENTITIES.MENTOR_ASSIGNMENT_CANCELLATION_REQUESTS, targetId: null, severity: AUDIT_SEVERITY.WARNING, reason: 'Xin hủy phân công do trùng lịch', before: {}, after: { status: 'pending' } },
    { actor: admin, role: 'admin', action: AUDIT_ACTIONS.REVIEW_ASSIGNMENT_CANCELLATION, entity: AUDIT_ENTITIES.MENTOR_ASSIGNMENT_CANCELLATION_REQUESTS, targetId: null, severity: AUDIT_SEVERITY.INFO, reason: 'Chờ duyệt hủy phân công', before: { status: 'pending' }, after: { status: 'pending' } },
    { actor: studentUsers[3], role: 'student', action: AUDIT_ACTIONS.REQUEST_PROJECT_CANCELLATION, entity: AUDIT_ENTITIES.PROJECT_CANCELLATION_REQUESTS, targetId: null, severity: AUDIT_SEVERITY.WARNING, reason: 'Xin hủy dự án 007', before: {}, after: { status: 'PENDING' } },
    { actor: admin, role: 'admin', action: AUDIT_ACTIONS.APPROVE_PROJECT_CANCELLATION, entity: AUDIT_ENTITIES.PROJECT_CANCELLATION_REQUESTS, targetId: null, severity: AUDIT_SEVERITY.INFO, reason: 'Duyệt hủy dự án 008', before: { status: 'PENDING' }, after: { status: 'APPROVED' } },
    { actor: studentUsers[4], role: 'student', action: AUDIT_ACTIONS.CREATE_APPEAL, entity: AUDIT_ENTITIES.APPEALS, targetId: null, severity: AUDIT_SEVERITY.WARNING, reason: 'Phúc khảo điểm dự án 002', before: {}, after: { status: 'PENDING' } },
    { actor: admin, role: 'admin', action: AUDIT_ACTIONS.REVIEW_APPEAL, entity: AUDIT_ENTITIES.APPEALS, targetId: null, severity: AUDIT_SEVERITY.INFO, reason: 'Chấp nhận phúc khảo dự án 002', before: { status: 'PENDING' }, after: { status: 'APPROVED' } },
    { actor: admin, role: 'admin', action: AUDIT_ACTIONS.CREATE_COUNCIL, entity: AUDIT_ENTITIES.JUDGING_COUNCILS, targetId: null, severity: AUDIT_SEVERITY.INFO, reason: 'Tạo 2 hội đồng chấm', before: {}, after: { count: 2 } },
    { actor: studentUsers[5], role: 'student', action: AUDIT_ACTIONS.CAST_PUBLIC_VOTE, entity: AUDIT_ENTITIES.PROJECT_VOTES, targetId: null, severity: AUDIT_SEVERITY.INFO, reason: 'Bình chọn dự án 001', before: {}, after: { project: 'SESS-2026-001' } },
    { actor: admin, role: 'admin', action: AUDIT_ACTIONS.UPDATE_SITE_CONTENT, entity: AUDIT_ENTITIES.CATALOGS, targetId: null, severity: AUDIT_SEVERITY.INFO, reason: 'Cập nhật nội dung trang chủ', before: {}, after: { key: 'home' } },
    { actor: admin, role: 'admin', action: AUDIT_ACTIONS.CHANGE_USER_ROLE, entity: AUDIT_ENTITIES.USERS, targetId: demoJudge._id, severity: AUDIT_SEVERITY.CRITICAL, reason: 'Cấp quyền Judge cho tài khoản demo', before: { role: 'teacher' }, after: { role: 'judge', isJudgeApproved: true } },
  ];

  for (let i = 0; i < auditData.length; i++) {
    const ad = auditData[i];
    const timestamp = new Date(now - (auditData.length - i) * 3600000);
    await AuditLog.findOneAndUpdate(
      { actorId: ad.actor._id, action: ad.action, targetId: ad.targetId, reason: ad.reason },
      {
        $setOnInsert: {
          actorId: ad.actor._id,
          actorEmail: ad.actor.email,
          actorRole: ad.role,
          userId: ad.actor._id,
          action: ad.action,
          targetEntity: ad.entity,
          targetId: ad.targetId,
          oldValues: ad.before,
          newValues: ad.after,
          ipAddress: '127.0.0.1',
          requestId: `demo-audit-${i + 1}`,
          reason: ad.reason,
          severity: ad.severity,
          timestamp,
          createdAt: timestamp,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  const emailData = [
    { userId: demoStudent._id, recipients: [demoStudent.email], subject: '[SESS] Mã OTP xác thực tài khoản', content: 'Mã OTP của bạn là 123456. Hết hạn 5 phút.', status: 'SENT', provider: 'SMTP', sentAt: new Date(now - 1 * dayMs) },
    { userId: demoMentor._id, recipients: [demoMentor.email], subject: '[SESS] Phân công cố vấn dự án SESS-2026-001', content: 'Bạn được phân công cố vấn dự án "Hệ thống tưới tiêu thông minh".', status: 'SENT', provider: 'SMTP', sentAt: new Date(now - 2 * dayMs) },
    { userId: demoJudge._id, recipients: [demoJudge.email], subject: '[SESS] Phân công chấm điểm vòng Chung kết', content: 'Bạn được giao chấm 2 dự án. Deadline: 3 ngày.', status: 'SENT', provider: 'SMTP', sentAt: new Date(now - 3 * dayMs) },
    { userId: studentUsers[0]._id, recipients: [studentUsers[0].email], subject: '[SESS] Dự án được duyệt chuyển sang cố vấn', content: 'Dự án của bạn đã được duyệt.', status: 'SENT', provider: 'SMTP', sentAt: new Date(now - 5 * dayMs) },
    { userId: studentUsers[2]._id, recipients: [studentUsers[2].email], subject: '[SESS] Thông báo đạt giải Nhất SESS 2025', content: 'Chúc mừng! Dự án của bạn đạt Giải Nhất.', status: 'SENT', provider: 'SMTP', sentAt: new Date(now - 20 * dayMs) },
    { userId: admin._id, recipients: [admin.email], subject: '[SESS] Yêu cầu hủy phân công cố vấn', content: 'Cố vấn GV001 xin hủy phân công dự án 001.', status: 'SENT', provider: 'SMTP', sentAt: new Date(now - 1 * dayMs) },
    { userId: studentUsers[6]._id, recipients: [studentUsers[6].email], subject: '[SESS] Mời tham gia nhóm dự án SESS-2026-004', content: 'Bạn được mời tham gia nhóm. Vui lòng chấp nhận.', status: 'SENT', provider: 'SMTP', sentAt: new Date(now - 10 * dayMs) },
    { userId: judgeUsers[0]._id, recipients: [judgeUsers[0].email], subject: '[SESS] Nhắc nhở nộp phiếu chấm', content: 'Còn 1 ngày để nộp phiếu chấm vòng 3.', status: 'SENT', provider: 'SMTP', sentAt: new Date(now - 1 * dayMs) },
    { userId: mentorUsers[2]._id, recipients: [mentorUsers[2].email], subject: '[SESS] Vinh danh: Nhà khoa học trẻ ĐBSCL 2024', content: 'Chúc mừng bạn nhận danh hiệu!', status: 'SENT', provider: 'SMTP', sentAt: new Date(now - 100 * dayMs) },
    { userId: studentUsers[9]._id, recipients: [studentUsers[9].email], subject: '[SESS] Hồ sơ nhận giải đang chờ duyệt', content: 'Hồ sơ nhận giải Ba SESS 2025 đang chờ xác minh.', status: 'SENT', provider: 'SMTP', sentAt: new Date(now - 15 * dayMs) },
  ];

  for (const [index, ed] of emailData.entries()) {
    await EmailLog.findOneAndUpdate(
      { userId: ed.userId, subject: ed.subject },
      { $setOnInsert: { ...ed, messageId: `<demo-mail-${index + 1}@example.invalid>` } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  console.log('[04_engagement_logs] Completed');
  for (let index = 0; index < 6; index += 1) {
    const name = `Nhà tài trợ Demo ${index + 1}`;
    const partnershipStatus = ['ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'PENDING', 'TERMINATED'][index];
    const sponsor = await Sponsor.findOneAndUpdate({ name }, {
      $setOnInsert: { name, partnershipStatus, notes: 'Hồ sơ tổng hợp Demo' },
    }, { upsert: true, returnDocument: 'after' });
    await SponsorContactLog.updateOne({ sponsorId: sponsor._id, summary: 'Trao đổi tài trợ Demo' }, {
      $setOnInsert: { contactType: 'MEETING', createdBy: admin._id },
    }, { upsert: true });
    if (partnershipStatus !== 'ACTIVE') continue;
    for (const competition of competitions) {
      const year = Number(competition.code.match(/20\d{2}/)?.[0]);
      const committedCash = index === 3 ? 0 : (index + 1) * 5000000;
      const receivedCash = index === 0 ? committedCash : index === 1 ? committedCash / 2 : 0;
      const relation = await SponsorCompetition.findOneAndUpdate({ sponsorId: sponsor._id, competitionId: competition._id, year }, {
        $setOnInsert: {
          committedCash, receivedCash,
          disbursementStatus: ['COMPLETED', 'PARTIAL', 'COMMITTED', 'COMPLETED'][index],
          inKindDescription: index === 3 ? 'Thiết bị trình diễn Demo' : '',
          inKindValue: index === 3 ? 2500000 : 0,
          inKindReceived: index === 3,
          contractNumber: `DEMO-${competition.code}-${index + 1}`,
          createdBy: admin._id,
        },
      }, { upsert: true, returnDocument: 'after' });
      await SponsorDeliverable.updateOne({ sponsorCompetitionId: relation._id, benefitName: 'LOGO_WEBSITE' }, {
        $setOnInsert: { status: index === 0 ? 'COMPLETED' : 'PENDING' },
      }, { upsert: true });
    }
  }
  return ctx;
}

module.exports = { seedEngagementLogs };
