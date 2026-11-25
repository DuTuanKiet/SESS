<template>
  <section class="bg-[var(--sess-bg-page)] min-h-screen">
    <PublicPageHeader
      kicker="THỂ LỆ CUỘC THI"
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Cuộc thi', to: '/competitions' }, { label: 'Thể lệ cuộc thi' }]"
      title="Thể lệ cuộc thi Khởi nghiệp Sinh viên"
      description="Quy trình và quy định tham gia cuộc thi, triển khai trên Hệ thống Hỗ trợ Sinh viên Khởi nghiệp (SESS) của Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT)."
    >
      <template #meta>
        <div class="flex items-center gap-2 text-xs text-slate-400">Văn bản áp dụng: Quy chế SESS-CTUT · Hiệu lực năm học 2026</div>
      </template>
    </PublicPageHeader>

    <main class="sess-container pt-8 pb-14 md:pt-10 md:pb-16">
      <div class="grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
        <!-- Cột trái: Mục lục số (sticky trên Desktop) -->
        <aside class="lg:sticky lg:top-24">
          <div class="sess-card p-4">
            <h3 class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)] mb-3">Mục lục</h3>
            <nav class="space-y-1">
              <a
                v-for="(item, idx) in toc"
                :key="item.id"
                :href="item.href"
                :class="tocClasses(idx)"
                @click="scrollTo(item.id)"
              >
                <span class="w-5 shrink-0 font-mono text-xs text-slate-400 mt-0.5 leading-none">{{ pad(idx + 1) }}</span>
                <span class="leading-[1.5] min-w-0">{{ item.label }}</span>
              </a>
            </nav>
          </div>
        </aside>

        <!-- Cột phải: Các Điều khoản -->
        <div class="min-w-0 space-y-5">
          <article
            v-for="(article, idx) in articles"
            :key="article.id"
            :id="article.id"
            class="sess-card p-6 md:p-7 scroll-section"
          >
            <div class="border-b border-slate-100 pb-3.5 mb-4">
              <p class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] mb-1">ĐIỀU {{ pad(idx + 1) }}</p>
              <h2 class="text-lg font-bold text-[var(--sess-navy-900)] tracking-tight">{{ article.label }}</h2>
            </div>
            <div class="space-y-5 text-[14.5px] leading-relaxed text-slate-700">
              <div
                v-for="(para, pIdx) in article.body"
                :key="pIdx"
                class="flex items-start gap-2.5"
              >
                <span class="w-5 shrink-0 font-mono text-xs text-slate-400 mt-0.5 leading-none">{{ idx + 1 }}.{{ pIdx + 1 }}</span>
                <p v-html="para" class="text-[14.5px] leading-relaxed text-slate-700 min-w-0" />
              </div>
              <p
                v-if="article.note"
                class="mt-2 pt-2 border-t border-slate-200/60 text-sm text-[var(--sess-ink-muted)] leading-relaxed"
              >
                {{ article.note }}
              </p>
            </div>
          </article>
        </div>
      </div>
    </main>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';

const pad = (n) => String(n).padStart(2, '0');

const toc = [
  { id: 'd1', label: 'Điều 1. Đối tượng và điều kiện tham gia', href: '#d1' },
  { id: 'd2', label: 'Điều 2. Quy định thành lập nhóm và Cố vấn', href: '#d2' },
  { id: 'd3', label: 'Điều 3. Tiến trình các vòng thi', href: '#d3' },
  { id: 'd4', label: 'Điều 4. Hồ sơ và minh chứng dự thi', href: '#d4' },
  { id: 'd5', label: 'Điều 5. Bản quyền ý tưởng và liêm chính học thuật', href: '#d5' },
  { id: 'd6', label: 'Điều 6. Chấm điểm, công bố kết quả và phúc khảo', href: '#d6' },
];

const articles = [
  {
    id: 'd1',
    label: 'Đối tượng và điều kiện tham gia',
    body: [
      'Sinh viên đang học tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT), mọi khoa, ngành và trình độ.',
      'Tham gia dạng cá nhân hoặc thành nhóm theo quy định tại Điều 2 của Thể lệ này.',
      'Mỗi sinh viên chỉ được đăng ký một dự án trong một kỳ thi.',
      'Dự án phải là ý tưởng mới, chưa từng được giải thưởng tại cuộc thi tương tự của CTUT.',
    ],
  },
  {
    id: 'd2',
    label: 'Quy định thành lập nhóm và Cố vấn',
    body: [
      'Mỗi nhóm gồm từ 2 đến 5 thành viên, có xác định 1 Trưởng nhóm làm người đại diện.',
      'Mỗi nhóm bắt buộc có ít nhất 1 Cố vấn là giảng viên hoặc nhân viên CTUT hướng dẫn toàn quá trình dự thi.',
      'Đăng ký nhóm và gửi yêu cầu có Cố vấn được thực hiện trực tiếp trên SESS.',
      'Thay đổi thành viên hoặc Cố vấn trong quá trình thi phải được Ban Tổ Chức phê duyệt trước khi thực hiện.',
    ],
  },
  {
    id: 'd3',
    label: 'Tiến trình các vòng thi',
    body: [
      '<strong>Đăng ký:</strong> nộp ý tưởng/hồ sơ dự án qua SESS trong thời gian đăng ký được công bố.',
      '<strong>Sơ khảo:</strong> Ban Tổ Chức lọc hồ sơ và công bố danh sách dự án được nhận tư vấn.',
      '<strong>Hoàn thiện / Hướng dẫn:</strong> nhóm hoàn thiện dự án dưới sự hướng dẫn của Cố vấn, nộp hồ sơ chung kết qua SESS.',
      '<strong>Chung kết &amp; Bình chọn:</strong> thuyết trực tiếp trước Ban Giám Khảo và bình chọn công chúng trên nền tảng.',
    ],
    note: 'Lịch trình cụ thể của từng vòng được công bố trên trang Cuộc thi trước ngày mở đăng ký.',
  },
  {
    id: 'd4',
    label: 'Hồ sơ và minh chứng dự thi',
    body: [
      'Tất cả hồ sơ, bài nộp và minh chứng (file PDF, ảnh, video, liên kết demo) phải được tải lên SESS trước hạn nộp của từng vòng.',
      'Hồ sơ thiếu, sai định dạng hoặc nộp chậm hạn có thể bị loại khỏi vòng đánh giá tiếp theo.',
      'Tác giả cam đoan ý tưởng không vi phạm bản quyền, bản quyền độc quyền hoặc bản quyền liên quan của bên thứ ba.',
    ],
  },
  {
    id: 'd5',
    label: 'Bản quyền ý tưởng và liêm chính học thuật',
    body: [
      'Sở hữu trí tuệ của dự án vẫn thuộc về nhóm tác giả.',
      'Ban Tổ Chức được quyền công bố, trưng bày và sử dụng nội dung dự án trong phạm vi phi lợi nhuận để phổ biến cuộc thi.',
      'Các hành vi sao chép, làm giả nghiên cứu sẽ được xử lý theo quy định kỷ luật và liêm chính học thuật hiện hành của Nhà trường.',
    ],
  },
  {
    id: 'd6',
    label: 'Chấm điểm, công bố kết quả và phúc khảo',
    body: [
      'Điểm tổng kết của mỗi dự án tính theo rubric công khai tại trang Tiêu chí đánh giá.',
      'Kết quả từng vòng được công bố trên SESS và trang Cuộc thi.',
      'Đơn khiếu nại phải nộp trong vòng 3 ngày sau khi công bố kết quả vòng liên quan.',
      'Ban Tổ Chức xử lý và phản hồi bằng văn bản trong vòng 7 ngày kể từ ngày nhận đơn. Quyết định phúc khảo là quyết định cuối cùng đối với vòng thi đó.',
    ],
  },
];

const activeIdx = ref(null);

const tocClasses = (idx) => [
  'flex items-start gap-2.5 px-3 py-2 rounded-lg text-[13.5px] leading-snug transition-colors',
  activeIdx.value === idx
    ? 'bg-slate-100 text-[var(--sess-navy-900)] font-semibold'
    : 'text-[var(--sess-ink-muted)] hover:bg-[var(--sess-surface-muted)]',
];

const scrollTo = (id) => {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

onMounted(() => {
  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.boundingClientRect.top - a.boundingClientRect.top);
      activeIdx.value = visible.length ? toc.findIndex((item) => item.id === visible[0].target.id) : null;
    },
    { rootMargin: '-20% 0% -70% 0%', threshold: 0 },
  );
  articles.forEach((article) => observer.observe(document.getElementById(article.id)));
  return () => observer.disconnect();
});
</script>

<style scoped>
.scroll-section {
  scroll-margin-top: 100px;
}
</style>
