const mongoose = require('mongoose');
const ProjectRevision = require('../../models/ProjectRevision');
const Competition = require('../../models/Competition');
const EvaluationRound = require('../../models/EvaluationRound');
const EvaluationRubric = require('../../models/EvaluationRubric');
const Project = require('../../models/Project');
const ProjectMember = require('../../models/ProjectMember');
const ProjectCancellationRequest = require('../../models/ProjectCancellationRequest');
const ProjectMemberChangeRequest = require('../../models/ProjectMemberChangeRequest');
const {
  PROJECT_STATUS,
  PROJECT_MEMBER_ROLES,
  PROJECT_MEMBER_STATUS,
  MEMBER_CHANGE_REQUEST_STATUS,
  MEMBER_CHANGE_REQUEST_TYPE,
  PROJECT_CANCELLATION_STATUS,
  PROJECT_LEVEL,
} = require('../../utils/constants');

async function seedCompetitionsProjects(ctx) {
  const { admin, mentorUsers, studentUsers, now, dayMs } = ctx;

  const rubrics = await EvaluationRubric.find({ status: 'Active' }).sort({ formType: 1 });
  if (rubrics.length < 3) {
    throw new Error('Cần ít nhất 3 Rubric Active (ARTICLE, POSTER, PITCHING) trong DB');
  }
  const rubricByType = {};
  for (const r of rubrics) {
    rubricByType[r.formType] = r;
  }

  const competitions = [];

  const sess2025 = await Competition.findOneAndUpdate(
    { code: 'SESS-2025' },
    {
      $setOnInsert: {
        code: 'SESS-2025',
        name: 'Cuộc thi Khởi nghiệp Sinh viên Cấp Trường 2025',
        slug: 'sess-2025',
        season: '2024-2025',
        description: 'Cuộc thi thường niên năm 2025 đã kết thúc.',
        status: 'COMPLETED',
        level: 'UNIVERSITY',
        registrationOpenAt: new Date(now - 365 * dayMs),
        registrationCloseAt: new Date(now - 300 * dayMs),
        votingOpenAt: new Date(now - 250 * dayMs),
        votingCloseAt: new Date(now - 200 * dayMs),
        resultAnnouncedAt: new Date(now - 150 * dayMs),
        isPublic: true,
        createdBy: admin._id,
        updatedBy: admin._id,
      },
      awards: [
        { rank: 'Giải Nhất', quantity: 1, cashAmount: 10000000, perk: 'Bảo trợ khởi nghiệp' },
        { rank: 'Giải Nhì', quantity: 2, cashAmount: 7000000, perk: 'Hỗ trợ pháp lý' },
        { rank: 'Giải Ba', quantity: 3, cashAmount: 5000000, perk: 'Hỗ trợ marketing' },
        { rank: 'Giải Khuyến khích', quantity: 5, cashAmount: 2000000, perk: 'Tư vấn chuyên gia' },
      ],
      prizes: [
        { rank: 'Giải Nhất', name: 'Giải Nhất SESS 2025', cashAmount: 10000000, description: 'Dành cho dự án xuất sắc nhất' },
        { rank: 'Giải Nhì', name: 'Giải Nhì SESS 2025', cashAmount: 7000000, description: 'Dành cho 2 dự án thứ nhì' },
        { rank: 'Giải Ba', name: 'Giải Ba SESS 2025', cashAmount: 5000000, description: 'Dành cho 3 dự án thứ ba' },
      ],
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  competitions.push(sess2025);

  const sess2026 = await Competition.findOneAndUpdate(
    { code: 'SESS-2026' },
    {
      $setOnInsert: {
        code: 'SESS-2026',
        name: 'Cuộc thi Khởi nghiệp Sinh viên Cấp Trường 2026',
        slug: 'sess-2026',
        season: '2025-2026',
        description: 'Cuộc thi năm 2026 đang mở đăng ký và diễn ra.',
        status: 'OPEN',
        level: 'UNIVERSITY',
        registrationOpenAt: new Date(now - 60 * dayMs),
        registrationCloseAt: new Date(now + 30 * dayMs),
        votingOpenAt: new Date(now + 10 * dayMs),
        votingCloseAt: new Date(now + 60 * dayMs),
        resultAnnouncedAt: new Date(now + 90 * dayMs),
        isPublic: true,
        createdBy: admin._id,
        updatedBy: admin._id,
      },
      awards: [
        { rank: 'Giải Nhất', quantity: 1, cashAmount: 15000000, perk: 'Bảo trợ khởi nghiệp + Incubation' },
        { rank: 'Giải Nhì', quantity: 2, cashAmount: 10000000, perk: 'Hỗ trợ pháp lý + Marketing' },
        { rank: 'Giải Ba', quantity: 3, cashAmount: 7000000, perk: 'Tư vấn chuyên gia + Network' },
        { rank: 'Giải Khuyến khích', quantity: 6, cashAmount: 3000000, perk: 'Khóa học nâng cao kỹ năng' },
      ],
      prizes: [
        { rank: 'Giải Nhất', name: 'Giải Nhất SESS 2026', cashAmount: 15000000, description: 'Dành cho dự án xuất sắc nhất năm 2026' },
        { rank: 'Giải Nhì', name: 'Giải Nhì SESS 2026', cashAmount: 10000000, description: 'Dành cho 2 dự án thứ nhì' },
        { rank: 'Giải Ba', name: 'Giải Ba SESS 2026', cashAmount: 7000000, description: 'Dành cho 3 dự án thứ ba' },
      ],
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  competitions.push(sess2026);

  const sessCntt = await Competition.findOneAndUpdate(
    { code: 'SESS-CNTT-2026' },
    {
      $setOnInsert: {
        code: 'SESS-CNTT-2026',
        name: 'Cuộc thi Khởi nghiệp Khoa Công nghệ Thông tin 2026',
        slug: 'sess-cntt-2026',
        season: '2025-2026',
        description: 'Cuộc thi cấp Khoa CNTT dành cho sinh viên khoa.',
        status: 'UPCOMING',
        level: 'FACULTY',
        registrationOpenAt: new Date(now - 10 * dayMs),
        registrationCloseAt: new Date(now + 40 * dayMs),
        votingOpenAt: new Date(now + 50 * dayMs),
        votingCloseAt: new Date(now + 80 * dayMs),
        resultAnnouncedAt: new Date(now + 100 * dayMs),
        isPublic: true,
        createdBy: admin._id,
        updatedBy: admin._id,
      },
      awards: [
        { rank: 'Giải Nhất', quantity: 1, cashAmount: 5000000, perk: 'Tham gia SESS-2026 trực tiếp' },
        { rank: 'Giải Nhì', quantity: 2, cashAmount: 3000000, perk: 'Hỗ trợ hoàn thiện hồ sơ' },
        { rank: 'Giải Ba', quantity: 3, cashAmount: 2000000, perk: 'Tư vấn mentor chuyên ngành' },
      ],
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  competitions.push(sessCntt);

  const rounds = [];
  const roundDefs = [
    { comp: sess2025, number: 1, name: 'Vòng Sơ loại - Bài viết (Mẫu 01)', type: 'PRELIM', rubricType: 'ARTICLE', openOffset: -300, closeOffset: -250 },
    { comp: sess2025, number: 2, name: 'Vòng Bán kết - Poster (Mẫu 02)', type: 'SEMI', rubricType: 'POSTER', openOffset: -240, closeOffset: -200 },
    { comp: sess2025, number: 3, name: 'Vòng Chung kết - Thuyết trình (Mẫu 03)', type: 'FINAL', rubricType: 'PITCHING', openOffset: -190, closeOffset: -160 },
    { comp: sess2026, number: 1, name: 'Vòng Sơ loại - Bài viết (Mẫu 01)', type: 'PRELIM', rubricType: 'ARTICLE', openOffset: -30, closeOffset: 10 },
    { comp: sess2026, number: 2, name: 'Vòng Bán kết - Poster (Mẫu 02)', type: 'SEMI', rubricType: 'POSTER', openOffset: 15, closeOffset: 40 },
    { comp: sess2026, number: 3, name: 'Vòng Chung kết - Thuyết trình (Mẫu 03)', type: 'FINAL', rubricType: 'PITCHING', openOffset: 45, closeOffset: 75 },
    { comp: sessCntt, number: 1, name: 'Vòng duy nhất - Bài viết', type: 'PRELIM', rubricType: 'ARTICLE', openOffset: -5, closeOffset: 35 },
  ];

  for (const rd of roundDefs) {
    const rubric = rubricByType[rd.rubricType];
    await EvaluationRound.findOneAndUpdate(
      { competitionId: rd.comp._id, roundNumber: rd.number },
      {
        $setOnInsert: {
          roundNumber: rd.number,
          roundName: rd.name,
          competitionId: rd.comp._id,
          rubricId: rubric ? rubric._id : null,
          rubricName: rd.rubricType,
          status: rd.comp.status === 'COMPLETED' ? 'CLOSED' : 'OPEN',
          stageType: rd.type,
          submissionOpenAt: new Date(now + rd.openOffset * dayMs),
          submissionCloseAt: new Date(now + rd.closeOffset * dayMs),
          scoringOpenAt: new Date(now + (rd.openOffset + 5) * dayMs),
          scoringCloseAt: new Date(now + (rd.closeOffset + 5) * dayMs),
          isActive: rd.comp.status !== 'COMPLETED',
          isPublished: true,
          publishedAt: new Date(now + (rd.openOffset - 5) * dayMs),
          createdBy: admin._id,
          updatedBy: admin._id,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  const allRounds = await EvaluationRound.find({ competitionId: { $in: competitions.map(c => c._id) } });
  const roundByCompNumber = {};
  for (const r of allRounds) {
    roundByCompNumber[`${r.competitionId}_${r.roundNumber}`] = r;
  }

  const projectDefs = [
    {
      code: 'SESS-2026-001',
      title: 'Hệ thống tưới tiêu thông minh cho vườn cây ăn trái ĐBSCL',
      category: 'Nông nghiệp thông minh',
      faculty: 'Công nghệ Thông tin',
      abstract: 'Giải pháp IoT + AI tối ưu lượng nước, giảm 40% chi phí tưới tiêu cho nông hộ ĐBSCL.',
      problemStatement: 'Nông hộ ĐBSCL tưới tiêu thủ công, tốn nước, không biết thời điểm tối ưu.',
      solution: 'Cảm biến độ ẩm đất + dự báo thời tiết AI -> tự động bật/tắt van tưới qua app.',
      businessModel: 'Bán thiết bị + dịch vụ dữ liệu; dự kiến BEP tháng 18.',
      status: PROJECT_STATUS.UNDER_MENTORSHIP,
      level: PROJECT_LEVEL.UNIVERSITY,
      competitionId: sess2026._id.toString(),
      competitionTitle: sess2026.name,
      ownerIdx: 0,
      memberIdxs: [1],
      mentorIdx: 0,
    },
    {
      code: 'SESS-2026-002',
      title: 'Ứng dụng truy xuất nguồn gốc sản phẩm thủy sản blockchain',
      category: 'Thủy sản & Môi trường',
      faculty: 'Công nghệ Thực phẩm & Công nghệ Sinh học',
      abstract: 'Dùng blockchain + QR code truy xuất full-cycle từ ao nuôi đến bàn ăn.',
      problemStatement: 'Người tiêu dùng không tin chất lượng thủy sản; giả hàng tràn lan.',
      solution: 'Ghi log môi trường nuôi, thức ăn, thu hoạch lên blockchain; người dùng quét QR xem.',
      businessModel: 'Phí ghi log/lô + phí quét QR cho doanh nghiệp xuất khẩu.',
      status: PROJECT_STATUS.UNDER_MENTORSHIP,
      level: PROJECT_LEVEL.UNIVERSITY,
      competitionId: sess2026._id.toString(),
      competitionTitle: sess2026.name,
      ownerIdx: 2,
      memberIdxs: [3],
      mentorIdx: 2,
    },
    {
      code: 'SESS-2026-003',
      title: 'Robot thu hoạch trái cây tự động bằng Computer Vision',
      category: 'AI & Chuyển đổi số',
      faculty: 'Kỹ thuật Cơ khí',
      abstract: 'Bánh xe robot + tay máy 6 trục + YOLOv8 nhận diện chín/già -> hút nhẹ không làm dập.',
      problemStatement: 'Thiếu nhân thu hoạch mùa vụ; nhân công đắt, hiệu suất thấp.',
      solution: 'Robot di chuyển tự chủ trong vườn, camera stereo + AI xác định tọa độ quả 3D.',
      businessModel: 'Thuê robot theo mùa (RaaS) + bảo trì; mục tiêu 50 robot/năm 3.',
      status: PROJECT_STATUS.APPROVED,
      level: PROJECT_LEVEL.UNIVERSITY,
      competitionId: sess2026._id.toString(),
      competitionTitle: sess2026.name,
      ownerIdx: 4,
      memberIdxs: [5],
      mentorIdx: 1,
    },
    {
      code: 'SESS-2026-004',
      title: 'Sàn giao dịch du lịch sinh thái Đồng bằng Sông Cửu Long',
      category: 'Thương mại & Du lịch ĐBSCL',
      faculty: 'Kỹ thuật Xây dựng',
      abstract: 'Kết nối homestay, tàu du lịch, nông trại trải nghiệm trên 1 app; thanh toán ví điện tử.',
      problemStatement: 'Du lịch ĐBSCL mảnh mẻ, thiếu thông tin tập trung, khó đặt tour combo.',
      solution: 'Platform 2-sided: chủ dịch vụ đăng tải + du khách đặt combo; quản lý lịch real-time.',
      businessModel: 'Hoa hồng 10% mỗi booking + gói quảng cáo premium cho homestay.',
      status: PROJECT_STATUS.SUBMITTED,
      level: PROJECT_LEVEL.UNIVERSITY,
      competitionId: sess2026._id.toString(),
      competitionTitle: sess2026.name,
      ownerIdx: 6,
      memberIdxs: [7],
      mentorIdx: 3,
    },
    {
      code: 'SESS-2026-005',
      title: 'Hệ thống giám sát chất lượng không khí khu công nghiệp IoT',
      category: 'Tự động hóa',
      faculty: 'Kỹ thuật Điện - Điện tử - Viễn thông',
      abstract: 'Mạng lưới cảm biến khí (PM2.5, SO2, NOx, CO) LoRaWAN -> dashboard real-time cho Sở TN&MT.',
      problemStatement: 'Khu công nghiệp thiếu trạm đo tự động; dữ liệu thủ công, chậm, thiếu minh bạch.',
      solution: 'Gateway LoRa + 50 node cảm biến năng lượng mặt trời; cảnh báo ngưỡng qua Zalo/Email.',
      businessModel: 'Bán gói phần cứng + phí dữ liệu năm; ký hợp đồng 3 năm với 3 KCN.',
      status: PROJECT_STATUS.COMPLETED,
      level: PROJECT_LEVEL.UNIVERSITY,
      competitionId: sess2026._id.toString(),
      competitionTitle: sess2026.name,
      ownerIdx: 8,
      memberIdxs: [9],
      mentorIdx: 4,
    },
    {
      code: 'SESS-2026-006',
      title: 'Chất bảo quản sinh học thay thế hóa chất cho rau quả',
      category: 'Nông nghiệp thông minh',
      faculty: 'Công nghệ Thực phẩm & Công nghệ Sinh học',
      abstract: 'Chiết xuất từ nành/mã để tạo màng ăn được, kéo dài tuổi lưu kho 2-3 lần.',
      problemStatement: 'Hóa chất bảo quản gây hại sức khỏe; rau quả hỏng 30% sau thu hoạch.',
      solution: 'Xịt màng protein + chitosan kháng nấm; kiểm chứng an toàn VFA.',
      businessModel: 'Bán dung dịch xịt cho hợp tác xã + siêu thị; margin 60%.',
      status: PROJECT_STATUS.IN_REVIEW,
      level: PROJECT_LEVEL.UNIVERSITY,
      competitionId: sess2026._id.toString(),
      competitionTitle: sess2026.name,
      ownerIdx: 10,
      memberIdxs: [11],
      mentorIdx: 2,
    },
    {
      code: 'SESS-2026-007',
      title: 'Nền tảng AI tư vấn pháp lý doanh nghiệp vừa và nhỏ',
      category: 'AI & Chuyển đổi số',
      faculty: 'Quản lý Công nghiệp',
      abstract: 'Chatbot luật RAG (Retrieval-Augmented Generation) trả lời tức thì 24/7.',
      problemStatement: 'Doanh nghiệp vừa nhỏ không thuê được luật sư riêng; tra cứu pháp luật khó, chậm.',
      solution: 'Fine-tune LLM trên văn bản pháp luật VN + RAG tài liệu doanh nghiệp; trả lời có trích dẫn.',
      businessModel: 'SaaS đăng ký tháng 299k; freemium 10 câu hỏi/tháng.',
      status: PROJECT_STATUS.DRAFT,
      level: PROJECT_LEVEL.UNIVERSITY,
      competitionId: sess2026._id.toString(),
      competitionTitle: sess2026.name,
      ownerIdx: 1,
      memberIdxs: [2],
      mentorIdx: 0,
    },
    {
      code: 'SESS-2026-008',
      title: 'Hệ thống quản lý năng lượng thông minh cho tòa nhà cao tầng',
      category: 'Tự động hóa',
      faculty: 'Kỹ thuật Xây dựng',
      abstract: 'IoT + AI tối ưu HVAC, đèn, thang máy -> tiết kiệm 25% điện năng.',
      problemStatement: 'Tòa nhà cao tầng tiêu thụ điện lớn; vận hành thủ công, không có dữ liệu chi tiết.',
      solution: 'Smart meter mỗi tầng + AI dự báo tải -> điều khiển trung tâm tự động.',
      businessModel: 'EPC + chia sẻ tiết kiệm (ESPC) 5 năm.',
      status: PROJECT_STATUS.REJECTED,
      level: PROJECT_LEVEL.UNIVERSITY,
      competitionId: sess2026._id.toString(),
      competitionTitle: sess2026.name,
      ownerIdx: 3,
      memberIdxs: [4],
      mentorIdx: 3,
    },
    {
      code: 'SESS-2025-001',
      title: 'Drone phun thuốc bảo vệ thực vật chính xác cm',
      category: 'Nông nghiệp thông minh',
      faculty: 'Kỹ thuật Cơ khí',
      abstract: 'Drone 6 động cơ + radar tránh chướng ngại vật + AI nhận diện sâu bệnh -> phun điểm.',
      problemStatement: 'Phun thuốc truyền thống lãng phí 40% hóa chất, độc hại cho người phun.',
      solution: 'Drone tự chủ bay theo đường lưới, camera đa phổ xác định vùng bệnh -> phun chính xác.',
      businessModel: 'Dịch vụ phun thuốc theo ha (rẻ hơn thuê máy bay 30%); bán drone cho hợp tác xã lớn.',
      status: PROJECT_STATUS.COMPLETED,
      level: PROJECT_LEVEL.UNIVERSITY,
      competitionId: sess2025._id.toString(),
      competitionTitle: sess2025.name,
      ownerIdx: 5,
      memberIdxs: [6],
      mentorIdx: 1,
    },
    {
      code: 'SESS-2025-002',
      title: 'App kết nối người lao động tự do (Freelancer) miền Tây',
      category: 'Thương mại & Du lịch ĐBSCL',
      faculty: 'Công nghệ Thông tin',
      abstract: 'Marketplace việc làm ngắn hạn: gia công, shipper, hướng dẫn du lịch, tư vấn online.',
      problemStatement: 'Người lao động tự do miền Tây thiếu kênh tìm việc; doanh nghiệp khó tìm người địa phương.',
      solution: 'App matchmaking theo kỹ năng + vị trí GPS; thanh toán escrow an toàn.',
      businessModel: 'Phí giao dịch 5% + gói VIP cho nhà tuyển dụng.',
      status: PROJECT_STATUS.COMPLETED,
      level: PROJECT_LEVEL.UNIVERSITY,
      competitionId: sess2025._id.toString(),
      competitionTitle: sess2025.name,
      ownerIdx: 7,
      memberIdxs: [8],
      mentorIdx: 0,
    },
    {
      code: 'SESS-2025-003',
      title: 'Mô hình nuôi tôm vòng kín zero-water-exchange',
      category: 'Thủy sản & Môi trường',
      faculty: 'Công nghệ Thực phẩm & Công nghệ Sinh học',
      abstract: 'Hệ thống biofloc + vi sinh vật probiotics -> không đổi nước, giảm 90% thải ra môi trường.',
      problemStatement: 'Ao nuôi tôm truyền thống đổi nước nhiều, gây ô nhiễm, dịch bệnh bùng phát.',
      solution: 'Thiết kế ao HDPE + hệ thống sinh học tự cân bằng; IoT theo dõi pH, DO, NH3 real-time.',
      businessModel: 'Bán gói công nghệ + probiotics; hỗ trợ vay vốn ngân hàng xanh.',
      status: PROJECT_STATUS.COMPLETED,
      level: PROJECT_LEVEL.UNIVERSITY,
      competitionId: sess2025._id.toString(),
      competitionTitle: sess2025.name,
      ownerIdx: 9,
      memberIdxs: [10],
      mentorIdx: 2,
    },
    {
      code: 'SESS-CNTT-2026-001',
      title: 'Hệ thống điểm danh khuôn mặt cho sinh viên CNTT',
      category: 'AI & Chuyển đổi số',
      faculty: 'Công nghệ Thông tin',
      abstract: 'Edge AI trên Raspberry Pi + FaceNet -> điểm danh 0.5s/sv, offline-first, đồng bộ khi có mạng.',
      problemStatement: 'Điểm danh giấy/chữ ký chậm, giả mạo dễ dàng; hệ thống online yêu cầu mạng ổn định.',
      solution: 'Box tính toán tại lớp; nhận diện khuôn mặt+kính+mặt nạ; lưu log local -> sync khi có WiFi.',
      businessModel: 'Bán box + phần mềm cho các khoa/đại học khác; phí duy trì năm.',
      status: PROJECT_STATUS.SUBMITTED,
      level: PROJECT_LEVEL.FACULTY,
      competitionId: sessCntt._id.toString(),
      competitionTitle: sessCntt.name,
      ownerIdx: 11,
      memberIdxs: [0],
      mentorIdx: 0,
    },
  ];

  const projects = [];
  for (const pd of projectDefs) {
    const owner = studentUsers[pd.ownerIdx];
    const members = pd.memberIdxs.map(idx => studentUsers[idx]);
    const mentor = mentorUsers[pd.mentorIdx];

    const project = await Project.findOneAndUpdate(
      { code: pd.code },
      {
        $setOnInsert: {
          code: pd.code,
          title: pd.title,
          name: pd.title,
          category: pd.category,
          field: pd.category,
          faculty: pd.faculty,
          abstract: pd.abstract,
          description: pd.abstract,
          problemStatement: pd.problemStatement,
          solution: pd.solution,
          businessModel: pd.businessModel,
          status: pd.status,
          level: pd.level,
          competitionId: pd.competitionId,
          competitionTitle: pd.competitionTitle,
          ownerId: owner._id,
          advisorInfo: {
            hasAdvisor: true,
            fullName: mentor.fullName,
            email: mentor.email,
            department: mentor.faculty,
            academicRank: 'TS.',
          },
        },
        members: [
          { userId: owner._id, projectRole: 'Owner', joinedAt: new Date(now - 90 * dayMs) },
          ...members.map(m => ({ userId: m._id, projectRole: 'Member', joinedAt: new Date(now - 80 * dayMs) })),
        ],
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    projects.push(project);
    if (pd.status !== 'DRAFT') {
      const year = Number(pd.code.match(/20\d{2}/)?.[0]);
      const submittedAt = project.lastSubmittedAt || new Date(Date.UTC(year, 6, 1));
      await Project.updateOne({ _id: project._id, lastSubmittedAt: null }, { $set: { lastSubmittedAt: submittedAt } });
      await ProjectRevision.updateOne({ projectId: project._id, versionNumber: 1 }, {
        $setOnInsert: { submittedAt, submittedBy: owner._id, snapshotData: { title: project.title, status: project.status } },
      }, { upsert: true });
    }

    for (const m of members) {
      await ProjectMember.findOneAndUpdate(
        { projectId: project._id, userId: m._id },
        { $setOnInsert: { projectId: project._id, userId: m._id, email: m.email, role: PROJECT_MEMBER_ROLES.MEMBER, status: PROJECT_MEMBER_STATUS.ACCEPTED, joinedAt: new Date(now - 80 * dayMs) } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
    }
    await ProjectMember.findOneAndUpdate(
      { projectId: project._id, userId: owner._id },
      { $setOnInsert: { projectId: project._id, userId: owner._id, email: owner.email, role: PROJECT_MEMBER_ROLES.OWNER, status: PROJECT_MEMBER_STATUS.ACCEPTED, joinedAt: new Date(now - 90 * dayMs) } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  const cancelReqs = [
    { projectCode: 'SESS-2026-007', requesterIdx: 1, reason: 'Nhóm không đủ thời gian hoàn thiện prototype trước deadline vòng sơ loại. Xin hủy để tập trung học tập.', status: PROJECT_CANCELLATION_STATUS.PENDING },
    { projectCode: 'SESS-2026-008', requesterIdx: 3, reason: 'Đối tác chiến lược rút vốn; dự án không thể tiếp tục phát triển. Đã có bằng chứng email từ đối tác.', status: PROJECT_CANCELLATION_STATUS.APPROVED },
  ];

  for (const cr of cancelReqs) {
    const proj = projects.find(p => p.code === cr.projectCode);
    const requester = studentUsers[cr.requesterIdx];
    await ProjectCancellationRequest.findOneAndUpdate(
      { projectId: proj._id, requestedBy: requester._id },
      {
        $setOnInsert: { projectId: proj._id, requestedBy: requester._id, reason: cr.reason, evidenceFiles: [], status: cr.status },
        reviewedBy: cr.status === PROJECT_CANCELLATION_STATUS.APPROVED ? admin._id : null,
        reviewNote: cr.status === PROJECT_CANCELLATION_STATUS.APPROVED ? 'Đồng ý hủy theo yêu cầu, dự án chuyển REJECTED' : '',
        reviewedAt: cr.status === PROJECT_CANCELLATION_STATUS.APPROVED ? new Date(now - 5 * dayMs) : null,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  const memberChanges = [
    { projectCode: 'SESS-2026-004', requesterIdx: 6, targetIdx: 11, type: MEMBER_CHANGE_REQUEST_TYPE.ADD, reason: 'Cần thêm thành viên chuyên marketing online', status: MEMBER_CHANGE_REQUEST_STATUS.PENDING },
    { projectCode: 'SESS-2026-002', requesterIdx: 2, targetIdx: 8, type: MEMBER_CHANGE_REQUEST_TYPE.REMOVE, reason: 'Thành viên không tham gia hoạt động 2 tháng liên tiếp', status: MEMBER_CHANGE_REQUEST_STATUS.APPROVED },
  ];

  for (const mc of memberChanges) {
    const proj = projects.find(p => p.code === mc.projectCode);
    const requester = studentUsers[mc.requesterIdx];
    const target = studentUsers[mc.targetIdx];
    await ProjectMemberChangeRequest.findOneAndUpdate(
      { projectId: proj._id, targetUserId: target._id, type: mc.type },
      {
        $setOnInsert: { projectId: proj._id, requesterId: requester._id, targetUserId: target._id, type: mc.type, reason: mc.reason, status: mc.status },
        respondedBy: mc.status !== MEMBER_CHANGE_REQUEST_STATUS.PENDING ? admin._id : null,
        responseReason: mc.status === MEMBER_CHANGE_REQUEST_STATUS.APPROVED ? 'Đồng ý thay đổi thành viên' : '',
        respondedAt: mc.status !== MEMBER_CHANGE_REQUEST_STATUS.PENDING ? new Date(now - 3 * dayMs) : null,
        executedAt: mc.status === MEMBER_CHANGE_REQUEST_STATUS.APPROVED ? new Date(now - 2 * dayMs) : null,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  ctx.competitions = competitions;
  ctx.rounds = roundByCompNumber;
  ctx.projects = projects;
  ctx.rubricByType = rubricByType;

  console.log('[02_competitions_projects] Completed');
  return ctx;
}

module.exports = { seedCompetitionsProjects };
