<template>
  <section class="bg-[var(--sess-bg-page)] min-h-screen">
    <PublicPageHeader
      kicker="TIÊU CHÍ ĐÁNH GIÁ"
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Cuộc thi', to: '/competitions' }, { label: 'Tiêu chí đánh giá' }]"
      :title="content?.title || 'Tiêu chí đánh giá cuộc thi'"
      :description="content?.subtitle || 'Khung chấm điểm chuẩn của Cuộc thi Khởi nghiệp Sinh viên CTUT: bảng tiêu chí, trọng số phần trăm và công thức tính điểm tổng kết — công khai và áp dụng đồng nhất trước khi mở đăng ký.'"
    />

    <main class="sess-container pt-8 pb-14 md:pt-10 md:pb-16 space-y-6">
      <!-- Thanh tab hành chính: 3 vòng thi theo đúng trình tự -->
      <section class="bg-white border-y border-slate-200/70 rounded-lg border border-slate-200/80 shadow-[0_2px_10px_rgba(11,37,69,0.05)] overflow-hidden">
        <div class="sess-card p-0 md:p-0">
          <div class="border-b border-slate-200/80 pb-4">
            <div class="flex flex-wrap gap-1.5 px-6 md:px-8">
              <button
                v-for="tab in tabs"
                :key="tab.key"
                type="button"
                class="rounded-md px-4 py-2.5 text-sm font-semibold transition-colors border"
                :class="
                  activeKey === tab.key
                    ? 'bg-[#0B2545] border-[#0B2545] text-white'
                    : 'bg-white border-slate-300 text-slate-700 hover:border-[#0B2545]/50 hover:bg-[#F4F7FB]'
                "
                @click="activeKey = tab.key"
              >
                {{ tab.label }}
              </button>
            </div>
          </div>

          <!-- Thanh tóm gọn 3 thông số trực quan -->
          <div v-if="activeRubric" class="gov-metric-strip p-6 md:p-8">
            <div>
              <p class="metric-label">Phần thi hiện tại</p>
              <p class="metric-value">{{ activeRubric.name }}</p>
              <p class="metric-subtext">Mẫu phiếu {{ activeRubric.formType }} · phiên bản {{ activeRubric.version }}</p>
            </div>
            <div>
              <p class="metric-label">Số nhóm tiêu chí</p>
              <p class="metric-value">{{ activeRubric.groupCount }}</p>
              <p class="metric-subtext">Tiêu chí được sắp xếp theo nhóm chấm điểm</p>
            </div>
            <div>
              <p class="metric-label">Tổng thang điểm</p>
              <p class="metric-value">{{ activeRubric.maxTotalScore }} điểm</p>
              <p class="metric-subtext">Điểm tiêu chí × trọng số / 100, thang tối đa 100</p>
            </div>
          </div>

          <div v-else class="px-6 md:px-8 py-10 text-center text-sm text-[var(--sess-ink-muted)]">
            Bộ tiêu chí chính thức sẽ hiển thị ngay khi Ban Tổ chức ban hành.
          </div>
        </div>
      </section>

      <!-- Bảng thang điểm chuyên nghiệp -->
      <section v-if="activeRubric" class="bg-white border-y border-slate-200/70 rounded-lg border border-slate-200/80 shadow-[0_2px_10px_rgba(11,37,69,0.05)] overflow-hidden">
        <div class="sess-card p-0 md:p-0 overflow-hidden">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-[#F4F7FB] border-b border-slate-200">
                <th class="px-4 py-3.5 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-600 text-center w-[8%]">STT</th>
                <th class="px-4 py-3.5 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-600 text-left">Tiêu chí đánh giá</th>
                <th class="px-4 py-3.5 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-600 text-right w-[18%]">Điểm tối đa</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200/80">
              <template v-for="row in displayRows" :key="row.key">
                <tr v-if="row.type === 'group'" class="bg-[#0B2545]/5">
                  <td colspan="3" class="px-6 py-3 text-xs font-bold uppercase tracking-[0.12em] text-[#0B2545] border-b border-slate-200/80">
                    {{ row.groupTitle || `Nhóm ${row.groupNo}` }}
                  </td>
                </tr>
                <tr v-else class="text-sm text-[var(--sess-ink-muted)] hover:bg-[#F4F7FB]/50 transition-colors">
                  <td class="px-6 py-4 text-center font-semibold text-[#0B2545] tabular-nums">{{ row.stt }}</td>
                  <td class="px-6 py-4 font-medium text-[#0B2545]">{{ row.label }}</td>
                  <td class="px-6 py-4 text-right tabular-nums">
                    <div class="flex items-end gap-2">
                      <span class="font-semibold text-slate-700">{{ row.criterion.maxScore }} điểm</span>
                      <div class="w-24 h-1 bg-slate-200 rounded-full overflow-hidden">
                        <div class="h-full bg-[#0B2545]" :style="{ width: row.criterion.weight + '%' }" title="Tỷ trọng {{ row.criterion.weight }}%"></div>
                      </div>
                    </div>
                  </td>
                </tr>
              </template>
              <tr class="bg-[#F4F7FB] font-bold border-t border-slate-200">
                <td class="px-6 py-4"></td>
                <td class="px-6 py-4 text-[#0B2545]">Tổng kết</td>
                <td class="px-6 py-4 text-right tabular-nums text-[#0B2545]">{{ activeRubric.maxTotalScore }} điểm</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Nguyên tắc tính điểm & công thức -->
      <section class="bg-white border-y border-slate-200/70 rounded-lg border border-slate-200/80 shadow-[0_2px_10px_rgba(11,37,69,0.05)] overflow-hidden">
        <div class="sess-card p-6 md:p-8">
          <div class="grid md:grid-cols-2 gap-6">
            <div class="space-y-3">
              <h3 class="text-base font-bold text-[#0B2545]">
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
              <h3 class="text-base font-bold text-[#0B2545]">
                {{ content?.sections?.formulaTitle ?? 'Công thức tính điểm tổng kết' }}
              </h3>
              <p class="mb-4 text-sm text-[var(--sess-ink-muted)] leading-relaxed">
                Điểm tổng kết của một dự án tính theo công thức:
              </p>
              <p class="mb-6 text-lg font-bold text-[#0B2545] text-center" style="white-space: pre-line;">
                {{ content?.sections?.formulaText?.split('\n\n')[0] ?? 'Điểm tổng = Σ (Điểm tiêu chí)' }}
              </p>
              <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed" style="white-space: pre-line;">
                {{ content?.sections?.formulaText?.split('\n\n')[1] ?? 'Mỗi phiếu đánh giá (Bài viết / Poster / Thuyết trình & Phản biện) có tổng điểm tối đa là 100 điểm. Điểm từng tiêu chí được chấm theo thang điểm tối đa đã quy định.' }}
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  </section>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useSiteContent } from '@/modules/public/composables/useSiteContent';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';
import { getActiveRubrics } from '@/services/rubricService';

const { data: content } = useSiteContent('criteria_notes');

const FORM_ORDER = ['ARTICLE', 'POSTER', 'PITCHING'];
const FORM_LABELS = {
  ARTICLE: 'Vòng Sơ loại – Bài viết',
  POSTER: 'Vòng Bán kết – Poster',
  PITCHING: 'Vòng Chung kết – Thuyết trình & Phản biện',
};

const rubrics = ref([]);
const activeKey = ref(null);

const tabs = computed(() => {
  const ordered = [...rubrics.value].sort(
    (a, b) => FORM_ORDER.indexOf(a.formType) - FORM_ORDER.indexOf(b.formType)
  );
  return ordered.map((r, i) => ({
    key: r.id || String(i),
    label: FORM_LABELS[r.formType] || r.name || `Vòng ${i + 1}`,
    rubric: r,
  }));
});

const activeRubric = computed(() => {
  if (!tabs.value.length) return null;
  const tab = tabs.value.find((t) => t.key === activeKey.value) || tabs.value[0];
  return tab ? tab.rubric : null;
});

const displayRows = computed(() => {
  const rubric = activeRubric.value;
  const list = Array.isArray(rubric?.criteria) ? rubric.criteria : [];
  const rows = [];
  let lastGroup = null;
  let stt = 0;
  list.forEach((c) => {
    const groupKey = c.groupNo ? `${c.groupNo}` : '';
    if (groupKey && groupKey !== lastGroup) {
      rows.push({ type: 'group', key: `g-${groupKey}`, groupNo: c.groupNo, groupTitle: c.groupTitle });
      lastGroup = groupKey;
    }
    stt++;
    rows.push({
      type: 'criterion',
      key: c.id || `c-${stt}`,
      stt,
      criterion: c,
      label: cleanCriterionText(c),
    });
  });
  return rows;
});

function cleanCriterionText(c) {
  const group = String(c.groupTitle || '').trim();
  const text = String(c.description || c.name || '').trim();
  let cleaned = text;
  if (group && cleaned.toLowerCase().startsWith(group.toLowerCase())) {
    cleaned = cleaned.slice(group.length).replace(/^[:.\-–—]\s*/, '').trim();
  }
  if (!cleaned) return text;
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

(async () => {
  try {
    const list = await getActiveRubrics();
    rubrics.value = Array.isArray(list) ? list : [];
    if (tabs.value.length && activeKey.value === null) {
      activeKey.value = tabs.value[0].key;
    }
  } catch {
    rubrics.value = [];
  }
})();
</script>

<style scoped>
/* Không cần style bổ sung */
</style>
