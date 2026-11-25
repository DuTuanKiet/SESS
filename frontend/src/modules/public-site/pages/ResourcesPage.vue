<template>
  <section class="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
    <div class="mb-8 text-center sm:mb-10">
      <p class="mb-3 inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-700 ring-1 ring-inset ring-indigo-200/70">Tài nguyên</p>
      <h1 class="text-3xl font-bold tracking-tight text-[#0f172a] sm:text-4xl">Tài nguyên &amp; Biểu mẫu</h1>
      <p class="mx-auto mt-3 max-w-[560px] text-sm leading-relaxed text-slate-500">Thư viện hướng dẫn, cấu trúc hồ sơ và quy cách nộp dành cho sinh viên khởi nghiệp CTUT.</p>
    </div>

    <div class="mb-8 flex flex-wrap items-center justify-center gap-2">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        class="rounded-full px-4 py-2 text-sm font-medium transition"
        :class="activeTab === tab.id ? 'bg-indigo-600 text-white shadow-[0_10px_22px_-14px_rgba(79,70,229,0.85)]' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'"
        @click="activeTab = tab.id"
      >{{ tab.label }}</button>
    </div>

    <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
      <article
        v-for="doc in visibleDocs"
        :key="doc.id"
        class="flex flex-col rounded-2xl border border-slate-200/60 bg-white p-6 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)]"
      >
        <div class="mb-3 flex items-center justify-between gap-2">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-700 ring-1 ring-inset ring-indigo-200/70">
            <component :is="doc.icon" class="h-3.5 w-3.5" />
            {{ doc.category }}
          </span>
          <span class="text-[11px] font-medium text-slate-400">{{ doc.meta }}</span>
        </div>
        <h2 class="text-lg font-bold text-[#0f172a]">{{ doc.title }}</h2>
        <p class="mt-2 text-sm leading-relaxed text-slate-600">{{ doc.summary }}</p>

        <div class="mt-5 flex items-center gap-2">
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            :aria-expanded="expandedId === doc.id"
            @click="toggle(doc.id)"
          >
            <BookOpen class="h-4 w-4" />
            {{ expandedId === doc.id ? 'Thu gọn' : 'Xem hướng dẫn' }}
            <ChevronDown class="h-4 w-4 transition-transform duration-300" :class="{ 'rotate-180': expandedId === doc.id }" />
          </button>
        </div>

        <div v-show="expandedId === doc.id" class="mt-5 border-t border-slate-100 pt-5">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Nội dung / Checklist</p>
          <ul class="mt-3 space-y-2">
            <li v-for="(line, i) in doc.content" :key="i" class="flex gap-2 text-sm leading-relaxed text-slate-600">
              <CheckCircle2 class="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
              <span>{{ line }}</span>
            </li>
          </ul>
        </div>
      </article>
    </div>

    <div class="mt-10 rounded-2xl border border-slate-200/60 bg-white p-6 text-center shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)] sm:p-8">
      <p class="text-sm font-semibold text-[#0f172a]">Chưa tìm thấy biểu mẫu bạn cần?</p>
      <p class="mx-auto mt-2 max-w-[560px] text-sm leading-relaxed text-slate-500">Liên hệ ban tổ chức để được cung cấp biểu mẫu hoặc hướng dẫn phù hợp với tình huống của bạn.</p>
      <router-link to="/contact" class="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_22px_-14px_rgba(79,70,229,0.85)] transition hover:-translate-y-px hover:bg-indigo-500">
        <Mail class="h-4 w-4" />Liên hệ ban tổ chức
      </router-link>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { BookOpen, ChevronDown, CheckCircle2, Mail, FileText, Presentation, Upload, Monitor } from 'lucide-vue-next';

const tabs = [
  { id: 'all', label: 'Tất cả' },
  { id: 'profile', label: 'Hồ sơ dự án' },
  { id: 'pitch', label: 'Pitch Deck' },
  { id: 'evidence', label: 'Minh chứng' },
  { id: 'system', label: 'Sổ tay SESS' },
];

const activeTab = ref('all');
const expandedId = ref(null);

const docs = [
  {
    id: 'doc-profile',
    category: 'Hồ sơ dự án',
    tab: 'profile',
    icon: FileText,
    meta: 'Hướng dẫn',
    title: 'Hướng dẫn lập hồ sơ dự án',
    summary: 'Cấu trúc hồ sơ dự án khởi nghiệp chuẩn để nộp trên hệ thống SESS.',
    content: [
      'Tên dự án, nhóm thực hiện và thông tin liên hệ của đội trưởng.',
      'Tóm tắt dự án (executive summary) ngắn gọn trong 150-200 từ.',
      'Vấn đề, giải pháp và lợi thế cạnh tranh của sản phẩm/dịch vụ.',
      'Mô hình kinh doanh, khách hàng mục tiêu và kế hoạch triển khai.',
      'Kết quả dự kiến, tác động và định hướng phát triển sau cuộc thi.',
    ],
  },
  {
    id: 'doc-pitch',
    category: 'Pitch Deck',
    tab: 'pitch',
    icon: Presentation,
    meta: 'Cấu trúc chuẩn',
    title: 'Cấu trúc Pitch Deck chuẩn',
    summary: 'Bố cục slide trình bày trước ban giám khảo theo thứ tự chuẩn.',
    content: [
      'Slide bìa: tên dự án, logo và tên nhóm/thành viên.',
      'Vấn đề & giải pháp: nêu rõ nhu cầu thị trường và cách giải quyết.',
      'Sản phẩm: hình ảnh, tính năng nổi bật và điểm khác biệt.',
      'Mô hình kinh doanh & thị trường mục tiêu.',
      'Kết quả đạt được, kế hoạch tài chính và lời kêu gọi hành động.',
    ],
  },
  {
    id: 'doc-evidence',
    category: 'Minh chứng',
    tab: 'evidence',
    icon: Upload,
    meta: 'Quy cách nộp',
    title: 'Quy cách nộp minh chứng (PDF / Video / Poster)',
    summary: 'Định dạng và yêu cầu kỹ thuật cho từng loại minh chứng tiến độ.',
    content: [
      'Tài liệu PDF: tối đa 20MB, đặt tên theo mẫu MãDựÁn_LoạiMinhChứng.',
      'Video: định dạng MP4, thời lượng 3-5 phút, độ phân giải tối thiểu 720p.',
      'Poster: kích thước A1/A0, định dạng PDF hoặc PNG chất lượng cao.',
      'Mỗi minh chứng cần gắn với mốc tiến độ tương ứng trên hệ thống.',
      'Kiểm tra kỹ nội dung trước khi nộp vì hồ sơ bị khóa sau thời hạn.',
    ],
  },
  {
    id: 'doc-handbook',
    category: 'Sổ tay SESS',
    tab: 'system',
    icon: Monitor,
    meta: 'Sổ tay',
    title: 'Sổ tay sử dụng hệ thống SESS',
    summary: 'Hướng dẫn thao tác cơ bản trên hệ thống quản lý dự án khởi nghiệp.',
    content: [
      'Đăng nhập bằng tài khoản sinh viên và hoàn thiện hồ sơ cá nhân.',
      'Tạo nhóm, thêm thành viên và khởi tạo dự án trong mục Dự án của tôi.',
      'Cập nhật tiến độ và tải lên minh chứng theo từng mốc thời gian.',
      'Theo dõi nhận xét của cố vấn và phản hồi trong khu vực cố vấn.',
      'Xem thông báo, lịch chấm điểm và kết quả bình chọn trên hệ thống.',
    ],
  },
];

const visibleDocs = computed(() =>
  activeTab.value === 'all' ? docs : docs.filter((d) => d.tab === activeTab.value)
);

function toggle(id) { expandedId.value = expandedId.value === id ? null : id; }
</script>