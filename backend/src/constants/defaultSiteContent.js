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
    "key": "support",
    "title": "Trung tâm hỗ trợ SESS",
    "subtitle": "Tra cứu nhanh câu hỏi thường gặp và quy trình tham gia cuộc thi khởi nghiệp sinh viên CTUT.",
    "sections": [
      {
        "id": "tai-khoan-dang-nhap",
        "category": "Tài khoản & Đăng nhập hệ thống",
        "items": [
          {
            "id": "tk-1",
            "question": "Sinh viên CTUT kích hoạt và đăng nhập vào hệ thống SESS bằng cách nào?",
            "answer": "Sinh viên có thể đăng nhập theo 02 cách:\nBước 1: Truy cập cổng SESS-CTUT và chọn nút \"Đăng nhập\" ở góc trên bên phải.\nBước 2: Chọn \"Đăng nhập bằng Google\" sử dụng tài khoản email sinh viên của Trường (@student.ctuet.edu.vn), hoặc nhập trực tiếp email cùng mật khẩu đã được Ban Tổ chức cấp.\nLưu ý: Tài khoản sinh viên cần có tên trong Danh sách sinh viên đủ điều kiện do Trường xác thực để truy cập đầy đủ chức năng nộp dự án."
          },
          {
            "id": "tk-2",
            "question": "Quên mật khẩu hoặc đăng nhập báo tài khoản chưa kích hoạt phải xử lý thế nào?",
            "answer": "Trường hợp quên mật khẩu, bạn chọn liên kết \"Quên mật khẩu\" tại màn hình đăng nhập, nhập email sinh viên CTUT và làm theo hướng dẫn khôi phục qua hộp thư. Nếu hệ thống thông báo tài khoản chưa kích hoạt hoặc chưa có trong danh sách, vui lòng gửi thông tin gồm Họ tên, Mã số sinh viên, Lớp và Email CTUT qua trang \"Liên hệ\" để Quản trị viên xác thực trong vòng 24 giờ làm việc."
          },
          {
            "id": "tk-3",
            "question": "Giảng viên cố vấn và Ban Giám khảo được cấp tài khoản như thế nào?",
            "answer": "Ban Tổ chức tạo và cấp tài khoản trực tiếp cho Giảng viên cố vấn và thành viên Ban Giám khảo theo danh sách quyết định phân công, sau đó gửi thông tin đăng nhập về địa chỉ email đăng ký. Ở lần truy cập đầu tiên, Thầy/Cô nên đổi mật khẩu cá nhân để đảm bảo an toàn thông tin; riêng Ban Giám khảo cần thực hiện xác nhận \"Cam kết bảo mật thông tin chấm thi\" trực tuyến trước khi mở phiếu chấm."
          },
          {
            "id": "tk-4",
            "question": "Làm thế nào để cập nhật số điện thoại, thông tin lớp hoặc đổi mật khẩu tài khoản?",
            "answer": "Bước 1: Đăng nhập vào hệ thống và bấm vào tên tài khoản ở góc trên bên phải màn hình.\nBước 2: Chọn mục \"Hồ sơ cá nhân\" (hoặc \"Thiết lập tài khoản\").\nBước 3: Chỉnh sửa các thông tin được phép cập nhật hoặc chuyển sang mục \"Đổi mật khẩu\", nhập mật khẩu hiện tại và mật khẩu mới rồi bấm \"Lưu thay đổi\"."
          }
        ]
      },
      {
        "id": "dang-ky-du-an-nhom-thi",
        "category": "Đăng ký dự án & Quản lý nhóm thi",
        "items": [
          {
            "id": "dk-1",
            "question": "Quy định về đối tượng tham gia và số lượng thành viên mỗi nhóm dự thi là gì?",
            "answer": "Tất cả sinh viên chính quy đang học tập tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ đều đủ điều kiện tham gia. Mỗi dự án có thể đăng ký theo cá nhân hoặc theo nhóm tối đa 05 thành viên (khuyến khích phối hợp liên khoa để bổ trợ kiến thức kỹ thuật và kinh doanh). Mỗi nhóm cử 01 Trưởng nhóm chịu trách nhiệm nộp hồ sơ và làm việc chính với Ban Tổ chức."
          },
          {
            "id": "dk-2",
            "question": "Hướng dẫn các bước tạo mới và nộp hồ sơ dự án trên hệ thống SESS?",
            "answer": "Trưởng nhóm thực hiện theo 05 bước sau:\nBước 1: Đăng nhập tài khoản Sinh viên và vào mục \"Khu vực Sinh viên\" -> \"Dự án của tôi\".\nBước 2: Bấm nút \"Tạo dự án mới\", chọn đúng Mùa giải/Cuộc thi đang mở và Lĩnh vực dự thi phù hợp.\nBước 3: Điền đầy đủ tên dự án, tóm tắt ý tưởng, mục tiêu, tính mới và giá trị ứng dụng.\nBước 4: Thêm thành viên nhóm bằng email sinh viên CTUT và tải lên các tài liệu hồ sơ theo yêu cầu.\nBước 5: Chọn \"Lưu nháp\" nếu cần tiếp tục hoàn thiện, hoặc bấm \"Gửi duyệt hồ sơ\" trước thời hạn đóng cổng của cuộc thi."
          },
          {
            "id": "dk-3",
            "question": "Sau khi đã nộp hồ sơ, nhóm muốn chỉnh sửa nội dung hoặc thay đổi thành viên thì làm sao?",
            "answer": "Nếu hồ sơ đang ở trạng thái \"Nháp\" hoặc \"Yêu cầu bổ sung\", Trưởng nhóm có thể trực tiếp cập nhật nội dung, thay tệp đính kèm và bấm nộp lại. Trường hợp hồ sơ đã được phê duyệt vào vòng thi, để thay đổi nhân sự nhóm, Trưởng nhóm vào trang Chi tiết dự án -> chọn mục \"Yêu cầu đổi thành viên\", nêu rõ lý do và thông tin thành viên thay thế để Ban Tổ chức xem xét phê duyệt."
          },
          {
            "id": "dk-4",
            "question": "Hồ sơ dự án cần chuẩn bị những tệp tài liệu nào và đúng định dạng ra sao?",
            "answer": "Tùy theo từng vòng thi, nhóm cần chuẩn bị đầy đủ: (1) Bài viết thuyết minh dự án (định dạng PDF hoặc DOCX, trình bày theo đúng bố cục mẫu của Ban Tổ chức); (2) Poster giới thiệu dự án ở vòng Bán kết (định dạng PDF/PNG độ phân giải cao, rõ nét khi in khổ chuẩn); (3) Slide trình chiếu và tài liệu minh chứng sản phẩm mẫu (nếu có) cho vòng Chung kết. Dung lượng mỗi tệp nên dưới 10MB để đảm bảo tải lên ổn định."
          }
        ]
      },
      {
        "id": "co-van-tien-do",
        "category": "Cố vấn chuyên môn & Tiến độ thực hiện",
        "items": [
          {
            "id": "cv-1",
            "question": "Làm thế nào để dự án được phân công Giảng viên cố vấn hướng dẫn?",
            "answer": "Sau khi hồ sơ dự án được Ban Tổ chức xét duyệt đạt yêu cầu Vòng Sơ loại, Ban Tổ chức sẽ căn cứ vào lĩnh vực chuyên môn của đề tài để phân công Giảng viên cố vấn phù hợp (hoặc duyệt theo đề xuất cố vấn của nhóm nếu có). Khi phân công hoàn tất, hệ thống tự động gửi thông báo và hiển thị thông tin Giảng viên cố vấn ngay trong trang Chi tiết dự án."
          },
          {
            "id": "cv-2",
            "question": "Quy trình báo cáo mốc tiến độ với Giảng viên cố vấn thực hiện như thế nào?",
            "answer": "Nhóm dự thi phối hợp cùng Giảng viên cố vấn theo 04 bước:\nBước 1: Mở trang Chi tiết dự án -> chọn mục \"Tiến độ & Cố vấn\" để xem danh sách các mốc công việc và thời hạn hoàn thành.\nBước 2: Tải lên bản dự thảo bài viết, poster hoặc minh chứng thực hiện trước thời hạn từng mốc.\nBước 3: Theo dõi nhận xét, góp ý chuyên môn từ Giảng viên cố vấn ngay dưới từng mốc tiến độ.\nBước 4: Chỉnh sửa hoàn thiện theo góp ý để Giảng viên xác nhận hoàn thành mốc tiến độ."
          },
          {
            "id": "cv-3",
            "question": "Nhóm liên hệ trao đổi trực tiếp hoặc đề xuất điều chuyển Giảng viên cố vấn bằng cách nào?",
            "answer": "Sinh viên có thể xem địa chỉ email và đơn vị công tác của Giảng viên cố vấn trong hồ sơ dự án để chủ động đặt lịch làm việc trực tiếp hoặc trực tuyến. Trường hợp có lý do khách quan không thể tiếp tục phối hợp (như trùng lịch công tác dài ngày hoặc chuyển hướng lĩnh vực đề tài), Trưởng nhóm gửi kiến nghị về Ban Tổ chức để được hỗ trợ điều chuyển phù hợp."
          }
        ]
      },
      {
        "id": "vong-thi-tieu-chi-cham-diem",
        "category": "Vòng thi & Tiêu chí chấm điểm CTUT",
        "items": [
          {
            "id": "vt-1",
            "question": "Cuộc thi Khởi nghiệp Đổi mới Sáng tạo Sinh viên CTUT gồm những vòng thi nào?",
            "answer": "Cuộc thi được tổ chức theo 03 vòng chính thức:\n- Vòng Sơ loại (Bài viết): Đánh giá ý tưởng, tính khả thi, mô hình kinh doanh và hồ sơ thuyết minh dự án.\n- Vòng Bán kết (Poster): Các dự án vượt qua sơ loại thiết kế Poster chuyên môn để Hội đồng đánh giá khả năng truyền đạt trực quan và giá trị giải pháp.\n- Vòng Chung kết (Thuyết trình & Phản biện): Các đội xuất sắc nhất thuyết trình trực tiếp và trả lời câu hỏi phản biện trước Hội đồng Giám khảo để xếp hạng trao giải."
          },
          {
            "id": "vt-2",
            "question": "Điểm dự án được tính theo thang điểm và bộ tiêu chí đánh giá nào?",
            "answer": "Toàn bộ các vòng thi sử dụng thang điểm 100 căn cứ theo 03 mẫu phiếu đánh giá chính thức của Trường: Mẫu 01 (Phiếu đánh giá Bài viết – 100 điểm), Mẫu 02 (Phiếu đánh giá Poster – 100 điểm) và Mẫu 03 (Phiếu đánh giá Phần thi Thuyết trình và Phản biện – 100 điểm). Sinh viên có thể tra cứu chi tiết trọng số từng tiêu chí tại trang công khai \"Tiêu chí\" trên thanh điều hướng. Điểm chính thức của vòng thi là điểm trung bình cộng từ các Giám khảo được phân công chấm độc lập."
          },
          {
            "id": "vt-3",
            "question": "Sinh viên xem điểm chi tiết và nhận xét của Ban Giám khảo ở đâu?",
            "answer": "Sau khi Ban Giám khảo hoàn tất chấm điểm và Ban Tổ chức phê duyệt công bố kết quả vòng thi, hệ thống sẽ gửi thông báo chính thức. Sinh viên đăng nhập vào \"Khu vực Sinh viên\" -> mở \"Dự án của tôi\" -> chọn mục \"Kết quả & Đánh giá\" để xem tổng điểm, điểm trung bình từng nhóm tiêu chí và nội dung góp ý từ Hội đồng."
          },
          {
            "id": "vt-4",
            "question": "Những trường hợp nào dự án bị trừ điểm hoặc hủy tư cách tham dự cuộc thi?",
            "answer": "Dự án sẽ bị xem xét trừ điểm hoặc hủy tư cách dự thi nếu vi phạm một trong các quy định sau: sao chép ý tưởng, vi phạm quyền sở hữu trí tuệ hoặc đạo văn tài liệu; nộp bài viết/poster quá hạn quy định mà không có chấp thuận gia hạn; sử dụng công cụ tự động gây gian lận trong đợt bình chọn cộng đồng; hoặc thành viên vi phạm nghiêm trọng quy chế học vụ của Nhà trường."
          }
        ]
      },
      {
        "id": "binh-chon-phuc-khao-lien-he",
        "category": "Bình chọn cộng đồng, Phúc khảo & Liên hệ",
        "items": [
          {
            "id": "bc-1",
            "question": "Hướng dẫn tham gia Bình chọn cộng đồng trực tuyến trên cổng SESS?",
            "answer": "Bước 1: Chọn mục \"Bình chọn\" trên thanh menu chính và mở đợt bình chọn đang ở trạng thái \"Đang mở\".\nBước 2: Xem thông tin tóm tắt của các dự án tham gia tranh giải.\nBước 3: Đăng nhập tài khoản cá nhân, chọn dự án yêu thích và bấm nút \"Bình chọn\".\nLưu ý: Mỗi tài khoản chỉ được thực hiện 01 lượt bình chọn hợp lệ trong mỗi đợt; hệ thống ghi nhận minh bạch và tự động cập nhật bảng xếp hạng công khai."
          },
          {
            "id": "bc-2",
            "question": "Nếu có thắc mắc về kết quả điểm số, nhóm gửi đơn phúc khảo bằng cách nào và trong thời hạn bao lâu?",
            "answer": "Trong vòng 48 giờ kể từ thời điểm Ban Tổ chức công bố điểm vòng thi, Trưởng nhóm vào trang \"Chi tiết dự án\" -> chọn mục \"Gửi yêu cầu phúc khảo\", ghi rõ vòng thi, nội dung tiêu chí cần xem xét lại cùng căn cứ minh chứng cụ thể rồi bấm xác nhận gửi. Hội đồng chuyên môn sẽ rà soát lại phiếu chấm và phản hồi kết quả chính thức ngay trên hệ thống."
          },
          {
            "id": "bc-3",
            "question": "Khi cần hỗ trợ khẩn cấp về kỹ thuật hoặc thủ tục cuộc thi thì liên hệ qua kênh nào?",
            "answer": "Bạn có thể gửi yêu cầu trực tiếp tại trang \"Liên hệ\" trên cổng SESS-CTUT, gửi thư điện tử đến địa chỉ sess@ctuet.edu.vn, hoặc liên hệ trực tiếp Ban Tổ chức cuộc thi tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (256 Nguyễn Văn Cừ, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ) trong giờ hành chính từ Thứ Hai đến Thứ Sáu để được hướng dẫn kịp thời."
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