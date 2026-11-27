<template>
  <section class="bg-[#F4F7FB] min-h-screen">
    <PublicPageHeader
      kicker="VỀ CHÚNG TÔI"
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Giới thiệu', to: '/about' }, { label: 'Về chúng tôi' }]"
      :title="content?.title || 'Hệ thống SESS tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ'"
      :description="content?.subtitle || 'Nền tảng số đồng hành sinh viên CTUT từ ý tưởng đến dự án khởi nghiệp thực tế — quy trình minh bạch, đánh giá công bằng, dữ liệu trung tâm.'"
    />

    <main class="sess-container pt-8 pb-14 md:pt-10 md:pb-16 space-y-6">
      <!-- Tổng quan SESS-CTUT -->
      <section class="bg-white border-y border-slate-200/70 rounded-lg border border-slate-200/80 shadow-[0_2px_10px_rgba(11,37,69,0.05)] overflow-hidden">
        <div class="sess-card p-0 md:p-0">
          <header class="px-6 md:px-8 mb-6">
            <h2 id="overview-title" class="text-lg font-bold text-[#0B2545] tracking-tight">Tổng quan SESS-CTUT</h2>
            <p class="mt-1 text-sm text-[var(--sess-ink-muted)]">Hệ thống Hỗ trợ Sinh viên Khởi nghiệp của Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT).</p>
          </header>
          <div class="px-6 md:px-8 text-sm sm:text-base text-[var(--sess-ink-muted)] leading-relaxed space-y-4 pb-6">
            <p
              v-for="(p, idx) in paragraphs(content?.sections?.intro)"
              :key="idx"
              v-html="p"
            ></p>
          </div>
        </div>
      </section>

      <!-- Sứ mệnh & Tầm nhìn -->
      <section class="bg-white border-y border-slate-200/70 rounded-lg border border-slate-200/80 shadow-[0_2px_10px_rgba(11,37,69,0.05)] overflow-hidden">
        <div class="sess-card p-0 md:p-0 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="px-6 md:px-8 py-6 md:py-8 border-r border-slate-200/80 md:border-r-0 md:border-b border-b-slate-200/80">
            <header class="mb-4">
              <h2 id="mission-title" class="text-lg font-bold text-[#0B2545] tracking-tight">Sứ mệnh</h2>
              <p class="mt-1 text-sm text-[var(--sess-ink-muted)]">Tại sao SESS-CTUT tồn tại và giá trị hệ thống mang lại.</p>
            </header>
            <div class="text-sm sm:text-base text-[var(--sess-ink-muted)] leading-relaxed">
              <p v-html="safeHtml(content?.sections?.mission || '')" />
            </div>
          </div>
          <div class="px-6 md:px-8 py-6 md:py-8">
            <header class="mb-4">
              <h2 id="vision-title" class="text-lg font-bold text-[#0B2545] tracking-tight">Tầm nhìn</h2>
              <p class="mt-1 text-sm text-[var(--sess-ink-muted)]">Hướng đi dài hạn của SESS-CTUT trong quản lý cuộc thi khởi nghiệp sinh viên.</p>
            </header>
            <div class="text-sm sm:text-base text-[var(--sess-ink-muted)] leading-relaxed">
              <p v-html="safeHtml(content?.sections?.vision || '')" />
            </div>
          </div>
        </div>
      </section>

      <!-- Giá trị cốt lõi -->
      <section class="bg-white border-y border-slate-200/70 rounded-lg border border-slate-200/80 shadow-[0_2px_10px_rgba(11,37,69,0.05)] overflow-hidden">
        <div class="sess-card p-0 md:p-0">
          <header class="px-6 md:px-8 mb-6">
            <h2 id="values-title" class="text-lg font-bold text-[#0B2545] tracking-tight">Giá trị cốt lõi</h2>
            <p class="mt-1 text-sm text-[var(--sess-ink-muted)]">Nền tảng tư duy và hành động của mọi thành viên trong hệ sinh thái SESS.</p>
          </header>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-6 md:p-8">
            <div
              v-for="(val, idx) in valuesList(content?.sections?.values)"
              :key="idx"
              class="p-4 rounded-lg border border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(11,37,69,0.05)] flex flex-col border-l-2 border-l-[#1D4ED8]"
            >
              <h3 class="text-sm font-semibold text-[#0B2545] mb-1">{{ val.title }}</h3>
              <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed flex-1">{{ val.desc }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- 4 vai trò vận hành -->
      <section class="bg-white border-y border-slate-200/70 rounded-lg border border-slate-200/80 shadow-[0_2px_10px_rgba(11,37,69,0.05)] overflow-hidden">
        <div class="sess-card p-0 md:p-0">
          <header class="px-6 md:px-8 mb-6">
            <h2 id="roles-title" class="text-lg font-bold text-[#0B2545] tracking-tight">4 vai trò vận hành của hệ thống</h2>
            <p class="mt-1 text-sm text-[var(--sess-ink-muted)]">Mỗi bên tham gia có quyền và trách nhiệm rõ ràng trên SESS.</p>
          </header>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-0 p-6 md:p-8">
            <div
              v-for="role in content?.sections?.roles || []"
              :key="role.role"
              class="border-y border-y-[var(--sess-border)] border-r border-r-[var(--sess-border)] p-5 md:p-6 last:border-r-0"
            >
              <h3 class="text-sm font-semibold text-[#0B2545] mb-1">{{ role.title }}</h3>
              <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed">{{ roleDescription(role) }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Đơn vị chủ trì -->
      <section class="bg-white border-y border-slate-200/70 rounded-lg border border-slate-200/80 shadow-[0_2px_10px_rgba(11,37,69,0.05)] overflow-hidden">
        <div class="sess-card p-0 md:p-0 flex flex-col md:flex-row">
          <div class="p-6 md:p-8 border-r border-slate-200/80 md:border-r-0 md:border-b border-b-slate-200/80 flex-1">
            <header class="mb-4">
              <h2 id="unit-title" class="text-lg font-bold text-[#0B2545] tracking-tight">Đơn vị chủ trì</h2>
              <p class="mt-1 text-sm text-[var(--sess-ink-muted)]">Đơn vị xây dựng và vận hành hệ thống SESS-CTUT.</p>
            </header>
            <div class="space-y-3 text-sm text-[var(--sess-ink-muted)] leading-relaxed">
              <p><span class="font-semibold text-[#0B2545]">{{ content?.sections?.coordinatingUnit?.name || 'Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT)' }}</span></p>
              <p>{{ content?.sections?.coordinatingUnit?.unit || 'Trung tâm Hỗ trợ Sinh viên & Khởi nghiệp' }}</p>
              <p>{{ content?.sections?.coordinatingUnit?.address || '256 Nguyễn Văn Cừ, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ' }}</p>
              <p>{{ content?.sections?.coordinatingUnit?.email || 'sess@ctuet.edu.vn' }}</p>
            </div>
          </div>
          <div class="p-6 md:p-8 bg-[#0B2545]/5 border-l border-slate-200/80 md:border-l-0 md:border-t border-t-slate-200/80">
            <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed" v-html="safeHtml(content?.sections?.coordinatingUnit?.desc || '')" />
          </div>
        </div>
      </section>

      <!-- Lộ trình đồng hành 04 giai đoạn -->
      <section class="bg-white border-y border-slate-200/70 rounded-lg border border-slate-200/80 shadow-[0_2px_10px_rgba(11,37,69,0.05)] overflow-hidden">
        <div class="sess-card p-0 md:p-0">
          <header class="px-6 md:px-8 mb-6">
            <h2 id="roadmap-title" class="text-lg font-bold text-[#0B2545] tracking-tight">Lộ trình đồng hành 04 giai đoạn</h2>
            <p class="mt-1 text-sm text-[var(--sess-ink-muted)]">Từ ý tưởng đến kết nối ươm tạo, mỗi giai đoạn có mục tiêu rõ ràng trên SESS.</p>
          </header>
          <div class="p-6 md:p-8">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                v-for="(step, idx) in content?.sections?.roadmap || []"
                :key="step.step || idx"
                class="p-4 rounded-lg border border-slate-200/80 shadow-[0_2px_10px_rgba(11,37,69,0.05)] flex flex-col gap-3"
              >
                <div class="flex items-center gap-3">
                  <span class="w-6 h-6 shrink-0 rounded-full bg-[#0B2545] text-white text-xs font-bold flex items-center justify-center">{{ step.step }}</span>
                  <h3 class="text-sm font-semibold text-[#0B2545]">{{ step.title }}</h3>
                </div>
                <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed">{{ step.desc }}</p>
                <span v-if="idx < (content?.sections?.roadmap || []).length - 1" class="mx-2 mt-1 self-start text-slate-300">→</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Mục tiêu & Cam kết minh bạch -->
      <section class="bg-white border-y border-slate-200/70 rounded-lg border border-slate-200/80 shadow-[0_2px_10px_rgba(11,37,69,0.05)] overflow-hidden">
        <div class="sess-card p-0 md:p-0">
          <header class="px-6 md:px-8 mb-6">
            <h2 id="goals-title" class="text-lg font-bold text-[#0B2545] tracking-tight">
              {{ content?.sections?.goalsTitle ?? 'Mục tiêu & Cam kết minh bạch' }}
            </h2>
            <p class="mt-1 text-sm text-[var(--sess-ink-muted)]">{{ content?.sections?.goalsDesc ?? 'Cam kết của CTUT đối với mọi nhóm dự án tham gia cuộc thi.' }}</p>
          </header>
          <div class="space-y-3 text-sm text-[var(--sess-ink-muted)] leading-relaxed px-6 md:px-8 pb-6">
            <p
              v-for="(p, idx) in paragraphs(content?.sections?.commitments)"
              :key="idx"
            >{{ p }}</p>
          </div>
        </div>
      </section>
    </main>
  </section>
</template>

<script setup>
import { useSiteContent } from '@/modules/public/composables/useSiteContent';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';

const { data: content } = useSiteContent('about');

/**
 * Chuẩn hóa mọi đoạn văn/danh sách trước khi render.
 * TUYỆT ĐỐI KHÔNG BAO GIỜ để v-for lặp trực tiếp lên String (tránh chữ rơi từng ký tự).
 * Chấp nhận String (tách theo \n\n hoặc \n) hoặc Array đã sẵn sàng.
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

function safeHtml(html) {
  return String(html || '');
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
</script>

<style scoped>
/* Không cần style bổ sung */
</style>
