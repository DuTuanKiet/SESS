<template>
  <section class="bg-[var(--sess-bg-page)] min-h-screen">
    <PublicPageHeader
      kicker="TIÊU CHÍ ĐÁNH GIÁ"
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Cuộc thi', to: '/competitions' }, { label: 'Tiêu chí đánh giá' }]"
      title="Tiêu chí đánh giá cuộc thi"
      description="Khung chấm điểm chuẩn của Cuộc thi Khởi nghiệp Sinh viên CTUT: bảng tiêu chí, trọng số phần trăm và công thức tính điểm tổng kết."
    />

    <main class="sess-container py-10 md:py-12">
      <!-- Trạng thái dữ liệu rubric -->
      <div v-if="liveRubric" class="mb-10 rounded-lg border border-[var(--sess-gold-500)]/30 bg-[var(--sess-surface-muted)]/60 px-4 py-3 text-sm text-[var(--sess-gold-600)]">
        <span class="font-semibold">Dữ liệu trực tiếp:</span> đang sử dụng rubric <strong>{{ liveRubric.name }}</strong>
        (phiên bản {{ liveRubric.version }}, tổng trọng số {{ liveRubric.totalWeight }}%).
      </div>
      <div v-else class="mb-10 rounded-lg border border-[var(--sess-border)] bg-[var(--sess-surface-muted)] px-4 py-3 text-sm text-[var(--sess-ink-muted)]">
        <span class="font-semibold">Chưa kích hoạt rubric:</span> backend chưa có bộ tiêu chí ACTIVE →
        hiển thị khung tham khảo chuẩn 100% của cuộc thi Khởi nghiệp CTUT.
      </div>

      <!-- Bảng thang điểm chuyên nghiệp -->
      <div class="sess-card overflow-hidden mb-10">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-[var(--sess-navy-900)] text-white">
              <th class="px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-left w-[16%]">Mã tiêu chí</th>
              <th class="px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-left w-[26%]">Tên tiêu chí</th>
              <th class="px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-left">Nội dung đánh giá</th>
              <th class="px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-right w-[14%]">Trọng số</th>
              <th class="px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-center w-[14%]">Thang điểm</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[var(--sess-border)]">
            <tr
              v-for="(c, idx) in criteria"
              :key="c.id || idx"
              :class="idx % 2 === 1 ? 'bg-[var(--sess-surface-muted)]' : ''"
              class="text-sm text-[var(--sess-ink-muted)]"
            >
              <td class="px-5 py-3.5 font-mono font-bold text-[var(--sess-navy-900)]">TC-{{ pad(idx + 1) }}</td>
              <td class="px-5 py-3.5 font-medium text-[var(--sess-navy-900)]">{{ c.name }}</td>
              <td class="px-5 py-3.5 leading-relaxed">{{ c.description || '—' }}</td>
              <td class="px-5 py-3.5 text-right font-semibold tabular-nums text-[var(--sess-gold-500)]">{{ c.weight }}%</td>
              <td class="px-5 py-3.5 text-center">0 – 10</td>
            </tr>
            <tr class="bg-slate-50 font-bold">
              <td class="px-5 py-3.5"></td>
              <td class="px-5 py-3.5 text-[var(--sess-navy-900)]">Tổng kết</td>
              <td class="px-5 py-3.5 text-[var(--sess-ink-muted)]">Tổng trọng số các tiêu chí đánh giá</td>
              <td class="px-5 py-3.5 text-right tabular-nums text-[var(--sess-gold-500)]">{{ totalWeight }}%</td>
              <td class="px-5 py-3.5 text-center text-[var(--sess-navy-900)]">0 – 10</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Nguyên tắc tính điểm & công thức -->
      <div class="sess-card p-6 md:p-8">
        <div class="grid md:grid-cols-2 gap-5">
          <div class="space-y-3">
            <h3 class="text-base font-bold text-[var(--sess-navy-900)]">Nguyên tắc tính điểm & kiểm soát minh bạch</h3>
            <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed">
              Công thức và cơ chế rà soát áp dụng đồng nhất cho mọi dự án.
            </p>
            <dl class="space-y-3 text-sm text-[var(--sess-ink-muted)] leading-relaxed">
              <div>
                <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] mb-1">Chấm độc lập</dt>
                <dd class="text-[var(--sess-ink-muted)]">Mỗi giám khảo chấm điểm trên cơ sở hồ sơ nộp của mình, không trao đổi điểm với giám khảo khác trước khi công bố kết quả.</dd>
              </div>
              <div>
                <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] mb-1">Kiểm soát chênh lệch điểm</dt>
                <dd class="text-[var(--sess-ink-muted)]">Nếu chênh lệch điểm giữa các giám khảo đối cùng một mục vượt ngưỡng cho phép, Ban Tổ Chức điều phối chấm lại mục đó hoặc triển khai phúc khảo theo quy định thể lệ.</dd>
              </div>
              <div>
                <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-gold-500)] mb-1">Minh bạch</dt>
                <dd class="text-[var(--sess-ink-muted)]">Trọng số và thang điểm được công khai trước khi cuộc thi mở đăng ký; công thức tính áp dụng đồng nhất cho mọi dự án.</dd>
              </div>
            </dl>
          </div>
          <div class="space-y-3">
            <h3 class="text-base font-bold text-[var(--sess-navy-900)]">Công thức tính điểm tổng kết</h3>
            <p class="mb-4 text-sm text-[var(--sess-ink-muted)] leading-relaxed">
              Điểm tổng kết của một dự án tính theo công thức:
            </p>
            <p class="mb-6 text-lg font-bold text-[var(--sess-navy-900)] text-center">
              Điểm tổng = Σ (Điểm tiêu chí × Trọng số / 100)
            </p>
            <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed">
              Trong đó: trọng số quy đổi từ phần trăm sang hệ số (ví dụ 25% = 0,25), điểm từng tiêu chí chấm trên thang
              0–10 theo rubric. Tổng điểm tối đa là 10. Các chỉ số dưới 0 hoặc trên 10 sẽ được làm tròn về ranh giới
              thang điểm trước khi quy đổi.
            </p>
          </div>
        </div>
      </div>
    </main>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';
import { getActiveRubric } from '@/services/rubricService';

const pad = (n) => String(n).padStart(2, '0');

const fallbackCriteria = [
  { name: 'Ý tưởng & Sáng tạo', description: 'Mức độ mới mẻ, giải quyết vấn đề thực tế, tiềm năng phát triển.', weight: 25, minScore: 0, maxScore: 10, order: 1 },
  { name: 'Khả năng thực hiện & Kế hoạch', description: 'Độ khả thi kỹ thuật, thời gian, nguồn lực và giai đoạn thực hiện rõ ràng.', weight: 25, minScore: 0, maxScore: 10, order: 2 },
  { name: 'Tác động & Mô hình bền vững', description: 'Tác động xã hội, kinh tế và khả năng bảo trì/phát triển bền vững của dự án.', weight: 20, minScore: 0, maxScore: 10, order: 3 },
  { name: 'Đóng góp nhóm & Hướng dẫn Cố vấn', description: 'Phân công công việc rõ ràng, vai trò từng thành viên và sự tham gia của Cố vấn.', weight: 15, minScore: 0, maxScore: 10, order: 4 },
  { name: 'Trình bày & Hồ sơ nộp', description: 'Chất lượng hồ sơ, trang trình bày, thuyết trình và minh chứng đính kèm.', weight: 15, minScore: 0, maxScore: 10, order: 5 },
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
