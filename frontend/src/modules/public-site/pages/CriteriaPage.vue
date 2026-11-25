<template>
  <section class="relative w-full overflow-hidden">
    <!-- Editorial Header: signature navy, đồng bộ với About / Contact (Design-1) -->
    <header class="relative bg-[#0B1F4B] pt-16 pb-12 lg:pt-24 lg:pb-16">
      <div class="absolute inset-0 bg-gradient-to-b from-[#0B1F4B] via-[#0B1F4B] to-[#0F172A]"></div>
      <div class="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <span class="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300/80 mb-4">TIÊU CHÍ ĐÁNH GIÁ</span>
        <h1 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.1] tracking-tight text-white max-w-[38ch]">
          Tiêu chí đánh giá cuộc thi
        </h1>
        <div class="mt-5 w-14 h-[3px] bg-[#1E56D9]"></div>
        <p class="mt-5 text-sm sm:text-base text-slate-200/70 leading-relaxed max-w-[480px]">
          Khung chấm điểm chuẩn của Cuộc thi Khởi nghiệp Sinh viên CTUT: bảng tiêu chí, trọng số phần trăm và công thức tính điểm tổng kết.
        </p>
      </div>
    </header>

    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <!-- Trạng thái dữ liệu rubric -->
      <div v-if="liveRubric" class="mb-10 rounded-lg border border-[#1E56D9]/30 bg-[#F1F7FF]/60 px-4 py-3 text-sm text-[#1E56D9]">
        <span class="font-semibold">Dữ liệu trực tiếp:</span> đang sử dụng rubric <strong>{{ liveRubric.name }}</strong>
        (phiên bản {{ liveRubric.version }}, tổng trọng số {{ liveRubric.totalWeight }}%).
      </div>
      <div v-else class="mb-10 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
        <span class="font-semibold">Chưa kích hoạt rubric:</span> backend chưa có bộ tiêu chí ACTIVE →
        hiển thị khung tham khảo chuẩn 100% của cuộc thi Khởi nghiệp CTUT.
      </div>

      <!-- Bảng thang điểm chuyên nghiệp -->
      <div class="mb-10 rounded-xl border border-[#E4ECF7] bg-white shadow-sm overflow-hidden">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-[#0B1F4B]">
              <th class="py-4 px-6 text-left text-[11px] font-semibold uppercase tracking-wider text-white w-[16%]">Mã tiêu chí</th>
              <th class="py-4 px-6 text-left text-[11px] font-semibold uppercase tracking-wider text-white w-[26%]">Tên tiêu chí</th>
              <th class="py-4 px-6 text-left text-[11px] font-semibold uppercase tracking-wider text-white">Nội dung đánh giá</th>
              <th class="py-4 text-center text-[11px] font-semibold uppercase tracking-wider text-white w-[14%]">Trọng số</th>
              <th class="py-4 text-center text-[11px] font-semibold uppercase tracking-wider text-white w-[14%]">Thang điểm</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#E4ECF7]">
            <tr v-for="(c, idx) in criteria" :key="idx" :class="idx % 2 === 1 ? 'bg-[#F8FAFC]' : ''" class="text-sm text-slate-700">
              <td class="py-4 px-6 font-mono font-bold text-[#0B1F4B]">TC-{{ pad(idx + 1) }}</td>
              <td class="py-4 px-6 font-medium text-[#0B1F4B]">{{ c.name }}</td>
              <td class="py-4 px-6 text-slate-600 leading-relaxed">{{ c.description || '—' }}</td>
              <td class="py-4 px-6 text-center font-medium text-[#1E56D9]">{{ c.weight }}%</td>
              <td class="py-4 px-6 text-center">0 – 10</td>
            </tr>
            <tr class="bg-[#0B1F4B]/5 border-t border-t-[#0B1F4B]">
              <td class="py-4 px-6"></td>
              <td class="py-4 px-6 font-semibold text-[#0B1F4B]">Tổng kết</td>
              <td class="py-4 px-6 text-slate-600">Tổng trọng số các tiêu chí đánh giá</td>
              <td class="py-4 px-6 text-center font-semibold text-[#1E56D9]">{{ totalWeight }}%</td>
              <td class="py-4 px-6 text-center font-semibold text-[#0B1F4B]">0 – 10</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Nguyên tắc tính điểm & kiểm soát minh bạch -->
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-8 sm:p-10">
        <div class="flex items-start gap-3 mb-6">
          <span class="flex-shrink-0 w-8 h-8 rounded border border-[#E4ECF7] bg-[#0B1F4B] flex items-center justify-center text-[11px] font-extrabold text-white">01</span>
          <div>
            <h3 class="text-base font-bold text-[#0B1F4B]">Nguyên tắc tính điểm &amp; kiểm soát minh bạch</h3>
            <p class="mt-1 text-sm text-slate-500">Công thức và cơ chế rà soát áp dụng đồng nhất cho mọi dự án.</p>
          </div>
        </div>

        <p class="mb-4 text-sm text-slate-700 leading-relaxed">
          Điểm tổng kết của một dự án tính theo công thức:
        </p>
        <p class="mb-8 text-lg font-bold text-[#0B1F4B] text-center">
          Điểm tổng = Σ (Điểm tiêu chí × Trọng số / 100)
        </p>

        <p class="mb-6 text-sm text-slate-600 leading-relaxed">
          Trong đó: trọng số quy đổi từ phần trăm sang hệ số (ví dụ 25% = 0,25), điểm từng tiêu chí chấm trên thang
          0–10 theo rubric. Tổng điểm tối đa là 10. Các chỉ số dưới 0 hoặc trên 10 sẽ được làm tròn về ranh giới
          thang điểm trước khi quy đổi.
        </p>

        <dl class="space-y-3 text-sm text-slate-700 leading-relaxed">
          <div>
            <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1E56D9] mb-1">Chấm độc lập</dt>
            <dd class="text-slate-600">Mỗi giám khảo chấm điểm trên cơ sở hồ sơ nộp của mình, không trao đổi điểm với giám khảo khác trước khi công bố kết quả.</dd>
          </div>
          <div>
            <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1E56D9] mb-1">Kiểm soát chênh lệch điểm</dt>
            <dd class="text-slate-600">Nếu chênh lệch điểm giữa các giám khảo đối cùng một mục vượt ngưỡng cho phép, Ban Tổ Chức điều phối chấm lại mục đó hoặc triển khai phúc khảo theo quy định thể lệ.</dd>
          </div>
          <div>
            <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1E56D9] mb-1">Minh bạch</dt>
            <dd class="text-slate-600">Trọng số và thang điểm được công khai trước khi cuộc thi mở đăng ký; công thức tính áp dụng đồng nhất cho mọi dự án.</dd>
          </div>
        </dl>
      </div>
    </main>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { getActiveRubric } from '@/services/rubricService';

const pad = (n) => String(n).padStart(2, '0');

const fallbackCriteria = [
  { name: 'Ý tưởng &amp; Sáng tạo', description: 'Mức độ mới mẻ, giải quyết vấn đề thực tế, tiềm năng phát triển.', weight: 25, minScore: 0, maxScore: 10, order: 1 },
  { name: 'Khả năng thực hiện &amp; Kế hoạch', description: 'Độ khả thi kỹ thuật, thời gian, nguồn lực và giai đoạn thực hiện rõ ràng.', weight: 25, minScore: 0, maxScore: 10, order: 2 },
  { name: 'Tác động &amp; Mô hình bền vững', description: 'Tác động xã hội, kinh tế và khả năng manten/phát triển bền vững của dự án.', weight: 20, minScore: 0, maxScore: 10, order: 3 },
  { name: 'Đóng góp nhóm &amp; Hướng dẫn Cố vấn', description: 'Phân công công việc rõ ràng, vai trò từng thành viên và sự tham gia của Cố vấn.', weight: 15, minScore: 0, maxScore: 10, order: 4 },
  { name: 'Trình bày &amp; Hồ sơ nộp', description: 'Chất lượng hồ sơ, trang trình bày, thuyết trình và minh chứng đính kèm.', weight: 15, minScore: 0, maxScore: 10, order: 5 },
];

const liveRubric = ref(null);
const criteria = ref([]);
const totalWeight = ref(100);
const loading = ref(true);

onMounted(async () => {
  try {
    const rubric = await getActiveRubric();
    if (rubric && rubric.criteria.length) {
      liveRubric.value = rubric;
      criteria.value = rubric.criteria;
      totalWeight.value = rubric.totalWeight || 100;
    } else {
      criteria.value = fallbackCriteria;
      totalWeight.value = 100;
    }
  } catch {
    criteria.value = fallbackCriteria;
    totalWeight.value = 100;
  } finally {
    loading.value = false;
  }
});
</script>
