<template>
  <section class="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 lg:py-14">
    <PageHeader badge="Thể lệ" title="Thể lệ cuộc thi" lead="Quy trình và quy định tham gia Cuộc thi Khởi nghiệp Sinh viên tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT), triển khai qua Hệ thống Hỗ trợ Sinh viên Khởi nghiệp (SESS)." />

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
      <!-- Thanh mục lục neo (Desktop) -->
      <aside v-if="!isMobile" class="lg:col-span-3 space-y-6">
        <h3 class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Mục lục</h3>
        <nav class="space-y-2">
          <a v-for="item in toc" :key="item.id" :href="item.href" class="block px-3 py-2 text-sm text-slate-600 hover:bg-[#F1F7FF] hover:text-[#1E56D9] rounded-lg transition-colors" @click="scrollTo(item.id)">
            {{ item.label }}
          </a>
        </nav>
      </aside>

      <!-- Nội dung điều khoản -->
      <div class="lg:col-span-9 space-y-10">
        <article :id="toc[0].id" class="scroll-section rounded-xl border border-[#E4ECF7] bg-white p-8 sm:p-10 shadow-sm">
          <h2 class="text-lg font-bold text-[#0B1F4B] mb-3">Điều 1. Đối tượng dự thi</h2>
          <ul class="list-disc pl-6 space-y-2 text-slate-700 leading-relaxed">
            <li>Sinh viên đang học tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT).</li>
            <li>Tham gia dạng cá nhân hoặc thành nhóm theo quy định tại Điều 2.</li>
            <li>Mỗi sinh viên chỉ được đăng ký <strong>một (01) dự án</strong> trong một kỳ thi.</li>
          </ul>
        </article>

        <article :id="toc[1].id" class="scroll-section rounded-xl border border-[#E4ECF7] bg-white p-8 sm:p-10 shadow-sm">
          <h2 class="text-lg font-bold text-[#0B1F4B] mb-3">Điều 2. Quy định lập nhóm &amp; Cố vấn</h2>
          <ul class="list-disc pl-6 space-y-2 text-slate-700 leading-relaxed">
            <li>Mỗi nhóm gồm từ <strong>02 đến 05 thành viên</strong>, có xác định 01 Trưởng nhóm làm người đại diện.</li>
            <li>Mỗi nhóm <strong>bắt buộc có ít nhất 01 Cố vấn</strong> là giảng viên/CT staff CTUT hướng dẫn toàn quá trình.</li>
            <li>Đăng ký nhóm và gửi yêu cầu có Cố vấn được thực hiện trực tiếp trên SESS.</li>
            <li>Thay đổi thành viên hoặc Cố vấn trong quá trình thi phải được Ban Tổ Chức phê duyệt.</li>
          </ul>
        </article>

        <article :id="toc[2].id" class="scroll-section rounded-xl border border-[#E4ECF7] bg-white p-8 sm:p-10 shadow-sm">
          <h2 class="text-lg font-bold text-[#0B1F4B] mb-3">Điều 3. Quy trình các vòng thi</h2>
          <ol class="list-decimal pl-6 space-y-2 text-slate-700 leading-relaxed">
            <li><strong>Đăng ký:</strong> nộp ý tưởng/hồ sơ dự án qua SESS trong thời gian đăng ký.</li>
            <li><strong>Sơ khảo:</strong> Ban Tổ Chức lọc hồ sơ, công bố danh sách dự án được nhận tư vấn.</li>
            <li><strong>Hoàn thiện / Mentoring:</strong> nhóm hoàn thiện dự án dưới sự hướng dẫn của Cố vấn, nộp hồ sơ chung kết qua SESS.</li>
            <li><strong>Chung kết &amp; Bình chọn:</strong> thuyết trực tiếp trước Ban Giám Khảo và bình chọn công chúng trên nền tảng.</li>
          </ol>
          <p class="mt-3 text-sm text-slate-500">Lịch trình cụ thể của từng vòng được công bố trên trang Cuộc thi trước ngày mở đăng ký.</p>
        </article>

        <article :id="toc[3].id" class="scroll-section rounded-xl border border-[#E4ECF7] bg-white p-8 sm:p-10 shadow-sm">
          <h2 class="text-lg font-bold text-[#0B1F4B] mb-3">Điều 4. Quy định về minh chứng &amp; Bản quyền ý tưởng</h2>
          <ul class="list-disc pl-6 space-y-2 text-slate-700 leading-relaxed">
            <li>Tất cả hồ sơ, bài nộp và minh chứng (file PDF, ảnh, video, liên kết demo) phải được tải lên SESS trước hạn nộp của từng vòng.</li>
            <li>Hồ sơ thiếu, sai định dạng hoặc nộp chậm hạn có thể bị loại khỏi vòng 평가 tiếp theo.</li>
            <li><strong>Bản quyền ý tưởng:</strong> sở hữu trí tuệ của dự án vẫn thuộc về nhóm tác giả. Ban Tổ Chức được quyền công bố, trưng bày và sử dụng nội dung dự án trong phạm vi phi lợi nhuận để phổ biến cuộc thi.</li>
            <li>Tác giả cam đoan ý tưởng không vi phạm bản quyền, bản quyền độc quyền hoặc bản quyền liên quan của bên thứ ba.</li>
          </ul>
        </article>

        <article :id="toc[4].id" class="scroll-section rounded-xl border border-[#E4ECF7] bg-white p-8 sm:p-10 shadow-sm">
          <h2 class="text-lg font-bold text-[#0B1F4B] mb-3">Điều 5. Khiếu nại / Phúc khảo</h2>
          <ul class="list-disc pl-6 space-y-2 text-slate-700 leading-relaxed">
            <li>Đơn khiếu nại phải nộp trong vòng <strong>03 ngày</strong> sau khi công bố kết quả vòng liên quan.</li>
            <li>Gửi đơn qua SESS hoặc trực tiếp văn phòng Ban Tổ Chức, nêu rõ lý do và minh chứng kèm theo.</li>
            <li>Ban Tổ Chức xử lý và phản hồi bằng văn bản trong vòng <strong>07 ngày</strong> kể từ ngày nhận đơn.</li>
            <li>Quyết định phúc khảo của Ban Tổ Chức là quyết định cuối cùng đối với vòng thi đó.</li>
          </ul>
        </article>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import PageHeader from '@/components/common/PageHeader.vue';

const toc = [
  { id: 'd1', label: 'Điều 1. Đối tượng dự thi', href: '#d1' },
  { id: 'd2', label: 'Điều 2. Lập nhóm &amp; Cố vấn', href: '#d2' },
  { id: 'd3', label: 'Điều 3. Quy trình vòng thi', href: '#d3' },
  { id: 'd4', label: 'Điều 4. Minh chứng &amp; Bản quyền', href: '#d4' },
  { id: 'd5', label: 'Điều 5. Khiếu nại / Phúc khảo', href: '#d5' },
];

const isMobile = ref(false);
onMounted(() => {
  isMobile.value = window.innerWidth < 1024;
});

const scrollTo = (id) => {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};
</script>

<style scoped>
.scroll-section {
  scroll-margin-top: 100px;
}
</style>
