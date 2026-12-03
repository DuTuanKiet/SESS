<template>
  <section class="bg-[var(--sess-bg-page)] min-h-screen">
    <PublicPageHeader
      kicker="VỀ CHÚNG TÔI"
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Giới thiệu', to: '/about' }, { label: 'Về chúng tôi' }]"
      :title="content?.title || 'Hệ thống SESS tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ'"
      :description="content?.subtitle || 'Nền tảng số đồng hành sinh viên CTUT từ ý tưởng đến dự án khởi nghiệp thực tế — quy trình minh bạch, đánh giá công bằng, dữ liệu trung tâm.'"
    />

    <main class="sess-container pt-8 pb-14 md:pt-10 md:pb-16 space-y-6">

      <!-- Tổng quan SESS-CTUT -->
      <section class="sess-card overflow-hidden">
        <header class="px-6 md:px-8 pt-6 md:pt-7 pb-3">
          <h2 class="sess-panel-title text-lg tracking-tight">Tổng quan SESS-CTUT</h2>
          <p class="mt-2 text-sm text-[var(--sess-ink-muted)]">Hệ thống Hỗ trợ Sinh viên Khởi nghiệp của Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT).</p>
        </header>
        <div class="px-6 md:px-8 pb-6 md:pb-7 text-sm sm:text-base text-[var(--sess-ink-muted)] leading-relaxed space-y-3">
          <div v-for="(p, idx) in paragraphs(content?.sections?.intro)" :key="idx" v-html="safeHtml(p)"></div>
        </div>
      </section>

      <!-- Đơn vị chủ trì (5/7) -->
      <section class="sess-card overflow-hidden">
        <div class="grid grid-cols-1 lg:grid-cols-12">
          <!-- Cột trái: thông tin đơn vị (nền Navy nhạt, thanh nhấn dọc) -->
          <div class="lg:col-span-5 bg-[#F4F7FB] border-l-[3px] border-l-[#0B2545] p-6 md:p-7">
            <h2 class="sess-panel-title text-lg tracking-tight mb-4">Đơn vị chủ trì</h2>
            <p class="text-sm font-bold text-[#0B2545] leading-snug">{{ unit.name }}</p>
            <p class="mt-1 text-sm text-[var(--sess-ink-muted)] leading-snug">{{ unit.unit }}</p>

            <ul class="mt-5 space-y-3 text-sm text-[var(--sess-ink-muted)]">
              <li class="flex items-start gap-2.5">
                <svg class="h-4 w-4 mt-0.5 shrink-0 text-[#0B2545]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M17.657 16.657L13.414 20.9a1.94 1.94 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                <span class="leading-snug">{{ unit.address }}</span>
              </li>
              <li class="flex items-start gap-2.5">
                <svg class="h-4 w-4 mt-0.5 shrink-0 text-[#0B2545]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                <a :href="`mailto:${unit.email}`" class="hover:text-[#0B2545] hover:underline underline-offset-4 break-all">{{ unit.email }}</a>
              </li>
              <li class="flex items-start gap-2.5">
                <svg class="h-4 w-4 mt-0.5 shrink-0 text-[#0B2545]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                <span class="leading-snug">{{ unit.hours }}</span>
              </li>
            </ul>
          </div>

          <!-- Cột phải: vai trò chủ trì + nhiệm vụ trọng tâm + thông số -->
          <div class="lg:col-span-7 bg-white p-6 md:p-7 lg:border-l border-[#D8E2EE]">
            <p class="text-sm sm:text-base text-[var(--sess-ink-muted)] leading-relaxed" v-html="safeHtml(unit.desc)"></p>

            <h3 class="mt-5 mb-3 text-sm font-bold text-[#0B2545] uppercase tracking-wide">Nhiệm vụ trọng tâm</h3>
            <ul class="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
              <li v-for="(task, idx) in unitTasks" :key="idx" class="flex items-start gap-2.5 text-sm text-[var(--sess-ink-muted)] leading-snug">
                <span class="mt-0.5 shrink-0 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#0B2545]/10 text-[#0B2545]">
                  <svg class="h-2.5 w-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"/></svg>
                </span>
                <span>{{ task }}</span>
              </li>
            </ul>

            <div class="mt-6 grid grid-cols-3 divide-x divide-[#D8E2EE] rounded-lg border border-[#D8E2EE] bg-[#F8FAFC] py-3">
              <div v-for="(m, idx) in unitMetrics" :key="idx" class="px-3 text-center">
                <p class="text-xl font-bold text-[#0B2545] leading-none tracking-tight">{{ m.value }}</p>
                <p class="mt-1 text-[11px] font-medium text-[var(--sess-ink-muted)] leading-tight">{{ m.label }}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Sứ mệnh – Tầm nhìn – Giá trị cốt lõi -->
      <section class="sess-card overflow-hidden">
        <header class="px-6 md:px-8 pt-6 md:pt-7 pb-4">
          <h2 class="sess-panel-title text-lg tracking-tight">Sứ mệnh – Tầm nhìn – Giá trị cốt lõi</h2>
          <p class="mt-2 text-sm text-[var(--sess-ink-muted)]">Nền tảng tư duy và hành động của mọi thành viên trong hệ sinh thái SESS-CTUT.</p>
        </header>

        <div class="px-6 md:px-8 pb-6 md:pb-7 space-y-5">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <article class="rounded-lg border border-[#D8E2EE] border-t-[3px] border-t-[#0B2545] bg-white p-5 shadow-[0_1px_3px_rgba(11,37,69,0.06),0_6px_16px_rgba(11,37,69,0.04)]">
              <h3 class="text-sm font-bold text-[#0B2545] mb-2">Sứ mệnh</h3>
              <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed" v-html="safeHtml(content?.sections?.mission || '')"></p>
            </article>
            <article class="rounded-lg border border-[#D8E2EE] border-t-[3px] border-t-[#0B2545] bg-white p-5 shadow-[0_1px_3px_rgba(11,37,69,0.06),0_6px_16px_rgba(11,37,69,0.04)]">
              <h3 class="text-sm font-bold text-[#0B2545] mb-2">Tầm nhìn</h3>
              <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed" v-html="safeHtml(content?.sections?.vision || '')"></p>
            </article>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <article
              v-for="(val, idx) in valuesList(content?.sections?.values)"
              :key="idx"
              class="rounded-lg border border-[#D8E2EE] border-t-[3px] border-t-[#0B2545] bg-white p-4 shadow-[0_1px_3px_rgba(11,37,69,0.06),0_6px_16px_rgba(11,37,69,0.04)] flex flex-col"
            >
              <h3 class="text-sm font-semibold text-[#0B2545] mb-1.5">{{ val.title }}</h3>
              <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed flex-1">{{ val.desc }}</p>
            </article>
          </div>
        </div>
      </section>

      <!-- 4 vai trò vận hành -->
      <section class="sess-card overflow-hidden">
        <header class="px-6 md:px-8 pt-6 md:pt-7 pb-4">
          <h2 class="sess-panel-title text-lg tracking-tight">4 vai trò vận hành của hệ thống</h2>
          <p class="mt-2 text-sm text-[var(--sess-ink-muted)]">Mỗi bên tham gia có quyền và trách nhiệm rõ ràng trên SESS.</p>
        </header>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 px-6 md:px-8 pb-6 md:pb-7">
          <div
            v-for="role in content?.sections?.roles || []"
            :key="role.role"
            class="rounded-lg border border-[#D8E2EE] bg-white p-5 shadow-[0_1px_3px_rgba(11,37,69,0.06),0_6px_16px_rgba(11,37,69,0.04)]"
          >
            <h3 class="text-sm font-semibold text-[#0B2545] mb-1.5">{{ role.title }}</h3>
            <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed">{{ roleDescription(role) }}</p>
          </div>
        </div>
      </section>

      <!-- Lộ trình đồng hành 04 giai đoạn -->
      <section class="sess-card overflow-hidden">
        <header class="px-6 md:px-8 pt-6 md:pt-7 pb-4">
          <h2 class="sess-panel-title text-lg tracking-tight">Lộ trình đồng hành 04 giai đoạn</h2>
          <p class="mt-2 text-sm text-[var(--sess-ink-muted)]">Từ ý tưởng đến kết nối ươm tạo, mỗi giai đoạn có mục tiêu và kết quả đầu ra rõ ràng.</p>
        </header>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 px-6 md:px-8 pb-6 md:pb-7">
          <article
            v-for="(step, idx) in roadmapList"
            :key="step.step || idx"
            class="relative rounded-lg border border-[#D8E2EE] bg-white p-5 shadow-[0_1px_3px_rgba(11,37,69,0.06),0_6px_16px_rgba(11,37,69,0.04)] flex flex-col"
          >
            <span class="text-2xl font-bold text-[#0B2545]/15 leading-none tracking-tight">{{ step.step }}</span>
            <h3 class="mt-2 text-sm font-semibold text-[#0B2545]">{{ step.title }}</h3>
            <p class="mt-1.5 text-sm text-[var(--sess-ink-muted)] leading-relaxed flex-1">{{ step.desc }}</p>
            <p v-if="step.output" class="mt-3 pt-3 border-t border-[#E2E8F0] text-xs text-[var(--sess-ink-muted)] leading-snug">
              <span class="font-semibold text-[#0B2545]">Kết quả: </span>{{ step.output }}
            </p>
          </article>
        </div>
      </section>

      <!-- Mục tiêu & Cam kết minh bạch -->
      <section class="sess-card overflow-hidden">
        <header class="px-6 md:px-8 pt-6 md:pt-7 pb-3">
          <h2 class="sess-panel-title text-lg tracking-tight">
            {{ content?.sections?.goalsTitle ?? 'Mục tiêu & Cam kết minh bạch' }}
          </h2>
          <p class="mt-2 text-sm text-[var(--sess-ink-muted)]">{{ content?.sections?.goalsDesc ?? 'Cam kết của CTUT đối với mọi nhóm dự án tham gia cuộc thi.' }}</p>
        </header>
        <ul class="px-6 md:px-8 pb-6 md:pb-7 space-y-2.5">
          <li
            v-for="(p, idx) in paragraphs(content?.sections?.commitments)"
            :key="idx"
            class="flex items-start gap-2.5 text-sm text-[var(--sess-ink-muted)] leading-relaxed"
          >
            <span class="mt-0.5 shrink-0 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#0B2545]/10 text-[#0B2545]">
              <svg class="h-2.5 w-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"/></svg>
            </span>
            <span>{{ p }}</span>
          </li>
        </ul>
      </section>

    </main>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import { sanitizeRichText as safeHtml } from '@/utils/richText';
import { useSiteContent } from '@/modules/public/composables/useSiteContent';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';

const { data: content } = useSiteContent('about');

/**
 * Chuẩn hóa mọi đoạn văn/danh sách trước khi render.
 * TUYỆT ĐỐI KHÔNG BAO GIỜ để v-for lặp trực tiếp lên String (tránh chữ rơi từng ký tự).
 */
function toParagraphs(val) {
  if (Array.isArray(val)) return val.map(String).filter(Boolean);
  return String(val || '')
    .split(/\n\s*\n/)
    .map((block) => block.split(/\n/).map((line) => line.trim()).join(' ').trim())
    .filter(Boolean);
}

function paragraphs(val) {
  return toParagraphs(val);
}

function valuesList(val) {
  const list = Array.isArray(val) ? val : [];
  return list.map((item) => ({
    title: item.title || item.name || '',
    desc: item.description || item.desc || item.summary || item.content || '',
  }));
}

function roleDescription(role) {
  return role.description || role.desc || role.summary || role.content || '';
}

const DEFAULT_HOURS = 'Thứ 2 – Thứ 6 (07:30 – 11:30 | 13:30 – 17:00)';
const DEFAULT_TASKS = [
  'Tổ chức sân chơi học thuật và cuộc thi khởi nghiệp sinh viên thường niên.',
  'Kết nối mạng lưới cố vấn doanh nghiệp – giảng viên đồng hành cùng dự án.',
  'Chuẩn hóa quy trình đánh giá minh bạch, công bằng và truy vết được.',
  'Hỗ trợ kết nối ươm tạo và thương mại hóa các dự án tiềm năng.',
];
const DEFAULT_METRICS = [
  { value: '04', label: 'vai trò vận hành' },
  { value: '03', label: 'vòng thi chuẩn' },
  { value: '100%', label: 'số hóa quy trình' },
];

const unit = computed(() => {
  const u = content.value?.sections?.coordinatingUnit || {};
  return {
    name: u.name || 'Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT)',
    unit: u.unit || 'Trung tâm Hỗ trợ Sinh viên & Khởi nghiệp',
    address: u.address || '256 Nguyễn Văn Cừ, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ',
    email: u.email || 'sess@ctuet.edu.vn',
    hours: u.hours || DEFAULT_HOURS,
    desc: u.desc || '',
  };
});

const unitTasks = computed(() => {
  const t = content.value?.sections?.coordinatingUnit?.tasks;
  return Array.isArray(t) && t.length ? t.map(String) : DEFAULT_TASKS;
});

const unitMetrics = computed(() => {
  const m = content.value?.sections?.coordinatingUnit?.metrics;
  return Array.isArray(m) && m.length ? m : DEFAULT_METRICS;
});

const roadmapList = computed(() => {
  const list = Array.isArray(content.value?.sections?.roadmap) ? content.value.sections.roadmap : [];
  return list.map((s) => ({
    step: s.step || '',
    title: s.title || '',
    desc: s.desc || s.description || '',
    output: s.output || '',
  }));
});
</script>

<style scoped>
/* Không cần style bổ sung */
</style>
