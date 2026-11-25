<template>
  <section class="bg-[var(--sess-bg-page)] min-h-[55vh]">
    <PublicPageHeader
      :breadcrumbs="[{ label: 'Trang chủ', to: '/' }, { label: 'Cuộc thi' }]"
      kicker="CUỘC THI KHỞI NGHIỆP SINH VIÊN"
      title="Danh sách các mùa giải & Cuộc thi"
      description="Tổng hợp các cuộc thi khởi nghiệp cấp Khoa, cấp Trường và cấp Bộ được quản lý trên Hệ thống Hỗ trợ Sinh viên Khởi nghiệp (SESS-CTUT). Xem lịch trình, thể lệ và đăng ký tham gia các cuộc thi đang mở."
    >
      <template #actions>
        <router-link to="/rules" class="sess-btn-secondary">Xem thể lệ</router-link>
        <router-link to="/results" class="inline-flex items-center justify-center rounded-lg border border-white/25 bg-white/10 hover:bg-white/20 px-4 py-2 text-sm font-semibold text-white transition-colors">Kết quả & Vinh danh</router-link>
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
        <div class="sess-card p-5 sm:p-6">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div class="flex items-center gap-1.5 flex-nowrap overflow-x-auto">
              <label class="ml-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)] hidden md:block">Trạng thái</label>
              <button :class="tabPill(activeStatus, '')" @click="toggleStatus('')" class="whitespace-nowrap shrink-0">Tất cả</button>
              <button
                v-for="opt in statusOptions"
                :key="opt.value"
                :class="tabPill(activeStatus, opt.value)"
                @click="toggleStatus(opt.value)"
                class="whitespace-nowrap shrink-0"
                title="Bấm lần nữa để bỏ lọc"
              >
                {{ opt.label }}
              </button>
            </div>
            <div class="relative w-full md:w-80 shrink-0">
              <label class="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)] hidden md:block">Tìm kiếm nhanh</label>
              <input
                v-model="searchQuery"
                type="text"
                placeholder="Tìm theo tên hoặc mã cuộc thi..."
                class="w-full pl-4 pr-3 py-2.5 text-sm border border-[var(--sess-border)] rounded-lg bg-[var(--sess-surface-muted)] focus:ring-2 focus:ring-[var(--sess-gold-500)]/30 focus:border-[var(--sess-gold-500)] outline-none transition-colors"
              />
            </div>
          </div>

          <div class="pt-4 flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-1.5 flex-nowrap overflow-x-auto">
              <label class="ml-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sess-ink-muted)] hidden md:block">Cấp thi đua</label>
              <button
                v-for="opt in levelOptions"
                :key="opt.value"
                :class="tabPill(activeLevel, opt.value)"
                @click="toggleLevel(opt.value)"
                class="whitespace-nowrap shrink-0"
                title="Bấm lần nữa để bỏ lọc"
              >
                {{ opt.label }}
              </button>
            </div>
            <div class="flex items-center gap-2">
              <div v-if="activeStatus || activeLevel !== 'all' || searchQuery" class="inline-flex items-center gap-1.5 flex-wrap">
                <span v-if="activeStatus" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-semibold text-[var(--sess-navy-900)] bg-[var(--sess-navy-900)]/5 border border-[var(--sess-navy-900)]/20 cursor-pointer hover:bg-[var(--sess-navy-900)]/10 transition-colors" @click="toggleStatus('')">
                  {{ activeStatusLabel }} ×
                </span>
                <span v-if="activeLevel !== 'all'" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-semibold text-[var(--sess-navy-900)] bg-[var(--sess-navy-900)]/5 border border-[var(--sess-navy-900)]/20 cursor-pointer hover:bg-[var(--sess-navy-900)]/10 transition-colors" @click="toggleLevel('all')">
                  {{ activeLevelLabel }} ×
                </span>
                <span v-if="searchQuery" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-semibold text-[var(--sess-ink-muted)] bg-slate-100 border border-slate-200 cursor-pointer hover:bg-slate-200 transition-colors" @click="searchQuery = ''">
                  "{{ searchQuery }}" ×
                </span>
              </div>
              <button @click="resetFilters" class="sess-btn-secondary text-[11px] sm:text-sm px-3">Đặt lại</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Khối 3: Danh sách cuộc thi thống nhất -->
      <div v-if="loading" class="sess-card py-14 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Đang tải danh sách cuộc thi từ hệ thống...</p>
      </div>

      <div v-else-if="loadError" class="sess-card py-14 text-center">
        <p class="text-sm text-[var(--sess-ink-muted)]">Hiện chưa thể tải danh sách cuộc thi. Vui lòng tải lại trang hoặc liên hệ Ban Tổ chức.</p>
      </div>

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

      <div v-else class="space-y-5">
        <article
          v-for="competition in filteredCompetitions"
          :key="competition.id"
          class="sess-card sess-card-hover overflow-hidden relative group"
        >
          <!-- Thanh trạng thái mép trái -->
          <div class="absolute left-0 top-0 bottom-0 w-1" :class="statusBarColor(competition.status)"></div>

          <div class="grid grid-cols-1 lg:grid-cols-12">
            <!-- Cột trái: Ảnh bìa / Placeholder -->
            <div class="relative min-h-[220px] lg:min-h-[250px] lg:col-span-4 xl:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-200/80">
              <div v-if="getBannerUrl(competition)" class="absolute inset-0">
                <img
                  :src="getBannerUrl(competition)"
                  :alt="competition.title"
                  class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                />
              </div>
              <div v-else :class="['absolute inset-0 flex flex-col items-center justify-center px-6 text-center', competition.status === 'completed' ? 'sess-cover-placeholder-completed' : 'sess-cover-placeholder']">
                <span class="text-3xl font-extrabold text-[#13294B]/80 leading-tight">SESS · CTUT</span>
                <span class="mt-1 text-sm font-semibold text-[#13294B]/60">{{ competition.code || 'Mùa giải' }} {{ competition.season || competition.roundNumber ? ('Mùa ' + (competition.season || competition.roundNumber)) : '' }}</span>
                <span class="mt-2 text-[12px] text-[#13294B]/40">Trường ĐH Kỹ thuật - Công nghệ Cần Thơ</span>
              </div>

              <!-- Badge trạng thái góc trên trái -->
              <span class="absolute top-4 left-4 z-10 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold bg-white/95 border shadow-sm" :class="statusPillClass(competition.status)">
                <span class="w-1.5 h-1.5 rounded-full" :class="statusDotClass(competition.status)" aria-hidden="true"></span>
                {{ statusLabel(competition.status) }}
              </span>
            </div>

            <!-- Cột phải: Nội dung -->
            <div class="lg:col-span-8 xl:col-span-7 p-6 md:p-7 flex flex-col justify-between">
              <div>
                <div class="mb-2">
                  <span class="text-[10px] font-semibold uppercase tracking-wider text-[var(--sess-ink-muted)]">{{ levelLabel(competition.level) }}</span>
                </div>
                <h2 class="text-xl md:text-[22px] font-bold text-[var(--sess-navy-900)] leading-tight mb-2">{{ competition.title }}</h2>
                <p v-if="competition.description" class="text-sm text-[var(--sess-ink-muted)] leading-relaxed line-clamp-2 mb-4">{{ competition.description }}</p>

                <!-- Khay thông số .sess-well -->
                <div class="sess-well mt-5 mb-6 grid grid-cols-2 sm:grid-cols-4 gap-3 px-4 py-3.5">
                  <div>
                    <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Hạn nộp hồ sơ</dt>
                    <dd class="text-sm font-semibold text-[var(--sess-navy-900)]">{{ formatDeadline(competition) }}</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Ngày tổng kết</dt>
                    <dd class="text-sm font-semibold text-[var(--sess-navy-900)]">{{ formatDate(competition.resultAnnouncedAt) }}</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Cấp tổ chức</dt>
                    <dd class="text-sm font-semibold text-[var(--sess-navy-900)]">{{ levelLabel(competition.level) }}</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-wider text-[var(--sess-ink-muted)] mb-1">Đội đã đăng ký</dt>
                    <dd class="text-sm font-semibold text-[var(--sess-navy-900)]">{{ competition.teamCount ?? 0 }} đội</dd>
                  </div>
                </div>
              </div>

              <!-- Hàng nút hành động -->
              <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
                <router-link
                  v-if="isOpenStatus(competition.status)"
                  :to="`/competitions/${competition.id}`"
                  class="sess-btn-primary"
                >
                  Xem chi tiết & Tham gia
                </router-link>
                <router-link
                  v-else-if="isUpcomingStatus(competition.status)"
                  :to="`/competitions/${competition.id}`"
                  class="sess-btn-primary"
                >
                  Xem chi tiết kế hoạch
                </router-link>
                <router-link
                  v-else
                  :to="`/competitions/${competition.id}`"
                  class="inline-flex items-center justify-center gap-0.5 rounded-md border border-[var(--sess-navy-900)] px-4 py-2 text-sm font-semibold text-[var(--sess-navy-900)] hover:bg-[var(--sess-navy-900)] hover:text-white transition-colors"
                >
                  Xem chi tiết mùa giải
                </router-link>

                <router-link
                  v-if="isCompletedStatus(competition.status)"
                  :to="`/results?competitionId=${competition.id}`"
                  class="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--sess-gold-500)] hover:underline"
                >
                  Xem bảng vinh danh →
                </router-link>
              </div>
            </div>
          </div>
        </article>
      </div>

      <!-- Khối 4: Quy trình 4 giai đoạn tổ chức chuẩn SESS-CTUT -->
      <section class="mt-10 lg:mt-12 mb-10 lg:mb-12">
        <div class="sess-card p-6 md:p-8">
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

const statusOptions = [
  { value: 'open', label: 'Đang diễn ra' },
  { value: 'upcoming', label: 'Sắp diễn ra' },
  { value: 'completed', label: 'Đã kết thúc' },
  { value: 'judging', label: 'Đang đánh giá' },
];

const levelOptions = [
  { value: 'all', label: 'Tất cả' },
  { value: 'faculty', label: 'Cấp Khoa' },
  { value: 'university', label: 'Cấp Trường' },
  { value: 'ministry', label: 'Cấp Bộ' },
];

const statusLabel = (status) => {
  const k = String(status || '').toLowerCase();
  const map = {
    open: 'Đang diễn ra',
    upcoming: 'Sắp diễn ra',
    completed: 'Đã kết thúc',
    ended: 'Đã kết thúc',
    judging: 'Đang đánh giá',
    archived: 'Đã lưu trữ',
  };
  return map[k] || 'Đang cập nhật';
};

const statusPillClass = (status) => {
  const k = String(status || '').toLowerCase();
  if (k === 'open' || k === 'ongoing' || k === 'judging') return 'text-emerald-700 border-emerald-200';
  if (k === 'upcoming') return 'text-sky-700 border-sky-200';
  return 'text-slate-600 border-slate-200';
};

const statusDotClass = (status) => {
  const k = String(status || '').toLowerCase();
  if (k === 'open' || k === 'ongoing' || k === 'judging') return 'bg-emerald-600';
  if (k === 'upcoming') return 'bg-sky-600';
  return 'bg-slate-400';
};

const statusBarColor = (status) => {
  const k = String(status || '').toLowerCase();
  if (k === 'open' || k === 'ongoing' || k === 'judging') return 'bg-emerald-600';
  if (k === 'upcoming') return 'bg-sky-600';
  return 'bg-slate-400';
};

const levelLabel = (level) => {
  const map = { faculty: 'Cấp Khoa', university: 'Cấp Trường', ministry: 'Cấp Bộ', national: 'Cấp Bộ' };
  return map[String(level || '').toLowerCase()] || 'Cấp Trường';
};

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('vi-VN');
};

const formatDeadline = (competition) => {
  return formatDate(competition.registrationCloseAt ?? competition.submissionDeadline ?? competition.endDate);
};

const getBannerUrl = (competition) => {
  return resolveMediaUrl(competition.bannerUrl) || '';
};

const isOpenStatus = (status) => ['open', 'ongoing', 'judging'].includes(String(status || '').toLowerCase());
const isUpcomingStatus = (status) => String(status || '').toLowerCase() === 'upcoming';
const isCompletedStatus = (status) => ['completed', 'ended', 'archived'].includes(String(status || '').toLowerCase());

const tabPill = (active, value) => [
  'px-3 py-1.5 rounded-lg font-medium transition-colors',
  active === value
    ? 'bg-[var(--sess-navy-900)] text-white'
    : 'text-slate-600 hover:text-[var(--sess-navy-900)] hover:bg-slate-100',
];

const toggleStatus = (value) => {
  if (value !== '' && activeStatus.value === value) {
    activeStatus.value = '';
  } else {
    activeStatus.value = value;
  }
};

const toggleLevel = (value) => {
  if (value !== 'all' && activeLevel.value === value) {
    activeLevel.value = 'all';
  } else {
    activeLevel.value = value;
  }
};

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
    title: 'Phát động & Đăng ký hồ sơ',
    description: 'Ban tổ chức công bố thể lệ và lịch trình mùa giải; sinh viên đăng ký tài khoản và nộp ý tưởng sơ khảo qua SESS trong thời gian mở đăng ký.',
  },
  {
    title: 'Sơ khảo & Phân công Cố vấn',
    description: 'Ban tổ chức lọc hồ sơ và công bố danh sách dự án được nhận tư vấn; phân công giảng viên Cố vấn đồng hành cho từng nhóm đã trúng sơ khảo.',
  },
  {
    title: 'Hoàn thiện dự án & Minh chứng',
    description: 'Nhóm hoàn thiện dự án dưới sự hướng dẫn của Cố vấn, nộp hồ sơ chung kết kèm slide, video và minh chứng demo qua SESS trước hạn nộp.',
  },
  {
    title: 'Chung kết, Bình chọn & Vinh danh',
    description: 'Trình diễn trực tiếp trước Ban giám khảo và bình chọn công chúng; Ban tổ chức công bố kết quả và trao giải thưởng chính thức trên SESS.',
  },
];

const submissionRequirements = [
  {
    title: 'Bản mô tả ý tưởng/dự án',
    description: 'Vấn đề muốn giải quyết, giải pháp đề xuất và tiềm năng thực thi của dự án.',
  },
  {
    title: 'Danh sách thành viên & Trưởng nhóm',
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
  { label: 'Tiêu chí & Thang điểm chấm thi', to: '/criteria' },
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