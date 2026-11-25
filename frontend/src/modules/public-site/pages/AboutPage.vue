<template>
  <section class="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 lg:py-14">
    <PageHeader badge="Giới thiệu" title="Về chúng tôi" lead="Hệ thống Hỗ trợ Sinh viên Khởi nghiệp (SESS) — nền tảng số của Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT) đồng hành cùng sinh viên từ ý tưởng đến dự án thực tế." />

    <!-- Giới thiệu SESS -->
    <div class="rounded-xl border border-[#E4ECF7] bg-white p-8 sm:p-10 shadow-sm mb-12">
      <h2 class="text-lg font-bold text-[#0B1F4B] mb-4">SESS là gì?</h2>
      <p class="text-slate-700 leading-relaxed mb-6">
        SESS (Student Entrepreneurship Support System) là hệ thống quản lý, đồng hành và đánh giá dự án khởi nghiệp sinh viên,
        triển khai tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT). Hệ thống giúp sinh viên đăng ký dự án, kết nối Cố vấn,
        theo dõi tiến độ các mốc đánh giá và nhận phê duyệt từ Ban Tổ Chức / Ban Giám Khảo theo quy trình minh bạch, chuẩn hóa.
      </p>
      <p class="text-slate-700 leading-relaxed">
        Mọi dữ liệu về cuộc thi, đội ngũ đánh giá và kết quả được quản lý trung tâm trên SESS, đảm bảo tính công bằng và truy vết
        trong toàn hành trình khởi nghiệp của sinh viên CTUT.
      </p>
    </div>

    <!-- Sứ mệnh -->
    <div class="rounded-xl border border-[#E4ECF7] bg-white p-8 sm:p-10 shadow-sm mb-12">
      <div class="flex flex-col lg:flex-row items-start gap-8">
        <div class="shrink-0 w-10 h-10 rounded-lg border border-[#1E56D9] bg-[#F1F7FF] flex items-center justify-center flex-shrink-0">
          <span class="text-[#1E56D9] font-bold text-lg">★</span>
        </div>
        <div>
          <h2 class="text-lg font-bold text-[#0B1F4B] mb-3">Sứ mệnh</h2>
          <p class="text-slate-700 leading-relaxed">
            Cung cấp nền tảng kỹ thuật và quy trình hỗ trợ sinh viên CTUT chuyển ý tưởng sáng tạo thành dự án khởi nghiệp thực
            tế, kết nối sinh viên với Cố vấn, Ban Giám Khảo và Ban Tổ Chức trong một môi trường minh bạch, công bằng và bền vững.
          </p>
        </div>
      </div>
    </div>

    <!-- 4 đối tượng phục vụ -->
    <div class="mb-12">
      <h2 class="text-lg font-bold text-[#0B1F4B] mb-6">Đối tượng hệ thống phục vụ</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div v-for="audience in audiences" :key="audience.key" class="rounded-xl border border-[#E4ECF7] bg-white p-6 sm:p-8 shadow-sm">
          <h3 class="text-base font-bold text-[#0B1F4B] mb-2">{{ audience.name }}</h3>
          <p class="text-sm text-slate-600 leading-relaxed">{{ audience.desc }}</p>
        </div>
      </div>
    </div>

    <!-- Thống kê (chỉ hiển thị khi gọi thành công GET /competitions/stats, không hard-code số liệu) -->
    <div v-if="statsLoaded" class="rounded-xl border border-[#E4ECF7] bg-white p-8 sm:p-10 shadow-sm">
      <h2 class="text-lg font-bold text-[#0B1F4B] mb-6">Tình hình cuộc thi trên hệ thống</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div class="rounded-lg border border-slate-200 bg-[#F8FAFC] p-6">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Tổng cuộc thi</p>
          <p class="mt-2 text-2xl font-bold text-[#0B1F4B]">{{ stats.total }}</p>
        </div>
        <div class="rounded-lg border border-slate-200 bg-[#F8FAFC] p-6">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Đang diễn ra</p>
          <p class="mt-2 text-2xl font-bold text-[#1E56D9]">{{ stats.ongoing }}</p>
        </div>
        <div class="rounded-lg border border-slate-200 bg-[#F8FAFC] p-6">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Sắp tới</p>
          <p class="mt-2 text-2xl font-bold text-[#1E56D9]">{{ stats.upcoming }}</p>
        </div>
        <div class="rounded-lg border border-slate-200 bg-[#F8FAFC] p-6">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Đã kết thúc</p>
          <p class="mt-2 text-2xl font-bold text-slate-500">{{ stats.ended }}</p>
        </div>
      </div>
      <p class="mt-4 text-xs text-slate-500">Dữ liệu lấy từ API công khai GET /competitions/stats tại thời điểm tải trang.</p>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import httpClient from '@/services/http/httpClient';
import PageHeader from '@/components/common/PageHeader.vue';

const audiences = [
  {
    key: 'students',
    name: 'Sinh viên',
    desc: 'Đăng ký dự án, kết nối Cố vấn, nộp hồ sơ vòng thi và theo dõi tiến độ đánh giá trên SESS.',
  },
  {
    key: 'advisors',
    name: 'Cố vấn',
    desc: 'Giảng viên CTUT hướng dẫn nhóm sinh viên, theo dõi mốc tiến độ và đóng góp ý kiến đánh giá.',
  },
  {
    key: 'judges',
    name: 'Ban Giám Khảo',
    desc: 'Nhận phân công dự án, chấm điểm theo rubric công khai và đưa ra nhận xét chuyên sâu.',
  },
  {
    key: 'organizers',
    name: 'Ban Tổ Chức',
    desc: 'Xây dựng lịch trình cuộc thi, duyệt hồ sơ, công bố kết quả và quản lý toàn quy trình trên hệ thống.',
  },
];

const stats = ref({ total: 0, ongoing: 0, upcoming: 0, ended: 0 });
const statsLoaded = ref(false);
const loading = ref(true);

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
    statsLoaded.value = true;
  } catch {
    statsLoaded.value = false;
  } finally {
    loading.value = false;
  }
});
</script>
