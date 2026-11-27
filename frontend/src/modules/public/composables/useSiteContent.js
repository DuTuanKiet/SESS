/**
 * Composable dùng chung để tải nội dung trang công khai từ
 * GET /api/public/site-content/:key với cache nhẹ trong phiên
 * và merge an toàn với dữ liệu fallback (không bao giờ vỡ layout khi mất mạng).
 */
import { ref } from 'vue';
import httpClient from '@/services/http/httpClient';

const CACHE_TTL_MS = 0;

// Bản fallback tiếng Việt, giữ nguyên thẩm mỹ Bright Editorial khi mất mạng.
const FALLBACK_SITE_CONTENT = {
  home: {
    key: 'home',
    title: 'Hệ thống Hỗ trợ',
    subtitle: 'Sinh viên Khởi nghiệp – SESS',
    sections: {
      hero: {
        line1: 'Hệ thống Hỗ trợ',
        line2: 'Sinh viên Khởi nghiệp – SESS',
      },
      description: 'Nền tảng số hỗ trợ sinh viên CTUT đăng ký dự án, kết nối cố vấn và thi đấu Cuộc thi Khởi nghiệp Sinh viên theo quy trình minh bạch, công bằng.',
      ctaPrimary: { label: 'Xem các cuộc thi', to: '/competitions' },
      ctaSecondary: { label: 'Giới thiệu SESS', to: '/about' },
      pillars: [
        { num: '01', title: 'Phát triển ý tưởng', desc: 'Biến ý tưởng sáng tạo thành dự án khởi nghiệp thực tế.' },
        { num: '02', title: 'Kết nối chuyên gia', desc: 'Gặp gỡ cố vấn, giảng viên và chuyên gia trong và ngoài trường.' },
        { num: '03', title: 'Đánh giá minh bạch', desc: 'Chấm điểm theo tiêu chí rõ ràng, khách quan và công bằng.' },
        { num: '04', title: 'Hành trình bền vững', desc: 'Đồng hành cùng sinh viên trên con đường khởi nghiệp bền vững.' },
      ],
      about: {
        label: '— VỀ SESS',
        title: 'Nền tảng kết nối',
        highlight: 'và thúc đẩy khởi nghiệp sinh viên',
        desc: 'SESS-CTUT là hệ thống hỗ trợ sinh viên trong quá trình khởi nghiệp, từ việc phát triển ý tưởng, xây dựng dự án đến kết nối cố vấn, đánh giá và tham gia các cuộc thi. Chúng tôi tin rằng mỗi ý tưởng đều có giá trị và xứng đáng được lắng nghe, hỗ trợ và phát triển.',
        btnLabel: 'Tìm hiểu thêm',
        btnTo: '/about',
      },
    },
  },
  footer: {
    key: 'footer',
    title: 'Footer',
    subtitle: '',
    sections: {
      institutionName: 'Trường Đại học Kỹ thuật - Công nghệ Cần Thơ',
      sloganParts: [
        { text: 'Kiến tạo tri thức', highlight: false },
        { text: 'Kết nối cộng đồng', highlight: true },
        { text: 'Phát triển bền vững', highlight: false },
      ],
      description: 'Hệ thống quản lý, đồng hành và đánh giá dự án khởi nghiệp sinh viên Trường Đại học Kỹ thuật - Công nghệ Cần Thơ theo quy trình chuẩn hóa và minh bạch.',
      address: '256 Nguyễn Văn Cừ, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ',
      email: 'sess@ctuet.edu.vn',
      hotline: '(0292) 3890 598',
      copyright: '© 2026 SESS-CTUT. All rights reserved.',
    },
  },
  rules: {
    key: 'rules',
    title: 'Thể lệ cuộc thi Khởi nghiệp Sinh viên',
    subtitle: 'Quy trình và quy định tham gia cuộc thi, triển khai trên Hệ thống Hỗ trợ Sinh viên Khởi nghiệp (SESS) của Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT).',
    sections: [
      {
        id: 'd1', code: 'ARTICLE_1', title: 'Đối tượng và điều kiện tham gia', summary: 'Đối tượng tham dự và các điều kiện bắt buộc.',
        items: [
          'Sinh viên đang học tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT), mọi khoa, ngành và trình độ.',
          'Tham gia dạng cá nhân hoặc thành nhóm theo quy định tại Điều 2 của Thể lệ này.',
          'Mỗi sinh viên chỉ được đăng ký một dự án trong một kỳ thi.',
          'Dự án phải là ý tưởng mới, chưa từng được giải thưởng tại cuộc thi tương tự của CTUT.',
        ],
      },
      {
        id: 'd2', code: 'ARTICLE_2', title: 'Quy định thành lập nhóm và Cố vấn', summary: 'Quy định về quy mô nhóm và yêu cầu Cố vấn.',
        items: [
          'Mỗi nhóm gồm từ 2 đến 5 thành viên, có xác định 1 Trưởng nhóm làm người đại diện.',
          'Mỗi nhóm bắt buộc có ít nhất 1 Cố vấn là giảng viên hoặc nhân viên CTUT hướng dẫn toàn quá trình dự thi.',
          'Đăng ký nhóm và gửi yêu cầu có Cố vấn được thực hiện trực tiếp trên SESS.',
          'Thay đổi thành viên hoặc Cố vấn trong quá trình thi phải được Ban Tổ Chức phê duyệt trước khi thực hiện.',
        ],
      },
      {
        id: 'd3', code: 'ARTICLE_3', title: 'Tiến trình các vòng thi', summary: 'Các vòng thi và quy trình chuyển tiếp.', note: 'Lịch trình cụ thể của từng vòng được công bố trên trang Cuộc thi trước ngày mở đăng ký.',
        items: [
          '<strong>Đăng ký:</strong> nộp ý tưởng/hồ sơ dự án qua SESS trong thời gian đăng ký được công bố.',
          '<strong>Sơ khảo:</strong> Ban Tổ Chức lọc hồ sơ và công bố danh sách dự án được nhận tư vấn.',
          '<strong>Hoàn thiện / Hướng dẫn:</strong> nhóm hoàn thiện dự án dưới sự hướng dẫn của Cố vấn, nộp hồ sơ chung kết qua SESS.',
          '<strong>Chung kết &amp; Bình chọn:</strong> thuyết trực tiếp trước Ban Giám Khảo và bình chọn công chúng trên nền tảng.',
        ],
      },
      {
        id: 'd4', code: 'ARTICLE_4', title: 'Hồ sơ và minh chứng dự thi', summary: 'Yêu cầu hồ sơ, định dạng và hạn nộp.',
        items: [
          'Tất cả hồ sơ, bài nộp và minh chứng (file PDF, ảnh, video, liên kết demo) phải được tải lên SESS trước hạn nộp của từng vòng.',
          'Hồ sơ thiếu, sai định dạng hoặc nộp chậm hạn có thể bị loại khỏi vòng đánh giá tiếp theo.',
          'Tác giả cam đoan ý tưởng không vi phạm bản quyền, bản quyền độc quyền hoặc bản quyền liên quan của bên thứ ba.',
        ],
      },
      {
        id: 'd5', code: 'ARTICLE_5', title: 'Bản quyền ý tưởng và liêm chính học thuật', summary: 'Quyền sở hữu trí tuệ và quy định liêm chính.',
        items: [
          'Sở hữu trí tuệ của dự án vẫn thuộc về nhóm tác giả.',
          'Ban Tổ Chức được quyền công bố, trưng bày và sử dụng nội dung dự án trong phạm vi phi lợi nhuận để phổ biến cuộc thi.',
          'Các hành vi sao chép, làm giả nghiên cứu sẽ được xử lý theo quy định kỷ luật và liêm chính học thuật hiện hành của Nhà trường.',
        ],
      },
      {
        id: 'd6', code: 'ARTICLE_6', title: 'Chấm điểm, công bố kết quả và phúc khảo', summary: 'Cơ chế chấm điểm, công bố và phúc khảo.',
        items: [
          'Điểm tổng kết của mỗi dự án tính theo rubric công khai tại trang Tiêu chí đánh giá.',
          'Kết quả từng vòng được công bố trên SESS và trang Cuộc thi.',
          'Đơn khiếu nại phải nộp trong vòng 3 ngày sau khi công bố kết quả vòng liên quan.',
          'Ban Tổ Chức xử lý và phản hồi bằng văn bản trong vòng 7 ngày kể từ ngày nhận đơn. Quyết định phúc khảo là quyết định cuối cùng đối với vòng thi đó.',
        ],
      },
    ],
  },
  about: {
    key: 'about',
    title: 'Hệ thống SESS tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ',
    subtitle: 'Nền tảng số đồng hành sinh viên CTUT từ ý tưởng đến dự án khởi nghiệp thực tế — quy trình minh bạch, đánh giá công bằng, dữ liệu trung tâm.',
    sections: {
      intro: [
        'SESS được triển khai tại CTUT nhằm số hóa toàn bộ quy trình quản lý cuộc thi khởi nghiệp sinh viên, thay thế hồ sơ giấy và bảng tính rời rạc bằng một luồng làm việc duy nhất, tập trung dữ liệu trên nền tảng của nhà trường.',
        'Luồng làm việc trên SESS: đăng ký dự án → phân công cố vấn → theo dõi mốc tiến độ → chấm điểm theo rubric công khai → bình chọn cộng đồng → công bố kết quả. Mọi dữ liệu được lưu trữ trung tâm, truy vết được và phục vụ báo cáo chính thức của nhà trường.',
      ],
      mission: 'Số hóa toàn bộ quy trình quản lý cuộc thi khởi nghiệp sinh viên, thay thế hồ sơ giấy và bảng tính rời rạc bằng một luồng làm việc duy nhất.',
      vision: 'Trở thành nền tảng chuẩn quốc gia cho quản lý cuộc thi khởi nghiệp sinh viên, đảm bảo tính minh bạch, công bằng và hiệu quả.',
      values: [
        { title: 'Minh bạch', desc: 'Tiêu chí đánh giá công khai trước khi mở đăng ký, áp dụng đồng nhất cho mọi dự án.' },
        { title: 'Công bằng', desc: 'Quy trình chấm điểm, phối nghĩa và phúc khảo được quy định rõ trong Thể lệ cuộc thi.' },
        { title: 'Trách nhiệm', desc: 'Kết quả và nhận xét của Ban Giám Khảo được lưu trữ, truy vết và công báo theo quy định nhà trường.' },
        { title: 'Hiệu quả', desc: 'Dữ liệu cuộc thi tập trung trên SESS, phục vụ báo cáo chính thức và cải tiến liên tục — không có hồ sơ giấy rời rạc.' },
      ],
      roles: [
        { role: 'student', title: 'Sinh viên & Nhóm dự án', desc: 'Đăng ký đề tài, nộp hồ sơ các vòng, theo dõi lịch chấm, nhận phản hồi cố vấn và kết quả đánh giá trên SESS.' },
        { role: 'mentor', title: 'Ban Cố vấn chuyên môn', desc: 'Giảng viên và chuyên gia hướng dẫn nhóm phát triển ý tưởng, theo dõi các mốc tiến độ, rà soát minh chứng và góp ý hoàn thiện hồ sơ dự thi.' },
        { role: 'judge', title: 'Hội đồng Ban Giám khảo', desc: 'Chuyên gia trong và ngoài trường nhận phân công, chấm theo rubric công khai, đưa ra nhận xét chuyên sâu, công bằng.' },
        { role: 'admin', title: 'Ban Tổ chức & Nhà trường', desc: 'Xây dựng lịch trình, cấu hình thể lệ, duyệt hồ sơ, công bố kết quả, xuất báo cáo thống kê cho cấp quản lý CTUT.' },
      ],
      coordinatingUnit: {
        name: 'Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT)',
        unit: 'Trung tâm Hỗ trợ Sinh viên & Khởi nghiệp',
        address: '256 Nguyễn Văn Cừ, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ',
        email: 'sess@ctuet.edu.vn',
        hours: 'Thứ 2 – Thứ 6 (07:30 – 11:30 | 13:30 – 17:00)',
        desc: 'Đơn vị chủ trì xây dựng và vận hành Hệ thống Hỗ trợ Sinh viên Khởi nghiệp (SESS), trực thuộc Trường Đại học Kỹ thuật - Công nghệ Cần Thơ — bảo đảm đồng bộ thể lệ, dữ liệu tập trung và đồng hành cùng sinh viên trong suốt hành trình khởi nghiệp.',
        tasks: [
          'Tổ chức sân chơi học thuật và cuộc thi khởi nghiệp sinh viên thường niên.',
          'Kết nối mạng lưới cố vấn doanh nghiệp – giảng viên đồng hành cùng dự án.',
          'Chuẩn hóa quy trình đánh giá minh bạch, công bằng và truy vết được.',
          'Hỗ trợ kết nối ươm tạo và thương mại hóa các dự án tiềm năng.',
        ],
        metrics: [
          { value: '04', label: 'vai trò vận hành' },
          { value: '03', label: 'vòng thi chuẩn' },
          { value: '100%', label: 'số hóa quy trình' },
        ],
      },
      roadmap: [
        { step: '01', title: 'Khởi tạo ý tưởng', desc: 'Sinh viên đăng ký đề tài, xây dựng nhóm và nộp hồ sơ dự án qua SESS.', output: 'Hồ sơ dự án hợp lệ được tạo lập trên hệ thống.' },
        { step: '02', title: 'Cố vấn hoàn thiện', desc: 'Giảng viên Cố vấn hướng dẫn nhóm phát triển ý tưởng và rà soát hồ sơ dự thi.', output: 'Dự án hoàn thiện kèm minh chứng tiến độ đầy đủ.' },
        { step: '03', title: 'Đánh giá chuyên môn', desc: 'Hội đồng Giám khảo chấm điểm theo rubric công khai qua 03 vòng thi.', output: 'Kết quả chấm điểm minh bạch, truy vết được.' },
        { step: '04', title: 'Kết nối ươm tạo', desc: 'Công bố kết quả, bình chọn cộng đồng và kết nối các dự án xuất sắc với đối tác thực tế.', output: 'Dự án tiêu biểu được kết nối ươm tạo và ghi nhận.' },
      ],
      goalsTitle: 'Mục tiêu & Cam kết minh bạch',
      goalsDesc: 'Cam kết của CTUT đối với mọi nhóm dự án tham gia cuộc thi.',
      commitments: [
        'Tiêu chí đánh giá công khai trước khi mở đăng ký, áp dụng đồng nhất cho mọi dự án.',
        'Quy trình chấm điểm, phối nghĩa và phúc khảo được quy định rõ trong Thể lệ cuộc thi.',
        'Kết quả và nhận xét của Ban Giám Khảo được lưu trữ, truy vết và công bố theo quy định nhà trường.',
        'Dữ liệu cuộc thi tập trung trên SESS, phục vụ báo cáo chính thức và cải tiến liên tục — không có hồ sơ giấy rời rạc.',
      ],
    },
  },
  support: {
    key: 'support',
    title: 'Trung tâm hỗ trợ SESS',
    subtitle: 'Tra cứu nhanh câu hỏi thường gặp và quy trình tham gia cuộc thi khởi nghiệp sinh viên CTUT.',
    sections: [
      {
        id: 'account', category: 'Đăng ký & Tài khoản sinh viên',
        items: [
          { id: 'acc-1', question: 'Làm thế nào để đăng ký tài khoản sinh viên?', answer: 'Sinh viên đăng nhập hệ thống SESS bằng tài khoản do nhà trường cấp. Nếu chưa có tài khoản, vui lòng liên hệ ban tổ chức qua trang Liên hệ.' },
          { id: 'acc-2', question: 'Tôi quên mật khẩu thì xử lý ra sao?', answer: 'Tại màn hình đăng nhập, chọn chức năng lấy lại mật khẩu và làm theo hướng dẫn gửi về email sinh viên.' },
          { id: 'acc-3', question: 'Một sinh viên được tham gia bao nhiêu dự án?', answer: 'Mỗi sinh viên nên tập trung vào một dự án chính trong mỗi mùa giải. Trường hợp đặc biệt cần thay đổi, vui lòng trao đổi với cố vấn phụ trách.' },
        ],
      },
      {
        id: 'team', category: 'Lập nhóm & Nộp dự án',
        items: [
          { id: 'team-1', question: 'Quy định số lượng thành viên trong một nhóm?', answer: 'Mỗi nhóm cần có đội trưởng và các thành viên cố định được khai báo trong hệ thống. Danh sách thành viên phải được chốt trước hạn nộp hồ sơ.' },
          { id: 'team-2', question: 'Nộp hồ sơ dự án ở đâu và định dạng nào?', answer: 'Hồ sơ dự án được nộp trực tiếp trong mục Dự án của tôi trên hệ thống SESS. Quy cách chi tiết tại trang Tài nguyên & Biểu mẫu.' },
          { id: 'team-3', question: 'Có thể chỉnh sửa dự án sau khi nộp không?', answer: 'Bạn có thể cập nhật dự án trước khi vòng thi đóng. Sau thời hạn nộp, hồ sơ được khóa để phục vụ chấm điểm.' },
        ],
      },
      {
        id: 'advisor', category: 'Cố vấn & Minh chứng tiến độ',
        items: [
          { id: 'adv-1', question: 'Làm sao để được phân công cố vấn?', answer: 'Ban tổ chức điều phối và phân công cố vấn cho từng dự án. Sinh viên theo dõi thông tin trong khu vực cố vấn.' },
          { id: 'adv-2', question: 'Minh chứng tiến độ cần nộp những gì?', answer: 'Minh chứng tiến độ gồm các mốc công việc đã hoàn thành, kèm tài liệu, hình ảnh hoặc video. Quy cách nộp tại trang Tài nguyên & Biểu mẫu.' },
          { id: 'adv-3', question: 'Cố vấn đánh giá tiến độ như thế nào?', answer: 'Cố vấn ghi nhận nhận xét và đánh giá theo từng mốc thời gian trên hệ thống. Sinh viên cần cập nhật tiến độ đúng hạn.' },
        ],
      },
      {
        id: 'judging', category: 'Chấm điểm & Bình chọn công khai',
        items: [
          { id: 'jud-1', question: 'Tiêu chí chấm điểm gồm những hạng mục nào?', answer: 'Đề tài được đánh giá theo các tiêu chí công bố tại trang Tiêu chí đánh giá, bao gồm tính khả thi, tính đổi mới, hiệu quả và khả năng trình bày.' },
          { id: 'jud-2', question: 'Bình chọn công khai diễn ra khi nào?', answer: 'Bình chọn công khai được mở theo thông báo của ban tổ chức tại mục Bình chọn.' },
          { id: 'jud-3', question: 'Khi nào có kết quả chính thức?', answer: 'Kết quả được công bố sau khi ban giám khảo hoàn tất chấm điểm và ban tổ chức tổng hợp. Thông tin trao giải cập nhật trên trang Tin tức.' },
        ],
      },
    ],
  },
  criteria_notes: {
    key: 'criteria_notes',
    title: 'Tiêu chí đánh giá cuộc thi',
    subtitle: 'Khung chấm điểm chuẩn của Cuộc thi Khởi nghiệp Sinh viên CTUT: bảng tiêu chí, trọng số phần trăm và công thức tính điểm tổng kết.',
    sections: {
      formulaTitle: 'Công thức tính điểm tổng kết',
      formulaText: 'Điểm tổng = Σ (Điểm tiêu chí × Trọng số / 100)\n\nTrong đó: trọng số quy đổi từ phần trăm sang hệ số (ví dụ 25% = 0,25), điểm từng tiêu chí chấm trên thang 0–10 theo rubric. Tổng điểm tối đa là 10. Các chỉ số dưới 0 hoặc trên 10 sẽ được làm tròn về ranh giới thang điểm trước khi quy đổi.',
      noteTitle: 'Nguyên tắc tính điểm & kiểm soát minh bạch',
      notes: [
        'Chấm độc lập: Mỗi giám khảo chấm điểm trên cơ sở hồ sơ nộp của mình, không trao đổi điểm với giám khảo khác trước khi công bố kết quả.',
        'Kiểm soát chênh lệch điểm: Nếu chênh lệch điểm giữa các giám khảo đối cùng một mục vượt ngưỡng cho phép, Ban Tổ Chức điều phối chấm lại mục đó hoặc triển khai phúc khảo theo quy định thể lệ.',
        'Minh bạch: Trọng số và thang điểm được công khai trước khi cuộc thi mở đăng ký; công thức tính áp dụng đồng nhất cho mọi dự án.',
      ],
    },
  },
  contact_info: {
    key: 'contact_info',
    title: 'Liên hệ & Tiếp nhận phản hồi',
    subtitle: 'Ban Tổ Chức SESS-CTUT tiếp nhận ý kiến, góp ý và yêu cầu hỗ trợ từ sinh viên, giảng viên và đối tác.',
    sections: {
      organization: 'Trung tâm Hỗ trợ Sinh viên & Khởi nghiệp — Trường Đại học Kỹ thuật - Công nghệ Cần Thơ',
      address: '256 Nguyễn Văn Cừ, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ',
      email: 'sess@ctuet.edu.vn',
      hotline: '(0292) 3890 598',
      workingHours: 'Thứ 2 – Thứ 6 (07:30 – 11:30 | 13:30 – 17:00)',
    },
  },
};

const cache = new Map(); // key => { data, ts } — TTL = 0, luôn lấy dữ liệu mới nhất từ MongoDB khi vào trang / F5
const inflight = new Map(); // key => Promise (dedupe các yêu cầu cùng key đang进行)

function deepMerge(fallback, data) {
  if (data === null || data === undefined) return fallback;
  if (Array.isArray(data)) return [...data];
  if (typeof data !== 'object') return data;
  const out = Array.isArray(fallback) ? [...fallback] : { ...fallback };
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined && v !== null && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) {
      out[k] = deepMerge(out[k], v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

function getCached(key) {
  if (CACHE_TTL_MS <= 0) return null; // tắt cache phiên: mỗi lần vào trang/F5 đều fetch mới từ MongoDB
  const entry = cache.get(key);
  if (entry && Date.now() - entry.ts < CACHE_TTL_MS) return entry.data;
  return null;
}

async function fetchContent(key) {
  const cached = getCached(key);
  if (cached) return cached;
  if (inflight.has(key)) return inflight.get(key);

  const promise = (async () => {
    try {
      const res = await httpClient.get(`/public/site-content/${encodeURIComponent(key)}`);
      const apiData = (res && res.data && res.data.data) || res.data || null;
      const merged = deepMerge(FALLBACK_SITE_CONTENT[key] || {}, apiData);
      cache.set(key, { data: merged, ts: Date.now() });
      return merged;
    } catch (e) {
      const merged = deepMerge(FALLBACK_SITE_CONTENT[key] || {}, null);
      cache.set(key, { data: merged, ts: Date.now() });
      return merged;
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, promise);
  return promise;
}

/**
 * Trả về { data, loading, error } cho một khóa nội dung công khai.
 * Dữ liệu luôn có giá trị (fallback) nên các trang public không bao giờ vỡ layout.
 */
export function useSiteContent(key) {
  const data = ref(null);
  const loading = ref(true);
  const error = ref(null);

  let settled = false;
  fetchContent(key).then((resolved) => {
    if (settled) return;
    settled = true;
    data.value = resolved;
    loading.value = false;
  }).catch((err) => {
    if (settled) return;
    settled = true;
    error.value = err;
    loading.value = false;
    data.value = deepMerge(FALLBACK_SITE_CONTENT[key] || {}, null);
  });

  return { data, loading, error };
}

export { FALLBACK_SITE_CONTENT };
export default { useSiteContent };
