import { ref, computed, readonly } from 'vue';
import { siteContentService } from '@/modules/public/services/siteContentService';

const FALLBACK_SITE_CONTENT = {
  home: {
    title: 'Hệ thống Hỗ trợ',
    subtitle: 'Sinh viên Khởi nghiệp – SESS',
    sections: {
      hero: { line1: 'Hệ thống Hỗ trợ', line2: 'Sinh viên Khởi nghiệp – SESS' },
      description: 'Nền tảng số đồng hành sinh viên CTUT từ ý tưởng đến dự án khởi nghiệp thực tế — quy trình minh bạch, đánh giá công bằng, dữ liệu trung tâm.',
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

  rules: {
    title: 'Thể lệ cuộc thi Khởi nghiệp Sinh viên',
    subtitle: 'Quy trình và quy định tham gia cuộc thi, triển khai trên Hệ thống Hỗ trợ Sinh viên Khởi nghiệp (SESS) của Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT).',
    sections: [
      {
        id: 'd1',
        code: 'ARTICLE_1',
        title: 'Đối tượng và điều kiện tham gia',
        items: [
          'Sinh viên chính quy đang học tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT), mọi khoa, ngành và trình độ đều đủ điều kiện tham gia.',
          'Tham gia theo hình thức cá nhân hoặc thành nhóm tối đa 05 thành viên; mỗi nhóm xác định 01 Trưởng nhóm làm người đại diện nộp hồ sơ và làm việc với Ban Tổ chức.',
          'Mỗi sinh viên chỉ được đăng ký 01 dự án trong một kỳ thi.',
          'Mỗi nhóm phải có ít nhất 01 Giảng viên Cố vấn (giảng viên hoặc nhân viên CTUT) hướng dẫn toàn quá trình dự thi.',
          'Dự án phải là ý tưởng mới, sáng tạo, chưa từng được giải thưởng tại cuộc thi tương tự của CTUT.',
        ],
      },
      {
        id: 'd2',
        code: 'ARTICLE_2',
        title: 'Lĩnh vực dự thi',
        items: [
          'Công nghệ thông tin và Truyền thông.',
          'Cơ điện – điện tử và Tự động hóa.',
          'Kinh tế – Kinh doanh và Thương mại điện tử.',
          'Xây dựng và Vật tư xây dựng.',
          'Nông – Lâm – Ngư nghiệp và Bảo vệ môi trường.',
          'Giáo dục, Du lịch và Dịch vụ xã hội.',
        ],
        note: 'Nhóm tự chọn đúng 01 lĩnh vực phù hợp nhất với ý tưởng dự án khi đăng ký trên SESS.',
      },
      {
        id: 'd3',
        code: 'ARTICLE_3',
        title: 'Quy trình 03 vòng thi',
        items: [
          '<strong>Vòng Sơ loại (Bài viết):</strong> nhóm nộp bài viết thuyết minh dự án qua SESS; Ban Tổ chức lọc hồ sơ và công bố danh sách dự án được nhận tư vấn vào vòng sau.',
          '<strong>Vòng Bán kết (Poster):</strong> các dự án vượt qua sơ loại thiết kế Poster chuyên môn; Hội đồng đánh giá khả năng truyền đạt trực quan và giá trị giải pháp.',
          '<strong>Vòng Chung kết (Thuyết trình & Phản biện):</strong> các đội xuất sắc nhất thuyết trình trực tiếp và trả lời câu hỏi phản biện trước Hội đồng Giám khảo để xếp hạng trao giải.',
        ],
        note: 'Lịch trình cụ thể của từng vòng được công bố trên trang Cuộc thi trước ngày mở đăng ký.',
      },
      {
        id: 'd4',
        code: 'ARTICLE_4',
        title: 'Quy định hồ sơ, định dạng tài liệu & đổi thành viên nhóm',
        items: [
          'Tất cả hồ sơ, bài nộp và minh chứng (PDF, DOCX, PNG, ảnh, video, liên kết demo) phải được tải lên SESS trước hạn nộp của từng vòng; mỗi tệp nên dưới 10MB.',
          'Hồ sơ thiếu, sai định dạng hoặc nộp chậm hạn có thể bị loại khỏi vòng đánh giá tiếp theo.',
          'Sửa hồ sơ: khi hồ sơ ở trạng thái "Nháp" hoặc "Yêu cầu bổ sung", Trưởng nhóm cập nhật nội dung và nộp lại; sau khi được phê duyệt vào vòng thi, hồ sơ bị khóa.',
          'Đổi thành viên nhóm: Trưởng nhóm vào Chi tiết dự án → "Yêu cầu đổi thành viên", nêu rõ lý do và thông tin thành viên thay thế; chỉ thực hiện sau khi Ban Tổ chức phê duyệt.',
          'Tác giả cam đoan ý tưởng không vi phạm bản quyền, bản quyền độc quyền hoặc bản quyền liên quan của bên thứ ba.',
        ],
      },
      {
        id: 'd5',
        code: 'ARTICLE_5',
        title: 'Sở hữu trí tuệ, liêm chính & kỷ luật cuộc thi',
        items: [
          'Sở hữu trí tuệ của dự án vẫn thuộc về nhóm tác giả.',
          'Ban Tổ chức được quyền công bố, trưng bày và sử dụng nội dung dự án trong phạm vi phi lợi nhuận để phổ biến cuộc thi.',
          'Các hành vi sao chép, làm giả nghiên cứu hoặc đạo văn tài liệu sẽ được xử lý theo quy định kỷ luật và liêm chính học thuật hiện hành của Nhà trường.',
          'Vi phạm nghiêm trọng có thể bị trừ điểm hoặc hủy tư cách tham gia cuộc thi.',
        ],
      },
      {
        id: 'd6',
        code: 'ARTICLE_6',
        title: 'Cơ cấu giải thưởng & quyền phúc khảo',
        items: [
          'Cơ cấu giải thưởng: Giải Nhất, Giải Nhị, Giải Ba và Giải Khuyến khích (tùy từng lĩnh vực/lượt thi, Ban Tổ chức công bố cụ thể trên SESS), kèm Giải Bình chọn cộng đồng.',
          'Quyền phúc khảo: Trong vòng 48 giờ kể từ thời điểm Ban Tổ chức công bố điểm vòng thi, Trưởng nhóm gửi đơn phúc khảo qua SESS (ghi rõ vòng thi, tiêu chí cần xem xét lại và căn cứ minh chứng).',
          'Hội đồng chuyên môn rà soát lại phiếu chấm và phản hồi bằng văn bản trên hệ thống; quyết định phúc khảo là quyết định cuối cùng đối với vòng thi đó.',
          'Kết quả từng vòng được công bố trên SESS và trang Cuộc thi.',
        ],
      },
    ],
  },

  about: {
    title: 'Hệ thống SESS tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ',
    subtitle: 'Nền tảng số đồng hành sinh viên CTUT từ ý tưởng đến dự án khởi nghiệp thực tế — quy trình minh bạch, đánh giá công bằng, dữ liệu trung tâm.',
    sections: {
      intro: 'SESS được triển khai tại CTUT nhằm số hóa toàn bộ quy trình quản lý cuộc thi khởi nghiệp sinh viên, thay thế hồ sơ giấy và bảng tính rời rạc bằng một luồng làm việc duy nhất, tập trung dữ liệu trên nền tảng của nhà trường.',
      mission: 'Số hóa toàn bộ quy trình quản lý cuộc thi khởi nghiệp sinh viên, thay thế hồ sơ giấy và bảng tính rời rạc bằng một luồng làm việc duy nhất, minh bạch và công bằng.',
      vision: 'Trở thành nền tảng chuẩn quốc gia cho quản lý cuộc thi khởi nghiệp sinh viên, đảm bảo tính minh bạch, công bằng và hiệu quả trong việc khám phá và ươm tạo tiềm năng sáng tạo của sinh viên.',
      values: [
        { title: 'Minh bạch', description: 'Tiêu chí đánh giá công khai trước khi mở đăng ký, áp dụng đồng nhất cho mọi dự án.' },
        { title: 'Công bằng', description: 'Quy trình chấm điểm, phúc khảo và xử lý vi phạm được quy định rõ trong Thể lệ cuộc thi.' },
        { title: 'Trách nhiệm', description: 'Kết quả và nhận xét của Ban Giám khảo được lưu trữ, truy vết và công bố theo quy định nhà trường.' },
        { title: 'Hiệu quả', description: 'Dữ liệu cuộc thi tập trung trên SESS, phục vụ báo cáo chính thức và cải tiến liên tục — không có hồ sơ giấy rời rạc.' },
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
        'Quy trình chấm điểm, phúc khảo và xử lý vi phạm được quy định rõ trong Thể lệ cuộc thi.',
        'Kết quả và nhận xét của Ban Giám khảo được lưu trữ, truy vết và công bố theo quy định nhà trường.',
        'Dữ liệu cuộc thi tập trung trên SESS, phục vụ báo cáo chính thức và cải tiến liên tục — không có hồ sơ giấy rời rạc.',
      ],
    },
  },

  support: {
    title: 'Trung tâm hỗ trợ SESS',
    subtitle: 'Tra cứu nhanh câu hỏi thường gặp và quy trình tham gia cuộc thi khởi nghiệp sinh viên CTUT.',
    sections: [
      {
        id: 'tai-khoan-dang-nhap',
        category: 'Tài khoản & Đăng nhập hệ thống',
        items: [
          {
            id: 'tk-1',
            question: 'Sinh viên CTUT đăng nhập hệ thống SESS bằng cách nào?',
            answer: 'Bước 1: Truy cập cổng SESS-CTUT và chọn nút "Đăng nhập" ở góc trên bên phải.\nBước 2: Chọn "Đăng nhập bằng Google" sử dụng tài khoản email sinh viên của Trường (@student.ctuet.edu.vn), hoặc nhập trực tiếp email cùng mật khẩu đã được Ban Tổ chức cấp.\nLưu ý: Tài khoản sinh viên cần có tên trong Danh sách sinh viên đủ điều kiện do Trường xác thực để truy cập đầy đủ chức năng nộp dự án.',
          },
          {
            id: 'tk-2',
            question: 'Quên mật khẩu hoặc tài khoản chưa kích hoạt phải xử lý thế nào?',
            answer: 'Trường hợp quên mật khẩu, bạn chọn liên kết "Quên mật khẩu" tại màn hình đăng nhập, nhập email sinh viên CTUT và làm theo hướng dẫn khôi phục qua hộp thư. Nếu hệ thống thông báo tài khoản chưa kích hoạt hoặc chưa có trong danh sách, vui lòng gửi thông tin gồm Họ tên, Mã số sinh viên, Lớp và Email CTUT qua trang "Liên hệ" để Quản trị viên xác thực trong vòng 24 giờ làm việc.',
          },
          {
            id: 'tk-3',
            question: 'Tài khoản Cố vấn & Giám khảo được cấp như thế nào và có cam kết bảo mật không?',
            answer: 'Ban Tổ chức tạo và cấp tài khoản trực tiếp cho Giảng viên Cố vấn và thành viên Ban Giám khảo theo danh sách quyết định phân công, sau đó gửi thông tin đăng nhập về địa chỉ email đăng ký. Ở lần truy cập đầu tiên, Thầy/Cô nên đổi mật khẩu cá nhân để đảm bảo an toàn thông tin; riêng Ban Giám khảo cần thực hiện xác nhận "Cam kết bảo mật thông tin chấm thi" trực tuyến trước khi mở phiếu chấm.',
          },
        ],
      },
      {
        id: 'dang-ky-du-an-nhom-thi',
        category: 'Đăng ký dự án & Quản lý nhóm thi',
        items: [
          {
            id: 'dk-1',
            question: 'Quy định về đối tượng tham gia và số lượng thành viên mỗi nhóm dự thi là gì?',
            answer: 'Tất cả sinh viên chính quy đang học tập tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ đều đủ điều kiện tham gia. Mỗi dự án có thể đăng ký theo cá nhân hoặc theo nhóm tối đa 05 thành viên (khuyến khích phối hợp liên khoa để bổ trợ kiến thức kỹ thuật và kinh doanh). Mỗi nhóm cử 01 Trưởng nhóm chịu trách nhiệm nộp hồ sơ và làm việc chính với Ban Tổ chức.',
          },
          {
            id: 'dk-2',
            question: 'Hướng dẫn các bước tạo mới và nộp hồ sơ dự án trên hệ thống SESS?',
            answer: 'Trưởng nhóm thực hiện theo 05 bước sau:\nBước 1: Đăng nhập tài khoản Sinh viên và vào mục "Khu vực Sinh viên" → "Dự án của tôi".\nBước 2: Bấm nút "Tạo dự án mới", chọn đúng Mùa giải/Cuộc thi đang mở và Lĩnh vực dự thi phù hợp.\nBước 3: Điền đầy đủ tên dự án, tóm tắt ý tưởng, mục tiêu, tính mới và giá trị ứng dụng.\nBước 4: Thêm thành viên nhóm bằng email sinh viên CTUT và tải lên các tài liệu hồ sơ theo yêu cầu.\nBước 5: Chọn "Lưu nháp" nếu cần tiếp tục hoàn thiện, hoặc bấm "Gửi duyệt hồ sơ" trước thời hạn đóng cổng của cuộc thi.',
          },
          {
            id: 'dk-3',
            question: 'Sau khi đã nộp hồ sơ, nhóm muốn chỉnh sửa nội dung hoặc thay đổi thành viên thì làm sao?',
            answer: 'Nếu hồ sơ đang ở trạng thái "Nháp" hoặc "Yêu cầu bổ sung", Trưởng nhóm có thể trực tiếp cập nhật nội dung, thay tệp đính kèm và bấm nộp lại. Trường hợp hồ sơ đã được phê duyệt vào vòng thi, để thay đổi nhân sự nhóm, Trưởng nhóm vào trang Chi tiết dự án → chọn mục "Yêu cầu đổi thành viên", nêu rõ lý do và thông tin thành viên thay thế để Ban Tổ chức xem xét phê duyệt.',
          },
        ],
      },
      {
        id: 'co-van-tien-do',
        category: 'Cố vấn chuyên môn & Tiến độ thực hiện',
        items: [
          {
            id: 'cv-1',
            question: 'Làm thế nào để dự án được phân công Giảng viên Cố vấn hướng dẫn?',
            answer: 'Sau khi hồ sơ dự án được Ban Tổ chức xét duyệt đạt yêu cầu Vòng Sơ loại, Ban Tổ chức sẽ căn cứ vào lĩnh vực chuyên môn của đề tài để phân công Giảng viên Cố vấn phù hợp (hoặc duyệt theo đề xuất Cố vấn của nhóm nếu có). Khi phân công hoàn tất, hệ thống tự động gửi thông báo và hiển thị thông tin Giảng viên Cố vấn ngay trong trang Chi tiết dự án.',
          },
          {
            id: 'cv-2',
            question: 'Quy trình báo cáo mốc tiến độ với Giảng viên Cố vấn thực hiện như thế nào?',
            answer: 'Nhóm dự thi phối hợp cùng Giảng viên Cố vấn theo 04 bước:\nBước 1: Mở trang Chi tiết dự án → chọn mục "Tiến độ & Cố vấn" để xem danh sách các mốc công việc và thời hạn hoàn thành.\nBước 2: Tải lên bản dự thảo bài viết, poster hoặc minh chứng thực hiện trước thời hạn từng mốc.\nBước 3: Theo dõi nhận xét, góp ý chuyên môn từ Giảng viên Cố vấn ngay dưới từng mốc tiến độ.\nBước 4: Chỉnh sửa hoàn thiện theo góp ý để Giảng viên xác nhận hoàn thành mốc tiến độ.',
          },
          {
            id: 'cv-3',
            question: 'Nhóm liên hệ trao đổi trực tiếp hoặc đề xuất điều chuyển Giảng viên Cố vấn bằng cách nào?',
            answer: 'Sinh viên có thể xem địa chỉ email và đơn vị công tác của Giảng viên Cố vấn trong hồ sơ dự án để chủ động đặt lịch làm việc trực tiếp hoặc trực tuyến. Trường hợp có lý do khách quan không thể tiếp tục phối hợp (như trùng lịch công tác dài ngày hoặc chuyển hướng lĩnh vực đề tài), Trưởng nhóm gửi kiến nghị về Ban Tổ chức để được hỗ trợ điều chuyển phù hợp.',
          },
        ],
      },
      {
        id: 'vong-thi-tieu-chi-cham-diem',
        category: 'Vòng thi & Đánh giá kết quả',
        items: [
          {
            id: 'vt-1',
            question: 'Cuộc thi Khởi nghiệp Sinh viên CTUT gồm những vòng thi nào?',
            answer: 'Cuộc thi được tổ chức theo 03 vòng chính thức:\n- Vòng Sơ loại (Bài viết): Đánh giá ý tưởng, tính khả thi, mô hình kinh doanh và hồ sơ thuyết minh dự án.\n- Vòng Bán kết (Poster): Các dự án vượt qua sơ loại thiết kế Poster chuyên môn để Hội đồng đánh giá khả năng truyền đạt trực quan và giá trị giải pháp.\n- Vòng Chung kết (Thuyết trình & Phản biện): Các đội xuất sắc nhất thuyết trình trực tiếp và trả lời câu hỏi phản biện trước Hội đồng Giám khảo để xếp hạng trao giải.',
          },
          {
            id: 'vt-2',
            question: 'Điểm dự án được tính theo thang điểm và bộ tiêu chí đánh giá nào?',
            answer: 'Toàn bộ các vòng thi sử dụng thang điểm 100 căn cứ theo các mẫu phiếu đánh giá chính thức của Trường. Sinh viên có thể tra cứu chi tiết trọng số từng tiêu chí tại trang công khai "Tiêu chí đánh giá" trên thanh điều hướng. Điểm chính thức của vòng thi là điểm trung bình cộng từ các Giám khảo được phân công chấm độc lập.',
          },
          {
            id: 'vt-3',
            question: 'Sinh viên xem điểm chi tiết và nhận xét của Ban Giám khảo ở đâu?',
            answer: 'Sau khi Ban Giám khảo hoàn tất chấm điểm và Ban Tổ chức phê duyệt công bố kết quả vòng thi, hệ thống sẽ gửi thông báo chính thức. Sinh viên đăng nhập vào "Khu vực Sinh viên" → mở "Dự án của tôi" → chọn mục "Kết quả & Đánh giá" để xem tổng điểm, điểm trung bình từng nhóm tiêu chí và nội dung góp ý từ Hội đồng.',
          },
        ],
      },
      {
        id: 'binh-chon-phuc-khao-lien-he',
        category: 'Bình chọn cộng đồng, Phúc khảo & Liên hệ',
        items: [
          {
            id: 'bc-1',
            question: 'Hướng dẫn tham gia Bình chọn cộng đồng trực tuyến trên cổng SESS?',
            answer: 'Bước 1: Chọn mục "Bình chọn" trên thanh menu chính và mở đợt bình chọn đang ở trạng thái "Đang mở".\nBước 2: Xem thông tin tóm tắt của các dự án tham gia tranh giải.\nBước 3: Đăng nhập tài khoản cá nhân, chọn dự án yêu thích và bấm nút "Bình chọn".\nLưu ý: Mỗi tài khoản chỉ được thực hiện 01 lượt bình chọn hợp lệ trong mỗi đợt; hệ thống ghi nhận minh bạch và tự động cập nhật bảng xếp hạng công khai.',
          },
          {
            id: 'bc-2',
            question: 'Nếu có thắc mắc về kết quả điểm số, nhóm gửi đơn phúc khảo bằng cách nào và trong thời hạn bao lâu?',
            answer: 'Trong vòng 48 giờ kể từ thời điểm Ban Tổ chức công bố điểm vòng thi, Trưởng nhóm vào trang "Chi tiết dự án" → chọn mục "Gửi yêu cầu phúc khảo", ghi rõ vòng thi, nội dung tiêu chí cần xem xét lại cùng căn cứ minh chứng cụ thể rồi bấm xác nhận gửi. Hội đồng chuyên môn sẽ rà soát lại phiếu chấm và phản hồi kết quả chính thức ngay trên hệ thống.',
          },
          {
            id: 'bc-3',
            question: 'Khi cần hỗ trợ khẩn cấp về kỹ thuật hoặc thủ tục cuộc thi thì liên hệ qua kênh nào?',
            answer: 'Bạn có thể gửi yêu cầu trực tiếp tại trang "Liên hệ" trên cổng SESS-CTUT, gửi thư điện tử đến địa chỉ sess@ctuet.edu.vn, hoặc liên hệ trực tiếp Ban Tổ chức cuộc thi tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (256 Nguyễn Văn Cừ, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ) trong giờ hành chính từ Thứ Hai đến Thứ Sáu để được hướng dẫn kịp thời.',
          },
        ],
      },
    ],
  },

  criteria_notes: {
    title: 'Tiêu chí đánh giá cuộc thi',
    subtitle: 'Khung chấm điểm chuẩn của Cuộc thi Khởi nghiệp Sinh viên CTUT: bảng tiêu chí, trọng số phần trăm và công thức tính điểm tổng kết — công khai và áp dụng đồng nhất trước khi mở đăng ký.',
    sections: {
      formulaTitle: 'Công thức tính điểm tổng kết',
      formulaText: 'Điểm tổng = Σ (Điểm tiêu chí × Trọng số / 100)\n\nTrong đó: trọng số quy đổi từ phần trăm sang hệ số (ví dụ 25% = 0,25), điểm từng tiêu chí chấm trên thang 0–10 theo rubric. Tổng điểm tối đa là 100 điểm. Các chỉ số dưới 0 hoặc trên 10 sẽ được làm tròn về ranh giới thang điểm trước khi quy đổi.',
      noteTitle: 'Nguyên tắc chấm điểm độc lập & công khai',
      notes: [
        'Chấm độc lập: Mỗi Giám khảo chấm điểm trên cơ sở hồ sơ nộp của mình, không trao đổi điểm với Giám khảo khác trước khi công bố kết quả.',
        'Kiểm soát chênh lệch điểm: Nếu chênh lệch điểm giữa các Giám khảo đối cùng một mục vượt ngưỡng cho phép, Ban Tổ Chức điều phối chấm lại mục đó hoặc triển khai phúc khảo theo quy định thể lệ.',
        'Minh bạch: Trọng số và thang điểm được công khai trước khi cuộc thi mở đăng ký; công thức tính áp dụng đồng nhất cho mọi dự án.',
      ],
    },
  },

  contact_info: {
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

  footer: {
    title: 'Footer SESS CTUT',
    subtitle: 'Chân trang Cổng thông tin SESS',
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
      copyright: '© 2026 Trường Đại học Kỹ thuật - Công nghệ Cần Thơ. Bản quyền thuộc về SESS-CTUT.',
    },
  },
};

function deepMerge(target, source) {
  if (Array.isArray(target) || Array.isArray(source)) {
    return Array.isArray(source) ? [...source] : target;
  }
  if (target && source && typeof target === 'object' && typeof source === 'object') {
    const out = { ...target };
    Object.keys(source).forEach((k) => {
      out[k] = deepMerge(target[k], source[k]);
    });
    return out;
  }
  return source === undefined ? target : source;
}

function normalizeContent(key, dbContent) {
  const fallback = FALLBACK_SITE_CONTENT[key] || {};
  if (!dbContent) return fallback;
  const merged = deepMerge(fallback.sections || {}, dbContent.sections);
  return {
    ...fallback,
    ...dbContent,
    sections: merged,
    updatedAt: dbContent.updatedAt || null,
  };
}

const CACHE_TTL_MS = 0;
const cache = new Map();

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(key, data) {
  cache.set(key, { data, ts: Date.now() });
}

export function useSiteContent(key) {
  const data = ref(getCached(key) || normalizeContent(key, null));
  const loading = ref(false);
  const error = ref(null);

  const load = async (force = false) => {
    if (!force) {
      const cached = getCached(key);
      if (cached) {
        data.value = cached;
        return cached;
      }
    }
    loading.value = true;
    error.value = null;
    try {
      const res = await siteContentService.getOne(key);
      const dbContent = res?.data || res;
      const normalized = normalizeContent(key, dbContent);
      setCache(key, normalized);
      data.value = normalized;
      return normalized;
    } catch (e) {
      const msg = e.message || 'Không tải được nội dung.';
      console.error(`[useSiteContent] GET /public/site-content/${key} thất bại:`, e);
      error.value = msg;
      data.value = normalizeContent(key, null);
      return data.value;
    } finally {
      loading.value = false;
    }
  };

  load();

  return { data: readonly(data), loading: readonly(loading), error: readonly(error), load };
}

export { FALLBACK_SITE_CONTENT };

export function invalidateSiteContent(key) {
  if (key) cache.delete(key);
  else cache.clear();
}

export function peekSiteContent(key) {
  return getCached(key) || normalizeContent(key, null);
}

export default useSiteContent;