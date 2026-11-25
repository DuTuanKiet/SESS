<template>
  <section class="relative w-full overflow-hidden">
    <!-- Editorial Header: signature navy, đồng bộ với About / Contact (Design-1) -->
    <header class="relative bg-[#0B1F4B] pt-16 pb-12 lg:pt-24 lg:pb-16">
      <div class="absolute inset-0 bg-gradient-to-b from-[#0B1F4B] via-[#0B1F4B] to-[#0F172A]"></div>
      <div class="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <span class="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300/80 mb-4">THỂ LỆ CUỘC THI</span>
        <h1 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.1] tracking-tight text-white max-w-[38ch]">
          Thể lệ cuộc thi Khởi nghiệp Sinh viên
        </h1>
        <div class="mt-5 w-14 h-[3px] bg-[#1E56D9]"></div>
        <p class="mt-5 text-sm sm:text-base text-slate-200/70 leading-relaxed max-w-[480px]">
          Quy trình và quy định tham gia cuộc thi, triển khai trên Hệ thống Hỗ trợ Sinh viên Khởi nghiệp (SESS) của Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT).
        </p>
      </div>
    </header>

    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        <!-- Cột trái: Mục lục số (sticky trên Desktop) -->
        <aside class="lg:col-span-3 space-y-6">
          <div class="lg:sticky lg:top-20">
            <h3 class="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 mb-4">Mục lục</h3>
            <nav class="space-y-1.5">
              <a
                v-for="(item, idx) in toc"
                :key="item.id"
                :href="item.href"
                class="block px-3 py-2.5 rounded-lg text-sm text-slate-600 hover:bg-[#F1F7FF] hover:text-[#1E56D9] border border-transparent hover:border-[#E4ECF7] transition-colors"
                @click="scrollTo(item.id)"
              >
                <span class="inline-block w-8 mr-2.5 text-[11px] font-mono font-bold text-[#0B1F4B]">{{ pad(idx + 1) }}</span>
                {{ item.label }}
              </a>
            </nav>
          </div>
        </aside>

        <!-- Cột phải: Các Điều khoản -->
        <div class="lg:col-span-9 space-y-8">
          <article
            v-for="(article, idx) in articles"
            :key="article.id"
            :id="article.id"
            class="scroll-section relative rounded-xl border border-slate-200 bg-white p-8 sm:p-10 shadow-sm"
          >
            <div class="absolute -left-10 top-8 lg:-left-14 hidden lg:block">
              <span class="text-[11px] font-mono font-bold text-slate-200">{{ pad(idx + 1) }}</span>
            </div>
            <div class="flex items-start gap-3 mb-4">
              <span class="flex-shrink-0 w-10 h-10 rounded border border-[#E4ECF7] bg-[#F8FAFC] flex items-center justify-center text-[11px] font-extrabold text-[#0B1F4B]">{{ pad(idx + 1) }}</span>
              <div>
                <h2 class="text-lg font-bold text-[#0B1F4B] tracking-tight">{{ article.title }}</h2>
              </div>
            </div>
            <div class="space-y-4 text-slate-700 leading-relaxed text-sm sm:text-base">
              <p v-for="(para, pIdx) in article.body" :key="pIdx" v-html="para" class="text-slate-700 leading-relaxed"></p>
            </div>
            <p v-if="article.note" class="mt-4 pt-4 border-t border-[#E4ECF7] text-sm text-slate-500 leading-relaxed">{{ article.note }}</p>
          </article>
        </div>
      </div>
    </main>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue';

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
    title: 'Điều 1. Đối tượng và điều kiện tham gia',
    body: [
      'Sinh viên đang học tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT), mọi khoa, ngành và trình độ.',
      'Tham gia dạng cá nhân hoặc thành nhóm theo quy định tại Điều 2 của Thể lệ này.',
      'Mỗi sinh viên chỉ được đăng ký một (01) dự án trong một kỳ thi.',
      'Dự án phải là ý tưởng mới, chưa từng được giải thưởng tại cuộc thi tương tự của CTUT.',
    ],
  },
  {
    id: 'd2',
    title: 'Điều 2. Quy định thành lập nhóm và Cố vấn',
    body: [
      'Mỗi nhóm gồm từ 02 đến 05 thành viên, có xác định 01 Trưởng nhóm làm người đại diện.',
      'Mỗi nhóm bắt buộc có ít nhất 01 Cố vấn là giảng viên hoặc nhân viên CTUT hướng dẫn toàn quá trình dự thi.',
      'Đăng ký nhóm và gửi yêu cầu có Cố vấn được thực hiện trực tiếp trên SESS.',
      'Thay đổi thành viên hoặc Cố vấn trong quá trình thi phải được Ban Tổ Chức phê duyệt trước khi thực hiện.',
    ],
  },
  {
    id: 'd3',
    title: 'Điều 3. Tiến trình các vòng thi',
    body: [
      '<strong>Đăng ký:</strong> nộp ý tưởng/hồ sơ dự án qua SESS trong thời gian đăng ký được công bố.',
      '<strong>Sơ khảo:</strong> Ban Tổ Chức lọc hồ sơ và công bố danh sách dự án được nhận tư vấn.',
      '<strong>Hoàn thiện / Mentoring:</strong> nhóm hoàn thiện dự án dưới sự hướng dẫn của Cố vấn, nộp hồ sơ chung kết qua SESS.',
      '<strong>Chung kết &amp; Bình chọn:</strong> thuyết trực tiếp trước Ban Giám Khảo và bình chọn công chúng trên nền tảng.',
    ],
    note: 'Lịch trình cụ thể của từng vòng được công bố trên trang Cuộc thi trước ngày mở đăng ký.',
  },
  {
    id: 'd4',
    title: 'Điều 4. Hồ sơ và minh chứng dự thi',
    body: [
      'Tất cả hồ sơ, bài nộp và minh chứng (file PDF, ảnh, video, liên kết demo) phải được tải lên SESS trước hạn nộp của từng vòng.',
      'Hồ sơ thiếu, sai định dạng hoặc nộp chậm hạn có thể bị loại khỏi vòng 평가 tiếp theo.',
      'Tác giả cam đoan ý tưởng không vi phạm bản quyền, bản quyền độc quyền hoặc bản quyền liên quan của bên thứ ba.',
    ],
  },
  {
    id: 'd5',
    title: 'Điều 5. Bản quyền ý tưởng và liêm chính học thuật',
    body: [
      'Sở hữu trí tuệ của dự án vẫn thuộc về nhóm tác giả.',
      'Ban Tổ Chức được quyền công bố, trưng bày và sử dụng nội dung dự án trong phạm vi phi lợi nhuận để phổ biến cuộc thi.',
      'Các hành vi sao chép, làm giả nghiên cứu sẽ được xử lý theo quy định disciplina của Trường.',
    ],
  },
  {
    id: 'd6',
    title: 'Điều 6. Chấm điểm, công bố kết quả và phúc khảo',
    body: [
      'Điểm tổng kết của mỗi dự án tính theo rubric công khai tại trang Tiêu chí đánh giá.',
      'Kết quả từng vòng được công bố trên SESS và trang Cuộc thi.',
      'Đơn khiếu nại phải nộp trong vòng 03 ngày sau khi công bố kết quả vòng liên quan.',
      'Ban Tổ Chức xử lý và phản hồi bằng văn bản trong vòng 07 ngày kể từ ngày nhận đơn. Quyết định phúc khảo là quyết định cuối cùng đối với vòng thi đó.',
    ],
  },
];

const scrollTo = (id) => {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};
</script>

<style scoped>
.scroll-section {
  scroll-margin-top: 160px;
}
</style>
