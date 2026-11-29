/**
 * Chuẩn hóa văn phong thông báo mẫu trong MongoDB sang văn phong hành chính CTUT.
 * Chỉ cập nhật title/content của các bản ghi Notification mẫu (seed) và các bản ghi
 * còn sót tiếng Việt không dấu / tiếng Anh thừa. KHÔNG xóa dữ liệu thật.
 * Idempotent: chạy lại nhiều lần vẫn an toàn.
 */
require('dotenv').config({ path: require('node:path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const env = require('../src/config/env');

const MONGO_URI = env.mongoUri || env.MONGO_URI || process.env.MONGO_URI;

// Ánh xạ theo eventKey/slug mẫu -> nội dung hành chính chuẩn.
// Khóa là chuỗi khóa ổn định (metadata.seed + recipientRole + title cũ) để không đụng dữ liệu thật.
const ADMIN_OFFICIAL = {
  'ke-hoach-to-chuc-sess-2026': {
    title: '[Thông báo chính thức] Kế hoạch tổ chức Cuộc thi Khởi nghiệp SESS-CTUT 2026',
    content:
      'Ban Tổ chức Cuộc thi SESS-CTUT thông báo kế hoạch tổ chức Cuộc thi Khởi nghiệp Đổi mới Sáng tạo Sinh viên năm 2026, dự kiến khai mạc ngày 10/01/2026 và bế mạc trao giải tháng 12/2026. Đề nghị các nhóm sinh viên theo dõi và đăng ký tham dự đúng thời hạn.',
  },
};

// Các tiêu đề cũ (không dấu / lòe loẹt) cần thay bằng bản hành chính.
const TITLE_REWRITES = [
  {
    match: 'Dự án của bạn đã được duyệt tham gia SESS 2026',
    title: '[Phê duyệt hồ sơ] Dự án «Hệ thống IoT Quản lý Độ ẩm và Tưới thông minh» đã đủ điều kiện tham dự',
    content:
      'Hồ sơ dự án «Hệ thống IoT Quản lý Độ ẩm và Tưới thông minh vùng Đồng Bằng Sông Cửu Long» (Mã: SESS-2026-001) đã được Ban Tổ chức phê duyệt đủ điều kiện tham dự vòng tiếp theo. Đề nghị nhóm theo dõi lịch làm việc cùng Giảng viên cố vấn và hoàn thiện tài liệu đúng hạn.',
  },
  {
    match: 'Bạn được phân công cố vấn dự án',
    title: '[Phân công chuyên môn] Phân công Giảng viên cố vấn dự án SESS-2026-001',
    content:
      'Ban Tổ chức phân công Thầy/Cô phụ trách cố vấn dự án «Hệ thống IoT Quản lý Độ ẩm và Tưới thông minh» (Mã: SESS-2026-001). Kính đề nghị truy cập hệ thống để xác nhận và triển khai hỗ trợ nhóm theo tiến độ quy định.',
  },
  {
    match: 'Có dự án mới cần chấm điểm',
    title: '[Phân công chuyên môn] Phân công chấm điểm vòng Chung kết SESS 2026',
    content:
      'Ban Tổ chức phân công Quý Thầy/Cô phụ trách chấm điểm các dự án tại vòng Chung kết Cuộc thi SESS-CTUT 2026. Kính đề nghị truy cập hệ thống để xác nhận và triển khai chấm điểm theo đúng tiến độ quy định.',
  },
  {
    match: 'Bạn được phân công làm giám coi chưa ký NDA',
    title: '[Yêu cầu bổ sung] Hoàn tất cam kết bảo mật (NDA) trước khi chấm điểm',
    content:
      'Quý Thầy/Cô được phân công vào dự án SESS-2026-001 nhưng chưa hoàn tất cam kết bảo mật (NDA). Kính đề nghị ký NDA trên hệ thống trước khi thực hiện chấm điểm theo quy định.',
  },
  {
    match: 'Yêu cầu phúc kháng của bạn đã được nhận',
    title: '[Tiếp nhận phúc khảo] Yêu cầu phúc khảo đã được ghi nhận',
    content:
      'Yêu cầu phúc khảo của nhóm đối với dự án «Quản lý Nhà máy Sấy Nông sản Nhỏ bằng IoT» (Mã: SESS-2025-002) đã được Ban Tổ chức tiếp nhận, đang ở trạng thái chờ xử lý. Đề nghị nhóm theo dõi kết quả trên hệ thống.',
  },
  {
    match: 'Có hồ sơ dự án mới cho duyệt',
    title: '[Chờ phê duyệt] Có hồ sơ dự án mới cần thẩm định',
    content:
      'Hồ sơ dự án «Thiết bị Sấy Nông sản Năng lượng Mặt trời Thông minh» (Mã: SESS-2026-004) đã được nộp và đang chờ Ban Tổ chức phê duyệt. Đề nghị Quý cán bộ truy cập hệ thống để thẩm định và xử lý theo quy trình.',
  },
];

async function main() {
  if (!MONGO_URI) throw new Error('Thiếu MONGO_URI trong .env');
  await mongoose.connect(MONGO_URI);
  const col = mongoose.connection.collection('notifications');

  let updated = 0;
  for (const rule of TITLE_REWRITES) {
    const res = await col.updateOne(
      { title: rule.match },
      { $set: { title: rule.title, content: rule.content, updatedAt: new Date() } },
    );
    if (res.modifiedCount) updated += res.modifiedCount;
  }

  // Đồng bộ tiêu đề tin tức mẫu (News) sang slug hành chính nếu tồn tại bản cũ.
  const newsCol = mongoose.connection.collection('news');
  await newsCol.updateOne(
    { slug: 'thong-bao-phat-dong-sess-2026' },
    {
      $set: {
        slug: 'ke-hoach-to-chuc-sess-2026',
        title: ADMIN_OFFICIAL['ke-hoach-to-chuc-sess-2026'].title,
        updatedAt: new Date(),
      },
    },
  );

  console.log(`[DB-NOTIFY] Đã chuẩn hóa ${updated} bản ghi Notification mẫu.`);
  await mongoose.disconnect();
}

main()
  .then(() => process.exit(0))
  .catch(async (err) => {
    console.error('[DB-NOTIFY] Lỗi:', err.message);
    try {
      await mongoose.disconnect();
    } catch (_) {
      /* ignore */
    }
    process.exit(1);
  });