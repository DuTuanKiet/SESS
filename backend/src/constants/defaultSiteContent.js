const DEFAULT_SITE_CONTENT = {
  rules: {
    key: 'rules',
    title: 'Thể lệ cuộc thi Khởi nghiệp Sinh viên',
    subtitle: 'Quy trình và quy định tham gia cuộc thi, triển khai trên Hệ thống Hỗ trợ Sinh viên Khởi nghiệp (SESS) của Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT).',
    sections: [
      {
        id: 'd1',
        code: 'ARTICLE_1',
        title: 'Đối tượng và điều kiện tham gia',
        summary: 'Đối tượng tham dự và các điều kiện bắt buộc.',
        items: [
          'Sinh viên đang học tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT), mọi khoa, ngành và trình độ.',
          'Tham gia dạng cá nhân hoặc thành nhóm theo quy định tại Điều 2 của Thể lệ này.',
          'Mỗi sinh viên chỉ được đăng ký một dự án trong một kỳ thi.',
          'Dự án phải là ý tưởng mới, chưa từng được giải thưởng tại cuộc thi tương tự của CTUT.',
        ],
      },
      {
        id: 'd2',
        code: 'ARTICLE_2',
        title: 'Quy định thành lập nhóm và Cố vấn',
        summary: 'Quy định về quy mô nhóm và yêu cầu Cố vấn.',
        items: [
          'Mỗi nhóm gồm từ 2 đến 5 thành viên, có xác định 1 Trưởng nhóm làm người đại diện.',
          'Mỗi nhóm bắt buộc có ít nhất 1 Cố vấn là giảng viên hoặc nhân viên CTUT hướng dẫn toàn quá trình dự thi.',
          'Đăng ký nhóm và gửi yêu cầu có Cố vấn được thực hiện trực tiếp trên SESS.',
          'Thay đổi thành viên hoặc Cố vấn trong quá trình thi phải được Ban Tổ Chức phê duyệt trước khi thực hiện.',
        ],
      },
      {
        id: 'd3',
        code: 'ARTICLE_3',
        title: 'Tiến trình các vòng thi',
        summary: 'Các vòng thi và quy trình chuyển tiếp.',
        items: [
          '<strong>Đăng ký:</strong> nộp ý tưởng/hồ sơ dự án qua SESS trong thời gian đăng ký được công bố.',
          '<strong>Sơ khảo:</strong> Ban Tổ Chức lọc hồ sơ và công bố danh sách dự án được nhận tư vấn.',
          '<strong>Hoàn thiện / Hướng dẫn:</strong> nhóm hoàn thiện dự án dưới sự hướng dẫn của Cố vấn, nộp hồ sơ chung kết qua SESS.',
          '<strong>Chung kết & Bình chọn:</strong> thuyết trực tiếp trước Ban Giám Khảo và bình chọn công chúng trên nền tảng.',
        ],
        note: 'Lịch trình cụ thể của từng vòng được công bố trên trang Cuộc thi trước ngày mở đăng ký.',
      },
      {
        id: 'd4',
        code: 'ARTICLE_4',
        title: 'Hồ sơ và minh chứng dự thi',
        summary: 'Yêu cầu hồ sơ, định dạng và hạn nộp.',
        items: [
          'Tất cả hồ sơ, bài nộp và minh chứng (file PDF, ảnh, video, liên kết demo) phải được tải lên SESS trước hạn nộp của từng vòng.',
          'Hồ sơ thiếu, sai định dạng hoặc nộp chậm hạn có thể bị loại khỏi vòng đánh giá tiếp theo.',
          'Tác giả cam đoan ý tưởng không vi phạm bản quyền, bản quyền độc quyền hoặc bản quyền liên quan của bên thứ ba.',
        ],
      },
      {
        id: 'd5',
        code: 'ARTICLE_5',
        title: 'Bản quyền ý tưởng và liêm chính học thuật',
        summary: 'Quyền sở hữu trí tuệ và quy định liêm chính.',
        items: [
          'Sở hữu trí tuệ của dự án vẫn thuộc về nhóm tác giả.',
          'Ban Tổ Chức được quyền công bố, trưng bày và sử dụng nội dung dự án trong phạm vi phi lợi nhuận để phổ biến cuộc thi.',
          'Các hành vi sao chép, làm giả nghiên cứu sẽ được xử lý theo quy định kỷ luật và liêm chính học thuật hiện hành của Nhà trường.',
        ],
      },
      {
        id: 'd6',
        code: 'ARTICLE_6',
        title: 'Chấm điểm, công bố kết quả và phúc khảo',
        summary: 'Cơ chế chấm điểm, công bố và phúc khảo.',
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
      intro: 'SESS được triển khai tại CTUT nhằm số hóa toàn bộ quy trình quản lý cuộc thi khởi nghiệp sinh viên, thay thế hồ sơ giấy và bảng tính rời rạc bằng một luồng làm việc duy nhất, tập trung dữ liệu trên nền tảng của nhà trường.',
      mission: 'Luồng làm việc trên SESS: đăng ký dự án → phân công cố vấn → theo dõi mốc tiến độ → chấm điểm theo rubric công khai → bình chọn cộng đồng → công bố kết quả. Mọi dữ liệu được lưu trữ trung tâm, truy vết được và phục vụ báo cáo chính thức của nhà trường.',
      vision: 'Trở thành nền tảng chuẩn quốc gia cho quản lý cuộc thi khởi nghiệp sinh viên, đảm bảo tính minh bạch, công bằng và hiệu quả.',
      values: [
        { title: 'Minh bạch', description: 'Tiêu chí đánh giá công khai trước khi mở đăng ký, áp dụng đồng nhất cho mọi dự án.' },
        { title: 'Công bằng', description: 'Quy trình chấm điểm, phối nghĩa và phúc khảo được quy định rõ trong Thể lệ cuộc thi.' },
        { title: 'Trách nhiệm', description: 'Kết quả và nhận xét của Ban Giám Khảo được lưu trữ, truy vết và công báo theo quy định nhà trường.' },
        { title: 'Hiệu quả', description: 'Dữ liệu cuộc thi tập trung trên SESS, phục vụ báo cáo chính thức và cải tiến liên tục — không có hồ sơ giấy rời rạc.' },
      ],
      roles: [
        { role: 'student', title: 'Sinh viên & Nhóm dự án', description: 'Đăng ký đề tài, nộp hồ sơ các vòng, theo dõi lịch chấm, nhận phản hồi cố vấn và kết quả đánh giá trên SESS.' },
        { role: 'mentor', title: 'Ban Cố vấn chuyên môn', description: 'Giảng viên và chuyên gia hướng dẫn nhóm phát triển ý tưởng, theo dõi các mốc tiến độ, rà soát minh chứng và góp ý hoàn thiện hồ sơ dự thi.' },
        { role: 'judge', title: 'Hội đồng Ban Giám khảo', description: 'Chuyên gia trong và ngoài trường nhận phân công, chấm theo rubric công khai, đưa ra nhận xét chuyên sâu, công bằng.' },
        { role: 'admin', title: 'Ban Tổ chức & Nhà trường', description: 'Xây dựng lịch trình, cấu hình thể lệ, duyệt hồ sơ, công bố kết quả, xuất báo cáo thống kê cho cấp quản lý CTUT.' },
      ],
      goalsTitle: 'Mục tiêu & Cam kết minh bạch',
      goalsDesc: 'Cam kết của CTUT đối với mọi nhóm dự án tham gia cuộc thi.',
      commitments: [
        'Tiêu chí đánh giá công khai trước khi mở đăng ký, áp dụng đồng nhất cho mọi dự án.',
        'Quy trình chấm điểm, phối nghĩa và phúc khảo được quy định rõ trong Thể lệ cuộc thi.',
        'Kết quả và nhận xét của Ban Giám Khảo được lưu trữ, truy vết và công báo theo quy định nhà trường.',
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
        id: 'tai-khoan-dang-nhap',
        category: 'Tài khoản & Đăng nhập',
        items: [
          {
            id: 'tk-1',
            question: 'Cách cấp tài khoản sinh viên CTUT và đăng nhập Google @student.ctuet.edu.vn?',
            answer: 'Sinh viên CTUT sử dụng tài khoản Google Workspace do nhà trường cấp (@student.ctuet.edu.vn) để đăng nhập SESS. Không cần đăng ký riêng — chỉ cần chọn "Đăng nhập bằng Google" và chọn tài khoản sinh viên. Nếu tài khoản chưa được kích hoạt, liên hệ Trung tâm Tin học hoặc Ban Tổ chức SESS qua trang Liên hệ để được hỗ trợ.'
          },
          {
            id: 'tk-2',
            question: 'Quên mật khẩu hoặc tài khoản chưa kích hoạt thì xử lý thế nào?',
            answer: 'Mật khẩu tài khoản @student.ctuet.edu.vn do Trung tâm Tin học CTUT quản lý. Sinh viên quên mật khẩu phải vào cổng thông tin sinh viên hoặc liên hệ Trung tâm Tin học để đặt lại. SESS không lưu trữ và không thể reset mật khẩu Google Workspace. Tài khoản chưa kích hoạt: sinh viên đến trực tiếp Trung tâm Tin học (phòng 101, nhà A) hoặc gửi email hỗ trợ qua trang Liên hệ.'
          },
          {
            id: 'tk-3',
            question: 'Một sinh viên được tham gia bao nhiêu dự án trong một mùa giải?',
            answer: 'Mỗi sinh viên chỉ được đăng ký một dự án chính trong một kỳ thi theo Thể lệ. Trường hợp đặc biệt cần điều chỉnh, phải xin ý kiến Giảng viên cố vấn và báo Ban Tổ chức qua trang Liên hệ trước khi thay đổi.'
          }
        ]
      },
      {
        id: 'dang-ky-nop-ho-so',
        category: 'Đăng ký & Nộp hồ sơ dự án',
        items: [
          {
            id: 'dk-1',
            question: 'Điều kiện thành lập nhóm dự thi và quy mô nhóm?',
            answer: 'Mỗi nhóm từ 2 đến 5 thành viên, có 1 Trưởng nhóm làm người đại diện. Tất cả thành viên phải là sinh viên CTUT. Danh sách thành viên chốt trước hạn nộp hồ sơ sơ khảo trên SESS. Thay đổi thành viên sau khi chốt cần duyệt của Ban Tổ chức (xem câu hỏi thay đổi thành viên).'
          },
          {
            id: 'dk-2',
            question: 'Cách nộp Bài viết & Poster đúng quy cách CTUT?',
            answer: 'Bài viết: file PDF, tối đa 10 trang A4, font Times New Roman 13, khoảng cách 1.5 dòng. Poster: kích thước A0 (841x1189mm) hoặc A1 (594x841mm), định dạng PDF/PNG, dung lượng ≤ 20MB. Cả hai nộp trong mục "Dự án của tôi" → chọn vòng thi → tải lên trước hạn chót. Mẫu biểu mẫu tại trang Tài nguyên & Biểu mẫu.'
          },
          {
            id: 'dk-3',
            question: 'Quy trình gửi yêu cầu thay đổi thành viên nhóm?',
            answer: 'Trưởng nhóm vào SESS → "Dự án của tôi" → chọn dự án → "Yêu cầu thay đổi thành viên" → điền lý do, thành viên cũ/mới, xác nhận của Cố vấn → gửi duyệt. Ban Tổ chức xem xét trong 2 ngày làm việc. Thay đổi chỉ được phép trước vòng Chung kết. Không tự ý thêm/xóa thành viên trên hệ thống khi chưa có duyệt.'
          }
        ]
      },
      {
        id: 'co-van-cham-diem',
        category: 'Cố vấn chuyên môn & Chấm điểm',
        items: [
          {
            id: 'cv-1',
            question: 'Cách làm việc và cập nhật mốc tiến độ với Giảng viên cố vấn?',
            answer: 'Cố vấn được phân công bởi Ban Tổ chức, hiển thị trong "Khu vực Cố vấn" của dự án. Sinh viên chủ động liên hệ, đặt lịch họp và cập nhật tiến độ theo các mốc: (1) Khởi động ý tưởng, (2) Hoàn thiện hồ sơ sơ khảo, (3) Triển khai mẫu thử/nghiên cứu, (4) Hoàn thiện Bài viết & Poster chung kết. Mỗi mốc: cập nhật mô tả, tải minh chứng (PDF/ảnh/video), Cố vấn ghi nhận nhận xét trên SESS.'
          },
          {
            id: 'cv-2',
            question: 'Cấu trúc 3 mẫu phiếu đánh giá thang 100 điểm của CTUT?',
            answer: 'CTUT áp dụng 3 phiếu chấm chính thức tổng 100 điểm mỗi mẫu: (1) Phiếu đánh giá Bài viết — 5 tiêu chí (Tính mới, Khả thi, Hiệu quả, Tính xã hội, Trình bày). (2) Phiếu đánh giá Poster — 4 tiêu chí (Nội dung, Thiết kế, Súc tích, Tác động). (3) Phiếu đánh giá Thuyết trình & Phản biện — 5 tiêu chí (Nội dung trình bày, Kỹ năng truyền đạt, Xử lý câu hỏi, Minh chứng demo, Tác động). Trọng số từng tiêu chí công khai tại trang Tiêu chí đánh giá.'
          },
          {
            id: 'cv-3',
            question: 'Cách xem điểm và nhận xét của Hội đồng chấm?',
            answer: 'Sau khi Ban Tổ chức công bố kết quả vòng thi, sinh viên vào "Dự án của tôi" → chọn dự án → tab "Kết quả chấm". Hiển thị: điểm từng giám khảo, điểm trung bình, nhận xét viết của từng người, và điểm tổng kết theo công thức. Không công bố tên giám khảo riêng lẻ. Có khiếu nại trong 3 ngày theo quy định Phúc khảo.'
          }
        ]
      },
      {
        id: 'binh-chon-phuc-khao',
        category: 'Bình chọn cộng đồng & Phúc khảo',
        items: [
          {
            id: 'bc-1',
            question: 'Quy định bình chọn công khai (mỗi tài khoản 1 lượt/đợt)?',
            answer: 'Bình chọn mở theo đợt do Ban Tổ chức công bố. Mỗi tài khoản @student.ctuet.edu.vn chỉ được bình chọn 1 lần cho 1 dự án trong 1 đợt. Hệ thống tự khóa trùng lặp theo email. Kết quả bình chọn cộng đồng chiếm tỷ trọng % theo Thể lệ (xem trang Thể lệ). Không dùng tài khoản giả, bot — vi phạm sẽ bị hủy lượt chọn và xử lý kỷ luật.'
          },
          {
            id: 'bc-2',
            question: 'Thời hạn và cách gửi đơn phúc khảo kết quả?',
            answer: 'Đơn phúc khảo nộp trong vòng 3 ngày làm việc sau khi công bố kết quả vòng liên quan. Trưởng nhóm vào SESS → "Dự án của tôi" → "Phúc khảo" → điền lý do cụ thể, điểm mong muốn, đính kèm minh chứng (nếu có) → gửi. Ban Tổ chức xử lý và phản hồi bằng văn bản trong 7 ngày làm việc. Quyết định phúc khảo là cuối cùng cho vòng đó.'
          },
          {
            id: 'bc-3',
            question: 'Kênh liên hệ Ban Tổ chức khi cần hỗ trợ gấp?',
            answer: 'Ưu tiên: trang Liên hệ trên SESS (điền chủ đề "Hỗ trợ gấp" → phản hồi trong 4h làm việc). Email trực tiếp: sess@ctuet.edu.vn. Điện thoại văn phòng: (0292) 3890 598 (Thứ 2–6, 07:30–11:30 | 13:30–17:00). Địa chỉ: Trung tâm Hỗ trợ Sinh viên & Khởi nghiệp, 256 Nguyễn Văn Cừ, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ.'
          }
        ]
      }
    ]
  },

  criteria_notes: {
    key: 'criteria_notes',
    title: 'Tiêu chí đánh giá cuộc thi',
    subtitle: 'Khung chấm điểm chuẩn của Cuộc thi Khởi nghiệp Sinh viên CTUT: bảng tiêu chí, trọng số phần trăm, công thức tính điểm tổng kết và 3 mẫu phiếu đánh giá chính thức (Bài viết, Poster, Thuyết trình & Phản biện), mỗi mẫu tổng 100 điểm.',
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
  home: {
    key: 'home',
    title: 'Hệ thống Hỗ trợ Sinh viên Khởi nghiệp',
    subtitle: 'Nền tảng số CTUT đồng hành từ ý tưởng đến dự án thực tế',
    sections: {
      hero: {
        line1: 'Hệ thống Hỗ trợ Sinh viên Khởi nghiệp',
        line2: 'SESS - Trường Đại học Kỹ thuật - Công nghệ Cần Thơ',
      },
      description: 'Nền tảng số hỗ trợ sinh viên CTUT đăng ký dự án, kết nối cố vấn và thi đấu Cuộc thi Khởi nghiệp Sinh viên theo quy trình minh bạch, công bằng.',
      ctaPrimary: { label: 'Đăng ký dự án', to: '/student/projects' },
      ctaSecondary: { label: 'Xem thể lệ', to: '/rules' },
      pillars: [
        { num: '01', title: 'Đăng ký dự án', desc: 'Nộp ý tưởng, hồ sơ và minh chứng trực tuyến trên một luồng duy nhất.' },
        { num: '02', title: 'Kết nối Cố vấn', desc: 'Hệ thống phân công giảng viên, chuyên gia hướng dẫn từng nhóm dự án.' },
        { num: '03', title: 'Đánh giá minh bạch', desc: 'Chấm theo rubric công khai, nhiều giám khảo, có phúc khảo và công bố kết quả.' },
        { num: '04', title: 'Dữ liệu trung tâm', desc: 'Toàn bộ hồ sơ, điểm số, lịch trình tập trung – báo cáo chính xác, không giấy tờ rời rạc.' },
      ],
      about: {
        label: '— VỀ SESS',
        title: 'Nền tảng kết nối',
        highlight: 'và thúc đẩy khởi nghiệp sinh viên',
        desc: 'SESS-CTUT là hệ thống hỗ trợ sinh viên trong quá trình khởi nghiệp, từ việc phát triển ý tưởng, xây dựng dự án đến kết nối cố vấn, đánh giá và tham gia các cuộc thi.',
        btnLabel: 'Tìm hiểu thêm',
        btnTo: '/about',
      },
    },
  },
  footer: {
    key: 'footer',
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

module.exports = { DEFAULT_SITE_CONTENT };