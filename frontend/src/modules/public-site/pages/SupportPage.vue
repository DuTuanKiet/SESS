<template>
  <section class="bg-[var(--sess-bg-page)] min-h-screen">
    <PublicPageHeader
      kicker="HỖ TRỢ"
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Hỗ trợ' }]"
      title="Trung tâm hỗ trợ SESS"
      description="Tra cứu nhanh câu hỏi thường gặp và quy trình tham gia cuộc thi khởi nghiệp sinh viên CTUT."
    />

    <main class="sess-container pt-8 pb-14 md:pt-10 md:pb-16">
      <div class="grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
        <!-- Cột trái: chọn nhóm câu hỏi -->
        <aside class="lg:sticky lg:top-24">
          <div class="sess-card p-4">
            <p class="text-[11px] font-semibold uppercase tracking-[0.15em] text-[var(--sess-ink-muted)] mb-2">Danh mục</p>
            <ul class="border-t border-[var(--sess-border)]">
              <li v-for="g in groups" :key="g.id" class="border-b border-[var(--sess-border)] py-2 text-sm text-[var(--sess-navy-900)]">{{ g.title }}</li>
            </ul>
          </div>

          <div class="mt-6 rounded-xl bg-[var(--sess-navy-900)] border border-white/10 text-white p-4 md:p-5 shadow-[0_20px_40px_-12px_rgba(11,31,75,0.45)]">
            <p class="text-sm font-semibold mb-2">Chưa tìm thấy câu trả lời?</p>
            <router-link to="/contact" class="text-sm text-slate-200/70 hover:text-white hover:underline transition-colors">Liên hệ Ban Tổ chức →</router-link>
          </div>
        </aside>

        <!-- Cột phải: tìm kiếm và danh sách FAQ -->
        <div class="min-w-0">
          <input v-model="query" type="search" placeholder="Tìm câu hỏi..." aria-label="Lọc câu hỏi thường gặp"
            class="w-full mb-6 border border-[var(--sess-border)] px-4 py-2 text-sm focus:outline-none focus:border-[var(--sess-gold-500)]" />

          <div class="sess-card divide-y divide-slate-200/80">
            <div v-for="group in filteredGroups" :key="group.id">
              <h2 class="px-6 py-4 text-base font-bold text-[var(--sess-navy-900)] border-b border-slate-200/80">{{ group.title }}</h2>
              <div v-for="item in group.items" :key="item.id" class="border-b border-slate-200/80">
                <button type="button" class="flex w-full items-center justify-between gap-4 px-6 py-4 text-left" :aria-expanded="isOpen(item.id)" @click="toggle(item.id)">
                  <span class="text-sm font-medium text-[var(--sess-navy-900)] leading-relaxed">{{ item.q }}</span>
                  <span class="text-sm leading-none text-[var(--sess-ink-muted)]">{{ isOpen(item.id) ? '−' : '+' }}</span>
                </button>
                <div v-show="isOpen(item.id)" class="px-6 pb-4 text-sm text-[var(--sess-ink-muted)] leading-relaxed">{{ item.a }}</div>
              </div>
            </div>
            <div v-if="filteredGroups.length === 0" class="px-6 py-10 text-center text-sm text-[var(--sess-ink-muted)]">Không tìm thấy câu hỏi phù hợp.</div>
          </div>
        </div>
      </div>
    </main>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';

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
