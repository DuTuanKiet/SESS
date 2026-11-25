<template>
  <section class="bg-[var(--sess-bg-page)] min-h-screen">
    <PublicPageHeader
      kicker="VỀ CHÚNG TÔI"
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Giới thiệu' }]"
      title="Hệ thống SESS tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ"
      description="Nền tảng số đồng hành sinh viên CTUT từ ý tưởng đến dự án khởi nghiệp thực tế — quy trình minh bạch, đánh giá công bằng, dữ liệu trung tâm."
    />

    <main class="sess-container py-10 md:py-12 space-y-8">
      <!-- Tổng quan SESS-CTUT -->
      <section class="sess-card p-6 md:p-8" aria-labelledby="overview-title">
        <header class="mb-6">
          <h2 id="overview-title" class="text-lg font-bold text-[var(--sess-navy-900)] tracking-tight">Tổng quan SESS-CTUT</h2>
          <p class="mt-1 text-sm text-[var(--sess-ink-muted)]">Hệ thống Hỗ trợ Sinh viên Khởi nghiệp của Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT).</p>
        </header>
        <p class="text-sm sm:text-base text-[var(--sess-ink-muted)] leading-relaxed mb-5">
          SESS được triển khai tại CTUT nhằm số hóa toàn bộ quy trình quản lý cuộc thi khởi nghiệp sinh viên, thay thế hồ sơ giấy và bảng tính rời rạc bằng một luồng làm việc duy nhất, tập trung dữ liệu trên nền tảng của nhà trường.
        </p>
        <p class="text-sm sm:text-base text-[var(--sess-ink-muted)] leading-relaxed">
          Luồng làm việc trên SESS: đăng ký dự án → phân công cố vấn → theo dõi mốc tiến độ → chấm điểm theo rubric công khai → bình chọn cộng đồng → công bố kết quả. Mọi dữ liệu được lưu trữ trung tâm, truy vết được và phục vụ báo cáo chính thức của nhà trường.
        </p>
      </section>

      <!-- 4 vai trò vận hành: lưới 2×2 -->
      <section class="sess-card p-6 md:p-8 divide-y divide-y-[var(--sess-border)] divide-x divide-x-[var(--sess-border)]" aria-labelledby="roles-title">
        <header class="mb-6">
          <h2 id="roles-title" class="text-lg font-bold text-[var(--sess-navy-900)] tracking-tight">4 vai trò vận hành của hệ thống</h2>
          <p class="mt-1 text-sm text-[var(--sess-ink-muted)]">Mỗi bên tham gia có quyền và trách nhiệm rõ ràng trên SESS.</p>
        </header>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-0">
          <div class="border-y border-y-[var(--sess-border)] border-r border-r-[var(--sess-border)] p-5 md:p-6">
            <h3 class="text-sm font-semibold text-[var(--sess-navy-900)] mb-1">Sinh viên & Nhóm dự án</h3>
            <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed">Đăng ký đề tài, nộp hồ sơ các vòng, theo dõi lịch chấm, nhận phản hồi cố vấn và kết quả đánh giá trên SESS.</p>
          </div>
          <div class="border-y border-y-[var(--sess-border)] p-5 md:p-6">
            <h3 class="text-sm font-semibold text-[var(--sess-navy-900)] mb-1">Ban Cố vấn chuyên môn</h3>
            <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed">Giảng viên CTUT hướng dẫn nhóm, ký duyệt mốc tiến độ, đóng góp ý kiến chất lượng và chấm điểm theo phân công.</p>
          </div>
          <div class="border-r border-r-[var(--sess-border)] p-5 md:p-6">
            <h3 class="text-sm font-semibold text-[var(--sess-navy-900)] mb-1">Hội đồng Ban Giám khảo</h3>
            <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed">Chuyên gia trong và ngoài trường nhận phân công, chấm theo rubric công khai, đưa ra nhận xét chuyên sâu, công bằng.</p>
          </div>
          <div class="p-5 md:p-6">
            <h3 class="text-sm font-semibold text-[var(--sess-navy-900)] mb-1">Ban Tổ chức & Nhà trường</h3>
            <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed">Xây dựng lịch trình, cấu hình thể lệ, duyệt hồ sơ, công bố kết quả, xuất báo cáo thống kê cho cấp quản lý CTUT.</p>
          </div>
        </div>
      </section>

      <!-- Mục tiêu & Cam kết minh bạch -->
      <section class="sess-card p-6 md:p-8" aria-labelledby="goals-title">
        <header class="mb-6">
          <h2 id="goals-title" class="text-lg font-bold text-[var(--sess-navy-900)] tracking-tight">Mục tiêu & Cam kết minh bạch</h2>
          <p class="mt-1 text-sm text-[var(--sess-ink-muted)]">Cam kết của CTUT đối với mọi nhóm dự án tham gia cuộc thi.</p>
        </header>
        <div class="space-y-3 text-sm text-[var(--sess-ink-muted)] leading-relaxed">
          <p class="flex gap-2">
            <span class="shrink-0 w-1.5 h-1.5 rounded-full bg-slate-400 mt-0.5"></span>
            Tiêu chí đánh giá công khai trước khi mở đăng ký, áp dụng đồng nhất cho mọi dự án.
          </p>
          <p class="flex gap-2">
            <span class="shrink-0 w-1.5 h-1.5 rounded-full bg-slate-400 mt-0.5"></span>
            Quy trình chấm điểm, phối nghĩa và phúc khảo được quy định rõ trong Thể lệ cuộc thi.
          </p>
          <p class="flex gap-2">
            <span class="shrink-0 w-1.5 h-1.5 rounded-full bg-slate-400 mt-0.5"></span>
            Kết quả và nhận xét của Ban Giám Khảo được lưu trữ, truy vết và công báo theo quy định nhà trường.
          </p>
          <p class="flex gap-2">
            <span class="shrink-0 w-1.5 h-1.5 rounded-full bg-slate-400 mt-0.5"></span>
            Dữ liệu cuộc thi tập trung trên SESS, phục vụ báo cáo chính thức và cải tiến liên tục — không có hồ sơ giấy rời rạc.
          </p>
        </div>
      </section>
    </main>
  </section>
</template>

<script setup>
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';
</script>
