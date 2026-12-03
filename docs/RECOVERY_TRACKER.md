# RECOVERY TRACKER — Phase 0

Ngày 2026-12-02. Baseline nhánh `dev`, HEAD `9a45f6c`. Đây là báo cáo kiểm toán đang thực hiện. Không tìm thấy AGENTS, SRS, Blueprint hay docs/RECOVERY_REQUIREMENTS.md trong khảo sát workspace. Ma trận dưới đây được bóc tách từ mục 9 của yêu cầu đính kèm. NOT_AUDITED chỉ các mục chưa đủ khảo sát source; BLOCKED chỉ các mục đang thiếu điều kiện kiểm chứng. VERIFIED = 0.

## A. Architecture baseline

SPA Vue 3, Vite, Tailwind 4, Vue Router, Pinia, Axios. Điểm vào frontend/src/main.js khôi phục phiên và khởi tạo router. Frontend dùng layout theo Public, Student, Advisor, Judge, Admin. axiosClient.js tái xuất httpClient.js, nơi gắn JWT và xử lý refresh. rubricService.js tạo Axios instance riêng, cần đối chiếu hành vi refresh. Hệ thống gov-* hiện diện ở 86 tệp frontend.

Node.js CommonJS, Express 5, MongoDB/Mongoose. backend/server.js → src/app.js → src/routes/index.js dưới /api/v1. Server có hai đường cấu hình kết nối MongoDB, chọn một đường khi khởi động. Cây router thực tế có /evaluator, /admin/evaluations, /projects, /admin/sponsors, /admin/statistics và /public/votes. UI Admin mount các trang Sponsor và Statistics. Sponsor router yêu cầu ADMIN.

## B. Runtime baseline

Git status và diff staged/unstaged trống khi bắt đầu. Năm commit đầu: 9a45f6c, 783fbcf, a50db6c, 04ab16b, 3d8e9aa. Node v22.19.0 trên Windows. Chưa khởi động server kết nối MongoDB hoặc mở trình duyệt. Các kết luận về route mount là đọc source. Workbook thống kê được chạy độc lập trong bộ nhớ.

## C. Ma trận nghiệm thu hiện hành

VERIFIED 26 · IMPLEMENTED_UNVERIFIED 25 · PARTIAL 47 · NOT_AUDITED 18 · BLOCKED 0. Các mục sau đây ghi lại checkpoint theo thời điểm.

| ID | Yêu cầu | Trạng thái và bằng chứng |
|---|---|---|
| S1-001 | Import chặn ADMIN | VERIFIED. Preview và commit XLSX từ chối ADMIN, HTTP và MongoDB Test (§R). |
| S1-002 | Git hygiene | VERIFIED. 37 snapshot local khớp baseline, index có 0 snapshot; lịch sử Git theo dõi riêng (§M, AB). |
| S1-003 | Route danh mục Admin | VERIFIED. Chrome vào /admin/catalogs, tạo/sửa/ngừng sử dụng thể loại và đọc lại sau reload; HTTP từ chối Student. |
| S1-004 | Navbar | IMPLEMENTED_UNVERIFIED |
| S1-005 | Account dropdown | IMPLEMENTED_UNVERIFIED |
| S1-006 | Sidebar groups | IMPLEMENTED_UNVERIFIED |
| S1-007 | Breadcrumb | IMPLEMENTED_UNVERIFIED |
| S1-008 | Danh sách cuộc thi | IMPLEMENTED_UNVERIFIED |
| S1-009 | Chi tiết cuộc thi | IMPLEMENTED_UNVERIFIED |
| S1-010 | Ngày đăng ký/tổ chức/công bố | PARTIAL. HTTP điều chỉnh riêng giờ mở nộp đối chiếu giờ đóng đã lưu, từ chối giờ chấm bị đảo và giữ MongoDB không đổi. Chưa kiểm toàn bộ UI lịch, mở đăng ký và công bố. |
| S1-011 | Đếm EvaluationRound | IMPLEMENTED_UNVERIFIED |
| S1-012 | Danh tính actor audit | PARTIAL |
| S1-013 | Nhãn action audit | NOT_AUDITED |
| S1-014 | Tóm tắt audit | IMPLEMENTED_UNVERIFIED |
| S1-015 | Mã/tên đối tượng audit | PARTIAL |
| S1-016 | Lịch thiếu có nhãn và thao tác mở tab Sửa | NOT_AUDITED. Tách từ S1-010. |
| S1-017 | Breadcrumb Sponsor và Statistics, gồm activeNavKey | IMPLEMENTED_UNVERIFIED. AdminLayout và adminConstants có hai mapping. |
| S1-018 | Tên actor khi login/logout, ẩn ObjectId ở bảng chính | PARTIAL. AuditLog có actorId/email/role; formatter có fallback targetId. Xác minh payload login/logout và modal còn thiếu. |
| S2-001 | Chi tiết đề tài | IMPLEMENTED_UNVERIFIED |
| S2-002 | Liên hệ chủ đề tài | NOT_AUDITED |
| S2-003 | Liên hệ cố vấn | NOT_AUDITED |
| S2-004 | Thời điểm nộp | VERIFIED. Browser kiểm tra nộp/nộp bổ sung và Admin đọc lịch sử; API/UI giữ trạng thái chưa ghi nhận khi revision legacy thiếu thời điểm nộp. |
| S2-005 | Vòng nộp | PARTIAL. Chrome chủ đề tài nộp vòng 2, API chặn trước hạn và nộp trùng, Judge nhận đúng revision. Cần nghiệm thu vòng nâng cao và đầy đủ tài liệu theo vòng. |
| S2-006 | HumanEvaluation | PARTIAL. Test chấm theo vòng, draft/submit và snapshot bất biến khi phiếu mới có revision PASS. Còn thiếu đối soát phiếu legacy và đầy đủ điều kiện phân công, ranking. |
| S2-007 | Milestone | PARTIAL. Chrome Mentor tạo/sửa, tải lại và Student thấy cột mốc. Còn thiếu nghiệm thu minh chứng và quyền đầy đủ theo trạng thái. |
| S2-008 | Chuyển vòng đúng cuộc thi/điều kiện | PARTIAL |
| S2-009 | Phân công cố vấn | PARTIAL. API lưu phân công, Mentor nhận dự án và gửi góp ý qua Chrome. Chưa nghiệm thu lọc và thao tác Admin theo S2-014. |
| S2-010 | Phân công lại cố vấn | PARTIAL. HTTP tái phân công, Mentor cũ mất quyền ghi và Mentor mới đọc được. Chưa đối chiếu toàn bộ dashboard và màn hình liên quan. |
| S2-011 | Tải công việc cố vấn | NOT_AUDITED |
| S2-012 | Điều hướng vinh danh cố vấn | PARTIAL |
| S2-013 | Tab Vòng thi & Điểm và form chuyển vòng trong modal | PARTIAL. projectService có dữ liệu từng vòng và hàm cập nhật; thao tác từ UI chưa chứng minh. |
| S2-014 | Danh sách tất cả dự án, ba bộ lọc và quyền đổi cố vấn | NOT_AUDITED. Tiêu chí con của S2-009/010. |
| S2-015 | Chỉ ba tab điều phối và deep link ?tab=mentors | PARTIAL. Statistics đã có watcher đọc query tab. Còn thiếu kiểm thử trực tiếp deep link và số tab điều phối. |
| S3-001 | Yêu cầu nhận thưởng | PARTIAL. HTTP tạo yêu cầu nhận thưởng, chặn người ngoài và Admin thẩm định. Chưa hoàn tất kịch bản Chrome. |
| S3-002 | Hạng giải | PARTIAL. Admin gán hạng qua HTTP và lưu vào MongoDB ở fixture. Chưa đối chiếu đủ UI. |
| S3-003 | Tên giải | PARTIAL. Tên giải được đối chiếu trên hồ sơ nhận thưởng Admin qua HTTP. Chưa đối chiếu đủ UI. |
| S3-004 | Số tiền thưởng | PARTIAL. HTTP đối chiếu số tiền thưởng bằng 0 và lưu hồ sơ. Chưa đối chiếu đủ UI. |
| S3-005 | Chiến dịch bình chọn | IMPLEMENTED_UNVERIFIED |
| S3-006 | Danh tính người bình chọn | IMPLEMENTED_UNVERIFIED |
| S3-007 | Phiếu lịch sử | NOT_AUDITED |
| S3-008 | Chống trùng từng đề tài | IMPLEMENTED_UNVERIFIED |
| S3-009 | Đối soát người bình chọn | PARTIAL |
| S3-010 | Ghim tin tức | VERIFIED. Chrome ghim và bỏ ghim đúng tin; MongoDB và Public API xác nhận thay đổi đúng fixture. |
| S3-011 | Ghim thông báo | VERIFIED. Chrome Admin bỏ ghim và ghim lại; HTTP xác nhận cập nhật tất cả bản ghi trong đợt, ghim lên đầu inbox và giữ phạm vi người nhận. |
| S3-012 | Tích hợp Public | PARTIAL. Chrome Trang chủ, danh sách và bài viết tự cập nhật sau sửa/ngừng công bố. Chưa đủ ca thứ tự khi nhiều tin cùng ghim và hiển thị badge. |
| S3-013 | Tích hợp Student | PARTIAL. Chrome xác nhận banner tin ghim đổi tiêu đề trực tiếp mà không tải lại document. Chưa chạy kịch bản đầy đủ khi chuyển phiên và đóng banner. |
| S3-014 | Tích hợp Mentor | NOT_AUDITED |
| S3-015 | Tích hợp Judge | NOT_AUDITED |
| S3-016 | Phân quyền thông báo riêng | IMPLEMENTED_UNVERIFIED |
| S3-017 | Bảng hồ sơ thưởng cuộn ngang, nút Thẩm định và trạng thái chưa gán | NOT_AUDITED. Tách tương tác khỏi S3-001. |
| S3-018 | Tổng người bầu/Gmail/thiết bị cũ, ngày giờ và modal đối soát | PARTIAL. votingService có aggregation và getCampaignVoters; identity Gmail xác thực và đầy đủ UI chưa xác minh. |
| S3-019 | Banner tin public tối đa hai, đóng tạm theo phiên, trên ba layout | NOT_AUDITED. Tách từ S3-012–015. |
| S4-001 | splitRowCoreAndExtra | VERIFIED. Fixture workbook có tiêu đề gộp đi qua parser thật, tách đúng CCCD/STK core và MST/Custom Dept bổ sung. |
| S4-002 | Excel preview | VERIFIED. Chrome tải mẫu, chọn workbook và mở preview, xác nhận dữ liệu gốc được giữ và chưa tạo User. |
| S4-003 | Excel commit | VERIFIED. Chrome xác nhận nhập workbook, kiểm MongoDB và bảng Admin sau reload; ca HTTP loại role ADMIN. |
| S4-004 | coreFields | PARTIAL. Assert CCCD/STK trong coreData và citizenId trong coreFields. Chưa đối chiếu đầy đủ mọi cột core. |
| S4-005 | extraFields | VERIFIED. Preview công bố metadata và mẫu cột. Commit giữ các khóa bổ sung đã chọn, giá trị khớp MongoDB và workbook xuất. |
| S4-006 | extraFieldLabels | VERIFIED. Nhãn tùy chỉnh được ghi cùng cột bổ sung trong MongoDB, workbook xuất sử dụng đúng nhãn. |
| S4-007 | selectedExtraKeys | VERIFIED. Chrome bỏ chọn Discard Field; MongoDB chỉ giữ cột đã chọn. |
| S4-008 | customLabels | VERIFIED. Chrome đổi nhãn Browser Field thành Browser label, khớp User, API danh sách và tiêu đề bảng. |
| S4-009 | Đồng bộ User và Whitelist | PARTIAL. Chrome xác nhận extraFields được đồng bộ từ User sang StudentWhitelist. JudgeWhitelist đã có bằng chứng tạo; chưa kiểm đủ extraFields của Judge. |
| S4-010 | Chi tiết User | PARTIAL |
| S4-011 | Trường định danh/kế toán | NOT_AUDITED |
| S4-012 | Trường cố vấn | NOT_AUDITED |
| S4-013 | Cột động | VERIFIED. Bảng Admin đưa cột động ra ngoài phạm vi trang đang hiển thị, cho ẩn và tìm lại tùy chọn sau reload. |
| S4-014 | Lộ dữ liệu nhạy cảm | PARTIAL |
| S4-015 | Giữ số 0 đầu CCCD/MST/STK | VERIFIED. XLSX Test giữ CCCD text, STK là ô số định dạng có số 0 đầu và MST text từ Preview tới MongoDB. XLSX xuất lại giữ đúng MST. |
| S4-016 | Tính nhất quán Preview và Commit | VERIFIED. Cùng workbook ghép tiêu đề cho Preview và Commit: hai hàng hợp lệ, hàng ADMIN bị loại, Preview không tạo User, dữ liệu và nhãn cột được lưu và đọc lại từ workbook xuất. |
| S4-017 | Chặn ADMIN khi import | VERIFIED. Dùng cùng bằng chứng import với S1-001 (§R). |
| S4-018 | Preview trả extraData theo dòng và sampleValues theo cột | VERIFIED. Cùng workbook có tiêu đề gộp kiểm tra hai trường ở API preview và xác nhận chưa ghi User. |
| S4-019 | Chi tiết có tên cuộc thi, mốc login/đổi mật khẩu, sửa/xóa cặp phát sinh | PARTIAL. userService có lookup dự án và chọn competitionId/competitionTitle; từng trường UI và xóa cặp cần kiểm. |
| S4-020 | Lưu lựa chọn cột bổ sung theo trình duyệt | VERIFIED. Chrome kiểm giá trị lưu trong key theo đúng ID Admin và checkbox sau khi tải tài liệu mới. |
| S5-001 | Đọc nhà tài trợ | VERIFIED. Chrome Demo hiển thị 6 hồ sơ; HTTP Test trả đủ tổng số và truy cập bản ghi sau giới hạn cũ. |
| S5-002 | Tạo nhà tài trợ từ UI | IMPLEMENTED_UNVERIFIED |
| S5-003 | Sửa nhà tài trợ từ UI | VERIFIED |
| S5-004 | Xóa nhà tài trợ từ UI | IMPLEMENTED_UNVERIFIED |
| S5-005 | Tải logo | VERIFIED. Multipart API và static public PASS; Chrome thay logo qua hồ sơ và ảnh mới tải thành công từ danh sách đã làm mới. |
| S5-006 | Tải tài liệu | VERIFIED. Multipart tải chứng từ, tải xuống qua API và Chrome cùng nội dung PDF; từ chối khách, role sai và hồ sơ sai. |
| S5-007 | Mẫu import | IMPLEMENTED_UNVERIFIED |
| S5-008 | Preview import | IMPLEMENTED_UNVERIFIED |
| S5-009 | Commit import | IMPLEMENTED_UNVERIFIED |
| S5-010 | Kiểm tra trùng | NOT_AUDITED |
| S5-011 | Trường bổ sung | NOT_AUDITED |
| S5-012 | Xuất danh sách từ UI | IMPLEMENTED_UNVERIFIED |
| S5-013 | Xuất chi tiết bốn sheet | VERIFIED |
| S5-014 | KPI tài trợ | PARTIAL. Tổng tài trợ từ toàn bộ tập lọc; cần kiểm chứng đầy đủ điều kiện tài chính. |
| S5-015 | Tab chi tiết | NOT_AUDITED |
| S5-016 | Public sponsor API | IMPLEMENTED_UNVERIFIED |
| S5-017 | Tích hợp trang chủ | PARTIAL |
| S5-018 | Tích hợp trang cuộc thi | PARTIAL |
| S5-019 | Lưu liên kết logo hoặc tài liệu khi upload có ID | VERIFIED. Multipart gắn logo và tài liệu vào đúng hồ sơ, đọc lại từ MongoDB (§R, AA). |
| S5-020 | Phân quyền tải tài liệu riêng và giữ logo public | PARTIAL. Guest, vai trò ngoài Admin và hồ sơ không khớp bị từ chối; Chrome tải tài liệu Admin, logo public hoạt động. Cần đối soát dữ liệu legacy thực tế. |
| S5-021 | Sheet hướng dẫn, cột mẫu và công thức SUM khi export | PARTIAL. Route mẫu và công thức SUM đã hiện diện; Chrome tải workbook chi tiết bốn sheet. Còn cần assertion trực tiếp nội dung sheet hướng dẫn và các dòng công thức. |
| S5-022 | Kiểm tra trường công khai, lọc ACTIVE và competitionId | IMPLEMENTED_UNVERIFIED. API có projection và phạm vi ACTIVE/cuộc thi; còn thiếu nghiệm thu trên dữ liệu phát hành thực. |
| S6-001 | Tổng quan | IMPLEMENTED_UNVERIFIED |
| S6-002 | Tab cuộc thi | PARTIAL. API trả mảng đúng hợp đồng; Chrome mở tab, số dự án theo cuộc thi khớp MongoDB, tổng khớp Excel. Chưa hoàn tất bộ lọc và thao tác tab. |
| S6-003 | Tab cố vấn | PARTIAL |
| S6-004 | Tab giám khảo | PARTIAL |
| S6-005 | Tab sinh viên | PARTIAL |
| S6-006 | Tab tài trợ | PARTIAL |
| S6-007 | YoY | IMPLEMENTED_UNVERIFIED |
| S6-008 | Loại trùng cố vấn | IMPLEMENTED_UNVERIFIED |
| S6-009 | Tải công việc giám khảo | NOT_AUDITED |
| S6-010 | Sinh viên tham gia | PARTIAL |
| S6-011 | Đối soát tài trợ | PARTIAL |
| S6-012 | Xếp hạng vinh danh | NOT_AUDITED |
| S6-013 | Excel sáu sheet | VERIFIED. Runner tải và đọc workbook sáu sheet, đối chiếu dữ liệu mẫu từ các endpoint thống kê. Tiêu chí công thức và nhiều kỳ tiếp tục theo S6-020. |
| S6-014 | Dashboard health | PARTIAL |
| S6-015 | Pending workload | PARTIAL |
| S6-016 | dualRoleCount, hiện vật và thẻ YoY đúng đơn vị | PARTIAL. Đã aggregate hiện vật, UI dùng formatter số chung. Kiểm tra hợp đồng từng field trước triển khai. |
| S6-017 | Các bộ lọc trạng thái, khoa, đạt giải và lazy-load theo tab | PARTIAL. Sáu tab tải theo tab; đã nối bộ lọc bảng phù hợp, cần kiểm chứng từng tổ hợp và quy tắc phạm vi export. |
| S6-018 | Dự toán thù lao, MST/STK, chỉ xuất thông tin chi thưởng theo quyền | PARTIAL. Route ADMIN hiện trả bản ghi chấm thô, thiếu DTO dự toán và chính sách quyền theo trường. |
| S6-019 | Xếp hạng tài trợ lũy kế, số năm và cấp tri ân | PARTIAL. API, tab và XLSX dùng lũy kế thực nhận, số năm và hạng tài trợ. Cấp tri ân chưa thiết lập; cần đối soát nhiều năm trên dữ liệu thật. |
| S6-020 | Workbook CTUT có công thức, định dạng, dòng tổng và khung ký | PARTIAL. Workbook sáu sheet có công thức, tổng và khung ký; còn thiếu đối soát đầy đủ trên nhiều kỳ. |
| S6-021 | Design system CTUT, AdminSubTabs và trạng thái export | PARTIAL. Trang đang mount dùng gov-panel, gov-metric-strip, gov-btn và AdminSubTabs. Chrome tải được sáu tab; còn thiếu kiểm tra visual đa kích thước và xuất Statistics qua UI. |
| S6-022 | Lấy activeProjectsCount từ API và hiển thị pending dễ hiểu | PARTIAL. Có backend summary và dashboard store tính pending; còn cần đối chiếu ưu tiên dữ liệu và cách hiển thị. |

## D. Nguyên nhân và mức ưu tiên

| Mức / ID | Kỳ vọng và hành vi quan sát | Nguyên nhân, phạm vi sửa tối thiểu và nghiệm thu |
|---|---|---|
| P0 / S1-002 | Git không chứa snapshot vận hành. 37 tệp backend/db-snapshot được track; kiểm tra tên trường cho thấy thông tin định danh, trường passwordHash, nội dung và người nhận email, thông tin liên hệ và whitelist. Nguồn gốc dữ liệu và phạm vi truy cập Git chưa xác nhận. | Snapshot đã được đưa vào Git. Xác minh quyền truy cập và nguồn gốc với chủ hệ thống, sau đó xử lý snapshot và rà soát lịch sử theo phê duyệt. Không xuất giá trị. Cần giữ khả năng bàn giao bằng dữ liệu mẫu an toàn. |
| P0 tiềm năng / S5-006 | Tài liệu nhà tài trợ cần kiểm tra quyền tải xuống. Upload trả URL trong vùng /uploads phục vụ tĩnh, thiếu ranh giới tải tài liệu riêng trong luồng này. | sponsorRoutes.js lưu logo và tài liệu cùng thư mục, sponsorController.js trả URL, app.js mount static trước API. Phân loại tài liệu trước khi sửa. Kiểm thử tài khoản không đăng nhập, quyền hợp lệ và logo công khai. |
| P1 / S5-002/004/012 | Tạo, xóa, xuất danh sách phải gọi REST. Ba handler tham chiếu sponsorService chưa khai báo. | AdminSponsorsPage.vue:66–68. Nối service hiện có, dùng id để phân biệt tạo/sửa. Kiểm thử lỗi API, refresh sau mutation và hồi quy xem chi tiết. |
| P1 / S6-002–006 | Tab cần hiển thị dữ liệu nghiệp vụ. Tab Cuộc thi dùng overview.competitions (đối tượng YoY) như danh sách. Bốn tab còn lại rơi vào placeholder tải. | AdminStatisticsPage.vue và store/service hiện có cần gọi nhóm REST tương ứng. Kiểm thử đổi tab/năm, danh sách rỗng, lỗi API và kiểu dữ liệu. |
| P1 / S5-013, S6-013 | Các workbook phải có dữ liệu theo sheet. Sponsor chi tiết có ba sheet rỗng, sheet đầu chỉ có tên. Workbook thống kê có đúng sáu sheet, mỗi sheet chỉ một dòng tiêu đề. | sponsorController.exportDetailExcel và statisticsExcelBuilder.build. Tái sử dụng truy vấn chuẩn, đối chiếu ô, số liệu và công thức thực tế với API. |
| P1 / S2-004 | Đề tài chưa nộp không có thời điểm nộp. Chi tiết dùng createdAt nếu thiếu lastSubmittedAt. | projectService.js:1245–1247. Dùng mốc nộp từ hồ sơ/revision và giữ giá trị rỗng khi chưa nộp. Kiểm thử nháp, lần nộp đầu, nộp lại và dữ liệu cũ. |
| P1 / S6-007–012 | Nhãn KPI phải khớp đơn vị đếm. Students dựa trên project owner theo createdAt, cố vấn hiển thị số phân công, giám khảo hiển thị số lượt chấm. Năm báo cáo trộn mốc đăng ký, season và createdAt; lượt chấm thiếu submittedAt dùng createdAt. | statisticsService.js và AdminStatisticsPage.vue. Chốt định nghĩa KPI trước, rồi dùng chung phép tính cho Overview, chi tiết và Excel. Kiểm thử trùng người, năm biên, và lịch sử thiếu trường. |
| P1 / S3-008/009 | Quy tắc theo chiến dịch cần nhất quán. Giới hạn đếm theo projectIds trước khi insert, unique index chỉ theo projectId + voterKey. Có rủi ro hai request khác đề tài cùng vượt giới hạn hoặc phiếu cũ bị tính qua chiến dịch. | votingService.js và ProjectVote.js. Chốt cách định danh và phạm vi chiến dịch trước khi thiết kế thay đổi. Kiểm thử xung đột đồng thời trên DB cô lập và đối chiếu phiếu lịch sử. |
| P1 / S1-012–015 | Lỗi ghi audit inline cần có tín hiệu thất bại phù hợp. queueService bắt lỗi email/audit và trả trạng thái inline, trong khi queue có retry và upload inline truyền lỗi. | queueService.js, queueFactory.js và processors. Xác minh caller, hợp đồng trả về và idempotency trước khi sửa. Kiểm thử lỗi, retry và so sánh hai chế độ. |
| P2 / S4-002 | Store có khóa previewJudgeWhitelistImport lặp trong object trả về. Cùng một hàm nên chưa có bằng chứng làm sai runtime. | useAdminUsersStore.js:2022–2023. Xóa khai báo lặp khi được duyệt và chạy lại lint, kiểm thử preview. |
| P3 / Baseline | Backend lint có 43 cảnh báo. Vite cảnh báo chunk trên 500 kB và import tĩnh/động cùng module. | Xem khi có số liệu ảnh hưởng thực tế. Chưa có bằng chứng cần chuyển thư mục module. |

## E. Roadmap và dependency

1. Security và toàn vẹn dữ liệu: xác định phạm vi snapshot và quyền tải tài liệu, thử negative permission import trên DB cô lập.
2. Cuộc thi, đề tài, vòng, cố vấn, chấm điểm: sửa timestamp, kiểm tra chuyển vòng và xác định consumer kết quả trước khi thay đổi luồng cũ.
3. User/Whitelist/Excel: đối chiếu preview và commit theo cùng fixture, import/export/đọc lại chuỗi định danh.
4. Giải thưởng, bình chọn, tin tức, thông báo: chốt danh tính/giới hạn bình chọn và đối soát lịch sử, kiểm tra scope thông báo theo vai trò.
5. Nhà tài trợ: phục hồi thao tác CRUD theo route hiện hữu, hoàn thiện import, workbook và projection public.
6. Thống kê/kế toán/vinh danh: chốt KPI và năm, nối tab, đối chiếu Excel với API.
7. UI Admin và hồi quy: kiểm tra điều hướng, trạng thái hiển thị và đồng bộ nhiều vai trò theo từng lát cắt.

## F. Quyết định nghiệp vụ

- Công nhận người bình chọn theo tài khoản, Gmail đã xác thực hay cơ chế khác; số phiếu và phạm vi theo chiến dịch; cách ghép phiếu cũ.
- Năm của cuộc thi, lượt nộp và lượt chấm; người tham gia gồm chủ đề tài hay mọi thành viên đủ điều kiện; đơn vị đếm workload và tiêu chí vinh danh.
- Nguồn chuẩn cho cam kết, thực nhận, dự toán, thực chi, quy đổi hiện vật, mức thưởng và quy tắc làm tròn.
- Danh sách trường nhà tài trợ công khai; phân loại chứng từ, hợp đồng, người có quyền tải và quy tắc lưu/xóa.
- Thẩm quyền xử lý snapshot đã commit và thời gian giữ API chấm điểm legacy.

## G. Nhật ký và nguồn dữ liệu

- HumanEvaluation là nguồn chuẩn theo tài liệu. Judge workspace, Admin evaluations, chi tiết đề tài, thống kê và một nhánh export Admin dùng mô hình này. evaluationService vẫn đọc/ghi EvaluationSubmission qua route cũ; evaluationMigrationService đọc dữ liệu cũ và hỗ trợ dry-run. Chưa đối chiếu hết consumer ranking, award, recognition và round transition. Không suy ra sai lệch dữ liệu thực tế từ việc tồn tại hai collection.
- HumanEvaluation có unique index vòng–đề tài–giám khảo. EvaluationRound gắn competitionId, còn liên kết đề tài nằm ở HumanEvaluation. ProjectVote có unique index đề tài–voterKey. Trạng thái index MongoDB, orphan, duplicate lịch sử, và tính nhất quán giữa nguồn dữ liệu chưa xác minh.
- public-site chứa page được router dùng; public cung cấp composable, service và carousel vẫn được import. views chứa cả hai màn hình chấm đang chạy theo router. Không có căn cứ gom ba nhóm. Chưa lập đồ thị import hoàn chỉnh để xác nhận dead code.
- Kiểm tra git ls-files phân biệt db-snapshot ở gốc được ignore và backend/db-snapshot được theo dõi. Chỉ kiểm tra tên tệp và tên trường; không sao chép giá trị dữ liệu.
- README có ví dụ tài khoản phục vụ seed, còn backend/package.json có một lệnh seed với thông tin xác thực dạng literal. Cần xác minh phạm vi sử dụng và thay giá trị nếu đang được tái sử dụng. Giá trị được loại khỏi báo cáo.

## H. Bằng chứng kiểm thử

| Lệnh/thao tác | Exit | Kết quả |
|---|---:|---|
| Frontend: npm.cmd run lint | 1 | 3 no-undef trong AdminSponsorsPage và 1 no-dupe-keys trong store. |
| Backend: npm.cmd run lint | 0 | 43 warning, 0 error. |
| Frontend: npm.cmd run build -- --outDir ../node_modules/.cache/sess-phase0-build | 0 | 2.090 module, có cảnh báo chunk và phân tách import. Artefact nằm trong thư mục ignore. |
| Node + ExcelJS, gọi builder năm 2026/2025 với Writable trong bộ nhớ, đọc lại và yêu cầu mỗi sheet có ít nhất hai dòng | 1 | 6 sheet hợp lệ, mỗi sheet 1 dòng. Không có dữ liệu nghiệp vụ hay công thức để đối chiếu. |

## I. Phần còn lại

- Ở thời điểm Phase 0 chưa có tài liệu gốc để đối chiếu. Phase 0.1 tìm thấy sáu Sprint chép ở cuối tracker. Chưa truy vết mọi tầng đối với từng mục, đặc biệt audit, award, pinning, Excel whitelist và recognition.
- Chưa có kiểm thử browser, positive/negative/permission liên vai trò, kiểm tra sau reload, workbook Sponsor từ endpoint, so sánh MongoDB/Redis thực tế, đối chiếu số tài chính hoặc tải tệp thật.
- test-integration.js có tạo dữ liệu và gọi dropDatabase sau guard. Phase 0 không chạy script này, seed, import, migration, hoặc tác vụ ghi dữ liệu. Kiểm thử tích hợp cần một môi trường cô lập được xác định rõ và một quy trình không drop database theo yêu cầu hiện tại.
- Giai đoạn sửa chữa chờ người dùng phê duyệt.

print 1
"Đóng vai Senior Full-stack Engineer. Thực hiện **Sprint 1: Bảo mật, Điều hướng chuẩn CTUT, Chi tiết Cuộc thi và Nhật ký tác nghiệp**.
⚠️ QUY TẮC BẮT BUỘC: Không viết stub/TODO. Sửa triệt để, chạy lint/build và in `git --no-pager diff --stat` của đúng các file đã sửa.

1. **Khóa lỗ hổng leo quyền & dọn repo (BE):**
   - Trong `backend/src/services/userService.js` (dòng 649–654): loại bỏ `USER_ROLES.ADMIN` khỏi `IMPORTABLE_ROLES` để tuyệt đối không cho tạo tài khoản Admin qua Import Excel.
   - Thêm `db-snapshot/` vào `.gitignore` ở thư mục gốc dự án.
2. **Xác nhận Route `/admin/catalogs` & hoàn thiện Top Navbar + Breadcrumb (FE):**
   - Kiểm tra `frontend/src/router/index.js`: đảm bảo route `/admin/catalogs` (`AdminCatalogsPage.vue`) tồn tại và nằm đúng trong `children` của `/admin`.
   - Kiểm tra `frontend/src/layouts/AdminLayout.vue` và `frontend/src/modules/administration/constants/adminConstants.js`:
     * Đảm bảo Top Navbar đã gọn tối đa: nút mở sidebar + Logo `SESS · CTUT` bên trái; bên phải chỉ gồm nút `Trang công khai` (gọn), `Phát thông báo`, và **Dropdown Tài khoản** (bấm vào mới hiện Tên, Email, nút Đăng xuất — không bày tràn email và nút Đăng xuất ra ngoài thanh header).
     * Đảm bảo `activeNavKey` và `ADMIN_NAV_CRUMBS` ánh xạ đủ `statistics: 'Thống kê & Báo cáo'` và `sponsors: 'Nhà tài trợ'`.
     * Gom `ADMIN_SIDEBAR_GROUPS` thành 4 nhóm gọn gàng: `ĐIỀU HÀNH & BÁO CÁO`, `CUỘC THI & CHUYÊN MÔN`, `CHẤM ĐIỂM & TRAO GIẢI`, `NHÂN SỰ, ĐỐI TÁC & HỆ THỐNG`.
3. **Sửa triệt để hiển thị `— —` và `0 vòng` ở Chi tiết Cuộc thi (`/admin/competitions`):**
   - Kiểm tra `backend/src/services/competitionService.js` (`listAdmin` và `getAdminById`), `useAdminCompetitionsStore.js`, và `AdminCompetitionDetailHeader.vue`:
     * Đảm bảo `startDate`, `endDate`, `registrationDeadline` map chính xác từ `registrationOpenAt`, `registrationCloseAt`, `votingCloseAt`, `resultAnnouncedAt` (và `location`/`format`/`rulesFileUrl` nếu có).
     * Đảm bảo `roundsCount` và mảng `rounds` hiển thị khớp số vòng thật từ `EvaluationRound` ở cả thẻ danh sách lẫn Header Chi tiết Cuộc thi.
     * Nếu DB thực sự thiếu ngày diễn ra/địa điểm, hiển thị nhãn rõ ràng `"Chưa thiết lập lịch"` (có nút bấm mở nhanh tab Sửa thông tin) thay vì gạch ngang `— —`.
4. **Sửa triệt để Nhật ký Tác nghiệp (`/admin/audit-logs`):**
   - Trong Backend (nơi ghi audit log đăng nhập/đăng xuất như `authService.js`/`auditLogService.js` và `adminDashboardController.js`): đảm bảo mọi bản ghi `LOGIN_SUCCESS`/`LOGOUT` đều lưu đầy đủ `actorId`, `actorEmail`, `actorRole`, `actorName` để không còn hiện `— —`.
   - Trong Frontend (`AdminAuditLogsPage.vue` và helper format audit log):
     * Việt hóa 100% nhãn hành động (ví dụ: `UNLOCK_PROJECT_VOTE` -> `"Mở khóa bình chọn dự án"`, `LOCK_PROJECT_VOTE` -> `"Khóa bình chọn dự án"` — sửa triệt để lỗi `Unlock Project Vote` lại ghi tóm tắt *"đã khóa"*).
     * Hiển thị tên/mã nghiệp vụ dễ đọc (`targetCode`/`targetName`/`summary` thực tế) thay vì in chuỗi `ObjectId` 24 ký tự thô ra bảng chính (chỉ để `ObjectId` trong Modal Chi tiết kỹ thuật).

Kiểm chứng bắt buộc: Chạy `npm run lint` BE (0 errors), `npm run build` FE (0 errors), và in `git --no-pager diff --stat` các file vừa sửa."
print 2
"Đóng vai Senior Full-stack Engineer. Thực hiện **Sprint 2: Quản lý Vòng thi trong Hồ sơ Dự án & Cải tiến Điều phối Cố vấn**.
⚠️ QUY TẮC BẮT BUỘC:
- **TUYỆT ĐỐI KHÔNG thêm `projectId` vào `EvaluationRound.js`** (`EvaluationRound` là vòng thi cấp Cuộc thi, dùng chung cho nhiều dự án).
- Không viết stub/TODO. Dùng đúng design system `gov-panel`, `gov-btn-*` của Admin CTUT.

1. **Nâng cấp Chi tiết Hồ sơ Dự án (`/admin/projects` — `AdminProjectDetailModal.vue` & BE `projectService`/`projectController`):**
   - **Xóa dấu `—` thiếu thông tin:** Populate đầy đủ `submittedAt` (fallback `createdAt`), `phoneNumber` của Trưởng nhóm (`User`) và `phone` của Giảng viên cố vấn (`Mentor`).
   - **Bổ sung Tab `"Vòng thi & Điểm"` ngay trong `AdminProjectDetailModal.vue`:**
     * Backend (`getById` / chi tiết dự án): tận dụng `Project.submissionRounds` sẵn có, ghép thêm danh sách `EvaluationRound` của `project.competitionId`, tổng hợp điểm trung bình & số giám khảo đã chấm từ `HumanEvaluation` theo từng `evaluationRoundId`, và các `ProjectMilestone` của dự án.
     * Bổ sung endpoint `PATCH /api/v1/admin/projects/:id/round` (chỉ Admin) cho phép cập nhật `currentRound` và trạng thái vòng trong `submissionRounds` (kèm ghi audit log).
     * Frontend: hiển thị bảng/timeline từng vòng thi của dự án (Tên vòng, Trạng thái nộp/đạt, Điểm trung bình BGK, Số minh chứng/milestone) và form gọn cho Admin **chuyển vòng / cập nhật trạng thái vòng** ngay trong modal.

2. **Cải tiến UX Phân công Cố vấn (`/admin/mentor-assignments` — `AdminMentorAssignmentsPage.vue`):**
   - Cột trái `Danh sách dự án`: hiển thị **toàn bộ dự án** thay vì chỉ lọc dự án chưa có cố vấn (gây trống `0 dự án`). Thêm bộ lọc nhanh `Tất cả | Chưa có cố vấn | Đã phân công` (mặc định `Tất cả`, xếp dự án chưa có cố vấn lên trên).
   - Các dự án **đã đủ cố vấn** hiển thị làm mờ (`opacity-60 bg-slate-50`), hiện badge `"Đã phân công: [Tên cố vấn]"` và khóa nút chọn gán mới (chỉ có nút nhỏ `"Đổi cố vấn"` nếu cần tái phân công).
   - **Gỡ tab `"Lịch sử vinh danh"` đặt sai chỗ** khỏi `AdminMentorAssignmentsPage.vue` (giữ đúng 3 tab điều phối: `Phân công cố vấn`, `Dự án đã phân công`, `Đơn xin hủy phân công`) và thêm nút liên kết gọn `"Xem bảng Vinh danh Giảng viên →"` trỏ sang `/admin/statistics?tab=mentors`.

Kiểm chứng bắt buộc: Chạy `npm run lint` BE, `npm run build` FE (0 errors) và in `git --no-pager diff --stat`."
Print 3
"Đóng vai Senior Full-stack Engineer. Thực hiện **Sprint 3: Sửa bảng Trao giải, Minh bạch Bình chọn theo Gmail và Ghim Tin tức/Thông báo liên thông mọi vai trò**.
⚠️ QUY TẮC BẮT BUỘC: Không viết stub/TODO. Nối dữ liệu thật 100% theo đúng vị trí file đã khảo sát ở Bước 0.

1. **Sửa bảng Hồ sơ nhận giải (`/admin/awards-news` — `AdminRewardClaimsTab.vue` & BE reward claims):**
   - BE: đảm bảo API danh sách `rewardClaims` populate `projectId` (`code`, `title`, `award`), fallback `awardRank`, `prizeName`, `cashAmount` từ `project.award` nếu bản ghi claim chưa copy sang.
   - FE (`AdminRewardClaimsTab.vue`): bỏ `table-fixed` làm cắt cột bên phải, dùng `overflow-x-auto w-full` và `min-w-[...]` để nút `Thẩm định` luôn hiển thị trọn vẹn; hiển thị nhãn nhạt `"Chưa cập nhật hạng giải"` nếu thực sự chưa gán giải.

2. **Đồng bộ minh bạch Bình chọn công khai theo Gmail (`ProjectVote.js`, `votingService.js`, `VotingPage.vue`, `AdminVotingDetailView.vue`):**
   - **Backend:**
     * `backend/src/models/ProjectVote.js:24`: thêm `voterEmail: { type: String, trim: true, lowercase: true, index: true }` và `userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }`.
     * Luồng gửi phiếu bình chọn: yêu cầu `voterEmail` hợp lệ (tự lấy từ `req.user.email` nếu đã đăng nhập, hoặc validate định dạng email từ form công khai), chặn trùng bình chọn cho cùng 1 `(campaignId/projectId, voterEmail)`.
     * `backend/src/services/votingService.js:388-424`: tính và trả thêm vào decorated campaign:
       - `totalVoters`: số định danh người bình chọn duy nhất theo `voterEmail || voterKey` (để 57 phiếu cũ vẫn được tính minh bạch, không bao giờ ra `0`).
       - `uniqueGmailVoters`: số địa chỉ Gmail duy nhất đã bình chọn.
       - `legacyDeviceVoters`: số lượt thiết bị cũ chưa gắn Gmail (nếu có).
     * Thêm endpoint `GET /api/v1/admin/voting-campaigns/:id/voters` (chỉ Admin) trả danh sách đối soát từng lượt bình chọn: `voterEmail` (hoặc `"Thiết bị cũ (ẩn danh)"`), dự án đã chọn (`projectCode`, `projectTitle`), thời gian bình chọn, trạng thái IP.
   - **Frontend:**
     * `frontend/src/modules/voting/pages/VotingPage.vue`: thêm ô nhập Gmail bắt buộc trước khi bình chọn (tự điền & khóa nếu người dùng đã đăng nhập) và gửi `voterEmail` lên API.
     * `frontend/src/modules/administration/stores/useAdminAwardsNewsStore.js:294` & `AdminVotingDetailView.vue:54-56`: hiển thị đúng `totalVoters` kèm dòng phụ chi tiết (`X Gmail xác thực`), format chuỗi ngày ISO (`2026-12-01T00:00:00.000Z`) sang `DD/MM/YYYY HH:mm`, xóa pill xám rỗng bị thừa cạnh trạng thái `Đang công khai`, và thêm tab/modal **"Đối soát danh sách Gmail bình chọn"** gọi API `/voters`.

3. **Ghim Tin tức & Thông báo lên đầu toàn hệ thống (Admin ↔ Public / Student / Mentor / Judge):**
   - **Backend:**
     * `backend/src/models/News.js:5-14`: thêm `isPinned: { type: Boolean, default: false, index: true }` và `pinnedAt: { type: Date, default: null }`.
     * `backend/src/controllers/newsController.js:32,65,160`: đổi sort mặc định (cả admin lẫn public) thành `{ isPinned: -1, pinnedAt: -1, publishedAt: -1, createdAt: -1 }`; bổ sung `'isPinned'` vào whitelist update (khi `isPinned` chuyển `true` tự set `pinnedAt = new Date()`, khi `false` set `null`); thêm endpoint nhanh `PATCH /api/v1/admin/news/:id/pin`.
     * `backend/src/controllers/notificationController.js` & model `Notification`: thêm `isPinned: { type: Boolean, default: false }` và sort `{ isPinned: -1, createdAt: -1 }` cho thông báo phát rộng.
   - **Frontend Admin:**
     * Đồng bộ nút Ghim/Bỏ ghim sẵn có ở `AdminNewsTab.vue:80-107` & `useAdminAwardsNewsStore.js:311` với API `isPinned` mới.
     * Bổ sung nút Ghim/Bỏ ghim + badge `"Đã ghim"` tương ứng vào trang `/admin/news` (`AdminNewsPage.vue` và `AdminNewsFormModal.vue`).
   - **Frontend Cổng công khai & Các vai trò khác:**
     * `frontend/src/modules/public-site/pages/HomePage.vue:266` & `NewsListPage.vue:101`: hiển thị tin `isPinned` lên đầu kèm badge nổi bật `"Thông báo ghim"`.
     * Tạo component gọn `frontend/src/components/common/PinnedNewsBanner.vue` (tự gọi API tin tức public lấy tối đa 2 tin đang `isPinned: true`, hiển thị dạng thanh thông báo mỏng đẹp phía trên nội dung chính, bấm xem chi tiết hoặc ẩn tạm trong phiên) và gắn vào đầu vùng nội dung của `StudentLayout.vue`, layout Cố vấn (Mentor/Advisor) và layout Giám khảo (Judge).

Kiểm chứng bắt buộc: Chạy `npm run lint` BE, `npm run build` FE (0 errors) và in `git --no-pager diff --stat`."
print 4
"Đóng vai Senior Full-stack Engineer. Thực hiện **Sprint 4: Nối hoàn chỉnh cơ chế Import Excel giữ cột phát sinh (`extraFields`) từ BE lên FE và Form Kế toán/Vinh danh cho Người dùng**.
⚠️ QUY TẮC BẮT BUỘC: Không để dead code. Kiểm toán trước chỉ rõ `splitRowCoreAndExtra` đang chưa được gọi ở đâu và FE đang có 0 dòng UI cho `extraFields`. Lượt này phải nối thông 100% đầu cuối.

1. **Backend (`backend/src/services/userService.js` & `backend/src/controllers/userController.js`):**
   - Import và gọi thật `splitRowCoreAndExtra` từ `backend/src/utils/ctutExcelImporter.js` trong `importUsersFromRows`.
   - Mở rộng `coreFieldMap` nhận đủ các cột mới (`dateOfBirth`, `gender`, `citizenId`, `bankAccountNumber`, `bankName`, `bankBranch`, `accountHolderName`).
   - Khi `dryRun: true` (preview): trả về đầy đủ `coreFields`, `extraFields` (`[{ key, label, sampleValues }]`) và gắn `extraData` vào từng dòng trong `rows`.
   - Khi `dryRun: false` (commit): nhận `selectedExtraKeys` và `customLabels` từ `userController.importUsersExcel` (hỗ trợ cả JSON string nếu gửi multipart); lưu vào `extraFields` & `extraFieldLabels` của `User` và đồng bộ sang `StudentWhitelist` / `JudgeWhitelist`.
   - Trong `updateUserProfile`: mở whitelist cho phép Admin cập nhật các trường Kế toán/Định danh mới và `extraFields` / `extraFieldLabels`.
   - Trong `getUserDetail`: bổ sung lookup `competitionId` và `competitionName` cho `relatedProjects`.
   - Bảo vệ dữ liệu nhạy cảm: đảm bảo `GET /users/me` và các endpoint non-admin không để lộ chéo `citizenId`/`bankAccountNumber` của người khác.
2. **Frontend Import & Hiển thị động (`/admin/users`):**
   - **`BulkUserImportModal.vue` & `useAdminUsersStore.js`:** Ở bước Preview, nếu BE trả về `extraFields.length > 0`, hiển thị khối **"Phát hiện X cột bổ sung từ file Excel"** (checkbox lưu từng cột mặc định tick, ô sửa tên hiển thị `label`, giá trị mẫu) và gửi `selectedExtraKeys` + `customLabels` khi bấm Xác nhận nhập.
   - **`AdminAccountsTab.vue`:** Thêm nút dropdown **"Cột bổ sung"** tự gom toàn bộ khóa `extraFields` có trong danh sách người dùng hiện tại (nhãn lấy từ `extraFieldLabels`), cho Admin tick hiện/ẩn trực tiếp thành cột trong bảng và lưu lựa chọn vào `localStorage`.
   - **`AdminUserDetailModal.vue`:** Hiển thị `competitionName` ở `relatedProjects`, `lastLoginAt`, `passwordChangedAt`, thông tin Định danh/Kế toán, và khối **"Thông tin bổ sung (từ Excel)"** cho phép Admin xem/sửa/xóa từng cặp `label: value` rồi lưu lại.
   - **`AdminUserFormModal.vue` & `AdminMentorFormModal.vue`:** Bổ sung section đóng/mở gọn **"Thông tin Định danh, Học hàm/Học vị & Kế toán"** (`dateOfBirth`, `gender`, `citizenId`, `academicTitle`, `academicDegree`, `taxCode`, `bankAccountNumber`, `bankName`, `bankBranch`, `accountHolderName`, cùng các field Mentor đang thiếu: `position`, `bio`, `maxProjects`, `fields`, `availableTimeSlots`).

Kiểm chứng bắt buộc: Chạy `npm run lint` BE, `npm run build` FE (0 errors), xác nhận `splitRowCoreAndExtra` đã được import & sử dụng, và in `git --no-pager diff --stat`."
print 5
"Đóng vai Senior Full-stack Engineer. Thực hiện **Sprint 5: Hoàn thiện Module Nhà tài trợ (Admin CRUD + Import Excel + Export 4 Sheet + Hiển thị Cổng công khai)**.
⚠️ QUY TẮC BẮT BUỘC:
- Giữ nguyên middleware `authenticate` + `checkRole(ADMIN)` trên `backend/src/routes/sponsorRoutes.js:26`. **KHÔNG bỏ auth trên route Admin** — tạo riêng route công khai `/api/v1/public/sponsors` chỉ trả trường an toàn của nhà tài trợ `ACTIVE`.
- Sửa triệt để lỗi crash P0 (`sponsorService is not defined`) và lỗi Sửa lại tạo trùng trên `AdminSponsorsPage.vue`.

1. **Hoàn thiện Backend Nhà tài trợ (`sponsorRoutes.js`, `sponsorController.js`, `sponsorService.js`, `routes/index.js`):**
   - **Import Excel Nhà tài trợ:**
     * `GET /api/v1/admin/sponsors/import-template`: tạo file Excel 2 sheet (`Du_lieu_nhap`, `Huong_dan`) gồm các cột chuẩn (Tên đơn vị, Tên viết tắt, MST tùy chọn, Loại hình, Lĩnh vực, Địa chỉ, Website, Trạng thái, Người đại diện PL, Đầu mối liên hệ, SĐT, Email, Ghi chú).
     * `POST /api/v1/admin/sponsors/import/preview` & `POST /api/v1/admin/sponsors/import/commit`: dùng `ctutExcelImporter` (`splitRowCoreAndExtra`), kiểm tra trùng tên/MST, lưu các cột phát sinh vào `Sponsor.extraFields` & `extraFieldLabels`.
   - **Export Excel thật (xóa stub rỗng):**
     * `exportListExcel` (`sponsorController.js:39-61`): thêm dòng Tổng cộng dùng công thức Excel `{ formula: 'SUM(...)' }`, định dạng `#,##0`.
     * `exportDetailExcel` (`sponsorController.js:62-74`): đổ đầy đủ dữ liệu thật vào đủ 4 sheet (`Thong_Tin_Chung`, `Tai_Chinh_Tai_Tro`, `Quyen_Loi_Nghiem_Thu`, `Lich_Su_Trao_Doi`) có định dạng tiền VNĐ và công thức `SUM(...)`.
   - **Lưu URL khi Upload (`sponsorController.js:33-38`):** Nếu request `uploadLogo` gửi kèm `sponsorId` thì cập nhật luôn `Sponsor.logoUrl`; nếu `uploadDocument` gửi kèm `sponsorCompetitionId` thì push luôn vào mảng `SponsorCompetition.documents`.
   - **API Công khai (Read-only):** Đăng ký `GET /api/v1/public/sponsors` (hỗ trợ query `?competitionId=`) chỉ lấy các nhà tài trợ có `partnershipStatus: 'ACTIVE'`, trả về CHỈ các trường công khai: `_id`, `name`, `shortName`, `logoUrl`, `website`, `type`, `highestTier`, `competitions` (TUYỆT ĐỐI ẩn SĐT, email riêng, ghi chú nội bộ, số hợp đồng, số tiền giải ngân).

2. **Hoàn thiện Frontend Admin Nhà tài trợ (`/admin/sponsors`):**
   - `frontend/src/modules/administration/services/sponsorService.js` & `useAdminSponsorsStore.js`: bổ sung `getPublicSponsors`, `downloadImportTemplate`, `previewImport`, `commitImport` và đảm bảo khớp 100% route BE.
   - `AdminSponsorsPage.vue`:
     * Import đầy đủ `sponsorService` (fix crash P0).
     * Nút header chuẩn `gov-*`: `Nhập từ Excel` (`gov-btn-secondary`), `Xuất Excel` (`gov-btn-secondary`), `+ Thêm nhà tài trợ` (`gov-btn-primary`).
     * Dải 5 KPI (`gov-metric-strip`) đọc đúng tổng lũy kế (`totalCommittedCash`, `totalReceivedCash`, `totalInKindValue`) thay vì đọc sai trường `committedCash` khiến ra `0`.
     * Thanh lọc (Tìm tên/MST, Loại hình, Trạng thái) + Bảng đầy đủ cột + Thao tác `Chi tiết`, `Sửa` (gọi `PUT /:id`, KHÔNG gọi `create` gây nhân bản), `Xóa`.
     * Modal Thêm/Sửa đủ tất cả trường hồ sơ + Upload Logo; Modal Nhập Excel (Tải mẫu -> Upload -> Preview -> Commit).
   - `AdminSponsorDetailView.vue`: nối thật hàm `exportDetail()` (dòng 54–56 hiện đang rỗng) để tải file Excel 4 sheet, kiểm tra đủ 5 tab hoạt động mượt.

3. **Liên kết sang Cổng Công khai (`HomePage.vue` & `PublicCompetitionsPage.vue`):**
   - `frontend/src/modules/public-site/pages/HomePage.vue`: thêm section gọn **"Đơn vị Tài trợ & Đồng hành"** gọi `GET /api/v1/public/sponsors` (chỉ render khi có dữ liệu `ACTIVE`, hiển thị logo, tên, badge hạng tài trợ, click mở website ở tab mới).
   - `frontend/src/modules/public-site/pages/PublicCompetitionsPage.vue`: hiển thị dải logo nhà tài trợ đồng hành tương ứng với từng cuộc thi (khi cuộc thi có nhà tài trợ `ACTIVE`).

Kiểm chứng bắt buộc: Chạy `npm run lint` BE, `npm run build` FE (0 errors) và in `git --no-pager diff --stat`."
print 6
"Đóng vai Senior Full-stack Engineer & UI Designer. Thực hiện **Sprint 6: Hoàn thiện Trung tâm Thống kê YoY, Vinh danh Giảng viên & Nhà tài trợ chuẩn Kế toán (Backend + Excel 6 Sheet + Giao diện đồng bộ CTUT)**.
⚠️ QUY TẮC BẮT BUỘC: Không để bất kỳ tab nào treo "Dữ liệu đang tải...", không để file Excel rỗng. Phải đồng bộ 100% design system CTUT (màu navy `#0B2545`, `gov-panel`, `gov-metric-strip`, `gov-btn-primary`, `gov-btn-secondary`, `AdminSubTabs`).

1. **Sửa logic đếm & hoàn thiện API Backend (`backend/src/services/statisticsService.js`):**
   - **Sửa lỗi `Cố vấn/GV hướng dẫn = 0`:** Hiện tại hệ thống có 15 cố vấn và nhiều dự án đang hướng dẫn nhưng KPI trả về 0. Kiểm tra lại cách đếm `mentors`: tổng hợp từ cả `MentorAssignment` (các trạng thái hoạt động trong năm hoặc đang gắn với dự án thuộc năm đó) VÀ trường `advisorId`/`mentorId` trên `Project` thuộc năm báo cáo (dedup bằng `String(id)` trước `Set`).
   - Đảm bảo trả đầy đủ cấu trúc dữ liệu thật cho cả **6 endpoint**:
     * `overview`: 6 KPI YoY + số người kiêm nhiệm (`dualRoleCount`) + tổng giá trị hiện vật quy đổi.
     * `competitions`: danh sách cuộc thi theo năm (Mã, Tên, Năm/Mùa, Trạng thái, Số dự án, Số giải thưởng, Tổng tiền thưởng).
     * `mentors` (**Vinh danh Giảng viên/Cố vấn**): Mã GV, Họ tên, Học hàm/Học vị, Khoa, Số dự án hướng dẫn (Năm nay vs Năm trước, YoY), Số dự án đạt giải, Giải cao nhất, Điểm/Xếp hạng đóng góp, MST & STK ngân hàng (phục vụ kế toán chi thưởng & hội đồng vinh danh).
     * `judges`: Mã CB, Họ tên, Học hàm/Học vị, Đơn vị, Số hội đồng, Số lượt chấm (Năm nay vs Năm trước), Mức thù lao, Thành tiền dự toán, MST & STK.
     * `students`: MSSV, Họ tên, Lớp, Khoa, Số dự án (Năm nay vs Năm trước), Giải thưởng cao nhất, Tổng tiền thưởng, CCCD & STK (nếu đạt giải).
     * `sponsors` (**Đối soát Kế toán & Vinh danh Nhà tài trợ**): trả 2 khối rõ ràng: (a) Bảng đối soát từng đợt tài trợ trong năm (Cam kết, Thực nhận, Còn phải thu, Hiện vật quy đổi, Số HĐ, Trạng thái giải ngân) và (b) **Bảng xếp hạng Vinh danh Nhà tài trợ** (Tổng giá trị lũy kế, Số năm đồng hành, Hạng tài trợ cao nhất, Đề xuất cấp tri ân).
2. **Viết thật Bộ xuất Excel 6 Sheet có công thức `SUM` (`backend/src/services/statisticsExcelBuilder.js`):**
   - Xóa hoàn toàn code stub hiện tại (chỉ tạo 6 sheet trống 1 dòng).
   - Đổ dữ liệu thật vào đủ **6 sheet** (`Tong_Hop_YoY`, `Cuoc_Thi`, `Vinh_Danh_Co_Van_GV`, `Giam_Khao`, `Sinh_Vien`, `Doi_Soat_Vinh_Danh_Tai_Tro`):
     * Tiêu đề biểu mẫu chuẩn CTUT (Tên trường, Tên báo cáo, Kỳ so sánh Năm X vs Năm Y, Ngày xuất).
     * Header bảng tô nền xanh navy `#0B2545` chữ trắng in đậm, viền ô đầy đủ, auto-fit chiều rộng cột.
     * Định dạng tiền tệ VNĐ `#,##0`, phần trăm `0.0%`.
     * Dòng **Tổng cộng** ở cuối bảng dùng **công thức Excel thật `{ formula: 'SUM(...)' }`** và cột chênh lệch dùng công thức trừ.
     * Khung ký tên cuối mỗi sheet: *Người lập biểu | Phòng Kế hoạch - Tài chính | Trưởng Ban Tổ chức*.
3. **Thiết kế lại Toàn bộ Trang Thống kê (`/admin/statistics`) đồng bộ 100% Admin CTUT:**
   - Hoàn thiện đủ 6 hàm trong `frontend/src/modules/administration/services/statisticsService.js` và bỏ double-unwrap thừa trong `useAdminStatisticsStore.js`.
   - Trong `AdminStatisticsPage.vue`:
     * **Bỏ toàn bộ nút xanh dương/xanh lá lạc tông**, dùng chuẩn header giống `AdminCompetitionsStagesPage.vue`: tiêu đề `"Thống kê, Đối soát Kế toán & Vinh danh"`, mô tả nghiệp vụ, bộ chọn `Năm báo cáo` / `Năm so sánh`, nút `Làm mới` (`gov-btn-secondary`), nút `Xuất Excel báo cáo (6 sheet)` (`gov-btn-primary` có trạng thái đang tải).
     * **Dải 6 KPI YoY chuẩn `gov-panel`:** 4 thẻ đếm số nguyên (Cuộc thi, Sinh viên, Cố vấn/GV, Giám khảo) + 2 thẻ tiền mặt format `VNĐ` (`đ`) kèm dòng phụ giá trị hiện vật quy đổi.
     * **6 Tab hoạt động thật 100% (dùng `AdminSubTabs`, lazy-load dữ liệu khi chuyển tab):**
       1. `Tổng quan YoY`: Bảng đối chiếu tổng hợp toàn hệ thống (Chỉ tiêu | Năm trước | Năm nay | Chênh lệch | % Tăng/Giảm với badge xanh/đỏ/xám/Mới) + khối tóm tắt đóng góp nổi bật (Top Cố vấn & Top Nhà tài trợ).
       2. `Cuộc thi`: Bảng danh sách cuộc thi + lọc trạng thái + dòng tổng dự án & tổng quỹ thưởng.
       3. `Vinh danh Giảng viên`: Bảng xếp hạng Cố vấn/Giảng viên hướng dẫn (có lọc theo Khoa, checkbox `"Chỉ hiện GV có dự án đạt giải"`, cột học hàm/học vị, so sánh YoY, badge đề xuất vinh danh).
       4. `Giám khảo`: Bảng lượt chấm, số hội đồng, ước tính thù lao kế toán, trạng thái đủ MST/STK.
       5. `Sinh viên`: Bảng sinh viên tham gia (lọc Khoa / đạt giải, so sánh YoY).
       6. `Nhà tài trợ (Kế toán & Vinh danh)`: Gồm 2 khu vực rõ ràng — Bảng đối soát thu chi tài trợ theo năm (có dòng Tổng cộng chân bảng) và Bảng Vinh danh Nhà tài trợ theo số năm đồng hành & tổng giá trị lũy kế.
4. **Sửa nốt 2 lỗi nhỏ Dashboard (P2 từ kiểm toán):**
   - Trong `useAdminDashboardStore.js` (dòng 416–420): nối API thật `GET /api/v1/admin/health` thay cho `systemHealth` hardcode và ưu tiên đọc `activeProjectsCount` từ BE.
   - Trong `AdminDashboardPage.vue` (dòng 32): thay tỉ lệ `{{total}}/{{total+completed}}` khó hiểu bằng hiển thị rõ ràng số lượng đang chờ xử lý.

Kiểm chứng bắt buộc: Chạy `npm run lint` BE (0 errors), `npm run build` FE (0 errors), kiểm tra file Excel tạo ra có dung lượng > 15KB (không rỗng), và in `git --no-pager diff --stat`."

## J. Phase 0.1 — Đối chiếu sáu Sprint gốc

Nguồn gốc dùng để đối chiếu là sáu bản Sprint chép nguyên văn dưới mục I của chính tracker. Không có bản riêng `docs/RECOVERY_REQUIREMENTS.md`. Đã rà soát cả sáu bản và giữ nguyên 93 ID cũ. Thêm 23 ID dưới đây, tổng cộng 116 mục theo dõi sau đối chiếu. Một số tiêu chí con vẫn nằm trong cùng ID nghiệp vụ. Ví dụ các cột, bộ lọc và hành vi lưu lựa chọn nằm trong S4-013. S4-017 là cùng biện pháp kiểm soát với S1-001, giữ hai ID để truy vết hai Sprint và dùng chung một bộ test. VERIFIED = 0.

23 ID bổ sung hiện nằm trong bảng C để dùng một nguồn trạng thái.

Xung đột yêu cầu gốc: S2 từng yêu cầu fallback createdAt cho submittedAt, Phase 0.1 đề xuất lưu null cho đề tài chưa nộp. S1 từng muốn suy lịch tổ chức từ ngày đăng ký/bình chọn, trong khi các mốc này có ý nghĩa riêng. S3 muốn gọi Gmail nhập qua form là đã xác thực, trong khi xác thực định dạng không chứng minh chủ sở hữu. S6 đề nghị mức thù lao và trọng số xếp hạng, chưa tìm thấy chính sách phê duyệt. Giữ các yêu cầu chức năng, chờ quyết định về nguồn và ý nghĩa dữ liệu. Mốc >15KB của Sprint 6 là tín hiệu phụ, tiêu chí nghiệm thu là dữ liệu/công thức trong workbook.

## K. Bằng chứng truy vết bổ sung

- **S1.** Điều hướng dùng router → AdminLayout → adminConstants; model/validation/persistence N/A cho breadcrumb. Audit dùng AuditLog.actorId + alias userId, actorEmail/actorRole, formatter đọc summary và tìm mã/tên rồi có fallback ObjectId. Cần đối chiếu producer login/logout và API projection theo từng sự kiện. Cuộc thi trả mốc đăng ký và công bố riêng. competitionService tìm EvaluationRound theo cuộc thi, đối chiếu lại admin list/detail và binding FE bằng fixture không có vòng và nhiều vòng.
- **S2.** projectRoutes/Controller → projectService → Project, ProjectRevision, EvaluationRound, HumanEvaluation và ProjectMilestone. updateProjectRound nhận số currentRound dương và gán nguyên submissionRounds nếu là mảng. Chưa thấy kiểm tra vòng thuộc cuộc thi, thứ tự chuyển hoặc trạng thái trước đó trong hàm này. Test cần kiểm tra contract của route, quyền ADMIN, tham chiếu sai cuộc thi, chuyển hợp lệ và round-trip. Chuỗi cố vấn qua mentorRoutes/Controller/Service và MentorAssignment, phía Admin qua adminService/useAdminMentorAssignmentsStore/AdminMentorAssignmentsPage. Vinh danh cá nhân hiện có MentorProfilePage → mentorService → GET /mentors/me/honor-history → HonorHistory.
- **S3.** RewardClaim có Student save/read và Admin list/review qua rewardClaimController/service; kiểm tra fallback giữa claim và Project.award trên fixture claim cũ. News controller sắp theo isPinned/pinnedAt ở Admin/Public. Route nhanh thực tế PATCH /news/:id/pin, có ADMIN; contract gốc ghi /admin/news/:id/pin, ưu tiên dùng route đang mount nếu consumer đã gọi đúng. Notification controller lọc recipientId hoặc userId và có áp recipientRole ở một số thao tác; list sắp createdAt, chưa thấy model/route pin. Cần fixture nhiều người nhận và đổi vai trò. Voting chỉ ghi voterEmail từ req.user trong castVote, không có bằng chứng xử lý Gmail nhập tay ở trang hiện hành; unique index theo projectId+voterKey, số liệu campaign đếm theo projectIds. Chốt policy trước khi nối form hay thay index.
- **S4.** Bộ nhập dùng Admin route → userController.importUsersExcel → userService.importUsersFromRows → splitRowCoreAndExtra. Allowlist không có ADMIN. Preview dùng dryRun, commit gửi selectedExtraKeys/customLabels từ BulkUserImportModal qua store, ghi User và cập nhật whitelist ở nhánh tương ứng. String.trim ở service không khôi phục số 0 nếu Excel parser đã nhận kiểu số; nghiệm thu phải so sánh ô text và ô dạng số có format, preview, commit và re-export. Admin detail loại trường mật khẩu/token bằng projection âm; ưu tiên DTO cho trường tài chính theo quyền khi quy định được chốt. /users/me và /users/profile/me lấy đối tượng hiện tại từ middleware authenticate; các projection public cần test riêng. Axios client chính có refresh interceptor; rubricService tạo client khác, cần kiểm tra 401 và làm mới đồng thời.
- **S5.** ADMIN router → sponsorController → sponsorService/ExcelJS → Sponsor/SponsorCompetition/SponsorDeliverable/SponsorContactLog. POST tạo, PUT /:id sửa, DELETE /:id xóa. Trang Admin gọi sai hoặc thiếu service ở các handler đã ghi D. Multer dùng thư mục theo cwd, app phục vụ theo đường dẫn tương đối với backend; cùng trỏ tới thư mục backend/uploads nếu khởi chạy từ backend. Hai endpoint upload trả URL, chưa cập nhật model khi gửi ID. Public projection mới đang thiếu. Cần fixture nhà tài trợ liên kết nhiều cuộc thi và kiểm tra xóa bảo toàn liên kết, hợp đồng.
- **S6.** Tất cả GET /admin/statistics/* có authenticate + ADMIN. Controller đọc year, overview/export đọc compareYear; năm sai được fallback theo Number và năm hiện tại. Payload API JSON là {success,data}. overview trả object KPI; competitions trả Competition[]; mentors trả MentorAssignment[]; judges trả HumanEvaluation[] SUBMITTED; students trả Project[]; sponsors trả SponsorCompetition[]. Năm tab chi tiết cần DTO khác bản ghi thô. Frontend service hiện chỉ overview; store/page đang đọc overview cho tab cuộc thi, GET export-excel đi trực tiếp qua httpClient với blob. Backend health route hiện có; store còn systemHealth tĩnh. Model ghi trạng thái và tham chiếu, thống kê chỉ đọc nên mutation/persistence của thao tác tab là N/A. Cần kiểm tra contract/permission và so sánh nguồn dữ liệu từng tab với workbook.

## L. Consumer chấm điểm

| Consumer | File / symbol | Nguồn | Rủi ro và sửa tối thiểu |
|---|---|---|---|
| Judge workspace | evaluatorService, EvaluatorAssignmentsView/EvaluatorWorkspaceView | HumanEvaluation + Round/Rubric | Giữ hợp đồng draft/submit; xác minh owner phiếu và phép tính finalScore. |
| Admin phân công/chấm | adminEvaluationService.assignJudgeToProject, listRoundAssignments, listEvaluations; scoreOverrideService, appealService | HumanEvaluation; cập nhật Project.finalScore ở luồng chỉnh điểm/phúc khảo | Tái sử dụng tổng hợp chuẩn khi chính sách phạm vi điểm đã rõ. |
| Ranking | adminEvaluationService.getRoundResults | HumanEvaluation theo evaluationRoundId | Xếp thứ tự theo điểm rồi mã; cần chốt xử lý đồng hạng và mẫu số khi thiếu phiếu. |
| Công bố và chuyển vòng | evaluationRoundService.publishRound; projectService.updateProjectRound | HumanEvaluation SUBMITTED cho điểm; Project.currentRound/submissionRounds cho chuyển | publishRound ghi điểm của vòng vào Project.finalScore; cần vòng đích thuộc cuộc thi và chốt ý nghĩa điểm cache. |
| Chi tiết đề tài | projectService, nhánh chi tiết Admin và kết quả đề tài | HumanEvaluation, Project.finalScore | So sánh điểm theo vòng với điểm cache khi qua nhiều vòng hoặc phúc khảo. |
| Giải thưởng / nhận thưởng | projectService cập nhật award; rewardClaimService | Project.award, RewardClaim; quỹ dự kiến nằm trong Competition | Giải đã duyệt và quỹ dự kiến là hai đại lượng; giữ nguồn riêng và đối chiếu dữ liệu claim cũ. |
| Public results | publicResultsController.listResults/getResultByCompetition, ResultsPage | Project.award và trạng thái/mốc công bố Competition | Kiểm tra không lộ kết quả trước công bố; giữ projection. Không suy hạng giải từ điểm thô. |
| Vinh danh | mentorService.getHonorHistory/createHonorHistory; mentor profile và admin mentor store | HonorHistory; bảng thống kê vinh danh chưa hoàn chỉnh | Chốt quy tắc xếp hạng trước khi nối dữ liệu giải đã duyệt và phân công. |
| Statistics/Dashboard | statisticsService.overviewStats/judgesStats, adminDashboardService | HumanEvaluation và Project.award | Phân biệt lượt chấm, hội đồng, người duy nhất và năm nghiệp vụ. |
| Excel | rubricExportController.handleExportRubricExcel, adminExtraExportController; statisticsExcelBuilder | Hai nhánh đầu HumanEvaluation; thống kê hiện không đọc dữ liệu | Dùng chung DTO theo phạm vi báo cáo; test công thức và sheet. |
| Legacy và adapter | evaluationService.assignJudge/submitScore, các truy vấn summary; evaluationMigrationService | EvaluationSubmission; adapter đồng bộ HumanEvaluation | Lỗi đồng bộ được log, có thể để kết quả tách nguồn. Giữ API và dữ liệu lịch sử, xác minh chênh lệch với dữ liệu cô lập trước mọi migration. |

Điểm cần quyết định: evaluatorService tổng hợp khi submit theo vòng, publishRound cũng theo vòng, trong khi appealService và scoreOverrideService truy vấn phiếu SUBMITTED theo projectId. Một dự án nhiều vòng có thể nhận giá trị Project.finalScore khác nhau tùy thao tác cuối. Đề xuất xác định vòng được công bố là nguồn tính điểm hiển thị, lưu giá trị điểm theo vòng trong nguồn hiện có và chỉ dùng Project.finalScore theo hợp đồng đã chốt.

## M. Containment bảo mật và điều kiện kiểm thử

- Snapshot: git log --all cho đường dẫn backend/db-snapshot trả 8 commit, từ a5664ac tới 98fc451, ngày 2026-11-27. Các quy tắc ignore hiện có cho db-snapshot/ và backend/db-snapshot/ không hủy theo dõi index. Sau phê duyệt, giữ bản local, kiểm tra bản sao bảo mật, bỏ index đúng đường dẫn và xác minh bản local vẫn còn. Tách riêng rà soát refs/remote, quyền đọc, forks/clones, cache và bản sao đã phát hành với quản trị Git. Nếu xác nhận chia sẻ dữ liệu thật ngoài phạm vi, báo đầu mối an toàn dữ liệu để khoanh vùng, đánh giá nghĩa vụ thông báo và thu hồi/đổi bí mật có liên quan. Việc ngừng track không loại lịch sử hoặc clone cũ. Tạo fixture giả có quan hệ nhiều collection và không chứa hash/dữ liệu cá nhân thật; rà script handover/import/export để xác nhận đường dẫn và loại snapshot trước khi đổi. Không truy cập remote, đọc giá trị snapshot hoặc thay index trong lượt này.
- Tệp tài trợ: logo/tên/website đã duyệt có thể public; hợp đồng, chứng từ, tài liệu kế toán lưu ngoài vùng static. Tái dùng sponsorRoutes/Controller/Service với route tải có auth và kiểm tra quyền trên hồ sơ liên kết, projection không trả đường dẫn filesystem. Kế hoạch cho URL lịch sử cần ưu tiên giữ bản gốc và cập nhật liên kết có kiểm soát sau phê duyệt. Không tắt vùng static ảnh công khai.
- Dev phục vụ phát triển, Test là MongoDB instance/namespace độc lập chỉ chứa dữ liệu giả với credential không truy cập operational, Operational dùng quan sát chỉ đọc khi được phép. Test dùng Redis riêng có thể bật/tắt, SMTP sink hoặc mock, cloud storage/test directory riêng, token cấu hình test. Xác nhận URI/test credentials và chặn mail/storage production trước khi chạy app. Không thay .env.
- Inventory: backend/tests/evaluator.test.js chỉ Supertest health và require app; require app cũng nạp cấu hình, tạo thư mục upload qua sponsor router. test-integration.js đặt URI test qua testDatabaseGuard và gọi dropDatabase ba vị trí; test-mail.js gửi mail. smoke-test.js nạp cấu hình test riêng nhưng cần duyệt toàn bộ side effects trước khi chạy. thunder-tests.json, test_public_api.js và họ verify-e2e/verify-handover chưa xác minh toàn bộ thao tác ghi và môi trường đích. Lượt này dùng đọc source/Git, không chạy các script trên.
- Sau khi có Test: positive và negative cho từng route; 401/403 và object/field-level với tài khoản Admin, Student, Mentor, Judge; kiểm tra dữ liệu sau reload; browser theo event/filter/tab/modal; Excel đọc lại bằng ExcelJS, ô text giữ số 0, formula và dòng tổng; BullMQ thử queued/fallback, retry và một tác vụ trùng để quan sát idempotency; đối chiếu dữ liệu giữa vai trò. Điều kiện nghiệm thu đầy đủ còn BLOCKED vì chưa xác nhận môi trường và quyết định nghiệp vụ.

## N. Backlog theo lát cắt và điều kiện quay lui

| Task / mức / yêu cầu | Nguyên nhân → kết quả dự kiến; phạm vi tối thiểu | Dependency, nghiệm thu và quay lui |
|---|---|---|
| P1-01 / P0 / S1-002 | Snapshot tracked → ngừng tracking bộ snapshot vận hành và giữ local; .gitignore/index nếu cần, rà script sync handover. | Phê duyệt chủ dữ liệu trước; kiểm thử dữ liệu mẫu export/import trên Test, xác minh tên đường dẫn bị ignore và local còn đủ. Dừng khi có script phụ thuộc chưa chuyển. Không dùng rollback để công khai lại dữ liệu. |
| P1-02 / P0 tiềm năng / S5-006/019/020 | Tài liệu đi qua static → tải có quyền và liên kết hồ sơ; sponsorRoutes, sponsorController, sponsorService; sửa app.js chỉ nếu cần thay scope đường dẫn cũ. | Chốt phân loại và quyền. Admin được tải đúng hồ sơ, khách và vai trò sai bị từ chối, ID sai trả lỗi, logo vẫn hoạt động. Giữ bản gốc; quay lui mã nếu lỗi nhưng duy trì chặn truy cập tài liệu riêng. |
| P1-03 / P1 kiểm chứng / S1-001, S4-014/017 | Import allowlist đã có, detail chưa có DTO theo quyền tài chính → kiểm thử trước, chỉ sửa userService/userController/route đang mount khi phát hiện vi phạm. | Chốt quyền kế toán. Admin import vai trò đúng, file chứa ADMIN bị từ chối, non-admin không thấy trường ngoài quyền và self-profile hợp lệ. Giữ contract hợp lệ; không rollback guard ADMIN. |
| P1-04 / P1 / S1-012–015 | Inline nuốt lỗi audit → kiểm chứng hai chế độ, sau đó điều chỉnh queueService và processor/caller tương ứng nếu cần. | Cần Redis và sink test; thử thành công, lỗi tạm thời, retry, không ghi trùng và kiểm tra quyền đọc audit. Quay lui thay đổi dispatch khi ảnh hưởng mutation, giữ khả năng đối soát. |
| R-05 / P1 / S2-004/008/013 | Fallback thời điểm và thiếu kiểm vòng → projectService, validation/controller và modal hiện có. | Chốt chuyển vòng; test nháp/nộp lại/vòng sai cuộc thi, Admin và 403. Quay lui theo slice, giữ dữ liệu trạng thái cũ. |
| R-06 / P1 / S2-006, S6-004 | Điểm cache có nhiều phạm vi → thống nhất contract điểm theo vòng sau chốt; evaluator/round/appeal/override services hiện có. | Cần fixture nhiều vòng, phúc khảo, phân quyền scoring và đối chiếu ranking/export. Chưa chạy migration; rollback mã và giữ collection lịch sử. |
| R-07 / P1 / S4-001–020 | Excel và dữ liệu tài chính thiếu chứng cứ đầu cuối → parser/service/store/modal hiện có. | Sau P1-03; test preview/commit, lỗi từng dòng, role và ô định danh text/numeric. Quay lui UI/parser khi lệch contract; bảo toàn bản ghi đã nhập. |
| R-08 / P1 / S3-001–019 | Phiếu gắn theo project, pin Notification thiếu → triển khai riêng slice giải thưởng, voting, news và notifications trên route/service/store hiện có. | Chốt chính sách phiếu và đối soát. Test quyền claim, tranh chấp đồng thời, scope theo người nhận và public pin. Rollback từng slice, bảo toàn phiếu cũ. |
| R-09 / P1 / S5-001–022 | Handler lỗi và import/export/public mới thiếu → trang/store/service Sponsor, sponsor routes/controllers hiện có. | Sau P1-02; test CRUD, duplicate, 403, projection và workbook 4 sheet. Quay lui UI/API riêng, giữ hồ sơ và giao dịch đã ghi. |
| R-10 / P1 / S6-001–022 | KPI và tab thiếu DTO/dữ liệu → statisticsService/controller/builder, Admin page/store/service. | Sau R-06/09 và chốt năm/KPI/tài chính. Test sáu API, năm chênh lệch, 403 và workbook khớp API. Quay lui consumer nếu contract thay đổi, giữ route cũ trong thời gian tương thích. |
| R-11 / P2/P3 / S1-003–007, S6-014/015 | Điều hướng và health/pending chưa nghiệm thu → AdminLayout/adminConstants và Dashboard store/page. | Kiểm tra deep link, keyboard, menu theo vai trò, lỗi health và số pending. Quay lui phần UI độc lập nếu phá điều hướng. |

Phase 1 chỉ sẵn sàng sau khi chốt P1-01/P1-02 và xác nhận môi trường Test. Phạm vi dự kiến ở bốn task P1, từng task chỉ sửa sau khi có bằng chứng hoặc quyết định liên quan. Mốc nghiệm thu chung gồm chứng minh snapshot không còn ở index nhưng còn bản local bảo mật, tài liệu tải đúng quyền, import không tạo ADMIN, audit có hành vi lỗi/ghi lại đã kiểm thử, lint không tăng lỗi và không phát sinh ghi vào operational.

## O. Phần chưa hoàn thành và Git cuối lượt

Chưa có bản yêu cầu chuẩn tách riêng. Truy vết đã bổ sung theo nhóm nghiệp vụ và các lát cắt có phát hiện; các mục NOT_AUDITED và tầng chi tiết ở từng ID vẫn cần điền. Runtime MongoDB, Redis, browser, phân quyền chéo, dữ liệu lịch sử, đối soát tài chính và workbook Sponsor vẫn chưa nghiệm thu. Không mở server, worker, không chạy seed/import/migration, không thay dữ liệu. Chỉ cập nhật tracker. Tracker chưa được Git track nên git diff --stat thông thường trống; dùng git diff --no-index --stat -- NUL docs/RECOVERY_TRACKER.md để đo tệp mới.

Ma trận sau kiểm tra: 116 ID duy nhất, gồm 41 IMPLEMENTED_UNVERIFIED, 5 BROKEN, 31 PARTIAL, 25 NOT_AUDITED, 11 MISSING, 2 BLOCKED và 1 CONTRACT_MISMATCH. VERIFIED = 0.
Git cuối lượt: git status --short --untracked-files=all chỉ có ?? docs/RECOVERY_TRACKER.md. Diff staged và unstaged của tệp tracked đều trống. Diff no-index của tracker là 1 tệp mới, 463 dòng.

## P. Phase 1 — Security & Data Integrity Recovery

Ngày 2026-12-02, nhánh dev, HEAD 9a45f6c. Giữ nguyên 116 ID và nội dung Sprint gốc. Trạng thái nghiệm thu ở đây cập nhật kết quả lịch sử trong ma trận. Phase 1 hoàn tất một phần: 3 lát cắt có thay đổi, 1 được nghiệm thu, 1 ID chuyển VERIFIED. Ba nhóm kiểm chứng runtime còn chặn nghiệm thu.

| Task | ID / trạng thái hiện tại | Nguyên nhân và thay đổi | Bằng chứng và kết quả |
|---|---|---|---|
| P1-01 | S1-002 VERIFIED cho containment index | Snapshot đã tracked trước khi ignore. Không thấy script handover hiện tại phụ thuộc đường dẫn này; sync-handover-db dùng tệp SiteContent riêng. Xác nhận 37 tệp local khớp HEAD trước và sau khi chạy git rm --cached đúng phạm vi. Không đổi ignore snapshot. | PASS: git ls-files 0, local 37/37 theo hash, ignore hoạt động, staged đúng 37 deletion index. Index ban đầu trống. Lịch sử và remote cũ vẫn có thể chứa dữ liệu; chưa xác minh chia sẻ ngoài phạm vi. |
| P1-02 | S5-006/019/020 IMPLEMENTED_UNVERIFIED | sponsorRoutes/Controller/Service tách đích public logo và đích private document. Tài liệu yêu cầu sponsorCompetitionId, liên kết theo subdocument ID, tải qua route Admin với lookup theo hồ sơ. Logo có sponsorId thì lưu logoUrl. app.js chặn thư mục sponsors cũ trừ ảnh khớp logo DB và không khớp tài liệu được ghi nhận. Frontend detail tải blob bằng Axios đã gắn auth. | 5 kiểm tra service với query thay thế PASS: resolve tài liệu, ID sai, thiếu tài liệu, không cho tài liệu đi qua logo legacy, logo legacy hợp lệ. HTTP permissions, tải lên MongoDB, browser và phân loại URL legacy thực tế BLOCKED. |
| P1-03 | S1-001/S4-017 IMPLEMENTED_UNVERIFIED; S4-014 PARTIAL | Giữ allowlist hiện có. Role được normalize trước lookup, gán từ coreData, extra fields nằm trong object riêng. Self-profile dùng user từ auth, admin detail dùng route riêng. | 8 kiểm tra service với dữ liệu giả PASS: ba biến thể ADMIN bị từ chối ở preview và commit trước lookup tài khoản, Student/Judge preview giữ đúng role dù extra chứa tên gần systemRole. Commit hợp lệ, Excel endpoint, projection và HTTP theo vai trò BLOCKED. Không thay đổi userService. |
| P1-04 | S1-012 PARTIAL; S1-013–015 giữ trạng thái trước | queueService trả ok và lỗi phân biệt khi chạy inline. Audit processor dùng ID ổn định qua retry với upsert chỉ insert, giữ actor name/role. AuditLog và writer trực tiếp ghi actorName. Logout lấy actor từ refresh token thực sự bị thu hồi, giữ response public hiện có; thu hồi mọi phiên chỉ khi token gửi lên vẫn thuộc phiên hiện hành. Không tìm thấy caller sản phẩm của logAuditActions ngoài wrapper; login/logout dùng writer trực tiếp. | PASS ở fallback với Redis tắt và mock persistence: ghi mới, cùng eventId không tăng số dòng, lỗi trả AUDIT_WRITE_FAILED. Redis retry thật, audit API, actor khi login/logout và xử lý labels/summary/target chưa nghiệm thu. |

### Giới hạn, rủi ro và quay lui

- Tài liệu legacy không khai báo trong DB bị chặn ở URL cũ. Những logo lịch sử có URL lưu theo dạng khác hoặc không liên kết có thể cần inventory trước triển khai. Không di chuyển tệp hay đổi URL lịch sử. Download legacy cần subdocument hiện hữu, tên tệp an toàn và đường dẫn nằm đúng thư mục. Khi persistence trả lỗi xác định thì dọn tệp mới; khi mất kết nối làm kết quả ghi không chắc chắn, giữ tệp private và log ID để đối soát. Quay lui mã cần giữ chặn static tài liệu riêng và bảo toàn tệp.
- Audit: ID được tạo tại dispatch và giữ ổn định trong retry của job; caller gửi lại cùng sự kiện phải cung cấp lại cùng eventId. Chưa chạy Mongo/BullMQ thật để nghiệm thu đồng thời. Quay lui dispatch độc lập nếu có lỗi, giữ log đã ghi. Không thay fail-open của nghiệp vụ chính hoặc các queue email/cloud.
- P1-01 không quay lui bằng cách tái công khai snapshot. Việc xử lý refs/remote phải được cấp thẩm quyền riêng. Chưa xác nhận được nguồn dữ liệu sản xuất hay chủ thể từng truy cập Git.
- Không thấy biến URI test chuyên dụng trong tiến trình shell. Chưa xác minh Mongo test cô lập, credential không truy cập operational, Redis namespace riêng, SMTP sink và thư mục upload test. Không mở ứng dụng hay worker, không kết nối MongoDB, không chạy seed/migration/dropDatabase. Lần đầu thử audit dùng config Redis mặc định và nhận kết quả dạng queued thay vì inline; có thể đã ghi một job tổng hợp vào Redis mặc định. Chưa xác định worker khác có tiếp nhận không. Lần thử này không dùng dữ liệu cá nhân, không gửi email và không dùng làm bằng chứng nghiệm thu. Đã thử lại với REDIS_QUEUE_ENABLED=false, mock write và Mongo readyState=0.

### Bằng chứng lệnh

- frontend npm.cmd run lint → 1: đúng 4 lỗi baseline, 3 no-undef Sponsor CRUD và 1 duplicate key Users store.
- backend npm.cmd run lint → 0: 43 warning baseline, 0 error.
- frontend npm.cmd run build -- --outDir ../node_modules/.cache/sess-phase1-build → 0.
- Node stdin với stub model, dotenv bị chặn → import 8 case PASS; sponsor 5 case PASS trước lần audit dùng Redis mặc định. Node stdin thử lại audit với Redis tắt → 0, PASS.
- git diff --check và git diff --cached --check → 0. Staged chỉ 37 deletion index (20.289 dòng), local snapshot vẫn 37/37. Unstaged 14 tệp, 247 thêm / 54 xóa. Tracker untracked. Không commit/push.

Trước Phase 2 cần nghiệm thu HTTP và browser của Sponsor, thử thật import/quyền theo trường và xác minh Redis retry/audit identity trong môi trường Test cô lập. Phase 2 dự kiến xử lý mốc nộp, invariant chuyển vòng và hợp đồng điểm theo vòng sau khi chốt các rule tương ứng.


## Q. Phase 1.1 — Test isolation & security acceptance

### Redis incident — NOT_CONFIRMED

Lệnh Node qua stdin ở Phase 1, ngày 2026-12-02 theo phiên làm việc, gọi enqueueAuditBatch với một sự kiện LOGOUT tổng hợp, không có actor hay dữ liệu vận hành. Event ID tổng hợp kết thúc bằng 0002 (24 ký tự hex). Không có timestamp chính xác hoặc BullMQ job ID vì lệnh giả định kết quả inline và dừng khi đọc result.inserted. Code queue dùng sess-audit-queue, tên job batch-write, prefix mặc định BullMQ bull; worker có thể nhận là audit worker và đích ghi là audit_logs của MongoDB mà worker kết nối. Phản hồi thử phù hợp với nhánh queued nhưng không giữ object để xác nhận. Có tiến trình Memurai và mongod trên máy; chưa xác nhận Redis đích, worker xử lý, hoặc bản ghi MongoDB. Không có truy cập Redis/MongoDB trong Phase 1.1. Nếu cần xác minh, ưu tiên log có sẵn từ quản trị viên. Cần phê duyệt riêng trước khi dùng quyền chỉ đọc trên instance đã xác định để kiểm tra metadata của đúng job/event trong cửa sổ thời gian hẹp. Không xóa, retry hoặc drain.

### Môi trường và guard

- **MongoDB — BLOCKED.** Modern server dùng MONGO_URI, đường cũ dùng MONGODB_URI. Chưa có biến URI Test chuyên dụng hoặc bằng chứng instance hiện chạy dành riêng cho test. Guard hiện có chặn dotenv và kiểm tra tên database; tên không xác minh quyền credential. Script integration vẫn gọi dropDatabase nên chưa chạy.
- **Redis — BLOCKED.** Memurai đang chạy chưa được định danh là test. Cần endpoint độc lập, worker chỉ trỏ Test MongoDB và namespace riêng. Prefix hay chỉ số logical DB riêng không đủ. Không dùng endpoint mặc định.
- **Email/upload — BLOCKED cho bài test có side effect.** Cần SMTP sink hoặc transport mock, không có credential thật, thư mục upload riêng không trùng thư mục vận hành và cloud giả lập hoặc tắt.
- **Kiểm thử offline — PASS.** Node riêng với dotenv bị chặn, REDIS_QUEUE_ENABLED=false, Mongo buffering tắt, kết nối socket outbound bị chặn và thao tác ghi được thay thế trong tiến trình. Thử guard thiếu URI và tên database sai, audit redaction, từ chối ID multipart dạng mảng, audit inline thành công, lặp event và lỗi.
- **Chuẩn bị trên Windows.** Cung cấp MongoDB Test riêng với DB sess_integration_test, user chỉ có quyền trên DB này và fixture giả; đặt SESS_INTEGRATION_MONGO_URI trong PowerShell test qua cơ chế quản lý secret. Cung cấp Redis instance test chạy cổng riêng và xác nhận worker vận hành không thể kết nối. Dùng fixture upload trong thư mục Test riêng, SMTP sink và cloud tắt. Không truyền secret qua chat, tracker hay Git. Chỉ dọn bản ghi/file theo ID của lần kiểm thử, không dùng script dropDatabase.

### Review và thay đổi

Đã review 14 tệp Phase 1: backend/.gitignore, app.js, authController, sponsorController, AuditLog, sponsorRoutes, authService, queueService, sponsorService, tokenService, utils/audit, auditProcessor, AdminSponsorDetailView và frontend sponsorService. Kiểm tra luồng public/legacy, kiểm tra ID và liên kết tài liệu, token thu hồi, actor, retry, trạng thái dispatch và hợp đồng frontend. Không có tệp test/config mới.

- Sponsor: khôi phục chuỗi tiếng Việt bị thay bằng dấu hỏi ở sponsorRoutes, sponsorController, sponsorService và AdminSponsorDetailView. Sponsor service từ chối ID không phải chuỗi trước khi chuẩn hóa. Giữ auth và download contract. Còn cần kiểm tra alias/static, thư mục symlink/junction, logo legacy và lỗi ghi không rõ kết quả trên cấu hình triển khai thực tế; không di chuyển file.
- Audit: Admin updateUserProfile có thể chuyển trường định danh/tài khoản và extraFields vào newValues. utils/audit lọc khóa nhạy cảm từ object dữ liệu trước khi ghi; queueService chỉ chuyển metadata actor cần thiết và lọc oldValues/newValues trước dispatch; auditProcessor áp dụng cùng bộ lọc cho job cũ. Không sửa log lịch sử hoặc đảm bảo lọc được bí mật nhúng trong free text. Rollback hiển thị/contract riêng nếu cần, giữ ranh giới thông tin nhạy cảm trong log. Dedupe dùng unique _id và insert-only upsert; cạnh tranh thực tế chưa được kiểm chứng.
- Import: cùng service role guard cho preview/commit, dữ liệu extra nằm riêng. Chưa có bằng chứng runtime cho projection, Excel endpoint và persistence whitelist. Không sửa import role.

| Slice | Kỳ vọng / thực tế | Nghiệm thu |
|---|---|---|
| P1-01 / S1-002 | Index 0 và local 37/37 trước và sau Phase 1.1. | PASS, giữ VERIFIED. |
| P1-02 / S5-006/019/020 | Kiểm tra lỗi ID offline PASS; quyền download, tài liệu không thuộc hồ sơ, upload/link, blob và logo cần HTTP/browser trên môi trường Test. | Runtime BLOCKED, giữ IMPLEMENTED_UNVERIFIED. |
| P1-03 / S1-001, S4-014/017 | Bằng chứng service Phase 1 giữ nguyên; Excel thật, field-level authorization, self-profile, public projection và persistence chưa chạy. | Runtime BLOCKED, giữ trạng thái hiện tại. |
| P1-04 / S1-012–015 | Offline redaction, lặp event và fallback failure PASS; Redis live, retry, đồng thời, actor và quyền audit chưa chạy. | Runtime BLOCKED, giữ trạng thái hiện tại. |

Browser manual: trên hệ Test, Admin mở hồ sơ tài trợ và tab tài chính, tải tài liệu và đối chiếu file. Lặp với phiên đã hết hạn để kiểm tra thông báo lỗi; kiểm tra logo từ phiên Public và quyền từ chối ở các vai trò còn lại qua API. Không dùng link hoặc fixture vận hành.

### Hồi quy và Phase 2

Frontend lint exit 1, đúng 4 lỗi baseline. Backend lint exit 0, 43 cảnh báo baseline. Frontend build exit 0, output trong node_modules/.cache/sess-phase11-build. Node stdin kiểm thử offline exit 0. Phase 2 NOT_READY cho đến khi đủ Test MongoDB/Redis, mail/upload cô lập và hoàn thành các ca bắt buộc. Cần chốt mốc nộp khi chưa nộp, điều kiện chuyển vòng và phạm vi điểm cache theo vòng trước khi triển khai Phase 2. Không commit/push hoặc mở dịch vụ.


## R. V3.0 — Recovery & release readiness, 02/12/2026

CURRENT_TASK: hoàn thiện các lát cắt ưu tiên đã chứng minh được, kiểm tra hồi quy và chuẩn bị môi trường test để tiếp tục nghiệm thu. Đích chốt dự án 04/12/2026. Trạng thái hiện tại NOT_READY. Giữ 116 ID và nội dung Sprint gốc. S1-002 vẫn là ID duy nhất VERIFIED; 115 ID chưa đủ điều kiện VERIFIED, không đánh đồng với thiếu source. Chưa xác lập tổng P0/P1 toàn hệ thống mới.

| ID | Nguyên nhân / thay đổi thực tế | Bằng chứng và trạng thái |
|---|---|---|
| S4-002, S5-002/003/004/012 | Sửa 4 lỗi lint cũ ở AdminSponsorsPage/useAdminUsersStore. Tách POST tạo khỏi PUT sửa, hạn chế gửi trường form, trạng thái lỗi và chặn submit kép. | Frontend lint sạch. CRUD UI chưa kiểm thử trình duyệt, IMPLEMENTED_UNVERIFIED. |
| S1-010/011/016 | Competition model/validation/service và Admin store giữ lịch tổ chức, hạn nộp và lịch công bố riêng. Danh sách dùng counts trả về, Header dùng dữ liệu vòng hoặc count. Bỏ ngày giả trên homepage. | Lint/build PASS; fixture cạnh biên, chức năng tạo/sửa qua HTTP và lựa chọn lịch còn cần test. |
| S2-004 | projectService dùng lastSubmittedAt hoặc thời điểm revision thực, không dùng createdAt. Admin hiển thị chưa nộp hoặc thiếu mốc. Frontend revision không dùng ngày tạo thay ngày nộp. | IMPLEMENTED_UNVERIFIED. Cần ca nộp/nộp lại, dữ liệu cũ và tải lại trang. |
| S2-006/008/013 | HumanEvaluation tổng hợp SUBMITTED theo vòng công bố; thu hẹp tóm tắt và revision với người chưa nhận lời mời. Cache Project.finalScore có publishedScoreRoundId; cập nhật chỉ khi đúng vòng đã công bố. Phúc khảo điều chỉnh cần vòng xác định. Chuyển vòng kiểm tra cuộc thi, trạng thái, trùng, bảo toàn hồ sơ cũ. | Local Test Mongo PASS: điểm công bố 4, vòng chưa công bố có điểm 10 không ghi đè cache, outsider bị từ chối. Điều kiện thể lệ, modal chuyển vòng, cạnh tranh nộp/chốt/phúc khảo và aggregate theo luật giải còn PARTIAL. |
| S3-001–004 | rewardClaimService fallback hạng, tên và số tiền từ giải đã gán, giữ giá trị 0. Public results chỉ đọc điểm từ vòng công bố và bỏ dự án nháp. | Chưa thử end-to-end Student/Public/Admin. |
| S3-010/011/013–016/019 | Notification broadcast cho Admin có tùy chọn ghim, lưu và sort trong inbox theo recipient scope hiện hành. Banner PinnedNewsBanner.vue dùng dữ liệu tin công khai, tối đa 2, dùng lại ở Student, Advisor, Judge. Đây là tệp source mới duy nhất nhằm tránh ba implementation banner. | Lint/build PASS; chưa nghiệm thu inbox, badge, đổi vai trò và hành vi đóng banner qua browser. |
| S5-001–004/007–016/017/018/021/022 | Sponsor admin CRUD cơ bản, nguồn KPI tiền từ liên kết, mẫu 2 sheet, preview/commit dùng cùng parser/validator, giữ số 0 ở ô text, kiểm tra trùng và extra labels. Workbook detail đổ đủ 4 sheet, list tài chính dùng SUM, nối nút và sửa AdminSubTabs. GET /public/sponsors chỉ ACTIVE với projection và competition public; nối Homepage và Competition Detail. | PASS đọc lại workbook mẫu, preview/commit mô phỏng và workbook 4 sheet, công thức SUM. Local Mongo PASS projection. Supertest cô lập dùng token do service phát: guest 401, student/mentor/judge 403, admin đi tới kiểm tra ID 400. Chưa nghiệm thu browser, upload/link/static legacy, commit import thật, phân trang, biểu mẫu đầy đủ và logo upload từ UI. |
| S6-001–007/013/014/016/017/020/021 | Nối sáu tab thống kê với endpoint đúng, bỏ unwrap hai lần, guard chống response cũ, nối ?tab=mentors, dùng gov-* và AdminSubTabs. Trả DTO đã chọn trường. Sheet dùng cùng service với API, dữ liệu thật từ truy vấn, công thức chênh lệch/SUM, khung ký. Admin health đọc health API. Nhãn Overview phản ánh chỉ tiêu hiện tính: chủ đề tài và lượt phân công/lượt chấm. | PASS ExcelJS fixture đọc lại đủ 6 sheet, dữ liệu và công thức. PARTIAL: chưa có headcount theo thành viên đủ điều kiện, lọc/xếp hạng vinh danh đầy đủ, chính sách tài chính hoặc đối chiếu workbook với dữ liệu thật đã nghiệm thu. |
| S1-012–015 / P1-04 | Kiểm chứng trên MongoDB Test với Redis tắt và event giả. | Bốn delivery đồng thời chỉ ghi một audit record, không lưu trường passwordHash giả. Redis retry thật và actor login/logout chưa nghiệm thu; không nâng VERIFIED. |

### Môi trường và kiểm thử

- Windows có MongoDB 8.2. Đã dùng riêng tiến trình loopback cổng 37917, thư mục cache ngẫu nhiên và xác thực. Credential Test chỉ có readWrite trên sess_integration_test. Guard chặn dotenv và xác minh DB đích; test kiểm chứng thao tác fixture trong DB Test và từ chối đọc admin. Dọn bằng ID, dừng đúng process đã tạo. Không drop/seed/migration.
- Memurai: thử instance riêng loopback cổng 37918 với thư mục cache và cấu hình riêng. Không quan sát thấy readiness của process đã khởi tạo, không mở kết nối test vào cổng đó và không fallback. Dừng process và xóa đúng file cấu hình test vừa tạo, không đụng dịch vụ đang chạy. Redis incident giữ NOT_CONFIRMED.
- Các bài Mongo không mount app hoặc worker và không gửi email, không chạm storage. Supertest chỉ mount Sponsor router, thay User lookup bằng fixture, cấm outbound ngoài local loopback. Lần đầu dựng JWT thủ công trả 401 khi kỳ vọng 400; lần chạy lại dùng signAccessToken thật và PASS. Cần SMTP sink/mock, upload directory riêng và một Redis Test sẵn sàng trước các flow đầy đủ.
- Frontend npm.cmd run lint exit 0; Backend npm.cmd run lint exit 0 với 40 cảnh báo (baseline 43); Frontend build exit 0 với cảnh báo chunk/import đã biết. git diff --check và git diff --cached --check exit 0.
- Git cuối lượt: 37 snapshot staged bỏ index, 56 tệp tracked unstaged (1.037 dòng thêm, 301 dòng xóa, gồm thay đổi các Phase trước), 2 tệp untracked (tracker và banner). 37/37 tệp local khớp HEAD, 0 tệp snapshot trong index. Diff staged chỉ snapshot, 20.289 dòng bỏ khỏi index. Không commit, push, merge hoặc thay đổi branch.

### Tiếp tục từ đây

COMPLETED_WORKSTREAMS: chưa workstream nào đạt đầy đủ gate. Có lát cắt đã triển khai trong A, B, D, E, F, G, H, I và J. C hưởng liên kết sâu tab thống kê; nghiệp vụ phân công và UX riêng vẫn chưa hoàn thiện.

REMAINING_WORKSTREAMS: cả A–J còn nghiệm thu hoặc triển khai. Trọng tâm P0/P1 kế tiếp là quyền tải tài liệu legacy và kiểm thử import/field projection, vòng–điểm và điều kiện nhận kết quả, Student nộp hồ sơ, Mentor phân công/phản hồi, Judge submit/appeal. Sau đó xử lý voting campaign/legacy, Sponsor UI đầy đủ, statistics headcount/recognition/accounting, và rà tích hợp AI thực. Có dependency SDK AI nhưng chưa xác minh luồng provider đang chạy hoặc cấu hình sử dụng.

BLOCKERS: Memurai Test chưa sẵn sàng, mail/upload test cho app đầy đủ chưa cô lập, browser chưa nghiệm thu. Cần quyết định nghiệp vụ cho ngưỡng/ngoại lệ chuyển vòng, quy tắc chốt điểm cuối khi nhiều vòng, giới hạn bình chọn/đối soát lịch sử và hệ số thù lao/xếp hạng. Giữ snapshot history và Redis incident ngoài remediation tự động.

TEST_STATUS: có bằng chứng từng phần ở Flow 4 (đọc điểm/cached score), Flow 6 (phạm vi điểm), Flow 9 (projection, RBAC định tuyến, workbook) và Flow 10 (Excel fixture); cả 10 flow chưa có xác nhận end-to-end liên vai trò. Flow 1, 2, 3, 5, 7, 8 chưa chạy đầy đủ. Release, demo và production chưa đạt nghiệm thu.

NEXT_ACTION: tái sử dụng quy trình Mongo Test độc lập đã thành công để chạy thứ tự Admin tạo cuộc thi/vòng → Student nộp → Admin phân công → Judge submit → công bố. Chạy offline hoặc với Redis tắt và SMTP sink trước, sau đó lặp audit/queue trên Redis Test được xác nhận. Kiểm tra và ghi dữ liệu nguồn sau từng mutation. Không dùng script integration có dropDatabase.


## S. V4.0 — Nghiệm thu release trên ứng dụng thực (02/12/2026)

### Lệnh chạy lại và cách ly

Từ thư mục gốc, chạy:

```powershell
node backend/scripts/release-acceptance.js 'C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe'
# Có thể thêm đường dẫn tuyệt đối tới Chrome/Edge làm đối số thứ hai để chạy browser smoke.
```

Runner mới là bộ HTTP acceptance tái chạy được, dùng Supertest trên full Express, Vite, MongoDB có xác thực và thư mục Test riêng dưới cache ignore. Mongo chạy cổng động trên loopback với credential chỉ có readWrite trên sess_integration_test. Suite kiểm tra từ chối đọc DB admin, chặn dotenv, chặn socket Node ngoài cổng do suite tạo, tắt cả Redis/rate-limit Redis và queue, không khởi động workers. Mail chạy JSON transport và thu OTP ở transport, không dùng bypass OTP; public/private upload dùng thư mục Test riêng. Cloud dùng storage dev, không gọi AI/reCAPTCHA bên ngoài. Các fixture nghiệp vụ chính được dọn theo ID/phạm vi fixture. Thư mục cache rời mỗi lượt có thể còn log và metadata fixture giả. Không dùng snapshot/db vận hành, không drop DB. Redis incident giữ NOT_CONFIRMED.

### Lỗi tái hiện và sửa

| Phạm vi | Kết quả trên runtime và bản sửa |
|---|---|
| S1-010/011 | GET chi tiết cuộc thi công khai thiếu rounds. Backend trả projection vòng trong đúng cuộc thi; Public hiển thị lịch vòng và phân biệt đăng ký/công bố. |
| S2-004/005/008 | Nộp dự án lấy deadline của cuộc thi khác, và nộp lại gặp 500 vì mã lỗi bị truyền vào vị trí HTTP status. Sửa scope competition/currentRound, xử lý unique revision khi nộp đồng thời và trả 400 khi dự án khóa. Route chuyển vòng đọc sai tham số; getProject spread Mongoose document làm mất currentRound ở cấp response và có thể giữ dữ liệu trong _doc. Chuẩn hóa projection, sửa param và validation. |
| S2-009/010 | Mentor ngoài dự án ghi được feedback. POST feedback dùng cùng kiểm tra quyền dự án; GET feedback loại phạm vi lời mời chưa chấp nhận. Test gồm phân công lại và Mentor cũ bị từ chối. |
| S2-006, S1-012–015 | Admin gán Judge vào vòng của cuộc thi khác; guard được thêm vào code dùng chung cho đơn lẻ/hàng loạt. Audit log draft bị model từ chối do thiếu enum; thêm mã chuẩn và nhãn. Suite đọc dữ liệu thật sau draft và hai lượt submit, xác nhận điểm phát hành đến Student/Public. |
| S5-006/019/020 | Download Admin trả 404 khi đường dẫn storage nằm dưới thư mục ẩn; download neo vào storage root đã xác thực, vẫn từ chối dotfile trong phạm vi đó. Test multipart và byte download, role/object, public logo và tài liệu legacy. |
| S6-003/008/013 | Thống kê lọc chuỗi trạng thái sai và làm mất cố vấn khi đề tài hoàn tất. Dùng trạng thái model cho Assigned/Completed. Suite đối chiếu dữ liệu từ API và sheet cố vấn trên workbook. Headcount dedup và công thức vinh danh vẫn cần quyết định/nghiệm thu. |
| Auth/OTP | Sau bước đăng nhập chưa xác thực và verify OTP thật, suite phát hiện mã OTP trong EmailLog. Đã ẩn nội dung OTP khi ghi log và preview console, giữ nguyên nội dung gửi vào transport. Không thay log lịch sử. |

### Bảng trạng thái hiện hành theo phạm vi kiểm chứng

- VERIFIED giữ nguyên: S1-002 (37 snapshot local khớp HEAD, không có snapshot trong index).
- VERIFIED mới, yêu cầu độc lập: S1-001 và S4-017 (role guard dùng chung, HTTP preview, commit XLSX trực tiếp, ADMIN biến thể bị từ chối, không tạo tài khoản, Student/Judge và whitelist được lưu, non-admin 403). S5-019 (liên kết private document và public logo vào đúng model qua multipart, đọc lại từ MongoDB). Tổng 4/116 VERIFIED.
- IMPLEMENTED_UNVERIFIED hoặc PARTIAL dù đã có bằng chứng HTTP từng phần: S1-010/011/012–015, S2-004/005/006/008/009/010, S3-001–004/011/013–016, S4-014, S5-006/020, S6-003/008/013. Chưa nâng các ID phụ thuộc UI, lịch sử, chính sách và runtime còn thiếu.
- 112 ID còn lại chưa đạt đủ gate, giữ nguyên trạng thái lịch sử nếu không có cập nhật trên đây. Chưa thống kê lại tổng P0/P1 toàn hệ thống.

### 10 flow theo V3

| Flow | HTTP/runtime | Còn thiếu trước nghiệm thu đầy đủ |
|---|---|---|
| 1 Competition | Tạo, lịch, hai vòng, private/public, reload từ DB. | Cấu hình rubric qua UI/API và kiểm tra điều hướng Student. |
| 2 Project | Draft, mời/nhận lời, quyền, nộp đồng thời, một revision, nộp lại sai trạng thái bị từ chối. | Upload hồ sơ và UI đầy đủ, đường bổ sung hợp lệ. |
| 3 Mentoring | Phân công/tái phân công, feedback, Student đọc, Mentor cũ và ngoài phạm vi bị từ chối. | Workload, milestone, yêu cầu hủy và UI. |
| 4 Evaluation | NDA, hai Judge, sai cuộc thi bị từ chối, draft/reload, submit đồng thời, điểm theo vòng. | Ranking, hội đồng, ngưỡng rubric biên, UI chấm. |
| 5 Round | Sai role/sai vòng bị chặn, chuyển vòng lưu đúng, lịch sử revision còn. | Quy tắc nghiệp vụ vượt vòng, phúc khảo/override và giao nhiệm vụ vòng mới. |
| 6 Publication/Award | Không có điểm trước công bố; Student/Public nhận điểm theo vòng, lệch quyền bị chặn, Admin gán giải 0 đồng và duyệt claim. | UI nhận giải, đối soát dữ liệu lịch sử. |
| 7 Communication | Thông báo riêng, badge unread, pinned broadcast Student không vào inbox Mentor/Judge. | Browser, đổi danh tính, tin/bản ghim ngoài scope smoke. |
| 8 User Import | Admin import XLSX giả, whitelist, số 0 đầu MSSV, chặn ADMIN, chặn non-admin. | Field-level CCCD/STK/MST, re-export và UI. |
| 9 Sponsor | Upload riêng, Admin nhận đúng byte, role/object deny, static/legacy, logo public. | Các ca lỗi persistence, import/export/CRUD qua UI, kiểm kê URL legacy thật theo metadata phê duyệt. |
| 10 Reporting | API/workbook 6 sheet cùng dữ liệu fixture, export bị từ chối cho Student. | Hai năm, headcount/workload, thưởng/tài chính, filter và công thức đối soát. |

### Gate status và việc tiếp theo

GATE_STATUS: Runtime, authentication, competition, project, mentor, judge, round, award, sponsor, import, statistics, notification có các ca đã chạy. Các gate trọn bộ còn PARTIAL. Browser smoke cập nhật ở bằng chứng cuối lượt. Memurai/Redis thật chưa được nghiệm thu, standalone Mongo chỉ kiểm chứng fallback transaction. Không có route provider AI xác minh qua rà soát tên SDK/provider trong src; chưa chạy live provider. Voting chưa chạy lại và điều kiện campaign/legacy còn mở.

CURRENT_TASK: giữ kết quả hồi quy V4 và chốt chính xác phạm vi nghiệm thu. NEXT_ACTION: dùng runner cho browser interaction theo role, Student upload/resubmission, Admin round appeal/override, quyền tài chính, voting và báo cáo hai năm; sau đó bổ sung Redis test độc lập và chạy retry. Kiểm tra lịch sử snapshot và log OTP cũ theo quy trình vận hành có phê duyệt. Chưa đạt DEMO_READY, FUNCTIONALLY_COMPLETE hoặc PRODUCTION_READY.

### Bằng chứng cuối lượt V4

- Runner HTTP trên full app và Vite, không đối số browser: exit 0. Cả mười flow có ca HTTP đi qua và kiểm tra kết quả nghiệp vụ; từng flow vẫn có tiêu chí còn thiếu ghi trong bảng trên.
- Chrome và Edge headless: tiến trình đều kết thúc với mã Windows 2147483651 trước khi hoàn tất DOM. Runner có tùy chọn browser trả exit 1 sau khi các ca HTTP PASS. Browser E2E chưa có bằng chứng. Bước manual ưu tiên: Public mở chi tiết cuộc thi và đối chiếu hai vòng; mở Admin khi chưa đăng nhập; đăng nhập bốn role và kiểm tra dashboard; thao tác nộp/đọc feedback/chấm từ UI thật, tải Sponsor qua Axios.
- FE lint exit 0; BE lint exit 0 với 40 cảnh báo; FE build exit 0. Diff checks staged/unstaged đều exit 0.
- Git baseline V4 cuối lượt: 67 tracked files unstaged (1.127 thêm, 340 xóa, gồm các Phase trước), 37 snapshot staged bỏ khỏi index (20.289 dòng), không còn snapshot được track và 37/37 local khớp HEAD. Ba untracked: docs/RECOVERY_TRACKER.md, frontend/src/components/common/PinnedNewsBanner.vue, backend/scripts/release-acceptance.js.

## T. V5.0 — Final Acceptance & RC1

Baseline V4 chạy lại exit 0 trước các sửa đổi V5. HEAD khi tiếp tục là ef315a4. Đối chiếu snapshot local với 9a45f6c vì HEAD mới đã loại snapshot khỏi Git.

| Nhóm | Thay đổi và bằng chứng |
|---|---|
| Browser | Chrome trong sandbox dừng mã 2147483651, stderr ghi lỗi quyền/crypto/cache/GPU của Windows trước DOM. Chrome ngoài sandbox PASS Public/Admin smoke và đăng nhập qua form + reload cho Admin, Student, Mentor và Judge. Profile riêng cho mỗi vai trò. Runner lưu lệnh/stderr trong cache và báo SKIPPED khi không có đối số trình duyệt. Chưa chạy toàn bộ thao tác UI. |
| Phiên, OTP, hồ sơ | Refresh thay hash theo điều kiện nguyên tử, hai request cùng phiên chỉ một thành công. OTP tăng lượt thử có điều kiện, dùng một lần, từ chối mã hết hạn/sai và resend quá sớm. Bỏ trả OTP trong API. Nội dung mail reset được che khi ghi log, API đặt lại mật khẩu Admin không trả link. HTTP kiểm tra Student/Mentor/Judge không đọc hồ sơ Admin của người khác và response không có trường xác thực. Ca tài chính theo trường còn thiếu. |
| Nội dung công khai | richText.js tái tạo nhóm thẻ cho phép và giới hạn giao thức link, dùng chung cho Giới thiệu, Thể lệ và Chi tiết tin. Bỏ ảnh nhúng và kiểu dáng tùy ý trong phần HTML. Lint/build PASS. Chưa có ca browser chuyên biệt cho renderer. |
| Phúc khảo | Vòng phải cùng cuộc thi và có phiếu đã nộp. Sửa schema Zod cho điểm theo tiêu chí. HTTP/MongoDB PASS khi sửa điểm vòng 1 sau khi công bố vòng 2, cả cache công bố và điểm vòng 2 giữ nguyên. Chưa kiểm tra score override hoặc xung đột duyệt đồng thời. |
| Voting | Phiếu và trạng thái dùng cùng định danh; Bearer qua authenticate chuẩn, khách dùng khóa ẩn danh hiện có. Phiếu yêu cầu chiến dịch đang mở. HTTP/MongoDB PASS cho cùng project có hai request đồng thời, chỉ lưu một phiếu với tài khoản đúng. Không đổi index hoặc phiếu cũ. Giới hạn giữa nhiều project/campaign đồng thời và quy tắc Gmail/legacy chưa nghiệm thu. |

CURRENT_TASK: đã ổn định xác thực, phúc khảo và bình chọn cùng dự án, ghi nhận đủ bằng chứng cho vòng hồi quy này.
NEXT_ACTION: mở rộng browser từ login/reload sang nộp hồ sơ, phản hồi, chấm điểm và tải tài trợ. Kiểm tra quyền theo trường tài chính, score override, voting giữa nhiều dự án, và Redis Test retry.
TEST_STATUS: Node syntax, FE/BE lint, FE build và runner HTTP exit 0. BE vẫn 40 cảnh báo. Chrome ngoài sandbox exit 0 trong suite login/reload và phúc khảo trước lát cắt voting; HTTP cuối lượt có voting PASS, browser được ghi SKIPPED trong lần HTTP này. Giữ nguyên kết quả 10 luồng từng phần từ V4; không nâng các luồng lên nghiệm thu đầy đủ.
BLOCKERS: còn thiếu browser nghiệp vụ toàn vai trò, Redis thật, AI live, đối soát tài chính hai năm và chính sách/đối soát voting legacy. Các yêu cầu phụ thuộc các ca này giữ nguyên trạng thái. VERIFIED vẫn 4/116. DEMO_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY, RC1_READY đều NO.

Tái chạy từ gốc:
```powershell
node backend/scripts/release-acceptance.js 'C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe'
# Thêm đường dẫn Chrome nếu môi trường cho phép khởi động trình duyệt.
```

## U. V5.1 — Functional completion và RC1

- **S5-003 VERIFIED.** Form Admin hiển thị thông tin pháp nhân, MST, website, liên hệ, trạng thái và ghi chú của Sponsor. Chrome thực sự mở Sửa, cập nhật tên và tên viết tắt, submit và reload. MongoDB xác nhận cùng ID, tên viết tắt đã lưu, chỉ một bản ghi khớp fixture. Logo/upload quản lý theo các ID khác.
- **S5-013 VERIFIED.** Chrome mở chi tiết và tab tài chính, bấm tải PDF và so sánh byte, bấm xuất Excel chi tiết và ExcelJS đọc lại đúng bốn sheet. Kết hợp bằng chứng V3 đối chiếu ô dữ liệu và công thức của cùng builder. Không suy rộng sang xuất danh sách hay bất kỳ ID nào khác.
- **Score override.** Thu hẹp danh sách Judge theo evaluator của chính họ, kiểm tra round/Judge cung cấp khớp evaluation ID, chỉ Admin có thể dùng ngoại lệ vòng đã đóng. HTTP/MongoDB xác nhận reject điểm ngoài thang, reject vòng không khớp, ghi và thu hồi sửa điểm vòng trước, danh sách Judge khác loại bản ghi và kết quả vòng công bố sau vẫn là 9. Chưa kiểm tra đồng thời phúc khảo/override, ranking và khóa toàn bộ workflow.
- **Browser và hồi quy.** Runner HTTP + Chrome cuối lượt exit 0; 7 nhóm kiểm tra browser PASS (smoke Public/Admin, 4 login/reload, Sponsor edit và Sponsor tải tệp). Không có runner thứ hai. Syntax, FE lint, BE lint, FE build và hai diff check exit 0; BE 40 cảnh báo. HTTP mười luồng tiếp tục PASS trong phạm vi suite, chưa đủ nghiệm thu UI sâu từng Role.
- **Redis/AI.** Suite dùng Redis fallback. Instance Memurai riêng vẫn chưa có bằng chứng retry. Tìm theo tên provider và SDK chỉ thấy dependency Google GenAI, chưa xác định tuyến tích hợp chạy thực tế; không gọi provider. Không thay đổi schema/index trên vận hành.

CURRENT_TASK: hoàn tất lát cắt Admin Sponsor qua Chrome và score override qua HTTP/MongoDB.
NEXT_ACTION: thêm kiểm thử tương tác Student nộp hồ sơ và Mentor phản hồi bằng runner hiện có, rồi Judge lưu nháp/chấm qua UI. Kiểm tra tài chính theo trường, thống kê hai năm, và thử Redis Test riêng trước khi nâng gate.
TEST_STATUS: VERIFIED 4 → 6/116. S5-003 và S5-013 đã cập nhật trong bảng ban đầu; 110 ID còn lại chưa đủ bằng chứng. Browser và HTTP exit 0 trên source cuối.
BLOCKERS: chưa đủ nghiệm thu UI Student/Mentor/Judge, quyền dữ liệu tài chính theo trường, voting liên chiến dịch và retry Redis thật. AI chưa xác định tuyến/provider chạy thực. DEMO_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY, RC1_READY đều NO.

## V. V5.2 — Góp ý Mentor → Student (2026-12-02)

- Student đọc góp ý đã lưu từ tab Tiến độ qua API dự án hiện có. Chrome xác nhận Mentor được phân công mở chi tiết, gửi góp ý, tải lại và thấy lịch sử. Phiên Chrome Student độc lập đọc đúng nội dung. Runner kiểm tra lại nội dung qua HTTP và quyền Mentor sau khi đổi phân công.

CURRENT_TASK: hoàn tất kiểm chứng góp ý qua giao diện Mentor và Student.
NEXT_ACTION: kiểm chứng Student sửa, tải tệp và nộp trên Chrome, rồi Judge lưu nháp/chấm/nộp và Admin/Public xem kết quả.
TEST_STATUS: runner HTTP + Chrome exit 0, syntax và lint hai phía PASS (Backend 40 cảnh báo), build Frontend PASS, hai Git diff check không báo lỗi. 37 snapshot trùng baseline và 0 file snapshot tracked. Ma trận giữ 6/116 VERIFIED vì luồng góp ý mới chỉ bổ sung bằng chứng cho một phần S2-009/010.
BLOCKERS: chưa có bằng chứng Browser cho toàn bộ hồ sơ Student, Judge và công bố xuyên Role. Phạm vi tài chính, thống kê nhiều năm, voting liên chiến dịch, Redis thật, AI và đối soát 116 ID còn mở. DEMO_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY, RC1_READY đều NO.

## W. V5.3 — Hồ sơ Student và tổng quan thống kê (2026-12-02)

- Student PASS qua Chrome: sửa tên đề tài, tải PDF vào kho development cô lập, lưu hồ sơ, tải lại thấy tệp, nộp chính thức. MongoDB xác nhận upload completed, trạng thái SUBMITTED và thời điểm revision khớp lần nộp. Sửa HTTP 401 khi PUT tệp development cùng API, chỉ gửi phiên đăng nhập tới API nội bộ và ràng buộc PUT với người yêu cầu tải lên. Giao diện hiển thị lỗi kho lưu trữ khi upload thất bại.
- Statistics tổng quan dùng sáu chỉ số chính, chênh lệch YoY và trạng thái phát sinh mới. Student tính chủ đề tài cùng thành viên ACCEPTED, dedup theo User và lấy năm UTC của lần nộp gần nhất. Mentor tính phân công ASSIGNED/COMPLETED theo năm tạo; Judge tính người có phiếu được phân công theo năm tạo phiếu. Lượt chấm vẫn dùng phiếu SUBMITTED theo ngày nộp. Excel dùng số tổng quan từ cùng service. Các bảng chi tiết cần tiếp tục đối soát với chỉ số mới.
- Judge PASS mở phiếu, xác nhận NDA, nhập điểm và nhận xét, lưu nháp, reload và nộp. Admin PASS công bố vòng đã chọn qua Chrome sau khi sửa nhóm vòng và phiếu theo cuộc thi thật. Student và Public PASS hiển thị 7/10 từ vòng vừa công bố. Mentor → Student PASS lại trên cùng fixture.
- Sponsors dùng header và panel CTUT, bảng cuộn ngang, KPI responsive và định dạng VND. Statistics trước đây đếm chủ đề tài hoặc lượt nghiệp vụ thay cho số người và cả hai trang chỉ có dữ liệu khi database đích có hồ sơ phù hợp. Chưa xác minh cấu hình hoặc dữ liệu của môi trường trong ảnh.
- Seed Demo hiện yêu cầu MongoDB loopback, URI và thông tin đăng nhập riêng cho `sess_demo`, mật khẩu Demo do người chạy cấp qua `SESS_DEMO_ACCOUNT_PASSWORD`. Script đọc biến tiến trình, bỏ thao tác xóa hàng loạt và bỏ in mật khẩu. Hai kiểm tra guard thiếu URI và URI sai database đều từ chối trước khi kết nối (exit 1). Cần chuẩn hóa dữ liệu seed cũ thành định danh tổng hợp, bổ sung tài trợ và kiểm tra liên kết trước khi tạo dataset. Sau khi fixture đạt yêu cầu, chạy `npm run db:seed:demo` trong backend với hai biến Demo đã cấp, rồi khởi động backend Demo ở tiến trình riêng dùng cùng URI làm `MONGO_URI`, thư mục upload riêng, JSON mail transport và Redis tắt. Cấu hình Vite Demo vào backend đó.

CURRENT_TASK: đã hoàn tất lát cắt nộp hồ sơ và công bố xuyên vai trò; bổ sung số liệu tổng quan và chốt bảo vệ seed Demo.
NEXT_ACTION: Admin xem hồ sơ mới nộp và Student nộp bổ sung qua UI. Hoàn thiện chi tiết 6 tab Statistics, nghiệp vụ Sponsors và bộ Demo bền vững.
TEST_STATUS: 6/116 VERIFIED. FE lint, FE build, BE lint (39 cảnh báo), syntax và diff checks PASS. HTTP-only và HTTP + Chrome exit 0. Chrome PASS sáu tab Statistics, sửa Sponsor và tải PDF/Excel; ExcelJS đọc đủ sáu sheet Statistics và đối chiếu số sinh viên với API. 37 snapshot trùng baseline, 0 tracked.
BLOCKERS: còn thiếu tài chính theo trường, đối soát lịch sử hai năm có dữ liệu, voting liên chiến dịch, Redis thật, AI, visual ở các viewport yêu cầu và đối soát 116 ID. Dataset Demo bền vững chưa tạo. DEMO_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY, RC1_READY đều NO.

## X. V5.4 — Demo bền vững và báo cáo YoY (2026-12-02)

- Tại thời điểm kiểm tra, cổng Vite 5173 và cổng 5000 không có listener. Chưa gán ảnh cho một database phát triển/vận hành. Route Sponsors trả mảng `data` tối đa 100 bản ghi, kèm tổng tài trợ theo quan hệ. Trang thêm tìm tên/tên viết tắt/MST và lọc trạng thái trên danh sách tải về.
- MongoDB Demo riêng trên loopback 37155, `sess_demo`, DB writer chỉ có `readWrite` trên Demo. Dữ liệu tại `backend/node_modules/.cache/sess-demo-v54-final/db`. Seed hai lần cho cùng số bản ghi, giữ nguyên sau restart. Có 3 cuộc thi, 7 vòng, 12 sinh viên, 5 Mentor, 5 Judge, 1 Admin, 12 dự án, 11 revision, 24 thành viên dự án, 30 milestone, 13 phiếu, 6 nhà tài trợ, 12 đợt tài trợ, 12 quyền lợi, 6 lịch sử liên hệ, 4 hồ sơ nhận thưởng, 1 chiến dịch và 50 phiếu bình chọn. Thông tin kết nối riêng nằm ngoài Git trong cache và không xuất trong báo cáo.
- Statistics có bảng đối chiếu và biểu đồ thanh theo từng KPI, dùng cùng dữ liệu API với thẻ tổng quan. Sponsors giữ thao tác tạo/nhập/xuất và bộ lọc hiện cả khi danh sách rỗng.
- Backend Demo 35154 và Vite Demo 35155 đã khởi động trên loopback, chặn dotenv, dùng mail JSON và Redis tắt. HTTP login Admin/Student/Mentor/Judge PASS. API Demo trả 6 Sponsor, 12/6 sinh viên và 60/30 triệu đồng cam kết năm 2026/2025. Lệnh kiểm tra tạm thời từ gốc repo là `powershell -NoProfile -File .\backend\node_modules\.cache\sess-demo-v54-final\verify-demo.ps1`. Tiến trình kiểm tra tự dừng; DB giữ dữ liệu. Ảnh lưu ở `backend/node_modules/.cache/sess-demo-v54-final/screenshots`.

CURRENT_TASK: hoàn tất Demo dữ liệu bền vững, đối chiếu runtime hai năm và kiểm tra trực quan Statistics/Sponsors.
NEXT_ACTION: hoàn thiện nội dung chi tiết sáu tab, Sponsor phân trang/lọc server và chứng từ, Admin xem hồ sơ và Student nộp bổ sung qua UI.
TEST_STATUS: ma trận giữ 6/116 VERIFIED. Demo seed hai lần và restart, runtime Demo, HTTP + Chrome cuối, FE lint/build và BE lint PASS. BE còn 38 cảnh báo. Chrome lưu 8 ảnh thật trên Demo ở 768/1280/1440/1920 px và kiểm tra chiều rộng trang; đã xem lại Statistics 1440 px và Sponsors 768 px sau khi sửa lưới KPI. 37 snapshot trùng baseline, 0 tracked. Hai Git diff checks exit 0.
BLOCKERS: chưa xác định database của phiên ảnh; chưa kiểm chứng toàn bộ màn hình và workflow trên dataset Demo, bộ lọc/pagination toàn dữ liệu, tài chính theo trường, Redis thật, AI và ma trận tổng thể. DEMO_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY, RC1_READY đều NO.

## Y. V5.5 — Demo tương tác, phân trang Sponsors và đối soát (2026-12-02)

- Demo đang chạy tại http://127.0.0.1:35155, Backend 35154, MongoDB 37155. Đã sao chép dữ liệu ngoại tuyến sang `.sess-demo/db` nằm ngoài Git; giữ bản cũ. `verify` xác nhận `sess_demo`, 6 Sponsor và 12 đợt tài trợ cả sau stop/start. Chỉ process do quản lý Demo khởi tạo dùng các lệnh này.
- Từ gốc repo chạy `node backend/scripts/demo.js start`, `verify`, `stop` hoặc `seed`. Máy mới có MongoDB rồi chạy `init`, `start`, `seed`. Nếu đường dẫn MongoDB khác, đặt `SESS_DEMO_MONGOD` trước khi chạy. `copy-password` đưa mật khẩu Demo vào clipboard của người dùng local. Tài khoản mẫu admin `demo-admin@ctuet.edu.vn`, Student `demo-student-1@student.ctuet.edu.vn`, Mentor `demo-mentor-1@ctuet.edu.vn`, Judge `demo-judge-1@ctuet.edu.vn`. Khi UI yêu cầu OTP, dùng `node backend/scripts/demo.js copy-otp <email-demo>` trên máy chủ Demo. Lệnh clipboard và khởi tạo máy mới chưa kiểm chứng đầu cuối.
- Sponsors phân trang, tìm kiếm, lọc loại và trạng thái từ server; tổng tiền lấy theo tập lọc, giữ mảng `data` cho caller cũ. API có phạm vi cuộc thi. Runner Test đi qua trang 6 của 105 hồ sơ. Statistics có số tiền còn phải thu ở tổng quan, chi tiết tài trợ và workbook; báo cáo dùng năm đã ghi trên đợt tài trợ.

CURRENT_TASK: Demo đã mở để thao tác; hoàn tất lát cắt Sponsors và đối soát số còn phải thu.
NEXT_ACTION: kiểm chứng toàn bộ phiên Demo từng vai trò, Sponsor bộ lọc cuộc thi trên UI và Student bổ sung hồ sơ qua UI để Admin xem.
TEST_STATUS: 7/116 VERIFIED (S5-001). Demo verify và stop/start PASS. Chrome Demo đã thấy sáu Sponsor và số liệu hai năm bằng Admin; Student thấy dự án. Mentor đăng nhập/reload PASS, assertion ban đầu tìm mã dự án trên trang chỉ hiện tên nên chưa có bằng chứng đầy đủ lát cắt Mentor Demo. Hồi quy Chrome Test đã PASS phân trang 105 hồ sơ; lượt cuối đối soát Excel đang chạy.
BLOCKERS: chưa xác định database của phiên localhost:5173 trong ảnh. Chính sách kỳ tài chính, phân quyền trường, AI, Redis thật, các workflow còn mở và đối soát đủ 116 ID chưa hoàn tất. DEMO_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY, RC1_READY đều NO.

## Z. V5.5 — Khôi phục sau khi máy khởi động lại (2026-12-02)

CURRENT_TASK: Student nộp bổ sung qua Chrome PASS, Admin đọc bản mới qua API và MongoDB giữ hai phiên bản.
NEXT_ACTION: kiểm tra Admin xem bản bổ sung qua UI và dữ liệu lịch sử thiếu mốc. Chạy Memurai cô lập theo lượt riêng rồi tiếp tục xác định tuyến AI được duyệt.
COMPLETED_TASKS: đối chiếu Git HEAD `ef315a4`, mục Y và runner; xác nhận checkpoint Y đã lưu. Sửa start/stop Demo nhận biết phiên cũ đã dừng thông qua PID và quyền bind ba cổng. Chrome xác nhận bộ lọc cuộc thi Sponsors. Phát hiện lưu chỉnh sửa thay dữ liệu chi tiết bằng response thiếu quyền, sửa trang lấy lại chi tiết và chỉ hiện nút nộp cho chủ đề tài.
TEST_STATUS: syntax hai script PASS. HTTP-only và HTTP + Chrome cuối exit 0, gồm Sponsor lọc theo cuộc thi/phân trang 105 hồ sơ, đối chiếu số còn phải thu API/Excel, Student nộp bổ sung qua UI và Admin đọc bản mới qua API. BE lint, FE lint/build, Git diff và index check đều exit 0. Cả 37 snapshot khớp baseline, 0 tracked. Demo start/verify exit 0 và giữ chạy ở http://127.0.0.1:35155 với 6 Sponsor và 12 đợt tài trợ. Memurai có trên máy, chưa chạy kiểm thử Redis thật; runner dùng fallback. Chưa thấy tuyến AI Advisor/Evaluator chạy thực trong các phần đã rà.
VERIFIED_REQUIREMENTS: 7/116, giữ bằng chứng S5-001 ở mục Y.
BLOCKERS: chưa đủ bằng chứng cho nộp bổ sung, phân quyền theo trường, tích hợp AI, Redis instance thật, và nghiệm thu mọi vai trò. DEMO_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY, RC1_READY đều NO.

## AA. Accelerated — Sponsors Development và nhận diện đối tác (2026-12-02)

CURRENT_TASK: nhóm Sponsors KPI và thay logo đã qua hồi quy; chốt thông tin môi trường Development.
NEXT_ACTION: xác minh database Development và phạm vi ghi trước khi nhập hồ sơ đối tác; tiếp tục Admin xem bản nộp bổ sung qua UI và các luồng liên vai trò.
COMPLETED_TASKS: module Vite đang phục vụ tại localhost:5173 inject API `http://localhost:5000/api/v1`. Backend readiness báo MongoDB và Redis connected, queue BullMQ. Public sponsors trả 0; Admin GET guest trả 401. Thêm KPI số cuộc thi khác nhau, còn phải thu, phân biệt chưa có dữ liệu tài trợ và 0; giữ cấu trúc bảng khi rỗng. Thêm avatar chữ viết tắt/fallback và thay logo trong hồ sơ, hiển thị đồng nhất trong Admin/Public. Chặn xóa đối tác đã có lịch sử trao đổi hoặc liên kết tài trợ.
TEST_STATUS: syntax, BE/FE lint, FE build, HTTP + Chrome và Git diff checks exit 0. BE lint còn 38 cảnh báo. 37 snapshot khớp baseline, 0 tracked. Runner kiểm tra trang thứ sáu của 105 Sponsor, đếm cuộc thi duy nhất, phân biệt tài trợ chưa cập nhật, tải ảnh thay mới trong Admin, lọc theo cuộc thi, tài liệu riêng và Excel. Dev đã xác minh route và cấu hình API; chưa truy cập được dữ liệu Admin.
VERIFIED_REQUIREMENTS: 8/116, bổ sung S5-005.
BLOCKERS: chưa xác định danh tính MongoDB thực của tiến trình Development và quyền cập nhật; Public rỗng không chứng minh Sponsor collection rỗng. Chưa nhập doanh nghiệp thật. CTUT xác nhận ký thỏa thuận với Công ty cổ phần Mỹ Lan và Công ty cổ phần đào tạo khởi nghiệp Toàn cầu WINGROUP.BUILD năm 2020 ([nguồn CTUT](https://ctuet.edu.vn/chi-tiet-tin/395/ctut-to-chuc-ngay-hoi-viec-lam-nam-2020.html)); bằng chứng này chỉ đủ ghi nhận lịch sử hợp tác, chưa xác nhận tài trợ SESS hay trạng thái ACTIVE hiện tại. Redis Development báo connected, retry cô lập và AI vẫn chưa nghiệm thu.

## AB. Functional closure — Sponsors và lịch sử Admin (2026-12-02)

CURRENT_TASK: hoàn tất lát cắt Admin xem lịch sử nộp và nối nghiệp vụ ghi tài trợ/trao đổi trong hồ sơ Sponsors.
NEXT_ACTION: xác nhận tên DB Development từ cấu hình tiến trình và phối hợp Admin preview tệp duyệt. Kiểm chứng từng thao tác ghi Sponsors qua Chrome, bổ sung nghiệm thu quyền lợi, rồi chạy Memurai cô lập.
COMPLETED_TASKS: dùng truy vấn revision lean để MongoDB trả đúng dữ liệu legacy thiếu submittedAt; thêm lịch sử trong modal dùng chung của Admin. Nối tạo đợt tài trợ, ghi thực nhận, tải chứng từ và ghi trao đổi. Kiểm tra dữ liệu tham chiếu, chặn sửa thực nhận của đợt đã hủy, giới hạn cập nhật trường hệ thống. Chuẩn bị `docs/SPONSOR_IMPORT_REVIEW.xlsx` với hai hồ sơ PENDING và nguồn CTUT; chưa nhập.
TEST_STATUS: syntax, lint FE/BE, build FE, HTTP + Chrome và hai diff checks exit 0. Chrome Admin đọc phiên bản bổ sung, phiên bản trước và revision thiếu ngày; HTTP Sponsor kiểm tra trùng đợt, thực nhận một phần và bảo toàn lịch sử trao đổi. Workbook đề xuất đọc được hai dòng qua parser hiện có. 37 snapshot khớp baseline và ngoài index.
VERIFIED_REQUIREMENTS: 9/116, thêm S2-004.
BLOCKERS: database Development và quyền ghi chưa xác nhận; chưa kiểm thử Redis worker/retry trên instance riêng. AI Advisor/Evaluator/RAG MISSING trong các route/service/consumer đã rà; đề xuất phạm vi cần phê duyệt là API nội bộ có auth, truy xuất tài liệu theo quyền và mock provider để kiểm thử cô lập. Chưa đủ nghiệm thu toàn bộ Admin/Student/Mentor/Judge/Public. DEMO_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY, RC1_READY đều NO.

## AC. V6.0 — Ma trận hiện hành, phiên đăng nhập và hồ sơ chấm (2026-12-02)

CURRENT_TASK: Package A refresh đồng thời và Package B snapshot hồ sơ chấm đã qua hồi quy.
NEXT_ACTION: tiếp tục quy tắc nhận hồ sơ theo vòng, đối soát phiếu legacy, phân quyền Users/Excel và Memurai Test cô lập.
COMPLETED_TASKS: gộp 116 ID vào bảng mục C; khôi phục bằng chứng V4 cho S1-001, S1-002, S4-017 và S5-019. Axios dùng một refresh đồng thời cho cùng phiên, kiểm tra phiên trước khi áp dụng kết quả hoặc thử lại. Phiếu chấm giao mới lưu liên kết bất biến tới hồ sơ đã nộp tại lúc phân công nếu có revision có thời điểm nộp; Judge xem nội dung snapshot và số phiên bản. Phiếu legacy giữ dữ liệu cũ, không backfill.
TEST_STATUS: HTTP + Chrome cuối exit 0. Chrome xác nhận bốn yêu cầu dùng access token hết hạn phục hồi sau refresh. Judge thấy số phiên bản trong Chrome; API vẫn trả tóm tắt của snapshot sau khi thay đổi dự án live. BE/FE lint, syntax, FE build và hai diff checks exit 0. BE còn 38 cảnh báo. 37 snapshot khớp baseline, 0 tracked. Demo phục hồi tại http://127.0.0.1:35155 với 6 Sponsor và 12 đợt tài trợ.
VERIFIED_REQUIREMENTS: 9/116, mục C là ma trận trạng thái hiện hành; checkpoint lịch sử giữ nguyên.
BLOCKERS: Development chưa xác nhận quyền cập nhật; lịch sử Git chứa snapshot cũ cần quyết định riêng. Chưa đủ nghiệm thu Redis thật, phân quyền trường tài chính và các release package. AI MISSING, cần xác nhận kho tài liệu, chính sách dữ liệu và provider trước khi tích hợp. DEMO_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY, RC1_READY đều NO.

## AD. V6.0 — Hồ sơ đúng vòng và hợp đồng Excel (2026-12-02)

CURRENT_TASK: kiểm thử tích hợp hồ sơ đúng vòng và workbook preview/commit.
NEXT_ACTION: kiểm tra quyền theo trường, hoàn thiện workflow Student nộp từ vòng 2 và nghiệm thu chọn cột/đổi nhãn Excel qua Browser.
COMPLETED_TASKS: bản nộp mới lưu ID vòng lấy từ scope cuộc thi; phiếu giao mới bắt buộc bản nộp có thời điểm và đúng vòng. Giữ nguyên phiếu đã tồn tại, không suy diễn vòng của bản nộp cũ. Preview/commit multipart dùng chung parser, hỗ trợ tiêu đề gộp và giữ định dạng số 0 đầu.
TEST_STATUS: HTTP và HTTP + Chrome exit 0. Giao vòng 2 từ chối bản vòng 1 và nhận fixture có ID vòng 2. Workbook preview và commit giữ CCCD text, STK định dạng số giữ số 0 đầu, extraData/sampleValues và nhãn được kiểm chứng. Syntax, BE/FE lint, FE build và hai diff checks exit 0. Demo đã mở lại ở http://127.0.0.1:35155.
VERIFIED_REQUIREMENTS: 10/116, thêm S4-018.
BLOCKERS: chưa có bằng chứng nộp chính thức vòng 2 từ UI khi dự án đã chấm; dùng fixture có ID vòng 2 để kiểm chứng riêng bước phân công. Phân quyền dữ liệu tài chính, AI provider/tài liệu đã duyệt và Redis worker/retry còn mở. DEMO_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY, RC1_READY đều NO.

## AE. V6.0 — Nộp vòng tiếp theo và biểu đồ thống kê

CURRENT_TASK: Student nộp vòng 2 và nhóm biểu đồ Statistics đã qua hồi quy tích hợp.
NEXT_ACTION: tiếp tục bảng/bộ lọc Statistics, tài liệu theo vòng, quyền dữ liệu Excel và chức năng thiết yếu còn mở của các vai trò.
COMPLETED_TASKS: nối thao tác nộp cho chủ đề tài đã được chuyển sang vòng mới sau vòng công bố của cùng cuộc thi. Chỉ mở quyền nộp trong nhánh này và giữ khóa sửa hồ sơ. Bổ sung cơ cấu trạng thái dự án, biểu đồ tài trợ theo năm và số dự án từng cuộc thi dùng chung trong API, UI và workbook.
TEST_STATUS: HTTP + Chrome cuối exit 0; nộp đúng vòng, chặn trước hạn/nộp trùng, bảo toàn revision và cố vấn sau tái phân công. Sửa PROJECT_LOCKED ở guard chung chỉ cho nhánh submit và sửa kiểu String của Project.competitionId trong phép đếm. API, MongoDB và Excel khớp số dự án; Chrome hiển thị biểu đồ. Syntax, lint, build và diff checks PASS. Demo chạy lại tại http://127.0.0.1:35155.
VERIFIED_REQUIREMENTS: 10/116; S2-005 và S6-002 chuyển PARTIAL theo bằng chứng hiện tại.
BLOCKERS: chưa nghiệm thu đầy đủ các chức năng thiết yếu mọi vai trò, phân quyền trường tài chính, provider AI, Memurai worker/retry và Development import. BASIC_FUNCTIONS_READY, DEMO_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY, RC1_READY đều NO.

## AF. V6.0 — Thông báo, Statistics và Sponsors (2026-12-03)

CURRENT_TASK: ghim/bỏ ghim Admin và tài trợ lũy kế đã qua hồi quy tích hợp.
NEXT_ACTION: tiếp tục Admin Operations, chọn cột và đổi nhãn Excel qua UI, quyền tài chính và phạm vi chức năng các vai trò còn mở.
COMPLETED_TASKS: nối Admin quản lý ghim đợt phát mới và giữ phân tách người nhận. Statistics đưa biểu đồ lên trước bảng YoY, thêm cột nhóm, lọc trạng thái/khoa/giải và xếp hạng lũy kế theo thực nhận, số năm đồng hành và hạng cao nhất. Workbook giữ sáu sheet và thêm phần lũy kế vào sheet tài trợ. Sponsors chia KPI thành hợp tác và tài chính.
TEST_STATUS: syntax, lint FE/BE, HTTP + Chrome, build và diff checks exit 0. Chrome Admin bỏ ghim và ghim lại; HTTP kiểm quyền Admin, phạm vi người nhận và số bản ghi. API/xlsx đối chiếu thực nhận lũy kế; Chrome hiển thị các tab và bảng lũy kế. 37 snapshot khớp baseline, 0 tracked; Demo chạy lại tại http://127.0.0.1:35155.
VERIFIED_REQUIREMENTS: 11/116, thêm S3-011; S6-019 chuyển PARTIAL.
BLOCKERS: đợt phát legacy chưa có ID nhóm; AI thiếu provider/tài liệu được duyệt, Redis instance thật chưa nghiệm thu. Development cần xác nhận DB và quyền ghi trước khi nhập đối tác thật. BASIC_FUNCTIONS_READY, DEMO_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY, RC1_READY đều NO.

## AG. V6.0 — UAT và khôi phục kiểm soát đăng ký trùng (2026-12-03)

CURRENT_TASK: kiểm chứng chống trùng khi nộp đồng thời trong Test, luồng nộp Student và quyền đọc hồ sơ.
NEXT_ACTION: kiểm thử các trường hợp chống trùng còn thiếu, xử lý vòng đời khóa đăng ký, kiểm tra cấu hình tài liệu bắt buộc và tiếp tục Batch B từ F11/F16/F19.
COMPLETED_TASKS: phục hồi kiểm tra cùng tên chuẩn hóa, cùng cuộc thi và cùng nhóm đã xác nhận. GET hồ sơ dùng vòng cấu hình thật và không ghi MongoDB. Hồ sơ sản phẩm lấy dữ liệu máy chủ, lưu được bản nháp chỉ có báo cáo và hiển thị quyền cập nhật từ API. Sửa binding milestoneEdits của Mentor và cảnh báo trùng trên Student.
TEST_STATUS: lint Backend 0 lỗi và 38 cảnh báo, lint Frontend và diff check đạt. Release Acceptance đã qua Student upload và nộp trên Chrome, từ chối lời mời chưa chấp nhận đọc hồ sơ, nộp vòng 2, phúc khảo bảo toàn kết quả vòng sau và hai hồ sơ trùng nộp đồng thời (200/409, một revision). 
VERIFIED_REQUIREMENTS: 11/116 kế thừa checkpoint AF. Ma trận UAT theo dõi riêng.
BLOCKERS: index chống trùng chỉ bật trong Test. Còn thiếu nghiệm thu dữ liệu legacy, thay đổi đội/tên đồng thời và xử lý dự trữ khóa khi ghi lỗi giữa chừng. Kiểm tra tệp bắt buộc và trạng thái lưu trữ, các trường hợp quyền riêng, provider AI và Redis thật còn mở. RC1_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY đều NO.

### Ma trận đóng lỗi UAT

| ID | Vai trò | Hiện trạng trước sửa hoặc nguyên nhân đang rà soát | Tệp đã sửa | Test và bằng chứng | Kết quả |
| --- | --- | --- | --- | --- | --- |
| F01 | Student | Hạn nộp hồ sơ lấy từ cuộc thi khác. | projectService.js | Runner nộp khi vòng của cuộc thi khác chưa mở | ALREADY_FIXED_VERIFIED |
| F02 | Student | GET submissions tự tạo vòng và ghi MongoDB. | projectSubmissionService.js | HTTP GET đúng vòng và submissionRounds vẫn rỗng trong MongoDB | FIXED_VERIFIED |
| F03 | Student | INVITED đọc được revision và tài liệu riêng. | projectAccessMiddleware.js, projectService.js | HTTP 403 cho revision, submissions, files, milestones, feedbacks và evaluation-summary; chi tiết INVITED chỉ trả metadata lời mời | FIXED_VERIFIED |
| F04 | Student/Judge | Kiểm soát công bố điểm và quyền xem kết quả. | — | HTTP Student không nhận điểm trước công bố, Judge không đọc được summary phiếu khác, Chrome hiển thị kết quả đã công bố | ALREADY_FIXED_VERIFIED |
| F05 | Mentor | Mentor ngoài phân công ghi được góp ý. | — | HTTP từ chối Mentor ngoài phạm vi và cố vấn cũ sau tái phân công | ALREADY_FIXED_VERIFIED |
| F06 | Judge | Không áp dụng cửa sổ thời gian chấm. | evaluatorService.js, EvaluatorWorkspaceView.vue | HTTP chặn trước hạn, sau hạn, inactive, CLOSED; xác nhận canEdit và Chrome ghi phiếu trong hạn | FIXED_VERIFIED |
| F07 | Judge | Quy đổi rubric thang dưới 10 sai. | rubricScore.js | Runner xác nhận 5/5 → 10, 80/100 → 8, 7.25/10 → 7.25 và 0/5 → 0 | FIXED_VERIFIED |
| F08 | Judge | Điểm xem trước FE khác BE và input không hỗ trợ điểm thập phân phù hợp. | EvaluatorWorkspaceView.vue, RubricScoreTable.vue | Chrome rubric 10 và 5, trọng số 60/40, nhập 6.25 và 3.125; preview và MongoDB đều 6.25/10, tiếp tục lưu và nộp | FIXED_VERIFIED |
| F09 | Judge | Lưu nháp mất nhận xét khi chưa có điểm. | HumanEvaluation.js, evaluatorService.js, EvaluatorWorkspaceView.vue | HTTP lưu và tải lại nhận xét có score=null, lưu điểm 0 và từ chối nộp thiếu điểm | FIXED_VERIFIED |
| F10 | Judge | Lỗi lưu phiếu làm mất form đang nhập. | evaluatorStore.js, EvaluatorWorkspaceView.vue | Chrome chặn mạng khi lưu và khi nộp, giữ nguyên điểm và nhận xét; DB không ghi nhầm, thử lại thành công | FIXED_VERIFIED |
| F11 | Mentor | Deep link Mentor chọn nhầm dự án. | TimelineMilestonesPage.vue, MentoringEvaluationPage.vue | Chrome chọn hai dự án qua deep link, giữ phản hồi của A đến sau B và xác nhận chỉ dữ liệu B hiển thị; HTTP chặn ngoài phân công | FIXED_VERIFIED |
| F12 | Mentor/Judge | Mentor/Judge chọn thông báo khác nhưng nội dung vẫn là thông báo đầu tiên. | NotificationsPage.vue, JudgeNotificationsView.vue | Chrome chọn mục 2 và 3, đối chiếu tiêu đề/nội dung, trạng thái đã đọc và số chưa đọc trong MongoDB | FIXED_VERIFIED |
| F13 | Student | Tệp bắt buộc còn thiếu nhưng UI và Backend xử lý như hồ sơ hoàn chỉnh. | projectService.js, EvaluationRound.js, AdminCompetitionRoundModal.vue | HTTP từ chối hồ sơ thiếu báo cáo cấu hình, không tạo revision hoặc biên nhận; Chrome nộp sau upload/lưu báo cáo | FIXED_VERIFIED |
| F14 | Student | Dự án EVALUATED vẫn mở khóa chỉnh sửa sản phẩm trái nghiệp vụ. | projectSubmissionService.js | HTTP Owner EVALUATED nhận PROJECT_LOCKED, Chrome khóa nút sửa sản phẩm và vẫn nộp chính thức được vòng 2 | ALREADY_FIXED_VERIFIED |
| F15 | Student | MEMBER thấy và thực hiện được thao tác dành riêng OWNER. | projectSubmissionService.js | HTTP MEMBER bị chặn cập nhật hồ sơ và nộp chính thức; chưa kiểm đủ hiện/ẩn thao tác trên Chrome | OPEN |
| F16 | Mentor/Student | Ngày bắt đầu milestone thiếu validation nhất quán. | TimelineMilestonesPage.vue, milestoneValidation.js | Chrome chặn thiếu ngày bắt đầu, lỗi inline và giữ form khi mạng lỗi. Test schema từ chối ngày sai, ngày quá khứ và hạn trước ngày bắt đầu; ngày hợp lệ lưu thành công | FIXED_VERIFIED |
| F17 | Mentor/Student/Judge/Admin | Trạng thái hiển thị enum kỹ thuật thay vì tiếng Việt. | TimelineMilestonesPage.vue | Chrome đối chiếu nhãn Sắp tới cho Pending. Chưa kiểm đầy đủ trạng thái và vai trò | OPEN |
| F18 | Mentor | Crash milestone do sử dụng Vue ref sai trong template. | AssignedProjectsPage.vue, TimelineMilestonesPage.vue | Chrome timeline hiển thị 0, 1, nhiều cột mốc. Chưa đủ kịch bản tab Cột mốc của AssignedProjectsPage | FIXED_UNVERIFIED |
| F19 | Mentor/Student | Nút lưu trạng thái milestone không khớp hợp đồng Backend. | TimelineMilestonesPage.vue, AssignedProjectsPage.vue | Chrome tạo/sửa với API thật, lỗi ghi giữ form, thử lại thành công, tải lại khớp MongoDB và Student thấy cột mốc | FIXED_VERIFIED |
| F20 | Student | Phúc khảo sai vòng hoặc sai cuộc thi. | EvaluationRound.js, competitionService.js, appealService.js, ResultsAppealsTab.vue | Admin API đặt giờ; bị chặn trước/sau hạn, Owner được gửi trong hạn, Member không được phúc khảo; sửa điểm về đúng thang 10 | OPEN — chưa chốt chính sách vòng legacy |
| F21 | Mentor/Teacher/Judge | Role ngoài Student tạo được Project qua API Student. | projectRoutes.js, projectService.js | HTTP Mentor, Teacher và Judge nhận 403 trước validation khi tạo Project qua API Student | FIXED_VERIFIED |
| F22 | Teacher | Teacher bị bỏ sót khi broadcast MENTOR hoặc ALL. | notificationService.js | HTTP broadcast MENTOR và ALL tạo đúng một bản ghi cho Teacher; MENTOR không gửi Student | FIXED_VERIFIED |
| F23 | Student/Admin | Tổng hợp điểm không phân tách đúng các vòng thi. | — | HTTP evaluation-summary sau khi công bố hai vòng trả roundId vòng 2, evaluationsCount=1, averageScore=9 | ALREADY_FIXED_VERIFIED |
| F24 | Student | Tệp đã xóa xuất hiện trở lại từ cache localStorage. | ProjectSubmissionRoundsTab.vue, ProjectRevisionsTab.vue | Chrome tải ảnh, lưu, reload, lưu lại giữ objectKey, sau đó xóa và reload xác nhận ảnh không trở lại. Chưa kiểm đổi tài khoản và vòng trong cùng context | OPEN |
| F25 | Judge | Judge thiếu tài liệu của hồ sơ dự thi. | projectService.js, evaluatorService.js, ProjectInfoCard.vue | Chrome xác nhận revision cố định; chưa kiểm trực tiếp từng loại tệp từ snapshot | FIXED_UNVERIFIED |
| NEW-01 | Student | DTO dự án lỗi khiến thuyết minh hiển thị rỗng. | — | HTTP draft loại _doc/finalScore | OPEN — chưa đủ sáu tab |
| NEW-02 | Student/Mentor | Có cố vấn nhưng Student hiển thị chưa phân công. | — | Runner xác nhận quyền Mentor mới sau tái phân công | OPEN — chưa kiểm toàn bộ hiển thị |
| NEW-03 | Student | Hiện ObjectId người nộp và thông báo vượt vòng sai. | projectSubmissionService.js, ProjectSubmissionRoundsTab.vue | API biên nhận chỉ trả tên, bỏ dựng trạng thái vượt vòng từ submittedAt; chưa xác nhận tên và lockReason qua UI | OPEN |
| NEW-04 | Admin | Dashboard số phiếu chấm mâu thuẫn với dữ liệu phổ điểm. | adminDashboardService.js, useAdminDashboardStore.js, AdminOpsProgressCard.vue | API đối chiếu tổng/DRAFT/SUBMITTED và các bucket với MongoDB; Chrome hiển thị đúng 2/2 và sau đó công bố | FIXED_VERIFIED |
| NEW-05 | Tất cả | Mất phiên khi mở tab mới; xác minh riêng vấn đề Admin đăng nhập cổng thường. | — | Chưa chạy hai tab dùng chung phiên | NOT_TESTED |

Kiểm tra cuối checkpoint AG: Release Acceptance HTTP + Chrome, syntax JavaScript và build Frontend đều exit 0. Build báo cảnh báo xlsx import và kích thước bundle. Demo đã khôi phục tại http://127.0.0.1:35155 trên sess_demo. Cơ chế chống trùng đã qua ca hai Owner nộp đồng thời, với bốn membership ACCEPTED được giữ nguyên. Chưa nghiệm thu đủ các ca đăng ký trùng hoặc toàn bộ 30 lỗi.

## AH. V6.0 — Đối chiếu UAT, chấm điểm, cố vấn và thông báo (2026-12-03)

CURRENT_TASK: kiểm thử tích hợp Judge, Mentor, Notifications và evaluation-summary trên source đã sửa.
NEXT_ACTION: kiểm trực tiếp đường dẫn hai đề tài Mentor, UI chọn thông báo thứ 2 và 3, lỗi lưu phiếu và hồ sơ đính kèm theo revision. Tiếp tục đối chiếu thao tác status milestone, điều kiện tài liệu khi nộp, NEW-04 và NEW-05.
COMPLETED_TASKS: khôi phục định nghĩa 30 mã UAT theo yêu cầu mới và hạ F23 về OPEN trước khi kiểm trực tiếp. Judge giữ nhận xét khi score=null, hỗ trợ thập phân, chuẩn hóa điểm theo weighted maximum và giữ form khi lưu lỗi. Kiểm tra cửa sổ chấm khớp giữa API đọc và ghi. Tài liệu Judge đọc từ snapshot của lần nộp. Mentor đồng bộ URL, giới hạn theo danh sách được phân công và bỏ phản hồi cũ sau khi đổi dự án. Broadcast MENTOR và ALL bao gồm Teacher. Mentor/Judge giữ ID thông báo được chọn.
TEST_STATUS: lint Backend 0 lỗi và 38 cảnh báo, lint Frontend chạy lại trên bản tích hợp. Lần chạy Chrome đầu dừng vì fixture kiểm giờ chấm trước NDA. Đã tách ca HTTP sang Second Judge để giữ ca ký NDA qua Chrome của Judge chính.
VERIFIED_REQUIREMENTS: 11/116. Điểm 0, nhận xét không có điểm, rubric 5/10/100, Teacher broadcast và evaluation-summary nhiều vòng có assertion riêng trong runner.
BLOCKERS: chưa duyệt bật index Development hoặc migration. Phương án dry-run cần đọc từ DB Development đã xác nhận, nhóm theo cuộc thi, tên chuẩn hóa và thành viên ACCEPTED, báo xung đột và đối chiếu khóa cũ trước khi xin duyệt ghi. Ca rollback, retry, đội thay đổi đồng thời, UI 409 và legacy còn mở. AI, Redis thực, dữ liệu tài chính và nghiệm thu toàn bộ menu còn mở. BASIC_FUNCTIONS_READY, DEMO_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY và RC1_READY đều NO.

Kết quả cuối AH: Release Acceptance HTTP + Chrome exit 0. HTTP trực tiếp xác nhận F23 trên hai vòng đã công bố. Các assertion F07, F09 và F22 đạt. Sau lần chạy tích hợp, lint phát hiện tham chiếu biến sai và return trong finally ở trang đánh giá Mentor. Đã sửa và chạy lại lint Frontend cùng build, exit 0. Trang Mentor vừa sửa vẫn chờ kiểm thử deep link trên Chrome. Syntax, lint Backend và Git diff check exit 0. Demo start và verify exit 0 tại http://127.0.0.1:35155.

## AI. V6.0 — UAT phân quyền, tài liệu theo vòng và Browser Acceptance (2026-12-03)

CURRENT_TASK: nghiệm thu quyền và vòng chấm, cấu hình tệp bắt buộc, thử lỗi lưu Judge và chọn thông báo Mentor/Judge.
NEXT_ACTION: kiểm quyền sửa sản phẩm EVALUATED và MEMBER trên Browser, milestone nhiều dự án, thời hạn phúc khảo và các luồng Admin còn thiếu.
COMPLETED_TASKS: chặn INVITED đọc milestone và thuyết minh riêng, chặn role ngoài Student ngay tại route tạo Project, yêu cầu kết quả đã công bố để gửi phúc khảo, chỉ trả tên người nộp trong biên nhận, thêm cấu hình tệp theo vòng và kiểm tra trạng thái upload trước khi ghi revision.
TEST_STATUS: bộ HTTP + Chrome sau Batch A exit 0. Ca thiếu báo cáo không tạo revision hoặc biên nhận, Chrome lưu báo cáo và nộp thành công. Batch Browser đang kiểm riêng lỗi mạng Judge và chọn thông báo. Backend lint 0 lỗi, 38 cảnh báo.
VERIFIED_REQUIREMENTS: 11/116. Chưa đủ bằng chứng cho S4-015 và S4-016 về toàn bộ preview/commit/export và dữ liệu tài chính theo quyền.
BLOCKERS: chưa cấu hình thời hạn phúc khảo. Chưa duyệt index Development hoặc nhập đối tác thật. Còn kiểm ca rollback và legacy chống trùng, AI provider/tài liệu và Redis thực. BASIC_FUNCTIONS_READY, DEMO_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY, RC1_READY đều NO.

Kết thúc checkpoint AI

CURRENT_TASK: đã qua hồi quy phân quyền, giờ chấm, hồ sơ theo vòng, lỗi mạng Judge và lựa chọn thông báo.
NEXT_ACTION: nghiệm thu Browser milestone Mentor, preview điểm thập phân nhiều tiêu chí, upload–xóa–đổi phiên, hai tab cùng phiên, Excel và số liệu dashboard. Tiếp tục rollback/retry và legacy chống trùng, cùng thời hạn phúc khảo sau khi có quy tắc dữ liệu được duyệt.
COMPLETED_TASKS: UAT 7 → 15/30. Ca mới đóng F03, F04, F06, F10, F12, F13, F14, F21. Các vòng legacy trống cấu hình giữ hành vi cũ. Màn hình Admin cho chọn bốn loại tệp hiện có thao tác tải trên Student.
TEST_STATUS: Release Acceptance HTTP + Chrome trên source cuối exit 0. Ca lỗi lưu và nộp phiếu thực hiện bằng chặn mạng đúng URL Test. Ca chọn thông báo tạo fixture sau kiểm tra ghim Admin để không đẩy fixture ghim khỏi kết quả lịch sử. Chống trùng nộp đồng thời vẫn 200/409 và giữ đúng một revision.
VERIFIED_REQUIREMENTS: 11/116. S4-015 và S4-016 còn thiếu xác nhận đầy đủ quy trình Excel và phạm vi dữ liệu nhạy cảm.
BLOCKERS: chưa nghiệm thu UI 409, rollback, thay đổi tên/đội đồng thời và index Development; thời hạn phúc khảo chưa cấu hình; thiếu kết nối Test AI/Redis thực và quyền nhập dữ liệu đối tác Development. BASIC_FUNCTIONS_READY, DEMO_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY và RC1_READY đều NO.

## AJ. V6.0 — Dashboard chấm điểm, cửa sổ phúc khảo và đối chiếu Excel (2026-12-03)

CURRENT_TASK: chạy Release Acceptance HTTP + Chrome với rubric hai tiêu chí, dashboard, cửa sổ phúc khảo và workbook nhập/xuất.
NEXT_ACTION: sau hồi quy cập nhật F08, NEW-04 và các ID Sprint 4 theo assertion. Tiếp tục nghiệm thu milestone Mentor, hồ sơ Student và phiên đa tab.
COMPLETED_TASKS: số đã nộp, chưa nộp và phổ điểm Dashboard lấy cùng danh sách phiếu Backend, không dùng trang kết quả phân trang làm mẫu số. Admin có thể đặt giờ mở/đóng phúc khảo trong cấu hình vòng. API ghi và nút Student dùng cùng điều kiện thời gian. Bổ sung fixture rubric thang 10 và 5, trọng số 60/40, điểm thập phân và đối chiếu MongoDB; bổ sung đọc lại workbook xuất.
TEST_STATUS: syntax các file JavaScript đã kiểm tra. Lần chạy đầu dừng vì Chrome Runtime.evaluate timeout; lần tiếp theo đang thực hiện tuần tự.
VERIFIED_REQUIREMENTS: 11/116 trước hồi quy. UAT 15/30 trước hồi quy.
BLOCKERS: chưa chốt chính sách phúc khảo cho vòng legacy, nên vòng đã công bố không có cấu hình giữ hành vi hiện hữu. Chưa được phép bật index Development, ghi tài trợ thật hoặc dùng provider AI/Redis Development. Tất cả release gates vẫn NO.

Kết thúc checkpoint AJ

CURRENT_TASK: Dashboard, rubric nhiều thang, cửa sổ phúc khảo và Excel đã qua hồi quy tích hợp.
NEXT_ACTION: tiếp tục Browser milestone Mentor và ba quyền Student, xác nhận tài liệu Judge tải được theo snapshot, kiểm thử đổi phiên/đa tab, duyệt chính sách phúc khảo legacy và đối soát quyền theo trường của Excel.
COMPLETED_TASKS: UAT 15 → 17/30, đóng F08 và NEW-04. Recovery 11 → 15/116, thêm S4-015, S4-016, S5-006, S6-013. S2-009 và S2-010 chuyển PARTIAL theo bằng chứng HTTP/Chrome. Mở rộng F20 với thiết lập thời gian Admin và kiểm tra quyền Owner; đã xác minh ca trước, trong và sau hạn trên Test. Điểm phúc khảo và hoàn tác dùng cùng quy đổi thang 10, giữ nguyên điểm vòng công bố sau.
TEST_STATUS: Release Acceptance HTTP + Chrome, syntax, lint Backend và Frontend, build, diff check và demo verify đều exit 0. Backend giữ 38 cảnh báo; build có cảnh báo xlsx và kích thước bundle. Demo tại http://127.0.0.1:35155. Hai hồ sơ trùng tiếp tục nhận 200/409 và chỉ một revision.
VERIFIED_REQUIREMENTS: 15/116. Excel đã xác nhận mẫu, preview/commit, cột và nhãn, whitelist, số 0 đầu CCCD/MST/STK, giá trị bắt đầu bằng dấu bằng xuất dưới dạng text, và Student bị chặn export. Chưa nghiệm thu lưu cột theo tài khoản, sửa/xóa extraFields qua UI và field-level authorization đầy đủ.
BLOCKERS: chính sách phúc khảo của vòng legacy chưa duyệt; chống trùng thiếu rollback, retry, migration Development và modal 409 đã kiểm thử. Admin Operations, AI và Redis thực chưa được nghiệm thu đủ. BASIC_FUNCTIONS_READY, DEMO_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY và RC1_READY đều NO.

## AK. V6.0 — Milestone Mentor và hộp thư Admin (2026-12-03)

CURRENT_TASK: chạy nghiệm thu Chrome cho deep link, dữ liệu cột mốc và xử lý liên hệ; so sánh kết quả với ma trận AJ.
NEXT_ACTION: xác nhận số lượng cột mốc, API cập nhật từ UI, persistence và nhật ký hộp thư. Tiếp tục các ca phản hồi chậm, tài liệu Judge và phiên đa tab.
COMPLETED_TASKS: nối chức năng sửa cột mốc từ tiến độ vào API Mentor hiện hành; giữ form và lỗi inline khi API thất bại, hiển thị nhãn trạng thái tiếng Việt trên trang này. Bổ sung fixture hai dự án, thao tác tạo/sửa trên Chrome, Student đọc dữ liệu và Admin xử lý thư liên hệ từ Public.
TEST_STATUS: syntax runner đạt. Lần thử đầu fixture thứ hai dùng trạng thái không đủ điều kiện phân công và bị chặn đúng hợp đồng; đã đổi fixture sang SUBMITTED và chạy lại tuần tự.
VERIFIED_REQUIREMENTS: UAT 17/30, Recovery 15/116 trước lần kiểm mới.
BLOCKERS: chính sách phúc khảo legacy, index Development, tài chính theo trường, AI provider và Redis thực chưa được nghiệm thu. Giữ năm release gates NO.

Kết thúc checkpoint AK

CURRENT_TASK: xác minh Mentor tạo/sửa cột mốc và Student đọc dữ liệu; xác minh luồng Public gửi liên hệ, Admin xử lý và nhật ký ghi nhận.
NEXT_ACTION: kiểm phản hồi cũ khi đổi dự án nhanh, tab milestone trong AssignedProjectsPage, ba tư cách Student, tài liệu Judge từng loại, phiên đa tab và menu Admin chưa có mutation qua Chrome.
COMPLETED_TASKS: UAT 17 → 19/30, đóng F16 và F19. Recovery 15 → 18/116, bổ sung S4-001, S4-005, S4-006. Đồng bộ mô tả milestone bắt buộc giữa schema API, UI và MongoDB; Mentor có thao tác sửa cột mốc theo hợp đồng. Admin xử lý liên hệ qua Chrome, ghi trạng thái và audit đúng sau reload.
TEST_STATUS: HTTP + Chrome exit 0. Kiểm tra schema ngày, node --check, lint hai phía, build Frontend và Git diff check exit 0. Demo start/verify exit 0 tại http://127.0.0.1:35155. Ca chống trùng 200/409 với một revision tiếp tục PASS.
VERIFIED_REQUIREMENTS: 18/116. Chrome đã xác nhận dữ liệu hoặc thao tác trên sáu đường dẫn Admin trong runner: tổng quan, Projects, Judge Assignments, Sponsors, Statistics, Contacts. Audit và Users/Whitelist đã kiểm một phần qua API/MongoDB. Chưa nghiệm thu hoàn chỉnh CRUD từng menu, CMS, Catalogs, News, trao giải, phúc khảo và thao tác Excel trực tiếp trong Chrome.
BLOCKERS: chính sách F20 cho vòng legacy, chống trùng rollback/retry và triển khai index, kiểm soát tài chính theo trường, provider AI cùng tài liệu được duyệt và Redis Test thực. BASIC_FUNCTIONS_READY, DEMO_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY, RC1_READY đều NO.

## AL. V6.0 — Admin News, nhập Excel và chỉnh sửa milestone đang diễn ra (2026-12-03)

CURRENT_TASK: kiểm thử tích hợp quy trình Admin News và Users/Excel trên Chrome, song song đối chiếu checkpoint trước bằng assertion còn hiệu lực.
NEXT_ACTION: xác nhận trạng thái cột Excel sau reload và export. Tiếp tục modal sửa/xóa extraFields, phân quyền theo trường và các menu Admin còn thiếu.
COMPLETED_TASKS: bật lại chọn tệp Excel, chuyển danh sách ghi sang dữ liệu dòng đã ánh xạ kèm cột gốc, dùng số dòng thực từ Backend, bỏ dựng tài khoản và mật khẩu không có trong kết quả server. Lưu hiển thị cột theo ID Admin. Nối nút lưu News và sửa URL ghim. Bổ sung ca sửa mô tả milestone đang thực hiện mà giữ nguyên ngày bắt đầu cũ.
TEST_STATUS: Chrome đã tạo, cập nhật, ghim, bỏ ghim, xóa News; Public thấy tin đã xuất bản và không còn thấy sau khi xóa. Excel đã ghi đúng User/Whitelist, giữ nhãn đã đổi và bỏ cột không chọn. Lần chạy đầu dừng ở cột động do chỉ tìm trên trang hiện tại; đã sửa và chạy lại.
VERIFIED_REQUIREMENTS: UAT 19/30, Recovery 18/116 trước kết quả tích hợp mới.
BLOCKERS: F20 legacy, chống trùng rollback/retry và index Development, quy tắc tài chính theo trường. Tìm thấy Memurai cục bộ nhưng runner hiện chạy fallback, chưa nghiệm thu worker/retry trên instance riêng. Source không có route/service/consumer RAG hiện hữu; cần quyết định provider/model, tài liệu được duyệt và chính sách dữ liệu trước khi nối provider. Năm release gates vẫn NO.

Kết thúc checkpoint AL

CURRENT_TASK: Admin News và Users/Excel đã qua Chrome; thử riêng Memurai Test đã qua.
NEXT_ACTION: hoàn thiện Catalogs, Competitions, CMS và Audit qua thao tác UI; nghiệm thu sửa/xóa extraFields, quyền theo trường và quy tắc dòng trùng trong Excel; tiếp tục 11 mã UAT còn mở.
COMPLETED_TASKS: Recovery 18 → 25/116 theo S3-010, S4-002, S4-003, S4-007, S4-008, S4-013, S4-020. UAT giữ 19/30. Chrome qua tám màn hình Admin có assertion, gồm Dashboard, Projects, Judge Assignments, Sponsors, Statistics, Contacts, News và Users. Mentor sửa mô tả milestone đang thực hiện qua HTTP, MongoDB giữ nguyên ngày bắt đầu đã qua.
TEST_STATUS: Release Acceptance HTTP + Chrome exit 0. Syntax, lint Backend/Frontend, build Frontend, diff check và Demo start/verify exit 0. Memurai Test loopback ngẫu nhiên, queue factory, worker, một lần retry, backoff và trùng jobId exit 0; chưa nghiệm thu processor ghi side effect sau giao lặp. 37/37 snapshot khớp baseline, 0 tracked.
VERIFIED_REQUIREMENTS: 25/116. Chrome qua tải mẫu, upload, preview, chọn/bỏ cột, đổi nhãn, commit User và StudentWhitelist, cột động, lưu lựa chọn theo tài khoản và tải workbook xuất. Readiness chức năng chung không suy ra từ kết quả này.
BLOCKERS: field-level authorization tài chính/PII và modal sửa extraFields còn thiếu kiểm chứng. Import tài khoản Backend vẫn bỏ qua email đã tồn tại; tùy chọn cập nhật dòng trùng của wizard cần đồng bộ hợp đồng. Chống trùng dự án còn rollback/retry, legacy, hai nhóm độc lập, index Development và UI 409. AI thiếu quyết định provider/model, kho tài liệu và quyền xử lý dữ liệu; Redis chưa qua processor/idempotency thực. BASIC_FUNCTIONS_READY, DEMO_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY, RC1_READY đều NO.

## AM. Management Core — Danh mục, nhập trùng, Audit và điều hướng Mentor (2026-12-03)

AI_SCOPE: DEFERRED_TO_PHASE_2.
MANAGEMENT_CORE_READY: NO.
MANAGEMENT_RC1_READY: NO.
CURRENT_TASK: xác nhận Catalogs và Excel theo quy tắc toàn vẹn, Audit không lộ trường nhạy cảm khi giao lại sự kiện và Mentor giữ đúng dự án khi phản hồi cũ đến muộn.
NEXT_ACTION: hoàn thành nghiệm thu Catalogs cho Khoa/Minh chứng, Competitions, CMS, Audit UI và các UAT còn thiếu. Tách tiếp processor Email/Upload khỏi kiểm thử Redis nền đã có.
COMPLETED_TASKS: danh mục đang được dự án/cuộc thi sử dụng không đổi được mã hoặc bị xóa; Admin vẫn ngừng sử dụng được. Wizard nhập tài khoản bỏ tùy chọn cập nhật email trùng, báo số lượng theo kết quả và lý do từng dòng; ẩn xuất mật khẩu khi không có dữ liệu. Audit loại thêm ngày sinh, thông tin ngân hàng và mã số thuế.
TEST_STATUS: Chrome đợt Catalogs/Excel exit 0, đã kiểm tạo/sửa/ngừng sử dụng danh mục và xóa fixture không còn tham chiếu; nhập trùng giữ nguyên User. Test Audit processor xử lý cùng event hai lần, chỉ ghi một bản đã lọc. Hồi quy chung có ca Mentor trì hoãn phản hồi đang chạy.
VERIFIED_REQUIREMENTS: trước hồi quy UAT 19/30 và Recovery 25/116.
BLOCKERS: chính sách phúc khảo legacy và index Development chưa duyệt. Chưa đủ bằng chứng cho tất cả workflow quản lý, field-level authorization, đối soát phiên đa tab và processor Redis Email/Upload. AI được hoãn khỏi phạm vi đánh giá Management Core. Giữ năm release gate dự án ở NO.

Kết thúc checkpoint AM

CURRENT_TASK: Catalogs, Excel dòng trùng, Audit replay và F11 hoàn tất kịch bản tích hợp.
NEXT_ACTION: tiếp tục Competitions, CMS và Audit trên Chrome; bổ sung nghiệm thu Khoa/Minh chứng, Student theo ba quyền, snapshot tài liệu Judge, và giao lặp processor Email/Upload.
COMPLETED_TASKS: UAT 19 → 20/30 (F11); Recovery 25 → 26/116 (S1-003). Chín đường dẫn Admin có assertion. Catalogs PASS tạo/sửa/ngừng thể loại, reload, ngăn đổi mã/xóa khi cuộc thi tham chiếu, xóa khi đã bỏ tham chiếu Test. Excel PASS tạo dòng mới, báo dòng trùng và giữ nguyên User cũ. Audit processor PASS giao lại event và lọc dữ liệu nhạy cảm. Hồi quy xuyên Role giữ nộp hồ sơ, nhận cố vấn, chấm điểm/công bố, phúc khảo và Contact Inbox.
TEST_STATUS: Release Acceptance HTTP + Chrome exit 0 trên source cuối. Syntax và diff check PASS; lint hai phía và build kiểm tuần tự. Thử Audit dùng processor thật và MongoDB Test, kết hợp bằng chứng Memurai AL; chưa nghiệm thu giao lặp thật từ Redis với các processor còn lại.
VERIFIED_REQUIREMENTS: 26/116; UAT 20/30. Không đủ bằng chứng cho toàn bộ Admin Operations, tài liệu Judge theo từng loại, field-level authorization và đa tab.
BLOCKERS: chính sách phúc khảo legacy, chống đăng ký trùng rollback/retry và index Development chưa duyệt. AI_SCOPE = DEFERRED_TO_PHASE_2 và nằm ngoài gate Management Core. MANAGEMENT_CORE_READY = NO, MANAGEMENT_RC1_READY = NO. BASIC_FUNCTIONS_READY, DEMO_READY, FUNCTIONALLY_COMPLETE, PRODUCTION_READY, RC1_READY đều NO.

## AN. Management Core — SSE tin công khai và toàn vẹn lịch vòng thi (2026-12-03)

AI_SCOPE: DEFERRED_TO_PHASE_2.
MANAGEMENT_CORE_READY: NO.
MANAGEMENT_RC1_READY: NO.
CURRENT_TASK: xác minh đồng bộ News tại Banner, danh sách, Trang chủ và chi tiết bài viết; kiểm tra cập nhật lịch vòng thi.
NEXT_ACTION: nghiệm thu nhiều browser context đồng thời, nối kênh riêng có kiểm quyền cho Notifications và hồ sơ, kiểm thử reconnect/restart; tiếp tục Competition UI, CMS và Audit UI.
COMPLETED_TASKS: tạo SSE công khai giới hạn kết nối, heartbeat và dọn kết nối khi unmount. Chỉ báo invalidation sau khi lưu thay đổi tin có ảnh hưởng công khai. Consumer đọc lại REST và bỏ phản hồi cũ. Cập nhật riêng một mốc thời gian vòng thi phải hợp lệ với mốc đã lưu; kiểm tra thêm giờ mở chấm trước giờ đóng.
TEST_STATUS: bản đầu PASS SSE và Chrome tự cập nhật Student/Public. Phần cuối bộ hồi quy lần đầu timeout ở đăng nhập Judge. Đã bắt đầu hồi quy trên source mở rộng có Trang chủ, bài viết và thời gian vòng thi.
VERIFIED_REQUIREMENTS: UAT 20/30; Recovery 26/116 trước kết quả mới.
BLOCKERS: chưa nghiệm thu kênh protected, nhiều context đồng thời, Redis Pub/Sub giữa instance và reconnect do restart. Giữ cả năm release gate cũ NO.

Kết thúc checkpoint AN

CURRENT_TASK: News SSE công khai và kiểm tra lịch vòng thi đã qua hồi quy tích hợp.
NEXT_ACTION: nghiệm thu nhiều browser context mở đồng thời cho Student/Mentor/Judge/Public; nối kênh private có kiểm quyền cho Notifications và hồ sơ. Kiểm thử reconnect, restart và liên instance; tiếp tục CMS và lịch vòng qua UI.
COMPLETED_TASKS: Public Homepage, danh sách, bài viết và Student banner cập nhật trên document đang mở sau đổi tiêu đề hoặc ngừng công bố. SSE giới hạn 200 kết nối trên mỗi instance, chỉ phát thông báo vô hiệu hóa cache; bản nháp không phát. API vòng thi từ chối cập nhật từng mốc làm lịch không hợp lệ và từ chối mở chấm sau đóng chấm.
TEST_STATUS: Release Acceptance HTTP + Chrome exit 0 sau khi đặt hạn mức xác thực cho runner cô lập. Syntax, Git diff check, lint Backend và Frontend, build Frontend và Demo verify exit 0. Bỏ ký tự BOM ở giữa file sau khi lint phát hiện; thay đổi whitespace này đã kiểm lại lint và build. Demo tại http://127.0.0.1:35155.
VERIFIED_REQUIREMENTS: Recovery 26/116, UAT 20/30. S1-010, S3-012 và S3-013 có thêm bằng chứng từng phần.
BLOCKERS: SSE đang chạy một instance; chưa nối Notifications/protected channels, Redis Pub/Sub và nghiệm thu các context riêng đồng thời hay reconnect/restart. Các UAT còn mở, phúc khảo legacy, rollback chống trùng và quyền tài chính vẫn theo checkpoint AM. AI_SCOPE = DEFERRED_TO_PHASE_2. REALTIME_SYNC_READY = NO. MANAGEMENT_CORE_READY = NO, MANAGEMENT_RC1_READY = NO. Cả năm release gate cũ vẫn NO.

## AO. Management Core — Thông báo riêng và hồ sơ sản phẩm (2026-12-03)

CURRENT_TASK: nghiệm thu SSE Notifications theo đúng người nhận, inbox tự làm mới, tải/lưu/xóa ảnh sản phẩm và tắt Demo khi còn stream.
NEXT_ACTION: chốt hồi quy Chrome và đo độ trễ, kiểm thêm thu hồi quyền và nhiều phiên đang mở. Sau đó tiếp tục tài liệu Judge, CMS và Competition UI.
COMPLETED_TASKS: bổ sung stream Bearer theo người nhận, dùng chung giới hạn với News SSE. Kiểm quyền lại trước khi phát, giữ nội dung trong REST. Một kết nối ở application level đọc sự kiện, debounce, reconnect và fallback 20 giây. Ảnh sản phẩm giữ objectKey sau reload; lỗi tải ảnh/poster/video giữ dữ liệu cũ và hiển thị lỗi. Đóng stream trước khi shutdown HTTP server.
TEST_STATUS: syntax kiểm được. Demo phiên cũ kẹt do server.close chờ SSE; xác minh Node/MongoDB con theo đường dẫn workspace trước khi dừng riêng tiến trình đó. Test Chrome còn đang xác định vì sao tab hồ sơ không thấy nút tải báo cáo.
VERIFIED_REQUIREMENTS: UAT 20/30, Recovery 26/116 trước kết quả mới.
BLOCKERS: protected stream, ảnh sản phẩm và shutdown chưa nghiệm thu nguồn cuối. Chưa kiểm multi-instance, reconnect đầy đủ, F20 legacy hay rollback chống trùng. AI_SCOPE = DEFERRED_TO_PHASE_2.

Kết thúc checkpoint AO

CURRENT_TASK: Notifications SSE theo người nhận, ảnh sản phẩm và shutdown đã qua kiểm thử tích hợp.
NEXT_ACTION: kiểm hai tab cùng user, khóa tài khoản, hết token, mất mạng/reconnect, fallback và nhiều context cùng Chrome; tiếp tục F24 đổi tài khoản/vòng, Competition UI, CMS và tài liệu Judge.
COMPLETED_TASKS: HTTP chặn khách vào stream riêng, Student nhận marker cho bản ghi của mình và trạng thái đọc, Mentor không nhận marker đó. Inbox Student tự cập nhật trong ca Chrome đo 192 ms, không tải lại trang. Browser đóng kết nối khi pagehide và nối khi pageshow; sửa lỗi request nộp bị chờ sau điều hướng. Ảnh sản phẩm giữ khóa qua tải lại và lưu lần nữa, xóa rồi tải lại không tái xuất hiện. Demo đóng stream đang mở khi dừng rồi khởi động lại trên sess_demo.
TEST_STATUS: Release Acceptance HTTP + Chrome, node --check, lint hai phía, build và diff check exit 0. Demo stop/start với public SSE đang giữ mở exit 0. Các số đo thuộc Test cục bộ, chưa đo nhiều client hay restart trong khi giữ browser.
VERIFIED_REQUIREMENTS: 26/116, UAT 20/30. Bằng chứng F24 mới chưa bao phủ đổi tài khoản/vòng.
BLOCKERS: không có bằng chứng multi-instance Pub/Sub, thu hồi quyền trực tiếp khi Chrome đang mở hoặc đồng bộ nhiều tab theo cùng phiên. Các luồng hồ sơ, phân công, giải thưởng, phúc khảo và Statistics chưa có kênh invalidation mới. Redis Email/Upload replay, rollback chống trùng và legacy phúc khảo còn mở. AI_SCOPE = DEFERRED_TO_PHASE_2. REALTIME_SYNC_READY = NO, DATA_COMPLETENESS_READY = NO, MANAGEMENT_CORE_READY = NO, MANAGEMENT_RC1_READY = NO.
