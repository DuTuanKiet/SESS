<template>
  <section class="relative w-full overflow-hidden">
    <PublicPageHeader
      kicker="VỀ CHÚNG TÔI"
      title="Hệ thống SESS tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ"
      description="Nền tảng số đồng hành sinh viên CTUT từ ý tưởng đến dự án khởi nghiệp thực tế — quy trình minh bạch, đánh giá công bằng, dữ liệu trung tâm."
    />

    <main class="sess-container py-12 lg:py-16">
      <!-- 01 / Tổng quan: asymmetric editorial layout -->
      <section class="mb-16 lg:mb-20" aria-labelledby="overview-title">
        <header class="mb-8 lg:mb-10">
          <span class="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] mb-3">01 / TỔNG QUAN</span>
          <h2 id="overview-title" class="sess-section-title max-w-[42ch]">
            Mục đích xây dựng SESS-CTUT
          </h2>
          <div class="mt-4 w-14 h-[3px] bg-[var(--sess-gold-500)]"></div>
        </header>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div class="lg:col-span-5">
            <p class="text-base sm:text-lg text-[var(--sess-ink-muted)] leading-relaxed mb-5">
              SESS (Student Entrepreneurship Support System) được triển khai tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ nhằm số hóa toàn bộ quy trình quản lý cuộc thi khởi nghiệp sinh viên.
            </p>
            <p class="text-base sm:text-lg text-[var(--sess-ink-muted)] leading-relaxed">
              Hệ thống thay thế hồ sơ giấy và bảng tính rời rạc bằng một luồng làm việc duy nhất: đăng ký dự án → phân công cố vấn → theo dõi mốc tiến độ → chấm điểm theo rubric công khai → bình chọn cộng đồng → công bố kết quả. Mọi dữ liệu được lưu trữ trung tâm, truy vết được và phục vụ báo cáo chính thức của nhà trường.
            </p>
          </div>
          <div class="lg:col-span-7 border-l border-[var(--sess-border)] pl-8 lg:pl-10">
            <dl class="space-y-5 text-sm sm:text-base">
              <div>
                <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] mb-1">Đăng ký & Quản lý dự án</dt>
                <dd class="text-[var(--sess-ink-muted)] leading-relaxed">Sinh viên khai báo thông tin, tải hồ sơ, cập nhật tiến độ trên một giao diện thống nhất.</dd>
              </div>
              <div>
                <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] mb-1">Đồng hành cố vấn</dt>
                <dd class="text-[var(--sess-ink-muted)] leading-relaxed">Giảng viên CTUT được phân công, theo dõi mốc, ghi nhận nhận xét và duyệt hồ sơ vòng thi trực tuyến.</dd>
              </div>
              <div>
                <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] mb-1">Đánh giá rubric minh bạch</dt>
                <dd class="text-[var(--sess-ink-muted)] leading-relaxed">Ban Giám Khảo chấm điểm theo tiêu chí công khai, điểm số và nhận xét hiển thị rõ ràng cho các bên liên quan.</dd>
              </div>
              <div>
                <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] mb-1">Bình chọn cộng đồng</dt>
                <dd class="text-[var(--sess-ink-muted)] leading-relaxed">Mở cửa phiếu bầu công khai trong giai đoạn quy định, kết quả cập nhật thời gian thực.</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <!-- 02 / Các bên tham gia: fine ruled list, no icon cards -->
      <section class="mb-16 lg:mb-20" aria-labelledby="participants-title">
        <header class="mb-8 lg:mb-10">
          <span class="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] mb-3">02 / CÁC BÊN THAM GIA</span>
          <h2 id="participants-title" class="sess-section-title max-w-[42ch]">
            Đối tượng hệ thống phục vụ
          </h2>
          <div class="mt-4 w-14 h-[3px] bg-[var(--sess-gold-500)]"></div>
        </header>

        <div class="bg-[var(--sess-surface)] rounded-2xl border border-[var(--sess-border)] overflow-hidden">
          <dl class="divide-y divide-[var(--sess-border)]">
            <div class="grid grid-cols-[auto_1fr] gap-4 lg:gap-6 px-6 py-5">
              <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] self-center">01</dt>
              <dd class="space-y-1">
                <p class="font-semibold text-[var(--sess-navy-900)]">Sinh viên & Nhóm dự án</p>
                <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed">Đăng ký đề tài, nộp hồ sơ các vòng, theo dõi lịch chấm, nhận phản hồi cố vấn và kết quả đánh giá trên SESS.</p>
              </dd>
            </div>
            <div class="grid grid-cols-[auto_1fr] gap-4 lg:gap-6 px-6 py-5 bg-[var(--sess-surface-muted)]">
              <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] self-center">02</dt>
              <dd class="space-y-1">
                <p class="font-semibold text-[var(--sess-navy-900)]">Ban Cố vấn chuyên môn</p>
                <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed">Giảng viên CTUT hướng dẫn nhóm, ký duyệt mốc tiến độ, đóng góp ý kiến chất lượng và chấm điểm theo phân công.</p>
              </dd>
            </div>
            <div class="grid grid-cols-[auto_1fr] gap-4 lg:gap-6 px-6 py-5">
              <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] self-center">03</dt>
              <dd class="space-y-1">
                <p class="font-semibold text-[var(--sess-navy-900)]">Hội đồng Ban Giám khảo</p>
                <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed">Chuyên gia trong và ngoài trường nhận phân công, chấm theo rubric công khai, đưa ra nhận xét chuyên sâu, công bằng.</p>
              </dd>
            </div>
            <div class="grid grid-cols-[auto_1fr] gap-4 lg:gap-6 px-6 py-5 bg-[var(--sess-surface-muted)]">
              <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] self-center">04</dt>
              <dd class="space-y-1">
                <p class="font-semibold text-[var(--sess-navy-900)]">Ban Tổ chức & Nhà trường</p>
                <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed">Xây dựng lịch trình, cấu hình thể lệ, duyệt hồ sơ, công bố kết quả, xuất báo cáo thống kê cho cấp quản lý CTUT.</p>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <!-- 03 / Quy trình vận hành: horizontal timeline on navy/slate -->
      <section class="mb-16 lg:mb-20" aria-labelledby="process-title">
        <header class="mb-8 lg:mb-10">
          <span class="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] mb-3">03 / QUY TRÌNH VẬN HÀNH</span>
          <h2 id="process-title" class="sess-section-title max-w-[42ch]">
            Từ khai báo đến công bố kết quả
          </h2>
          <div class="mt-4 w-14 h-[3px] bg-[var(--sess-gold-500)]"></div>
        </header>

        <div class="relative">
          <!-- Vertical connector line -->
          <div class="absolute left-6 top-0 bottom-0 w-[2px] bg-[var(--sess-border)] hidden lg:block"></div>

          <dl class="space-y-8 lg:space-y-10">
            <div v-for="(step, idx) in processSteps" :key="step.id" class="relative flex gap-6">
              <div class="relative z-10 flex-shrink-0 w-12 h-12 rounded-full bg-[var(--sess-surface)] border-2 border-[var(--sess-gold-500)] flex items-center justify-center">
                <span class="text-base font-extrabold text-[var(--sess-gold-500)]">{{ String(idx + 1).padStart(2, '0') }}</span>
              </div>
              <div class="flex-1 min-w-0 pt-1 pb-4 lg:pb-0">
                <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] mb-1">{{ step.label }}</dt>
                <dd class="text-base text-[var(--sess-ink-muted)] leading-relaxed">{{ step.desc }}</dd>
              </div>
            </div>
          </dl>
        </div>
      </section>

      <!-- Stats from API only (no hard-coded numbers) -->
      <section v-if="statsLoaded" class="rounded-2xl border border-[var(--sess-border)] bg-[var(--sess-surface)] overflow-hidden" aria-labelledby="stats-title">
        <div class="p-6 sm:p-8 divide-y divide-[var(--sess-border)]">
          <header class="flex items-center justify-between">
            <h3 id="stats-title" class="text-lg font-bold text-[var(--sess-navy-900)]">Tình hình cuộc thi trên hệ thống</h3>
            <span class="text-[11px] text-[var(--sess-ink-muted)]">Cập nhật: {{ statsUpdatedAt }}</span>
          </header>
          <dl class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-6">
            <div class="rounded-lg border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] p-5">
              <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)]">Tổng cuộc thi</dt>
              <dd class="mt-1.5 text-2xl font-bold text-[var(--sess-navy-900)]">{{ stats.total }}</dd>
            </div>
            <div class="rounded-lg border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] p-5">
              <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)]">Đang diễn ra</dt>
              <dd class="mt-1.5 text-2xl font-bold text-[var(--sess-gold-500)]">{{ stats.ongoing }}</dd>
            </div>
            <div class="rounded-lg border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] p-5">
              <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)]">Sắp tới</dt>
              <dd class="mt-1.5 text-2xl font-bold text-[var(--sess-gold-500)]">{{ stats.upcoming }}</dd>
            </div>
            <div class="rounded-lg border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] p-5">
              <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)]">Đã kết thúc</dt>
              <dd class="mt-1.5 text-2xl font-bold text-[var(--sess-ink-muted)]">{{ stats.ended }}</dd>
            </div>
          </dl>
          <p class="mt-4 text-[11px] text-[var(--sess-ink-muted)]">Dữ liệu lấy từ API công khai GET /competitions/stats tại thời điểm tải trang.</p>
        </div>
      </section>
    </main>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';
import httpClient from '@/services/http/httpClient';

const processSteps = [
  {
    id: 'register',
    label: 'Khai báo & Đăng ký',
    desc: 'Sinh viên tạo hồ sơ dự án, tải tệp đính kèm, chọn thể lệ áp dụng và nộp đăng ký trước hạn chót. Hệ thống kiểm tra tính đầy đủ tự động.'
  },
  {
    id: 'advisor',
    label: 'Phân công Cố vấn & Theo dõi mốc',
    desc: 'Ban Tổ Chức phân công giảng viên cố vấn. Cố vấn duyệt hồ sơ, ghi nhận tiến độ các mốc (ý tưởng, mẫu hình, bản hoàn thiện) và ký duyệt chuyển vòng.'
  },
  {
    id: 'judging',
    label: 'Chấm điểm Rubric & Nhận xét',
    desc: 'Ban Giám Khảo nhận phân công, chấm từng tiêu chí công khai, nhập điểm và nhận xét. Hệ thống tổng hợp điểm trung bình, kiểm tra trùng lặp, xuất biên bản.'
  },
  {
    id: 'result',
    label: 'Bình chọn & Công bố kết quả',
    desc: 'Mở bình chọn cộng đồng trong giai đoạn quy định. Kết hợp điểm chuyên môn + phiếu bầu ra xếp hạng. Ban Tổ Chức duyệt và công bố chính thức, xuất báo cáo cho nhà trường.'
  }
];

const stats = ref({ total: 0, ongoing: 0, upcoming: 0, ended: 0 });
const statsLoaded = ref(false);
const statsUpdatedAt = ref('');

onMounted(async () => {
  try {
    const res = await httpClient.get('/competitions/stats');
    const data = res.data?.data || res.data || {};
    stats.value = {
      total: Number(data.total ?? 0),
      ongoing: Number(data.ongoing ?? 0),
      upcoming: Number(data.upcoming ?? 0),
      ended: Number(data.ended ?? 0),
    };
    statsUpdatedAt.value = new Date().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
    statsLoaded.value = true;
  } catch {
    statsLoaded.value = false;
  }
});
</script>