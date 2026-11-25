<template>
  <section class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
    <div class="mb-10">
      <p class="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#1E56D9] mb-2">Hỗ trợ</p>
      <h1 class="text-3xl sm:text-4xl font-bold text-[#0B1F4B] leading-tight">Trung tâm hỗ trợ SESS</h1>
      <div class="mt-3 w-12 h-[3px] bg-[#1E56D9]"></div>
      <p class="mt-4 text-sm text-[#4B5B7A] leading-relaxed max-w-[560px]">Tra cứu nhanh câu hỏi thường gặp và quy trình tham gia cuộc thi khởi nghiệp sinh viên CTUT.</p>
    </div>

    <input v-model="query" type="search" placeholder="Tìm câu hỏi..." aria-label="Lọc câu hỏi thường gặp"
      class="w-full max-w-md mb-10 border border-slate-200 px-4 py-2 text-sm focus:outline-none focus:border-[#1E56D9]" />

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">
      <aside class="lg:col-span-4 lg:sticky lg:top-24 self-start">
        <p class="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#4B5B7A] mb-3">Danh mục</p>
        <ul class="border-t border-slate-200">
          <li v-for="g in groups" :key="g.id" class="border-b border-slate-200 py-2 text-sm text-[#0B1F4B]">{{ g.title }}</li>
        </ul>
        <div class="mt-6 bg-[#0B1F4B] text-white p-5">
          <p class="text-sm font-semibold mb-2">Chưa tìm thấy câu trả lời?</p>
          <router-link to="/contact" class="text-sm text-[#9BB4E8] hover:underline">Liên hệ Ban Tổ chức →</router-link>
        </div>
      </aside>

      <div class="lg:col-span-8">
        <div v-for="group in filteredGroups" :key="group.id" class="mb-8">
          <h2 class="text-base font-bold text-[#0B1F4B] mb-3">{{ group.title }}</h2>
          <div class="border-t border-slate-200">
            <div v-for="item in group.items" :key="item.id" class="border-b border-slate-200">
              <button type="button" class="flex w-full items-center justify-between gap-4 py-3 text-left" :aria-expanded="isOpen(item.id)" @click="toggle(item.id)">
                <span class="text-sm font-medium text-[#0B1F4B]">{{ item.q }}</span>
                <span class="text-lg leading-none text-[#4B5B7A]">{{ isOpen(item.id) ? '−' : '+' }}</span>
              </button>
              <div v-show="isOpen(item.id)" class="pb-3 text-sm text-[#4B5B7A] leading-relaxed">{{ item.a }}</div>
            </div>
          </div>
        </div>
        <div v-if="filteredGroups.length === 0" class="py-10 text-center text-sm text-[#4B5B7A]">Không tìm thấy câu hỏi phù hợp.</div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';

const query = ref('');
const openId = ref(null);

const groups = [
  { id: 'account', title: 'Đăng ký & Tài khoản sinh viên', items: [
    { id: 'acc-1', q: 'Làm thế nào để đăng ký tài khoản sinh viên?', a: 'Sinh viên đăng nhập hệ thống SESS bằng tài khoản do nhà trường cấp. Nếu chưa có tài khoản, vui lòng liên hệ ban tổ chức qua trang Liên hệ.' },
    { id: 'acc-2', q: 'Tôi quên mật khẩu thì xử lý ra sao?', a: 'Tại màn hình đăng nhập, chọn chức năng lấy lại mật khẩu và làm theo hướng dẫn gửi về email sinh viên.' },
    { id: 'acc-3', q: 'Một sinh viên được tham gia bao nhiêu dự án?', a: 'Mỗi sinh viên nên tập trung vào một dự án chính trong mỗi mùa giải. Trường hợp đặc biệt cần thay đổi, vui lòng trao đổi với cố vấn phụ trách.' },
  ]},
  { id: 'team', title: 'Lập nhóm & Nộp dự án', items: [
    { id: 'team-1', q: 'Quy định số lượng thành viên trong một nhóm?', a: 'Mỗi nhóm cần có đội trưởng và các thành viên cố định được khai báo trong hệ thống. Danh sách thành viên phải được chốt trước hạn nộp hồ sơ.' },
    { id: 'team-2', q: 'Nộp hồ sơ dự án ở đâu và định dạng nào?', a: 'Hồ sơ dự án được nộp trực tiếp trong mục Dự án của tôi trên hệ thống SESS. Quy cách chi tiết tại trang Tài nguyên & Biểu mẫu.' },
    { id: 'team-3', q: 'Có thể chỉnh sửa dự án sau khi nộp không?', a: 'Bạn có thể cập nhật dự án trước khi vòng thi đóng. Sau thời hạn nộp, hồ sơ được khóa để phục vụ chấm điểm.' },
  ]},
  { id: 'advisor', title: 'Cố vấn & Minh chứng tiến độ', items: [
    { id: 'adv-1', q: 'Làm sao để được phân công cố vấn?', a: 'Ban tổ chức điều phối và phân công cố vấn cho từng dự án. Sinh viên theo dõi thông tin trong khu vực cố vấn.' },
    { id: 'adv-2', q: 'Minh chứng tiến độ cần nộp những gì?', a: 'Minh chứng tiến độ gồm các mốc công việc đã hoàn thành, kèm tài liệu, hình ảnh hoặc video. Quy cách nộp tại trang Tài nguyên & Biểu mẫu.' },
    { id: 'adv-3', q: 'Cố vấn đánh giá tiến độ như thế nào?', a: 'Cố vấn ghi nhận nhận xét và đánh giá theo từng mốc thời gian trên hệ thống. Sinh viên cần cập nhật tiến độ đúng hạn.' },
  ]},
  { id: 'judging', title: 'Chấm điểm & Bình chọn công khai', items: [
    { id: 'jud-1', q: 'Tiêu chí chấm điểm gồm những hạng mục nào?', a: 'Đề tài được đánh giá theo các tiêu chí công bố tại trang Tiêu chí đánh giá, bao gồm tính khả thi, tính đổi mới, hiệu quả và khả năng trình bày.' },
    { id: 'jud-2', q: 'Bình chọn công khai diễn ra khi nào?', a: 'Bình chọn công khai được mở theo thông báo của ban tổ chức tại mục Bình chọn.' },
    { id: 'jud-3', q: 'Khi nào có kết quả chính thức?', a: 'Kết quả được công bố sau khi ban giám khảo hoàn tất chấm điểm và ban tổ chức tổng hợp. Thông tin trao giải cập nhật trên trang Tin tức.' },
  ]},
];

const filteredGroups = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return groups;
  return groups.map((g) => ({ ...g, items: g.items.filter((it) => it.q.toLowerCase().includes(q) || it.a.toLowerCase().includes(q)) })).filter((g) => g.items.length > 0);
});

function isOpen(id) { return openId.value === id; }
function toggle(id) { openId.value = openId.value === id ? null : id; }
</script>
