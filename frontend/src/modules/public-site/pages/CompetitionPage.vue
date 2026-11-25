<template>
  <section class="bg-[#F5F7FA] min-h-[55vh]">
    <PublicPageHeader
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Cuộc thi' }]"
      kicker="CUỘC THI KHỞI NGHIỆP SINH VIÊN"
      title="Danh sách các mùa giải &amp; Cuộc thi"
      description="Tổng hợp các cuộc thi khởi nghiệp cấp Khoa, cấp Trường và cấp Bộ được quản lý trên Hệ thống Hỗ trợ Sinh viên Khởi nghiệp (SESS-CTUT). Xem lịch trình, thể lệ và đăng ký tham gia các cuộc thi đang mở."
    >
      <template #actions>
        <router-link to="/rules" class="sess-btn-secondary">Xem thể lệ</router-link>
        <router-link to="/results" class="sess-btn-primary">Kết quả &amp; Vinh danh</router-link>
      </template>
    </PublicPageHeader>

    <main class="sess-container pt-8 pb-14 md:pt-10 md:pb-16">
      <!-- Khối 1: Dải tổng quan 4 chỉ số thật -->
      <div class="mb-10 lg:mb-12">
        <div class="sess-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 sm:divide-x divide-slate-200/80">
          <div v-for="(stat, idx) in statBlocks" :key="idx" class="px-6 py-5 sm:px-8 sm:py-6">
            <div class="text-2xl sm:text-[28px] font-bold tabular-nums text-[var(--sess-navy-900)] leading-tight">{{ stat.value }}</div>
            <div class="mt-1 text-xs sm:text-sm text-[var(--sess-ink-muted)] font-medium leading-tight truncate">{{ stat.label }}</div>
            <div v-if="stat.sub" class="mt-0.5 text-[10px] text-[var(--sess-ink-muted)]">{{ stat.sub }}</div>
          </div>
        </div>
      </div>

      <!-- Khối 2: Thanh lọc & Tìm kiếm sắc nét -->
      <div class="mb-10 lg:mb-12">
        <div class="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-end">
            <div class="lg:col-span-4">
              <label class="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)] mb-2">Trạng thái</label>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="opt in statusOptions"
                  :key="opt.value"
                  :class="tabPill(activeStatus, opt.value)"
                  @click="activeStatus = opt.value"
                >
                  {{ opt.label }}
                </button>
                <button :class="tabPill(activeStatus, '')" @click="activeStatus = ''">Tất cả</button>
              </div>
            </div>

            <div class="lg:col-span-4">
              <label class="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)] mb-2">Cấp thi đua</label>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="opt in levelOptions"
                  :key="opt.value"
                  :class="tabPill(activeLevel, opt.value)"
                  @click="activeLevel = opt.value"
                >
                  {{ opt.label }}
                </button>
              </div>
            </div>

            <div class="lg:col-span-4">
              <label class="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)] mb-2">Tìm kiếm nhanh</label>
              <div class="relative w-full">
                <input
                  v-model="searchQuery"
                  type="text"
                  placeholder="Tìm theo tên hoặc mã cuộc thi..."
                  class="w-full pl-4 pr-3 py-2.5 text-sm border border-[var(--sess-border)] rounded-lg bg-[var(--sess-surface-muted)] focus:ring-2 focus:ring-[var(--sess-gold-500)]/30 focus:border-[var(--sess-gold-500)] outline-none transition-colors"
                />
              </div>
            </div>
          </div>

          <div
            v-if="activeStatus || activeLevel !== 'all' || searchQuery"
            class="mt-4 flex flex-wrap justify-between items-center gap-2"
          >
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-semibold text-[var(--sess-navy-900)] bg-[var(--sess-navy-900)]/5 border border-[var(--sess-navy-900)]/20">
              <span v-if="activeStatus" class="font-semibold">{{ activeStatusLabel }}</span>
              <span v-else-if="activeLevel !== 'all'" class="font-semibold">{{ activeLevelLabel }}</span>
              <span v-else class="text-[var(--sess-ink-muted)] font-semibold">"{{ searchQuery }}"</span>
            </span>
            <button @click="resetFilters" class="sess-btn-secondary text-[11px] sm:text-sm px-3">Đặt lại</button>
          </div>
        </div>
      </div>

      <!-- Khối 3: Lưới danh sách cuộc thi thật -->
      <div v-if="loading" class="sess-card py-14 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Đang tải danh sách cuộc thi từ hệ thống...</p>
      </div>

      <div v-else-if="loadError" class="sess-card py-14 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Hiện chưa thể tải danh sách cuộc thi. Vui lòng tải lại trang hoặc liên hệ Ban Tổ chức.</p>
      </div>

      <div v-else>
        <!-- Cuộc thi đang mở: thẻ nổi bật ngang 2 cột -->
        <div v-if="featuredCompetition" class="mb-10 lg:mb-12">
          <article class="sess-card flex flex-col lg:flex-row overflow-hidden">
            <div class="relative w-full lg:w-[37%] aspect-[4/3] lg:aspect-auto bg-[var(--sess-surface-muted)]">
              <img
                v-if="featuredBanner"
                :src="featuredBanner"
                :alt="featuredCompetition.title"
                class="w-full h-full object-cover"
                @error="featuredBannerError = true"
              />
              <div v-else class="w-full h-full flex items-center justify-center text-sm text-[var(--sess-ink-muted)]">Chưa có ảnh bìa</div>
              <span :class="statusPill(featuredCompetition.status)" class="absolute left-4 top-4 z-10">
                <span class="w-1.5 h-1.5 rounded-full" :class="statusDot(featuredCompetition.status)" aria-hidden="true"></span>
                <span class="ml-1">{{ statusLabel(featuredCompetition.status) }}</span>
              </span>
            </div>
            <div class="p-6 lg:p-8 flex-1 flex flex-col justify-between">
              <div>
                <div class="flex items-center gap-2 mb-2">
                  <span class="text-[10px] font-semibold uppercase tracking-wider text-[var(--sess-ink-muted)]">{{ levelLabel(featuredCompetition.level) }}</span>
                </div>
                <h2 class="text-xl sm:text-2xl font-bold text-[var(--sess-navy-900)] leading-tight mb-2">{{ featuredCompetition.title }}</h2>
                <p v-if="featuredCompetition.description" class="text-sm text-[var(--sess-ink-muted)] leading-relaxed line-clamp-2 mb-4">{{ featuredCompetition.description }}</p>
                <dl class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                  <div>
                    <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-0.5">Hạn nộp hồ sơ</dt>
                    <dd class="font-semibold text-[var(--sess-navy-900)]">{{ formatDate(featuredCompetition.endDate ?? featuredCompetition.milestones?.final) }}</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-0.5">Cấp tổ chức</dt>
                    <dd class="font-semibold text-[var(--sess-navy-900)]">{{ levelLabel(featuredCompetition.level) }}</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-0.5">Đội đã đăng ký</dt>
                    <dd class="font-semibold text-[var(--sess-navy-900)]">{{ featuredCompetition.teamCount ?? 0 }} đội</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-0.5">Cơ cấu giải thưởng</dt>
                    <dd class="font-semibold text-[var(--sess-navy-900)] line-clamp-1">{{ prizeText(featuredCompetition) }}</dd>
                  </div>
                </dl>
              </div>
              <router-link
                :to="{ name: 'competition-detail', params: { id: featuredCompetition.id } }"
                class="sess-btn-primary w-full sm:w-auto"
              >
                Xem chi tiết &amp; Tham gia
              </router-link>
            </div>
          </article>

          <div v-if="otherCompetitions.length" class="mt-8 lg:mt-10">
            <p class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)] mb-4">Các cuộc thi khác</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <CompetitionCard
                v-for="item in otherCompetitions"
                :key="item.id"
                :competition="item"
              />
            </div>
          </div>
        </div>

        <!-- Danh sách chỉ (không có cuộc thi mở) -->
        <div v-else-if="filteredCompetitions.length === 0" class="sess-card px-6 py-12 text-center">
          <h2 class="text-lg sm:text-xl font-bold text-[var(--sess-navy-900)] mb-2">Chưa có cuộc thi công khai nào</h2>
          <p class="text-sm text-[var(--sess-ink-muted)] max-w-[420px] mx-auto mb-6">
            Hiện hệ thống SESS-CTUT chưa công bố cuộc thi/đợt thi nào mở nhận hồ sơ. Thông tin sẽ được cập nhật ngay khi Ban Tổ chức phát động mùa giải mới.
          </p>
          <div class="flex flex-col sm:flex-row justify-center gap-3">
            <router-link to="/rules" class="sess-btn-primary">Xem thể lệ cuộc thi</router-link>
            <router-link to="/contact" class="sess-btn-secondary">Liên hệ Ban Tổ chức</router-link>
          </div>
        </div>

        <!-- Lưới thường khi không có cuộc thi đang OPEN -->
        <div v-else class="mt-6 lg:mt-8">
          <p class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)] mb-4">Danh sách các mùa giải</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <CompetitionCard
              v-for="item in filteredCompetitions"
              :key="item.id"
              :competition="item"
            />
          </div>
        </div>
      </div>

      <!-- Khối 4: Quy trình 4 giai đoạn tổ chức chuẩn SESS-CTUT -->
      <section class="mb-10 lg:mb-12">
        <div class="bg-white rounded-xl border border-slate-200/90 p-6 md:p-8">
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div
              v-for="(step, idx) in lifecycleSteps"
              :key="idx"
              class="border-r border-slate-200/80 lg:border-r-0 p-4 sm:p-6 last:border-r-0"
            >
              <div class="mb-3">
                <span class="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[var(--sess-navy-900)] text-white text-xs font-bold">{{ String(idx + 1).padStart(2, '0') }}</span>
                <span class="ml-2 text-sm font-semibold text-[var(--sess-navy-900)] leading-tight">{{ step.title }}</span>
              </div>
              <p class="text-[13px] text-[var(--sess-ink-muted)] leading-relaxed">{{ step.description }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Khối 5: Yêu cầu hồ sơ & Tra cứu nhanh -->
      <section class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-7 sess-card p-6 md:p-7">
          <div class="mb-5">
            <h3 class="text-base font-bold text-[var(--sess-navy-900)] mb-1">Thành phần hồ sơ dự thi cơ bản</h3>
            <p class="text-sm text-[var(--sess-ink-muted)]">Tất cả thành phần dưới đây là bắt buộc theo quy định thể lệ của từng cấp thi đua trên hệ thống SESS.</p>
          </div>
          <ol class="space-y-4">
            <li v-for="(req, idx) in submissionRequirements" :key="idx" class="flex gap-3">
              <span class="shrink-0 w-5 h-5 rounded-md bg-[var(--sess-navy-900)] text-white text-[11px] font-bold leading-[1] flex items-center justify-center">{{ String(idx + 1).padStart(2, '0') }}</span>
              <div>
                <p class="text-sm font-semibold text-[var(--sess-navy-900)] leading-tight">{{ req.title }}</p>
                <p class="text-sm text-[var(--sess-ink-muted)] leading-relaxed">{{ req.description }}</p>
              </div>
            </li>
          </ol>
        </div>

        <div class="lg:col-span-5 sess-card p-6 md:p-7 flex flex-col justify-between">
          <div>
            <h3 class="text-base font-bold text-[var(--sess-navy-900)] mb-3">Cổng tra cứu văn bản cuộc thi</h3>
            <div class="divide-y divide-[var(--sess-border)]/60">
              <div
                v-for="(ref, idx) in quickReferences"
                :key="idx"
                class="px-3 py-3.5 flex items-center justify-between group hover:bg-[var(--sess-surface-muted)] transition-colors cursor-pointer"
              >
                <router-link :to="ref.to" class="flex-1 text-sm font-medium text-[var(--sess-navy-900)] leading-tight hover:underline hover:text-[var(--sess-gold-500)] transition-colors">{{ ref.label }}</router-link>
                <span class="text-[10px] text-[var(--sess-ink-muted)] font-semibold">Xem chi tiết</span>
              </div>
            </div>
          </div>
          <router-link to="/auth/login" class="mt-6 lg:mt-8 sess-btn-primary w-full">Đăng nhập nộp hồ sơ dự án</router-link>
        </div>
      </section>
    </main>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';

import PublicPageHeader from '@/components/common/PublicPageHeader.vue';
import CompetitionCard from '@/modules/competitions/components/CompetitionCard.vue';
import { competitionsService } from '@/modules/competitions/services/competitionsService';
import { resolveMediaUrl } from '@/utils/media';

const router = useRouter();

const activeStatus = ref('');
const activeLevel = ref('all');
const searchQuery = ref('');

const competitions = ref([]);
const apiStats = ref(null);
const loading = ref(true);
const loadError = ref(false);
const featuredBannerError = ref(false);

const statusOptions = [
  { value: 'ongoing', label: 'Đang diễn ra' },
  { value: 'upcoming', label: 'Sắp diễn ra' },
  { value: 'ended', label: 'Đã kết thúc' },
];

const levelOptions = [
  { value: 'all', label: 'Tất cả' },
  { value: 'faculty', label: 'Cấp Khoa' },
  { value: 'university', label: 'Cấp Trường' },
  { value: 'ministry', label: 'Cấp Bộ' },
];

const statusConfig = {
  open: { label: 'Đang mở', dot: 'bg-[var(--sess-gold-500)]', pill: 'bg-[var(--sess-navy-900)]/5 text-[var(--sess-navy-900)] border-[var(--sess-navy-900)]/20' },
  ongoing: { label: 'Đang diễn ra', dot: 'bg-[var(--sess-gold-500)]', pill: 'bg-[var(--sess-navy-900)]/5 text-[var(--sess-navy-900)] border-[var(--sess-navy-900)]/20' },
  upcoming: { label: 'Sắp diễn ra', dot: 'bg-[var(--sess-gold-500)]', pill: 'bg-[var(--sess-navy-900)]/5 text-[var(--sess-navy-900)] border-[var(--sess-navy-900)]/20' },
  ended: { label: 'Đã kết thúc', dot: 'bg-[var(--sess-ink-muted)]', pill: 'bg-[var(--sess-surface-muted)] text-[var(--sess-ink-muted)] border-[var(--sess-border)]' },
};

const statusLabel = (status) => statusConfig[String(status || '').toLowerCase()]?.label || 'Đang cập nhật';
const statusPill = (status) => statusConfig[String(status || '').toLowerCase()]?.pill || statusConfig.ended.pill;
const statusDot = (status) => statusConfig[String(status || '').toLowerCase()]?.dot || statusConfig.ended.dot;

const levelLabel = (level) => ({ faculty: 'Cấp Khoa', university: 'Cấp Trường', ministry: 'Cấp Bộ' }[level] || 'Cấp Trường');

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('vi-VN');
};

const isOpenStatus = (status) => ['open', 'ongoing'].includes(String(status || '').toLowerCase());

const tabPill = (active, value) => [
  'px-3 py-2 text-sm font-medium transition-colors border-b-2 border-b-transparent pb-[2px]',
  active === value
    ? 'text-[var(--sess-navy-900)] border-b-[var(--sess-navy-900)] font-semibold'
    : 'text-[var(--sess-ink-muted)] hover:text-[var(--sess-navy-900)] hover:border-b-[var(--sess-border)]/50',
];

const prizeText = (competition) => competition?.totalPrizeText || competition?.prizes || competition?.prize || 'Theo thể lệ';

const activeStatusLabel = computed(() => {
  if (!activeStatus.value) return 'Tất cả';
  return statusOptions.find((opt) => opt.value === activeStatus.value)?.label || activeStatus.value;
});

const activeLevelLabel = computed(() => {
  if (activeLevel.value === 'all') return 'Tất cả';
  return levelOptions.find((opt) => opt.value === activeLevel.value)?.label || activeLevel.value;
});

const filteredCompetitions = computed(() =>
  competitions.value.filter((competition) => {
    if (activeStatus.value && competition.status !== activeStatus.value) return false;
    if (activeLevel.value !== 'all' && competition.level !== activeLevel.value) return false;
    if (searchQuery.value) {
      const query = searchQuery.value.toLowerCase();
      if (!competition.title?.toLowerCase().includes(query) && !competition.description?.toLowerCase().includes(query) && !competition.code?.toLowerCase().includes(query)) return false;
    }
    return true;
  })
);

const featuredCompetition = computed(() => filteredCompetitions.value.find((competition) => isOpenStatus(competition.status)));
const featuredBanner = computed(() => resolveMediaUrl(featuredCompetition.value?.bannerUrl) || '');

const otherCompetitions = computed(() => {
  const featured = featuredCompetition.value;
  if (!featured) return filteredCompetitions.value;
  return filteredCompetitions.value.filter((competition) => competition !== featured);
});

const statBlocks = computed(() => {
  const stats = apiStats.value || {};
  const list = competitions.value;
  const ongoing = Number(stats.ongoing) || list.filter((competition) => isOpenStatus(competition.status)).length;
  const total = Number(stats.total) || list.length;
  const registered = list.reduce((sum, competition) => sum + Number(competition.teamCount || 0), 0);
  const levels = new Set(list.map((competition) => competition.level).filter(Boolean)).size;
  return [
    { label: 'Cuộc thi đang mở', value: ongoing, sub: 'Đang nhận hồ sơ' },
    { label: 'Tổng số mùa giải', value: total, sub: 'Đợt đánh giá đã công bố' },
    { label: 'Dự án đã đăng ký', value: registered, sub: 'Từ khắp toàn trường' },
    { label: 'Cấp tổ chức', value: levels, sub: 'Trường / Bộ / Khoa' },
  ];
});

const lifecycleSteps = [
  {
    title: 'Phát động &amp; Đăng ký hồ sơ',
    description: 'Ban tổ chức công bố thể lệ và lịch trình mùa giải; sinh viên đăng ký tài khoản và nộp ý tưởng sơ khảo qua SESS trong thời gian mở đăng ký.',
  },
  {
    title: 'Sơ khảo &amp; Phân công Cố vấn',
    description: 'Ban tổ chức lọc hồ sơ và công bố danh sách dự án được nhận tư vấn; phân công giảng viên Cố vấn đồng hành cho từng nhóm đã trúng sơ khảo.',
  },
  {
    title: 'Hoàn thiện dự án &amp; Minh chứng',
    description: 'Nhóm hoàn thiện dự án dưới sự hướng dẫn của Cố vấn, nộp hồ sơ chung kết kèm slide, video và minh chứng demo qua SESS trước hạn nộp.',
  },
  {
    title: 'Chung kết, Bình chọn &amp; Vinh danh',
    description: 'Trình diễn trực tiếp trước Ban giám khảo và bình chọn công chúng; Ban tổ chức công bố kết quả và trao giải thưởng chính thức trên SESS.',
  },
];

const submissionRequirements = [
  {
    title: 'Bản mô tả ý tưởng/dự án',
    description: 'Vấn đề muốn giải quyết, giải pháp đề xuất và tiềm năng thực thi của dự án.',
  },
  {
    title: 'Danh sách thành viên &amp; Trưởng nhóm',
    description: 'Từ 02–05 sinh viên CTUT, xác định 1 Trưởng nhóm làm người đại diện liên hệ.',
  },
  {
    title: 'Giảng viên Cố vấn đồng hành',
    description: 'Ít nhất 1 giảng viên hoặc nhân viên CTUT hướng dẫn nhóm toàn quá trình dự thi.',
  },
  {
    title: 'Bộ minh chứng/Slide thuyết trình',
    description: 'File PDF, ảnh, video và liên kết demo theo từng vòng, nộp đúng hạn trên hệ thống SESS.',
  },
];

const quickReferences = [
  { label: 'Thể lệ cuộc thi', to: '/rules' },
  { label: 'Tiêu chí &amp; Thang điểm chấm thi', to: '/criteria' },
  { label: 'Bảng công bố kết quả', to: '/results' },
];

const extractList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.competitions)) return data.competitions;
  return [];
};

onMounted(async () => {
  try {
    const [listRes, statsRes] = await Promise.allSettled([competitionsService.list({}), competitionsService.getStats()]);
    competitions.value = listRes.status === 'fulfilled' ? extractList(listRes.value) : [];
    apiStats.value = statsRes.status === 'fulfilled' ? (statsRes.value?.data ?? statsRes.value ?? null) : null;
    loadError.value = listRes.status === 'rejected';
  } catch {
    competitions.value = [];
    loadError.value = true;
  } finally {
    loading.value = false;
  }
});

const resetFilters = () => {
  activeStatus.value = '';
  activeLevel.value = 'all';
  searchQuery.value = '';
};
</script>
