<template>
  <section class="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 lg:py-14">
    <PageHeader badge="Tiêu chí đánh giá" title="Tiêu chí đánh giá" lead="Khung chấm điểm chuẩn của Cuộc thi Khởi nghiệp Sinh viên CTUT: bảng tiêu chí, trọng số phần trăm và công thức tính điểm tổng kết." />

    <!-- Trạng thái dữ liệu -->
    <div v-if="liveRubric" class="mb-8 rounded-lg border border-[#1E56D9]/20 bg-[#F1F7FF]/60 px-4 py-3 text-sm text-[#1E56D9]">
      <span class="font-semibold">Dữ liệu trực tiếp:</span> đang sử dụng rubric <strong>{{ liveRubric.name }}</strong>
      (phiên bản {{ liveRubric.version }}, tổng trọng số {{ liveRubric.totalWeight }}%).
    </div>
    <div v-else class="mb-8 rounded-lg border border-slate-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
      <span class="font-semibold">Chưa kích hoạt rubric:</span> backend chưa có bộ tiêu chí <em>ACTIVE</em> &rarr;
      hiển thị khung tham khảo chuẩn 100% của cuộc thi Khởi nghiệp CTUT.
    </div>

    <div class="rounded-xl border border-[#E4ECF7] bg-white p-8 sm:p-10 shadow-sm">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="border-b-2 border-slate-200">
            <th class="pb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 w-[6px]">STT</th>
            <th class="pb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 text-left">Tiêu chí đánh giá</th>
            <th class="pb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 text-center">Trọng số</th>
            <th class="pb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 text-center">Thang điểm</th>
            <th class="pb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 text-center">Điểm mục</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="(c, idx) in criteria" :key="c.name + idx" class="text-sm text-slate-700">
            <td class="py-4 text-slate-500 font-medium">{{ idx + 1 }}</td>
            <td class="py-4">
              <div class="font-medium text-[#0B1F4B]">{{ c.name }}</div>
              <div v-if="c.description" class="mt-1 text-xs text-slate-500">{{ c.description }}</div>
            </td>
            <td class="py-4 text-center font-medium text-[#1E56D9]">{{ c.weight }}%</td>
            <td class="py-4 text-center">{{ c.minScore }} &ndash; {{ c.maxScore }}</td>
            <td class="py-4 text-center text-slate-400">—</td>
          </tr>
          <tr class="border-t-2 border-t-[#0B1F4B]">
            <td class="py-4"></td>
            <td class="py-4 font-semibold text-[#0B1F4B]">Tổng kết</td>
            <td class="py-4 text-center font-semibold text-[#1E56D9]">{{ totalWeight }}%</td>
            <td class="py-4 text-center font-semibold">0 &ndash; 10</td>
            <td class="py-4 text-center font-semibold text-slate-600">—</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Công thức tính điểm -->
    <div class="mt-8 rounded-xl border border-[#E4ECF7] bg-white p-8 sm:p-10 shadow-sm">
      <h3 class="text-base font-bold text-[#0B1F4B] mb-4">Công thức tính điểm tổng kết</h3>
      <p class="mb-4 text-sm text-slate-700 leading-relaxed">
        Điểm tổng kết của một dự án tính theo công thức:
      </p>
      <p class="mb-6 text-lg font-bold text-[#0B1F4B] text-center">
        &nbsp;Tổng điểm = Σ (Điểm từng mục × Trọng số mục)&nbsp;
      </p>
      <p class="text-sm text-slate-600 leading-relaxed">
        Trong đó: trọng số mục quy đổi từ phần trăm sang hệ số (ví dụ 25% = 0,25), điểm từng mục chấm trên thang
        0&ndash;10 theo rubric. Tổng điểm tối đa là 10. Các chỉ số dưới 0 hoặc trên 10 sẽ được làm tròn về ranh giới
        thang điểm trước khi quy đổi.
      </p>
    </div>

    <!-- Nguyên tắc chấm điểm -->
    <div class="mt-8 rounded-xl border border-[#E4ECF7] bg-white p-8 sm:p-10 shadow-sm">
      <h3 class="text-base font-bold text-[#0B1F4B] mb-4">Nguyên tắc chấm điểm</h3>
      <ul class="list-disc pl-6 space-y-3 text-slate-700 leading-relaxed text-sm">
        <li><strong>Chấm độc lập:</strong> mỗi giám khảo chấm điểm trên basis hồ sơ nộp của mình, không trao đổi điểm với giám khảo khác trước khi công bố kết quả.</li>
        <li><strong>Kiểm soát lệch điểm:</strong> nếu chênh lệch điểm giữa các giám khảo đối cùng một mục vượt ngưỡng cho phép, Ban Tổ Chức điều phối chấm lại mục đó hoặc triển khai phúc khảo theo quy định.</li>
        <li><strong>Minh bạch:</strong> trọng số và thang điểm được công khai trước khi cuộc thi mở đăng ký; công thức tính áp dụng đồng nhất cho mọi dự án.</li>
      </ul>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import PageHeader from '@/components/common/PageHeader.vue';
import { getActiveRubric } from '@/services/rubricService';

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
