<template>
  <!-- Hero Section -->
  <section class="relative w-full overflow-hidden bg-white" style="min-height: clamp(400px, 28vw, 500px);">
    <!-- Text Content: left side, constrained in max-w-7xl -->
    <div class="sess-container relative z-10 h-full flex items-center">
      <div class="max-w-[650px] shrink-0 pr-12 pt-10">
        <h1 class="text-3xl sm:text-4xl lg:text-[38px] xl:text-[44px] font-bold leading-[1.16] tracking-[-0.025em] bg-gradient-to-br from-[#0A1E3D] via-[#1746A2] to-[#0EA5E9] bg-clip-text text-transparent pb-1.5">
          <span class="block">{{ site?.sections?.hero?.line1 ?? 'Hệ thống Hỗ trợ' }}</span>
          <span class="block lg:whitespace-nowrap">{{ site?.sections?.hero?.line2 ?? 'Sinh viên Khởi nghiệp – SESS' }}</span>
        </h1>
        <div class="mt-3 w-14 h-[3px] rounded-full bg-gradient-to-r from-[#0F2342] via-[#1D4ED8] to-[#0EA5E9]"></div>
        <p class="mt-4 text-sm sm:text-base text-[var(--sess-ink-muted)] leading-relaxed max-w-[480px]">
          {{ site?.sections?.description ?? 'Nền tảng số hỗ trợ sinh viên CTUT đăng ký dự án, kết nối cố vấn và thi đấu Cuộc thi Khởi nghiệp Sinh viên theo quy trình minh bạch, công bằng.' }}
        </p>
        <div class="mt-5 flex items-center gap-3">
          <router-link :to="site?.sections?.ctaPrimary?.to || '/competitions'" class="sess-btn-primary shadow-sm">
            {{ site?.sections?.ctaPrimary?.label ?? 'Xem các cuộc thi' }}
          </router-link>
          <router-link :to="site?.sections?.ctaSecondary?.to || '/about'" class="sess-btn-secondary bg-white/95 hover:bg-white text-[var(--sess-navy-900)] border border-slate-300 hover:border-[var(--sess-navy-900)]">
            {{ site?.sections?.ctaSecondary?.label ?? 'Giới thiệu SESS' }}
          </router-link>
        </div>
      </div>
    </div>

    <!-- Image Right: full-width to right edge, sharp, left-edge gradient fade -->
    <div class="absolute right-0 top-0 h-full w-[70%] z-0">
      <div class="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-white pointer-events-none"></div>

      <img
        src="/src/assets/toanha-CTUT.png"
        alt="Tòa nhà CTUT"
        class="w-full h-full object-cover object-right"
        style="-webkit-mask-image: linear-gradient(to right, transparent 0%, black 50%, black 100%); mask-image: linear-gradient(to right, transparent 0%, black 50%, black 100%);"
      />

      <!-- Quote over image, top right -->
      <div class="absolute right-[8%] top-[10%] z-20 text-right -rotate-[5deg]" style="font-family: var(--font-sans,'Roboto','Segoe UI',Arial,sans-serif);">
        <div class="text-[22px] sm:text-[26px] xl:text-[30px] font-medium text-white drop-shadow-[0_3px_10px_rgba(10,30,80,0.5)] leading-[1.28]">
          <div>&ldquo;Khởi nghiệp</div>
          <div class="translate-x-4">Từ ý tưởng</div>
          <div class="translate-x-8">Đến hiện thực&rdquo;</div>
        </div>
      </div>
    </div>
  </section>

  <!-- Feature Cards: pushed up, overlapping Hero bottom for layered depth -->
  <section class="relative -mt-12 z-30 sess-container">
      <div class="bg-white rounded-xl border border-slate-200/90 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.1)] overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80">
        <div
          v-for="pillar in site?.sections?.pillars ?? []"
          :key="pillar.num"
          class="px-6 py-5 lg:px-7 lg:py-6 hover:bg-slate-50/70 transition-colors"
        >
          <span class="block text-[11px] font-semibold tracking-[0.12em] text-slate-400 mb-2">{{ pillar.num }}</span>
          <h3 class="text-[15px] font-bold text-[var(--sess-navy-900)] mb-1">{{ pillar.title }}</h3>
          <p class="text-[13.5px] leading-relaxed text-slate-600">{{ pillar.desc }}</p>
        </div>
    </div>
  </section>

  <section class="w-full bg-white">
    <HomeShowcaseCarousel />
  </section>

  <!-- 2-Column Section: Về SESS-CTUT | Tin tức & Thông báo (tỷ lệ vàng 8:4) -->
  <section class="pt-14 pb-24 md:pt-20 md:pb-28 bg-white">
    <div class="sess-container">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <!-- Col 1: Về SESS-CTUT (chữ + ảnh song song) -->
        <div class="lg:col-span-7">
          <div class="flex flex-col lg:flex-row items-center justify-between gap-8">
            <!-- Khối văn bản bên trái -->
            <div class="w-full lg:w-[55%]">
              <div class="text-xl uppercase tracking-[0.25em] text-[var(--sess-accent)] font-medium mb-2">{{ site?.sections?.about?.label ?? '— VỀ SESS' }}</div>
              <h2 class="text-2xl lg:text-[28px] font-bold leading-[1.25] tracking-[-0.018em]">
                <span class="text-[var(--sess-navy-900)]">{{ site?.sections?.about?.title ?? 'Nền tảng kết nối' }}</span><br />
                <span class="bg-gradient-to-r from-[var(--sess-navy-900)] via-[var(--sess-accent)] to-[var(--sess-accent)] bg-clip-text text-transparent whitespace-nowrap">
                  {{ site?.sections?.about?.highlight ?? 'và thúc đẩy khởi nghiệp sinh viên' }}
                </span>
              </h2>
              <div class="w-14 h-[3px] bg-[var(--sess-navy-900)] mb-6"></div>
              <p class="text-[15px] text-[var(--sess-ink-muted)] leading-relaxed mb-6">
                {{ site?.sections?.about?.desc ?? 'SESS-CTUT là hệ thống hỗ trợ sinh viên trong quá trình khởi nghiệp, từ việc phát triển ý tưởng, xây dựng dự án đến kết nối cố vấn, đánh giá và tham gia các cuộc thi. Chúng tôi tin rằng mỗi ý tưởng đều có giá trị và xứng đáng được lắng nghe, hỗ trợ và phát triển.' }}
              </p>
              <router-link :to="site?.sections?.about?.btnTo || '/about'" class="sess-btn-secondary">
                {{ site?.sections?.about?.btnLabel ?? 'Tìm hiểu thêm' }}
              </router-link>
            </div>
            <!-- Ảnh minh họa xóa phông bên phải -->
            <div class="w-full lg:w-[45%] flex items-center justify-center">
              <div class="relative max-w-[360px] lg:max-w-[420px] h-auto overflow-hidden bg-transparent">
                <img src="/src/assets/gioithieu-CTUT.png" alt="Giới thiệu SESS-CTUT" class="w-full h-auto object-contain" />
              </div>
            </div>
          </div>
        </div>

        <!-- Col 2: Tin tức & Thông báo -->
        <div class="lg:col-span-5">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-lg sm:text-xl font-bold text-[var(--sess-navy-900)]">Tin tức & Thông báo</h2>
            <router-link to="/news" class="hidden sm:inline-flex whitespace-nowrap text-xs sm:text-xs font-medium text-[var(--sess-accent)] hover:underline">
              Xem tất cả
            </router-link>
          </div>
          <div class="w-14 h-[3px] bg-[var(--sess-navy-900)] mb-4"></div>
          <div class="space-y-3">
            <article v-for="(item, idx) in newsList" :key="item._id || item.id || idx" class="sess-card p-2 flex items-start gap-3 hover:shadow-md transition-all">
              <!-- Thumbnail ảnh bài viết bên trái -->
              <div v-if="resolveMediaUrl(item.thumbnailUrl || item.thumbnail || item.image)" class="w-14 h-14 shrink-0 rounded-lg bg-[var(--sess-surface-muted)] overflow-hidden flex-shrink-0">
                <img :src="resolveMediaUrl(item.thumbnailUrl || item.thumbnail || item.image)" :alt="item.title" class="w-full h-full object-cover" />
              </div>
<div v-else class="w-14 h-14 shrink-0 rounded-lg bg-[#F1F5F9] border border-slate-200/80 flex flex-col items-center justify-center">
                  <span class="text-[18px] font-bold text-[var(--sess-navy-900)] leading-none">{{ dayOf(item.publishedAt || item.createdAt) }}</span>
                  <span class="text-[10px] font-semibold text-[var(--sess-ink-muted)]">{{ monthYearOf(item.publishedAt || item.createdAt) }}</span>
                </div>
              <!-- Nội dung bên phải thumbnail -->
              <div class="flex-1 flex flex-col justify-center">
                <div class="flex items-center gap-1.5 mb-1">
                  <span class="inline-flex px-2 py-0.5 rounded bg-[var(--sess-accent)/10] text-[var(--sess-accent)] text-[10px] font-medium">
                    {{ item.category || 'Thông báo' }}
                  </span>
                  <span class="text-[10px] text-[var(--sess-ink-muted)]">
                    {{ formatDate(item.publishedAt || item.createdAt) }}
                  </span>
                </div>
                <h3 class="text-xs sm:text-sm font-semibold text-[var(--sess-navy-900)] leading-tight line-clamp-1 hover:text-[var(--sess-accent)] transition-colors">
                  {{ item.title }}
                  <span v-if="item.isPinned" class="ml-1.5 inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-[9px] font-semibold text-[#1E56D9]">Đã ghim</span>
                </h3>
              </div>
            </article>

            <!-- Empty / loading state -->
            <div v-if="!newsLoading && newsList.length === 0" class="flex flex-col items-center justify-center py-8 rounded-xl border-2 border-dashed border-[var(--sess-border)] bg-white text-center">
              <p class="text-xs text-[var(--sess-ink-muted)]">
                {{ newsLoadError ? 'Hiện chưa thể tải tin tức.' : 'Chưa có tin tức nào được đăng.' }}
              </p>
            </div>
            <div v-else-if="newsLoading" class="flex flex-col items-center justify-center py-8 text-center">
              <p class="text-xs text-[var(--sess-ink-muted)]">Đang tải tin tức...</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Open Competitions Section -->
  <section class="py-14 md:py-20 bg-[var(--sess-bg-page)]">
    <div class="sess-container">
      <div class="mb-8">
        <div class="text-xs uppercase tracking-[0.2em] text-[var(--sess-accent)] font-semibold mb-1.5">
          — CUỘC THI ĐANG MỞ
        </div>
        <h2 class="text-2xl sm:text-3xl font-bold text-[var(--sess-navy-900)]">
          Các cuộc thi khởi nghiệp đang nhận hồ sơ
        </h2>
        <div class="mt-2.5 w-14 h-[3px] bg-[var(--sess-navy-900)]"></div>
      </div>

      <div v-if="competitionsLoading" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div v-for="i in 3" :key="i" class="bg-white rounded-2xl border border-[var(--sess-border)] p-6 animate-pulse">
          <div class="h-4 bg-slate-200 rounded w-3/4 mb-3"></div>
          <div class="h-4 bg-slate-200 rounded w-1/2 mb-2"></div>
          <div class="h-3 bg-slate-200 rounded w-full mb-2"></div>
          <div class="h-3 bg-slate-200 rounded w-2/3"></div>
        </div>
      </div>

      <div v-else-if="openCompetitions.length === 0" class="flex flex-col items-center justify-center py-12 rounded-2xl border-2 border-dashed border-[var(--sess-border)] bg-white text-center">
        <p class="text-sm font-semibold text-[var(--sess-navy-900)] mb-1">Hiện chưa có cuộc thi nào đang mở nhận hồ sơ</p>
        <p class="text-xs text-[var(--sess-ink-muted)]">Vui lòng quay lại sau để xem các đợt đánh giá mới được công bố.</p>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <article
          v-for="comp in openCompetitions"
          :key="comp._id || comp.id"
          class="bg-white rounded-2xl border border-[var(--sess-border)] p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group h-full"
        >
          <div class="flex-1 flex flex-col">
            <div class="flex items-center justify-between gap-2 mb-4">
              <span class="px-3 py-1 rounded-full text-[11px] font-semibold bg-[var(--sess-accent)/10] text-[var(--sess-accent)] border border-[var(--sess-accent)]/30">
                {{ comp.level === 'university' ? 'Cấp Trường' : comp.level === 'ministry' ? 'Cấp Bộ' : 'Cấp Khoa' }}
              </span>
              <span class="text-xs font-medium text-emerald-600 flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
                Đang nhận hồ sơ
              </span>
            </div>

            <h3 class="text-base font-bold text-[var(--sess-navy-900)] group-hover:text-[var(--sess-accent)] transition-colors leading-snug line-clamp-2 min-h-[2.75rem] mb-2">
              {{ comp.title }}
            </h3>
            <p class="text-xs sm:text-sm text-[var(--sess-ink-muted)] leading-relaxed line-clamp-2 min-h-[2.5rem] mb-5">
              {{ comp.description }}
            </p>

            <div class="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[var(--sess-surface-muted)] border border-[var(--sess-border)] text-xs mb-5 mt-auto">
              <div>
                <span class="text-[11px] text-[var(--sess-ink-muted)] block">Quỹ giải thưởng:</span>
                <span class="font-bold text-[var(--sess-navy-900)] mt-0.5 block">{{ comp.prizePool }} Triệu VNĐ</span>
              </div>
              <div>
                <span class="text-[11px] text-[var(--sess-ink-muted)] block">Hạn nhận hồ sơ:</span>
                <span class="font-bold text-[var(--sess-accent)] mt-0.5 block">{{ comp.milestones?.proposal || 'Chưa thiết lập lịch' }}</span>
              </div>
            </div>
          </div>

          <div class="pt-3 border-t border-[var(--sess-border)] mt-auto">
            <router-link
              :to="{ name: 'competition-detail', params: { id: comp._id || comp.id } }"
              class="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sess-accent)] hover:text-[var(--sess-navy-900)] transition-colors"
            >
              <span>Xem thông tin chi tiết</span>
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
            </router-link>
          </div>
        </article>
      </div>
    </div>
  </section>
  <section v-if="sponsors.length" class="mx-auto max-w-7xl px-4 py-8">
    <h2 class="mb-4 text-xl font-bold text-slate-900">Đơn vị tài trợ và đồng hành</h2>
    <ul class="flex flex-wrap gap-4">
      <li v-for="sponsor in sponsors" :key="sponsor._id" class="flex items-center gap-3 rounded border border-slate-200 p-3">
        <SponsorAvatar :sponsor="sponsor" />
        <div>
          <a v-if="/^https?:\/\//i.test(sponsor.website)" :href="sponsor.website" target="_blank" rel="noopener noreferrer" class="font-semibold hover:underline">{{ sponsor.name }}</a>
          <span v-else class="font-semibold">{{ sponsor.name }}</span>
          <p v-if="tierLabels[sponsor.highestTier]" class="text-xs text-slate-600">{{ tierLabels[sponsor.highestTier] }}</p>
        </div>
      </li>
    </ul>
  </section>
  <p v-else-if="sponsorError" class="mx-auto max-w-7xl px-4 text-sm text-slate-600">Không tải được danh sách đơn vị tài trợ.</p>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { newsService, usePublicNewsRefresh } from '@/services/newsService';
import { siteContentService } from '@/modules/public/services/siteContentService';
import { resolveMediaUrl } from '@/utils/media';
import SponsorAvatar from '@/components/common/SponsorAvatar.vue';
import { useSiteContent } from '@/modules/public/composables/useSiteContent';
import HomeShowcaseCarousel from '@/modules/public/components/HomeShowcaseCarousel.vue';
import { competitionsService } from '@/modules/competitions/services/competitionsService';

const { data: site } = useSiteContent('home');

const sponsors = ref([]);
const sponsorError = ref(false);
const tierLabels = { DIAMOND: 'Kim cương', GOLD: 'Vàng', SILVER: 'Bạc', BRONZE: 'Đồng', MEDIA: 'Truyền thông', IN_KIND: 'Hiện vật', SCHOLARSHIP: 'Học bổng' };
const newsList = ref([]);
const newsLoading = ref(true);
const newsLoadError = ref(false);

const openCompetitions = ref([]);
const competitionsLoading = ref(false);

const dayOf = (date) => {
  if (!date) return '';
  try { return new Date(date).getDate().toString().padStart(2, '0'); } catch { return ''; }
};
const monthYearOf = (date) => {
  if (!date) return '';
  try {
    const d = new Date(date);
    return `${(d.getMonth() + 1).toString().padStart(2, '0')}/${String(d.getFullYear()).slice(-2)}`;
  } catch { return ''; }
};
const formatDate = (date) => {
  if (!date) return '';
  try {
    const d = new Date(date);
    return d.toLocaleDateString('vi-VN');
  } catch {
    return '';
  }
};

let newsRequest = 0;
usePublicNewsRefresh(async () => {
  const request = ++newsRequest;
  try {
    const data = await newsService.getNews({ limit: 3, page: 1 });
    let fetched = [];
    if (Array.isArray(data)) {
      fetched = data;
    } else if (Array.isArray(data?.data)) {
      fetched = data.data;
    } else if (Array.isArray(data?.items)) {
      fetched = data.items;
    } else if (Array.isArray(data?.news)) {
      fetched = data.news;
    }
    if (request !== newsRequest) return;
    newsList.value = fetched.slice(0, 3);
    newsLoadError.value = false;
  } catch {
    if (request === newsRequest) newsLoadError.value = true;
  } finally {
    if (request === newsRequest) newsLoading.value = false;
  }
});

onMounted(async () => {
  siteContentService.getSponsors().then((rows) => { sponsors.value = rows; })
    .catch(() => { sponsorError.value = true; });
  // Load open competitions for public display
  competitionsLoading.value = true;
  try {
    const list = await competitionsService.getOpenCompetitions();
    openCompetitions.value = list.slice(0, 3);
  } catch {
    openCompetitions.value = [];
  } finally {
    competitionsLoading.value = false;
  }
});
</script>
