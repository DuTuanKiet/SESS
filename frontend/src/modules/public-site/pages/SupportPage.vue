<template>
  <section class="bg-[var(--sess-bg-page)] min-h-screen">
    <PublicPageHeader
      kicker="HỖ TRỢ"
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Hỗ trợ' }]"
      :title="content?.title || 'Trung tâm hỗ trợ SESS'"
      :description="content?.subtitle || 'Tra cứu nhanh câu hỏi thường gặp và quy trình tham gia cuộc thi khởi nghiệp sinh viên CTUT.'"
    />

    <main class="sess-container pt-8 pb-14 md:pt-10 md:pb-16">
      <div class="grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
        <!-- Cột trái: chọn nhóm câu hỏi -->
        <aside class="lg:sticky lg:top-24">
<section class="bg-white border-y border-slate-200/70 rounded-lg border border-slate-200/80 shadow-[0_2px_10px_rgba(11,37,69,0.05)] overflow-hidden">
                <div class="sess-card p-4 md:p-5 space-y-3">
                  <p class="text-[11px] font-semibold uppercase tracking-[0.15em] text-[var(--sess-ink-muted)] mb-2">Danh mục</p>
                  <ul class="border-t border-[var(--sess-border)]">
                <li
                  v-for="g in groups"
                  :key="g.id"
                  @click="selectedCategory.value = g.id"
                  :class="{
                    'text-[#0B2545] font-semibold bg-[#EBF2FC] border-l-2 border-[#0B2545]': selectedCategory.value === g.id,
                    'border-l-2 border-transparent': selectedCategory.value !== g.id,
                  }"
                  class="border-b border-[var(--sess-border)] py-2 text-sm cursor-pointer select-none hover:bg-[#F4F7FB] rounded-lg px-2 transition text-[var(--sess-navy-900)]"
                >
                  {{ g.title }}
                </li>
              </ul>
            </div>
          </section>

          <section class="mt-6 bg-white border-y border-slate-200/70 rounded-lg border border-slate-200/80 shadow-[0_2px_10px_rgba(11,37,69,0.05)] overflow-hidden">
            <div class="sess-card rounded-xl bg-[#0B2545] border border-white/10 text-white p-4 md:p-5 shadow-[0_20px_40px_-12px_rgba(11,31,75,0.45)]">
              <p class="text-sm font-semibold mb-2">Chưa tìm thấy câu trả lời?</p>
              <router-link to="/contact" class="text-sm text-slate-200/70 hover:text-white hover:underline transition-colors">Liên hệ Ban Tổ chức →</router-link>
            </div>
          </section>
        </aside>

        <!-- Cột phải: tìm kiếm và danh sách FAQ -->
        <div class="min-w-0">
          <input v-model="query" type="search" placeholder="Tìm câu hỏi..." aria-label="Lọc câu hỏi thường gặp"
            class="w-full mb-6 border border-[var(--sess-border)] px-4 py-2 text-sm focus:outline-none focus:border-[#1D4ED8]" />

          <div class="space-y-6">
            <div v-for="group in filteredGroups" :key="group.id">
              <section class="bg-white border-y border-slate-200/70 rounded-lg border border-slate-200/80 shadow-[0_2px_10px_rgba(11,37,69,0.05)] overflow-hidden">
                <div class="sess-card p-0 md:p-0">
                  <h2 class="px-6 py-4 text-base font-bold text-[#0B2545] border-b border-slate-200/80">{{ group.title }}</h2>
                  <div class="divide-y divide-slate-200/80">
                    <div v-for="item in group.items" :key="item.id" class="bg-white border border-slate-200/80 rounded-lg shadow-[0_2px_10px_rgba(11,37,69,0.05)] overflow-hidden">
                      <button type="button" class="flex w-full items-center justify-between gap-4 px-6 py-4 text-left border-b border-slate-200/80 last:border-b-0" :aria-expanded="isOpen(item.id)" @click="toggle(item.id)">
                        <span class="text-sm font-medium text-[#0B2545] leading-relaxed">{{ item.q }}</span>
                        <span class="text-sm leading-none text-[var(--sess-ink-muted)]">{{ isOpen(item.id) ? '−' : '+' }}</span>
                      </button>
                      <div v-show="isOpen(item.id)" class="px-6 pb-4 pt-2 border-t border-slate-200/80 bg-[#F8FAFC] text-sm leading-relaxed text-slate-700 whitespace-pre-line">{{ item.a }}</div>
                    </div>
                  </div>
                </div>
              </section>
            </div>
            <div v-if="filteredGroups.length === 0" class="px-6 py-10 text-center text-sm text-[var(--sess-ink-muted)]">Không tìm thấy câu hỏi phù hợp.</div>
          </div>
        </div>
      </div>
    </main>
  </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useSiteContent } from '@/modules/public/composables/useSiteContent';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';

const { data: content } = useSiteContent('support');

const query = ref('');
const openId = ref(null);
const selectedCategory = ref('all');

const groups = computed(() =>
  (Array.isArray(content.value?.sections) ? content.value.sections : []).map((g, i) => ({
    id: g?.id || `g-${i}`,
    title: g?.category || g?.title || 'Nhóm câu hỏi',
    items: Array.isArray(g?.items) ? g.items.map((it, j) => ({
      id: it?.id || `q-${i}-${j}`,
      q: it?.q || it?.question || '',
      a: it?.a || it?.answer || '',
    })) : [],
  }))
);

const filteredGroups = computed(() => {
  const q = query.value.trim().toLowerCase();
  const sel = selectedCategory.value;
  const list = (groups.value || []).filter((g) => sel === 'all' || g.id === sel);
  if (!q) return list;
  return list.map((g) => ({ ...g, items: (g.items || []).filter((it) => (it.q || '').toLowerCase().includes(q) || (it.a || '').toLowerCase().includes(q)) })).filter((g) => (g.items || []).length > 0);
});

function isOpen(id) { return openId.value === id; }
function toggle(id) { openId.value = openId.value === id ? null : id; }

watch(
  () => content.value,
  () => {
    const first = groups.value[0];
    selectedCategory.value = first ? first.id : 'all';
  },
  { immediate: true }
);
</script>
