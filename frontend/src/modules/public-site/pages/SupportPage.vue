<template>
  <section class="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
    <div class="mb-8 text-center sm:mb-10">
      <p class="mb-3 inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-700 ring-1 ring-inset ring-indigo-200/70">Trung tâm hỗ trợ</p>
      <h1 class="text-3xl font-bold tracking-tight text-[#0f172a] sm:text-4xl">Trung tâm hỗ trợ SESS</h1>
      <p class="mx-auto mt-3 max-w-[560px] text-sm leading-relaxed text-slate-500">Tra cứu nhanh câu hỏi thường gặp và quy trình tham gia cuộc thi khởi nghiệp sinh viên CTUT.</p>
    </div>

    <div class="mx-auto mb-10 max-w-2xl">
      <div class="relative">
        <Search class="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          v-model="query"
          type="search"
          placeholder="Tìm câu hỏi, ví dụ: nộp minh chứng, chấm điểm..."
          aria-label="Lọc câu hỏi thường gặp"
          class="w-full rounded-2xl border border-slate-200/60 bg-white py-3 pl-11 pr-4 text-sm text-slate-700 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)] outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
        />
      </div>
    </div>

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div class="space-y-8 lg:col-span-8">
        <div v-for="group in filteredGroups" :key="group.id">
          <div class="mb-3 flex items-center gap-2">
            <span class="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100">
              <component :is="group.icon" class="h-4 w-4" />
            </span>
            <h2 class="text-base font-bold text-[#0f172a]">{{ group.title }}</h2>
          </div>
          <div class="overflow-hidden rounded-2xl border border-slate-200/60 bg-white shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)]">
            <div v-for="item in group.items" :key="item.id" class="border-b border-slate-100 last:border-b-0">
              <button
                type="button"
                class="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-slate-50/70"
                :aria-expanded="isOpen(item.id)"
                @click="toggle(item.id)"
              >
                <span class="text-sm font-semibold text-slate-700">{{ item.q }}</span>
                <ChevronDown class="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-300" :class="{ 'rotate-180': isOpen(item.id) }" />
              </button>
              <div v-show="isOpen(item.id)" class="px-5 pb-4">
                <p class="text-sm leading-relaxed text-slate-600">{{ item.a }}</p>
              </div>
            </div>
          </div>
        </div>

        <div v-if="filteredGroups.length === 0" class="rounded-2xl border border-slate-200/60 bg-white p-8 text-center shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)]">
          <p class="text-sm text-slate-600">Không tìm thấy câu hỏi phù hợp. Vui lòng thử từ khóa khác hoặc liên hệ ban tổ chức.</p>
        </div>
      </div>

      <aside class="space-y-6 lg:col-span-4">
        <div class="rounded-2xl border border-slate-200/60 bg-white p-6 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)]">
          <h2 class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Quy trình nhanh</h2>
          <ol class="mt-4 space-y-4">
            <li v-for="(step, i) in steps" :key="step.title" class="flex gap-3">
              <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">{{ i + 1 }}</span>
              <div>
                <p class="text-sm font-semibold text-[#0f172a]">{{ step.title }}</p>
                <p class="mt-1 text-xs leading-relaxed text-slate-500">{{ step.desc }}</p>
              </div>
            </li>
          </ol>
        </div>

        <div class="rounded-2xl border border-slate-200/60 bg-white p-6 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)]">
          <h2 class="text-sm font-bold text-[#0f172a]">Vẫn cần hỗ trợ?</h2>
          <p class="mt-2 text-xs leading-relaxed text-slate-500">Gửi câu hỏi trực tiếp cho ban tổ chức hoặc xem chi tiết thể lệ cuộc thi.</p>
          <div class="mt-4 flex flex-col gap-2">
            <router-link to="/contact" class="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_22px_-14px_rgba(79,70,229,0.85)] transition hover:-translate-y-px hover:bg-indigo-500">
              <Mail class="h-4 w-4" />Liên hệ ban tổ chức
            </router-link>
            <router-link to="/rules" class="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
              <FileText class="h-4 w-4" />Xem thể lệ cuộc thi
            </router-link>
          </div>
        </div>
      </aside>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { Search, ChevronDown, Mail, FileText, UserPlus, Users, ClipboardCheck, Trophy } from 'lucide-vue-next';

const query = ref('');
const openId = ref(null);

const groups = [
  {
    id: 'account',
    title: 'Đăng ký & Tài khoản sinh viên',
    icon: UserPlus,
    items: [
      { id: 'acc-1', q: 'Làm thế nào để đăng ký tài khoản sinh viên?', a: 'Sinh viên đăng nhập hệ thống SESS bằng tài khoản do nhà trường cấp. Nếu chưa có tài khoản, vui lòng liên hệ ban tổ chức qua trang Liên hệ để được hướng dẫn tạo tài khoản.' },
      { id: 'acc-2', q: 'Tôi quên mật khẩu thì xử lý ra sao?', a: 'Tại màn hình đăng nhập, chọn chức năng lấy lại mật khẩu và làm theo hướng dẫn gửi về email sinh viên. Nếu email không nhận được, hãy liên hệ ban tổ chức để được hỗ trợ.' },
      { id: 'acc-3', q: 'Một sinh viên được tham gia bao nhiêu dự án?', a: 'Mỗi sinh viên nên tập trung vào một dự án chính trong mỗi mùa giải để đảm bảo chất lượng. Trường hợp đặc biệt cần thay đổi, vui lòng trao đổi với cố vấn phụ trách.' },
    ],
  },
  {
    id: 'team',
    title: 'Lập nhóm & Nộp dự án',
    icon: Users,
    items: [
      { id: 'team-1', q: 'Quy định số lượng thành viên trong một nhóm?', a: 'Mỗi nhóm dự án cần có đội trưởng và các thành viên cố định được khai báo trong hệ thống. Danh sách thành viên phải được chốt trước hạn nộp hồ sơ dự án của vòng tương ứng.' },
      { id: 'team-2', q: 'Nộp hồ sơ dự án ở đâu và định dạng nào?', a: 'Hồ sơ dự án được nộp trực tiếp trong mục Dự án của tôi trên hệ thống SESS. Các định dạng và quy cách chi tiết được trình bày tại trang Tài nguyên & Biểu mẫu.' },
      { id: 'team-3', q: 'Có thể chỉnh sửa dự án sau khi nộp không?', a: 'Bạn có thể cập nhật dự án trước khi vòng thi đóng. Sau thời hạn nộp, hồ sơ được khóa để phục vụ chấm điểm và không thể chỉnh sửa.' },
    ],
  },
  {
    id: 'advisor',
    title: 'Cố vấn & Minh chứng tiến độ',
    icon: ClipboardCheck,
    items: [
      { id: 'adv-1', q: 'Làm sao để được phân công cố vấn?', a: 'Ban tổ chức điều phối và phân công cố vấn cho từng dự án. Sinh viên theo dõi thông tin cố vấn và lịch làm việc trong khu vực cố vấn của hệ thống.' },
      { id: 'adv-2', q: 'Minh chứng tiến độ cần nộp những gì?', a: 'Minh chứng tiến độ gồm các mốc công việc đã hoàn thành, kèm tài liệu, hình ảnh hoặc video thể hiện kết quả. Quy cách nộp được mô tả chi tiết tại trang Tài nguyên & Biểu mẫu.' },
      { id: 'adv-3', q: 'Cố vấn đánh giá tiến độ như thế nào?', a: 'Cố vấn ghi nhận nhận xét và đánh giá theo từng mốc thời gian trên hệ thống. Sinh viên cần cập nhật tiến độ đúng hạn để cố vấn theo dõi và phản hồi kịp thời.' },
    ],
  },
  {
    id: 'judging',
    title: 'Chấm điểm & Bình chọn công khai',
    icon: Trophy,
    items: [
      { id: 'jud-1', q: 'Tiêu chí chấm điểm gồm những hạng mục nào?', a: 'Đề tài được đánh giá theo các tiêu chí công bố tại trang Tiêu chí đánh giá, bao gồm tính khả thi, tính đổi mới, hiệu quả và khả năng trình bày. Điểm chi tiết do ban giám khảo tổng hợp.' },
      { id: 'jud-2', q: 'Bình chọn công khai diễn ra khi nào?', a: 'Bình chọn công khai được mở theo thông báo của ban tổ chức tại mục Bình chọn. Kết quả bình chọn là một thành phần tham khảo trong tổng kết chung cuộc.' },
      { id: 'jud-3', q: 'Khi nào có kết quả chính thức?', a: 'Kết quả được công bố sau khi ban giám khảo hoàn tất chấm điểm và ban tổ chức tổng hợp. Thông tin trao giải được cập nhật trên trang Tin tức & Sự kiện.' },
    ],
  },
];

const filteredGroups = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return groups;
  return groups
    .map((g) => ({
      ...g,
      items: g.items.filter((it) => it.q.toLowerCase().includes(q) || it.a.toLowerCase().includes(q)),
    }))
    .filter((g) => g.items.length > 0);
});

const steps = [
  { title: 'Đăng ký tài khoản', desc: 'Đăng nhập SESS bằng tài khoản sinh viên do nhà trường cấp.' },
  { title: 'Lập nhóm & chọn dự án', desc: 'Tạo nhóm, khai báo thành viên và khởi tạo hồ sơ dự án.' },
  { title: 'Nộp minh chứng tiến độ', desc: 'Cập nhật tiến độ và nộp minh chứng theo mốc thời gian.' },
  { title: 'Chấm điểm & chung kết', desc: 'Ban giám khảo chấm điểm, bình chọn và công bố kết quả.' },
];

function isOpen(id) { return openId.value === id; }
function toggle(id) { openId.value = openId.value === id ? null : id; }
</script>