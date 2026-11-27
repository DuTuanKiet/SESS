<template>
  <section class="bg-[var(--sess-bg-page)] min-h-screen">
    <PublicPageHeader
      kicker="TIÊU CHÍ ĐÁNH GIÁ"
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Cuộc thi', to: '/competitions' }, { label: 'Tiêu chí đánh giá' }]"
      :title="content?.title || 'Tiêu chí đánh giá cuộc thi'"
      :description="content?.subtitle || 'Khung chấm điểm chuẩn của Cuộc thi Khởi nghiệp Sinh viên CTUT: 3 phiếu đánh giá chính thức (Bài viết, Poster, Thuyết trình & Phản biện), mỗi phiếu tổng 100 điểm.'"
    />

    <main class="sess-container pt-8 pb-14 md:pt-10 md:pb-16">
      <!-- Thanh chọn 3 mẫu tiêu chí -->
      <div v-if="rubrics.length" class="mb-6 flex flex-wrap gap-2">
        <button
          v-for="(r, idx) in rubrics"
          :key="r.id || idx"
          type="button"
          class="rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition"
          :class="activeIndex === idx
            ? 'bg-[#1E56D9] text-white'
            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'"
          @click="activeIndex = idx"
        >
          {{ tabLabel(r, idx) }}
        </button>
      </div>

      <!-- Trạng thái dữ liệu rubric -->
      <div v-if="activeRubric" class="mb-6 sess-well px-4 py-3 text-sm text-[var(--sess-ink-muted)]">
        <span class="font-semibold">Dữ liệu trực tiếp:</span> {{ activeRubric.name }}
        (phiên bản {{ activeRubric.version }}, tổng điểm {{ activeRubric.totalWeight }}/{{ activeRubric.maxTotalScore }}).
      </div>
      <div v-else class="mb-6 sess-well px-4 py-3 text-sm text-[var(--sess-ink-muted)]">
        <span class="font-semibold">Khung tiêu chí tham khảo chuẩn:</span> Bộ tiêu chí chính thức sẽ hiển thị ngay khi Ban Tổ chức ban hành.
      </div>

      <!-- Bảng thang điểm chuyên nghiệp -->
      <div class="sess-card overflow-hidden mb-10">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-[#F1F5F9] border-b border-slate-200">
              <th class="px-4 py-3.5 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-600 text-left w-[12%]">Mã</th>
              <th class="px-4 py-3.5 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-600 text-left">Tiêu chí đánh giá</th>
              <th class="px-4 py-3.5 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-600 text-right w-[14%]">Điểm tối đa</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[var(--sess-border)]">
            <template v-for="(row, idx) in displayRows" :key="row.key">
              <tr v-if="row.type === 'group'" class="bg-[#F1F7FF]">
                <td colspan="3" class="px-4 py-2.5 text-xs font-bold text-[#1E56D9]">
                  {{ row.groupTitle || `Nhóm ${row.groupNo}` }}
                </td>
              </tr>
              <tr
                v-else
                :class="idx % 2 === 1 ? 'bg-[var(--sess-surface-muted)]' : ''"
                class="text-sm text-[var(--sess-ink-muted)]"
              >
                <td class="px-4 py-3.5 font-mono font-bold text-[var(--sess-navy-900)]">{{ row.criterion.code || pad(row.index) }}</td>
                <td class="px-4 py-3.5 font-medium text-[var(--sess-navy-900)]">{{ row.criterion.name }}</td>
                <td class="px-4 py-3.5 text-right font-semibold tabular-nums text-[var(--sess-navy-900)]">{{ row.criterion.max ?? row.criterion.maxScore ?? 10 }} điểm</td>
              </tr>
            </template>
            <tr class="bg-slate-50 font-bold">
              <td class="px-4 py-3.5"></td>
              <td class="px-4 py-3.5 text-[var(--sess-navy-900)]">Tổng kết</td>
              <td class="px-4 py-3.5 text-right tabular-nums text-[var(--sess-navy-900)]">{{ activeRubric ? activeRubric.totalWeight : 100 }} điểm</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Nguyên tắc tính điểm & công thức -->
      <div class="sess-card p-6 md:p-8">
        <div class="grid md:grid-cols-2 gap-5">
          <div class="space-y-3">
            <h3 class="text-base font-bold text-[var(--sess-navy-900)]">
              {{ content?.sections?.noteTitle ?? 'Nguyên tắc tính điểm & kiểm soát minh bạch' }}
            </h3>
            <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed">
              Công thức và cơ chế rà soát áp dụng đồng nhất cho mọi dự án.
            </p>
            <dl class="space-y-3 text-sm text-[var(--sess-ink-muted)] leading-relaxed">
              <div
                v-for="note in content?.sections?.notes || []"
                :key="note"
                class=""
              >
                <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)] mb-1">
                  {{ String(note || '').split(':')[0] }}
                </dt>
                <dd class="text-[var(--sess-ink-muted)]">
                  {{ String(note || '').slice(String(note || '').indexOf(':') + 1) }}
                </dd>
              </div>
            </dl>
          </div>
          <div class="space-y-3">
            <h3 class="text-base font-bold text-[var(--sess-navy-900)]">
              {{ content?.sections?.formulaTitle ?? 'Công thức tính điểm tổng kết' }}
            </h3>
            <p class="mb-4 text-sm text-[var(--sess-ink-muted)] leading-relaxed">
              Điểm tổng kết của một dự án tính theo công thức:
            </p>
            <p class="mb-6 text-lg font-bold text-[var(--sess-navy-900)] text-center" style="white-space: pre-line;">
              {{ content?.sections?.formulaText?.split('\n\n')[0] ?? 'Điểm tổng = Σ (Điểm tiêu chí)' }}
            </p>
            <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed" style="white-space: pre-line;">
              {{ content?.sections?.formulaText?.split('\n\n')[1] ?? 'Mỗi phiếu đánh giá (Bài viết / Poster / Thuyết trình & Phản biện) có tổng điểm tối đa là 100 điểm. Điểm từng tiêu chí được chấm theo thang điểm tối đa đã quy định.' }}
            </p>
          </div>
        </div>
      </div>
    </main>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useSiteContent } from '@/modules/public/composables/useSiteContent';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';
import { getActiveRubrics } from '@/services/rubricService';

const { data: content } = useSiteContent('criteria_notes');

const pad = (n) => String(n).padStart(2, '0');

const rubrics = ref([]);
const activeIndex = ref(0);
const loading = ref(true);

const activeRubric = computed(() => rubrics.value[activeIndex.value] || null);

function tabLabel(r, idx) {
  if (r.formType === 'ARTICLE') return 'Mẫu 01: Bài viết';
  if (r.formType === 'POSTER') return 'Mẫu 02: Poster';
  if (r.formType === 'PITCHING') return 'Mẫu 03: Thuyết trình & Phản biện';
  return r.name || `Mẫu ${idx + 1}`;
}

const displayRows = computed(() => {
  const list = Array.isArray(activeRubric.value?.criteria) ? activeRubric.value.criteria : [];
  const rows = [];
  let lastGroup = null;
  list.forEach((c, i) => {
    const groupKey = c.groupNo ? `${c.groupNo}` : '';
    if (groupKey && groupKey !== lastGroup) {
      rows.push({ type: 'group', key: `g-${groupKey}-${i}`, groupNo: c.groupNo, groupTitle: c.groupTitle });
      lastGroup = groupKey;
    }
    rows.push({ type: 'criterion', key: c.id || `c-${i}`, criterion: c, index: i + 1 });
  });
  return rows;
});

onMounted(async () => {
  try {
    const list = await getActiveRubrics();
    rubrics.value = Array.isArray(list) ? list : [];
  } catch {
    rubrics.value = [];
  } finally {
    loading.value = false;
  }
});
</script>