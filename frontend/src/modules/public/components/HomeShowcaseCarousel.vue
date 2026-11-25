<template>
  <section class="w-full bg-white">
    <!-- Carousel Track (full-bleed) -->
    <div class="overflow-hidden relative" @mouseenter="pause" @mouseleave="resume">
      <div
        class="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
        :style="{ transform: `translateX(-${activeSlide * 100}%)` }"
      >
        <!-- Slide 1: Top 3 Honors - Harvard Ceremonial Light Stage -->
        <div class="w-full shrink-0">
          <div
            class="relative"
            style="
              background: linear-gradient(180deg, #FAF8F3 0%, #FDFCF9 50%, #F4F7FB 100%);
              border-top: 1px solid rgba(148,163,184,0.6);
              border-bottom: 1px solid rgba(148,163,184,0.6);
            "
          >
            <!-- Subtle Champagne Light Streak (center horizontal) -->
            <div
              class="absolute left-0 right-0 top-1/2 h-[1px] pointer-events-none -translate-y-1/2"
              style="background: linear-gradient(90deg, transparent, rgba(198,155,60,0.18), transparent);"
              aria-hidden="true"
            />

            <!-- Fireworks Canvas (behind content) -->
            <canvas
              ref="fireworksCanvas"
              class="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
              style="z-index: 0;"
            />

            <!-- Mode Toggle (centered pill) -->
            <div v-if="hasBothModes" class="absolute top-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 bg-white/90 border border-slate-200/90 rounded-full p-1 shadow-xs backdrop-blur-sm">
              <button
                type="button"
                class="px-4 py-1.5 text-[11px] font-semibold rounded-full transition-colors"
                :class="leaderboardMode === 'live' ? 'bg-[#0F2342] text-white shadow-[0_2px_8px_-2px_rgba(15,35,66,0.3)]' : 'text-slate-600 hover:bg-slate-100'"
                @click="switchMode('live')"
                aria-label="Xem bảng xếp hạng đang bình chọn"
              >
                Đang bình chọn
              </button>
              <button
                type="button"
                class="px-4 py-1.5 text-[11px] font-semibold rounded-full transition-colors"
                :class="leaderboardMode === 'past' ? 'bg-[#0F2342] text-white shadow-[0_2px_8px_-2px_rgba(15,35,66,0.3)]' : 'text-slate-600 hover:bg-slate-100'"
                @click="switchMode('past')"
                aria-label="Xem kết quả mùa giải trước"
              >
                Mùa giải trước
              </button>
            </div>

            <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8">
              <!-- Header -->
              <div class="text-center mb-8">
                <span
                  class="inline-flex items-center justify-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#9A7228] mb-3"
                >
                  <span v-if="leaderboardMode === 'live'" class="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" aria-hidden="true" />
                  {{ modeKicker }}
                </span>
                <h3 class="text-2xl md:text-[30px] font-bold tracking-[-0.02em] text-[#0F2342] leading-tight">{{ currentCompetitionName }}</h3>
                <p class="mt-2 text-sm text-slate-600 max-w-2xl mx-auto">{{ modeDescription }}</p>
              </div>

              <!-- Top 3 Podium -->
              <div v-if="currentTop3.length" class="grid grid-cols-1 md:grid-cols-3 items-end gap-8 md:gap-10 max-w-4xl mx-auto pt-8 pb-4">
                <!-- Rank 2 (Left) -->
                <RouterLink
                  :to="currentTop3[1] ? `/projects/${currentTop3[1].projectId || currentTop3[1]._id || currentTop3[1].id}` : '#'"
                  class="group flex flex-col items-center text-center transition-transform duration-300 hover:-translate-y-1.5 order-2 md:order-1"
                  :aria-label="`Xem chi tiết ${currentTop3[1]?.projectName || 'dự án Hạng 02'}`"
                >
                  <div class="relative flex flex-col items-center">
                    <div class="relative w-24 h-24 md:w-28 md:h-28 rounded-full bg-white shadow-[0_10px_24px_-10px_rgba(15,35,66,0.18)] ring-2 ring-slate-300 ring-offset-4 ring-offset-[#FAF8F3] overflow-hidden">
                      <img
                        v-if="resolveMediaUrl(currentTop3[1]?.projectImage || currentTop3[1]?.posterUrl)"
                        :src="resolveMediaUrl(currentTop3[1]?.projectImage || currentTop3[1]?.posterUrl)"
                        class="w-full h-full rounded-full object-cover"
                        :alt="currentTop3[1]?.projectName"
                      />
                      <div v-else class="w-full h-full rounded-full flex items-center justify-center font-bold text-[#0F2342] bg-[#F1F5F9] text-[20px] md:text-[24px] select-none">
                        {{ initials(currentTop3[1]?.projectName) }}
                      </div>
                    </div>
                    <!-- Rank Label on medallion -->
                    <span class="absolute bottom-[-6px] left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-2.5 py-0.5 bg-white border border-slate-200/90 rounded-full text-[10px] font-bold text-slate-700 shadow-sm whitespace-nowrap">
                      Hạng 02
                    </span>
                  </div>
                  <!-- Project Info -->
                  <div class="mt-5 w-full">
                    <p class="text-[15px] md:text-base font-bold text-[#0F2342] leading-snug line-clamp-2 max-w-[260px] mx-auto group-hover:text-[#1D4ED8] transition-colors">{{ currentTop3[1]?.projectName }}</p>
                    <p class="mt-1 text-xs text-slate-500">{{ categoryLabel(currentTop3[1]?.category) }}</p>
                    <span class="mt-2 inline-flex rounded-full bg-white/90 border border-slate-200/90 px-3 py-1 text-xs font-semibold text-[#0F2342] tabular-nums">{{ formatMetric(currentTop3[1], true) }}</span>
                  </div>
                </RouterLink>

                <!-- Rank 1 (Center - Largest) -->
                <RouterLink
                  :to="currentTop3[0] ? `/projects/${currentTop3[0].projectId || currentTop3[0]._id || currentTop3[0].id}` : '#'"
                  class="group flex flex-col items-center text-center transition-transform duration-300 hover:-translate-y-1.5 order-1 md:order-2 md:-translate-y-4"
                  :aria-label="`Xem chi tiết ${currentTop3[0]?.projectName || 'dự án Hạng 01'}`"
                >
                  <div class="relative flex flex-col items-center">
                    <!-- Glow ring behind Rank 1 -->
                    <div
                      class="absolute -inset-3 rounded-full opacity-30 pointer-events-none"
                      style="background: radial-gradient(circle at center, rgba(198,155,60,0.35) 0%, transparent 70%); animation: podium-ring-pulse 4.5s ease-in-out infinite;"
                      aria-hidden="true"
                    />
                    <div class="relative w-32 h-32 md:w-36 md:h-36 rounded-full bg-white shadow-[0_14px_34px_-10px_rgba(198,155,60,0.45)] ring-[3px] ring-[#C69B3C] ring-offset-4 ring-offset-[#FAF8F3] overflow-hidden" style="animation: podium-float 4.5s ease-in-out infinite;">
                      <img
                        v-if="resolveMediaUrl(currentTop3[0]?.projectImage || currentTop3[0]?.posterUrl)"
                        :src="resolveMediaUrl(currentTop3[0]?.projectImage || currentTop3[0]?.posterUrl)"
                        class="w-full h-full rounded-full object-cover"
                        :alt="currentTop3[0]?.projectName"
                      />
                      <div v-else class="w-full h-full rounded-full flex items-center justify-center font-bold text-[#0F2342] bg-gradient-to-br from-[#FFFDF7] to-[#F5E9CE] text-[24px] md:text-[28px] select-none">
                        {{ initials(currentTop3[0]?.projectName) }}
                      </div>
                    </div>
                    <!-- Rank Label on medallion -->
                    <span class="absolute bottom-[-6px] left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-3 py-0.5 bg-[#0F2342] text-[#F3DC9B] rounded-full text-[10px] font-bold shadow-[0_2px_8px_-2px_rgba(198,155,60,0.4)] whitespace-nowrap">
                      {{ rank1Label }}
                    </span>
                    <!-- Live indicator dot -->
                    <span
                      v-if="leaderboardMode === 'live'"
                      class="absolute -top-2 right-2 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white animate-pulse"
                      title="Đang mở bình chọn"
                      aria-label="Đang mở bình chọn"
                    ></span>
                  </div>
                  <!-- Project Info -->
                  <div class="mt-5 w-full">
                    <p class="text-[15px] md:text-base font-bold text-[#0F2342] leading-snug line-clamp-2 max-w-[260px] mx-auto group-hover:text-[#1D4ED8] transition-colors">{{ currentTop3[0]?.projectName }}</p>
                    <p class="mt-1 text-xs text-slate-500">{{ categoryLabel(currentTop3[0]?.category) }}</p>
                    <span class="mt-2 inline-flex rounded-full bg-white/90 border border-slate-200/90 px-3 py-1 text-xs font-semibold text-[#0F2342] tabular-nums">{{ formatMetric(currentTop3[0], true) }}</span>
                  </div>
                </RouterLink>

                <!-- Rank 3 (Right) -->
                <RouterLink
                  :to="currentTop3[2] ? `/projects/${currentTop3[2].projectId || currentTop3[2]._id || currentTop3[2].id}` : '#'"
                  class="group flex flex-col items-center text-center transition-transform duration-300 hover:-translate-y-1.5 order-3"
                  :aria-label="`Xem chi tiết ${currentTop3[2]?.projectName || 'dự án Hạng 03'}`"
                >
                  <div class="relative flex flex-col items-center">
                    <div class="relative w-24 h-24 md:w-28 md:h-28 rounded-full bg-white shadow-[0_10px_24px_-10px_rgba(180,83,9,0.18)] ring-2 ring-[#B87333]/70 ring-offset-4 ring-offset-[#FAF8F3] overflow-hidden">
                      <img
                        v-if="resolveMediaUrl(currentTop3[2]?.projectImage || currentTop3[2]?.posterUrl)"
                        :src="resolveMediaUrl(currentTop3[2]?.projectImage || currentTop3[2]?.posterUrl)"
                        class="w-full h-full rounded-full object-cover"
                        :alt="currentTop3[2]?.projectName"
                      />
                      <div v-else class="w-full h-full rounded-full flex items-center justify-center font-bold text-[#0F2342] bg-[#F1F5F9] text-[20px] md:text-[24px] select-none">
                        {{ initials(currentTop3[2]?.projectName) }}
                      </div>
                    </div>
                    <!-- Rank Label on medallion -->
                    <span class="absolute bottom-[-6px] left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-2.5 py-0.5 bg-white border border-[#B87333]/30 rounded-full text-[10px] font-bold text-[#B87333] shadow-sm whitespace-nowrap">
                      Hạng 03
                    </span>
                  </div>
                  <!-- Project Info -->
                  <div class="mt-5 w-full">
                    <p class="text-[15px] md:text-base font-bold text-[#0F2342] leading-snug line-clamp-2 max-w-[260px] mx-auto group-hover:text-[#1D4ED8] transition-colors">{{ currentTop3[2]?.projectName }}</p>
                    <p class="mt-1 text-xs text-slate-500">{{ categoryLabel(currentTop3[2]?.category) }}</p>
                    <span class="mt-2 inline-flex rounded-full bg-white/90 border border-slate-200/90 px-3 py-1 text-xs font-semibold text-[#0F2342] tabular-nums">{{ formatMetric(currentTop3[2], true) }}</span>
                  </div>
                </RouterLink>
              </div>

              <!-- Empty State Podium -->
              <div v-else class="grid grid-cols-1 md:grid-cols-3 items-end gap-8 md:gap-10 max-w-4xl mx-auto pt-8 pb-4">
                <div class="flex flex-col items-center order-2 md:order-1">
                  <div class="relative w-24 h-24 md:w-28 md:h-28 rounded-full border-2 border-slate-200/90 flex items-center justify-center text-slate-300 font-bold text-xl bg-[#F8FAFC]">02</div>
                  <p class="mt-3.5 font-bold text-slate-400 text-sm md:text-[15px] text-center">Vị trí Hạng 02</p>
                </div>
                <div class="flex flex-col items-center order-1 md:order-2 md:-translate-y-4">
                  <div class="relative w-32 h-32 md:w-36 md:h-36 rounded-full border-2 border-[#C69B3C]/30 flex items-center justify-center text-[#C69B3C]/70 font-bold text-2xl bg-gradient-to-br from-[#FFFDF7] to-[#F5E9CE]" style="animation: podium-float 4.5s ease-in-out infinite;">01</div>
                  <p class="mt-3.5 font-bold text-slate-400 text-base md:text-lg text-center">Vị trí Hạng 01</p>
                </div>
                <div class="flex flex-col items-center order-3">
                  <div class="relative w-24 h-24 md:w-28 md:h-28 rounded-full border-2 border-slate-200/90 flex items-center justify-center text-slate-300 font-bold text-xl bg-[#F8FAFC]">03</div>
                  <p class="mt-3.5 font-bold text-slate-400 text-sm md:text-[15px] text-center">Vị trí Hạng 03</p>
                </div>
              </div>

              <p v-if="!currentTop3.length" class="text-center text-xs text-slate-500 mt-4">Top 03 dự án dẫn đầu sẽ hiển thị trực tiếp tại đây ngay khi Ban Tổ chức mở đợt bình chọn hoặc công bố kết quả.</p>

              <!-- Action Buttons -->
              <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
                <router-link
                  v-if="leaderboardMode === 'live'"
                  :to="liveVotingCampaign ? `/voting/${liveVotingCampaign.slug || liveVotingCampaign.id}` : '/voting'"
                  class="sess-btn-primary"
                >
                  Tham gia bình chọn ngay
                </router-link>
                <router-link
                  v-else
                  to="/results"
                  class="sess-btn-primary"
                >
                  Xem bảng vinh danh
                </router-link>
                <router-link
                  v-if="leaderboardMode === 'live'"
                  to="/results"
                  class="sess-btn-secondary"
                >
                  Xem kết quả
                </router-link>
                <router-link
                  v-else
                  to="/competitions"
                  class="sess-btn-secondary"
                >
                  Xem tất cả cuộc thi
                </router-link>
              </div>
            </div>
          </div>
        </div>

        <!-- Slide 2: Competition & Registration - Editorial Academic Style -->
        <div class="w-full shrink-0">
          <div
            class="relative"
            style="
              background: linear-gradient(to bottom right, #F8FAFC, #ffffff, #F2F6FB);
              border-top: 1px solid rgba(148,163,184,0.6);
              border-bottom: 1px solid rgba(148,163,184,0.6);
            "
          >
            <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <!-- Left Column: Info & CTA -->
              <div class="lg:col-span-6 lg:pl-2">
                <span class="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-700 bg-emerald-50 border border-emerald-200/80">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
                  {{ openComp ? (['OPEN', 'ACTIVE'].includes(String(openComp.status).toUpperCase()) ? 'ĐANG MỞ ĐĂNG KÝ' : 'SẮP DIỄN RA') : 'MÙA GIẢI MỚI' }}
                </span>
                <h3 class="text-2xl md:text-[32px] font-bold tracking-[-0.02em] leading-tight mt-3 text-[#0F2342]">
                  {{ openComp?.name || 'Chuẩn bị ý tưởng cho Mùa giải Khởi nghiệp Sinh viên CTUT' }}
                </h3>
                <p class="text-[15px] leading-relaxed mt-3 text-slate-600">
                  {{ openComp?.description || 'Đồng hành cùng Cố vấn chuyên môn, đánh giá Rubric minh bạch, cơ hội dự thi cấp Trường & cấp Bộ.' }}
                </p>

                <div v-if="openComp" class="mt-5 flex flex-wrap gap-4 text-sm text-slate-600">
                  <div class="flex items-center gap-2" v-if="openComp.registrationDeadline || openComp.registration_deadline">
                    <span class="w-1.5 h-1.5 rounded-full bg-[#0F2342]" aria-hidden="true" />
                    <span>Hạn nộp hồ sơ: <strong class="text-[#0F2342]">{{ fmtDate(openComp.registrationDeadline || openComp.registration_deadline) }}</strong></span>
                  </div>
                  <div class="flex items-center gap-2 border-l border-slate-200/80 pl-4" v-if="openComp.registeredTeams != null || openComp.registered_teams != null">
                    <span class="w-1.5 h-1.5 rounded-full bg-[#0F2342]" aria-hidden="true" />
                    <span>Số đội đăng ký: <strong class="text-[#0F2342]">{{ openComp.registeredTeams ?? openComp.registered_teams }}</strong></span>
                  </div>
                  <div class="flex items-center gap-2 border-l border-slate-200/80 pl-4" v-if="openComp.organizerLevel || openComp.organizer_level">
                    <span class="w-1.5 h-1.5 rounded-full bg-[#0F2342]" aria-hidden="true" />
                    <span>Cấp tổ chức: <strong class="text-[#0F2342]">{{ openComp.organizerLevel || openComp.organizer_level }}</strong></span>
                  </div>
                </div>

                <!-- CTA Buttons -->
                <div class="mt-6 flex flex-wrap gap-3" style="min-height: 48px;">
                  <router-link
                    v-if="openComp"
                    :to="`/competitions/${openComp.id || openComp._id}`"
                    class="sess-btn-primary"
                  >
                    Đăng ký dự thi ngay
                  </router-link>
                  <router-link
                    v-else
                    to="/register"
                    class="sess-btn-primary"
                  >
                    Đăng ký tài khoản sinh viên
                  </router-link>

                  <router-link
                    v-if="openComp"
                    :to="`/competitions/${openComp.id || openComp._id}`"
                    class="sess-btn-secondary"
                  >
                    Xem thể lệ cuộc thi
                  </router-link>
                  <router-link
                    v-else
                    to="/rules"
                    class="sess-btn-secondary"
                  >
                    Xem thể lệ tham gia
                  </router-link>
                </div>
              </div>

              <!-- Right Column: Banner OR Official Info Table -->
              <div class="lg:col-span-6 lg:pr-2 flex items-center justify-center min-h-[280px]">
                <!-- Real Competition Banner -->
                <div v-if="openComp && resolveMediaUrl(openComp.coverImage || openComp.bannerUrl || openComp.banner_image)" class="w-full group">
                  <div class="rounded-2xl overflow-hidden border border-slate-200/90 shadow-[0_18px_40px_-15px_rgba(15,23,42,0.18)] aspect-[16/10]">
                    <img
                      :src="resolveMediaUrl(openComp.coverImage || openComp.bannerUrl || openComp.banner_image)"
                      :alt="openComp.name"
                      class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                  </div>
                  <!-- 3 Stats below banner -->
                  <div class="mt-4 grid grid-cols-3 gap-3 text-center">
                    <div class="bg-white rounded-xl border border-slate-200/90 p-3 shadow-sm" v-if="openComp.registrationDeadline || openComp.registration_deadline">
                      <p class="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400 mb-0.5">Hạn nộp hồ sơ</p>
                      <p class="text-sm font-semibold text-[#0F2342]">{{ fmtDate(openComp.registrationDeadline || openComp.registration_deadline) }}</p>
                    </div>
                    <div class="bg-white rounded-xl border border-slate-200/90 p-3 shadow-sm" v-if="openComp.prizeStructure || openComp.prize_structure || openComp.totalPrize || openComp.total_prize">
                      <p class="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400 mb-0.5">Cơ cấu giải thưởng</p>
                      <p class="text-sm font-semibold text-[#0F2342]">{{ openComp.prizeStructure || openComp.prize_structure || openComp.totalPrize || openComp.total_prize || 'Xem thể lệ' }}</p>
                    </div>
                    <div class="bg-white rounded-xl border border-slate-200/90 p-3 shadow-sm" v-if="openComp.registeredTeams != null || openComp.registered_teams != null">
                      <p class="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400 mb-0.5">Số đội đăng ký</p>
                      <p class="text-sm font-semibold text-[#0F2342]" style="font-variant-numeric: tabular-nums;">{{ openComp.registeredTeams ?? openComp.registered_teams }}</p>
                    </div>
                  </div>
                </div>

                <!-- Official Info Table (When No Banner or No Open Competition) -->
                <div v-else class="w-full rounded-xl border border-slate-200/90 shadow-[0_12px_30px_-16px_rgba(15,23,42,0.12)] overflow-hidden bg-white">
                  <!-- Header -->
                  <div class="px-5 py-3 bg-[#F8FAFC] border-b border-slate-200/80">
                    <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7228]">THÔNG TIN MÙA GIẢI · SESS-CTUT</p>
                  </div>
                  <!-- Rows -->
                  <div class="divide-y divide-slate-200/80">
                    <!-- Row 1: Deadline / Step 1 -->
                    <div class="px-5 py-4 flex items-center justify-between gap-4">
                      <div class="flex items-center gap-3 min-w-0">
                        <span class="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-white font-bold text-[11px]" style="background: #9A7228;">01</span>
                        <div>
                          <p v-if="openComp && (openComp.registrationDeadline || openComp.registration_deadline)" class="font-semibold text-[14px] text-[#0F2342]">Hạn nộp hồ sơ</p>
                          <p v-else class="font-semibold text-[14px] text-[#0F2342]">Tạo tài khoản & Lập nhóm dự thi</p>
                          <p class="text-[12px] text-slate-500 mt-0.5">
                            {{ openComp && (openComp.registrationDeadline || openComp.registration_deadline)
                              ? `Chốt ngày ${fmtDate(openComp.registrationDeadline || openComp.registration_deadline)}`
                              : 'Đăng ký tài khoản sinh viên CTUT, lập nhóm 2–5 thành viên và kết nối Giảng viên Cố vấn.' }}
                          </p>
                        </div>
                      </div>
                      <div v-if="openComp && (openComp.registrationDeadline || openComp.registration_deadline)" class="flex-shrink-0 text-right">
                        <p class="text-[11px] text-slate-400">Ngày chốt</p>
                        <p class="font-semibold text-[13px] text-[#0F2342] tabular-nums">{{ fmtDate(openComp.registrationDeadline || openComp.registration_deadline) }}</p>
                      </div>
                    </div>

                    <!-- Row 2: Prize Structure / Step 2 -->
                    <div class="px-5 py-4 flex items-center justify-between gap-4">
                      <div class="flex items-center gap-3 min-w-0">
                        <span class="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-white font-bold text-[11px]" style="background: #9A7228;">02</span>
                        <div>
                          <p v-if="openComp && (openComp.prizeStructure || openComp.prize_structure || openComp.organizerLevel || openComp.organizer_level)" class="font-semibold text-[14px] text-[#0F2342]">Cấp tổ chức & Cơ cấu giải thưởng</p>
                          <p v-else class="font-semibold text-[14px] text-[#0F2342]">Nộp đề xuất & Cập nhật minh chứng</p>
                          <p class="text-[12px] text-slate-500 mt-0.5">
                            {{ openComp && (openComp.prizeStructure || openComp.prize_structure || openComp.organizerLevel || openComp.organizer_level)
                              ? (openComp.prizeStructure || openComp.prize_structure || `Cấp tổ chức: ${openComp.organizerLevel || openComp.organizer_level}`)
                              : 'Đăng ký đề tài trực tuyến, hoàn thiện sản phẩm theo từng mốc tiến độ cùng Cố vấn.' }}
                          </p>
                        </div>
                      </div>
                      <div v-if="openComp && (openComp.prizeStructure || openComp.prize_structure)" class="flex-shrink-0 text-right">
                        <p class="text-[11px] text-slate-400">Cơ cấu giải</p>
                        <p class="font-semibold text-[13px] text-[#0F2342]">{{ openComp.prizeStructure || openComp.prize_structure }}</p>
                      </div>
                    </div>

                    <!-- Row 3: Registered Teams & Process / Step 3 -->
                    <div class="px-5 py-4 flex items-center justify-between gap-4">
                      <div class="flex items-center gap-3 min-w-0">
                        <span class="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-white font-bold text-[11px]" style="background: #9A7228;">03</span>
                        <div>
                          <p v-if="openComp && (openComp.registeredTeams != null || openComp.registered_teams != null)" class="font-semibold text-[14px] text-[#0F2342]">Số đội đã đăng ký & Quy trình 03 bước</p>
                          <p v-else class="font-semibold text-[14px] text-[#0F2342]">Chấm điểm Rubric & Bình chọn</p>
                          <p class="text-[12px] text-slate-500 mt-0.5">
                            {{ openComp && (openComp.registeredTeams != null || openComp.registered_teams != null)
                              ? `${openComp.registeredTeams ?? openComp.registered_teams} đội đã đăng ký · Đăng ký → Hoàn thiện → Đánh giá`
                              : 'Hội đồng chuyên môn đánh giá công khai, kết hợp bình chọn cộng đồng và vinh danh mùa giải.' }}
                          </p>
                        </div>
                      </div>
                      <div v-if="openComp && (openComp.registeredTeams != null || openComp.registered_teams != null)" class="flex-shrink-0 text-right">
                        <p class="text-[11px] text-slate-400">Đã đăng ký</p>
                        <p class="font-semibold text-[13px] text-[#0F2342] tabular-nums">{{ openComp.registeredTeams ?? openComp.registered_teams }}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Carousel Controls (separate bar below slides) -->
      <div class="border-t border-slate-200/80 bg-white/95 backdrop-blur-sm">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div class="flex items-center justify-center gap-4">
            <button
              class="w-9 h-9 rounded-full border border-slate-300 bg-white text-slate-700 hover:border-[#0F2342] hover:text-[#0F2342] transition-all duration-200 flex items-center justify-center"
              @click="prev"
              aria-label="Slide trước"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
            </button>

            <div class="flex items-center gap-3">
              <button
                @click="go(0)"
                :class="activeSlide === 0 ? 'text-[#0F2342] font-semibold' : 'text-slate-500'"
                class="text-xs transition-colors relative py-2 px-1 group"
              >
                <span class="relative z-10">01 · Bảng xếp hạng Top 3</span>
                <div
                  v-if="activeSlide === 0"
                  class="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full"
                  style="background: linear-gradient(90deg, #0F2342, #1B3B6F); animation: progress-bar 6000ms linear forwards; transform-origin: left center;"
                />
              </button>
              <button
                @click="go(1)"
                :class="activeSlide === 1 ? 'text-[#0F2342] font-semibold' : 'text-slate-500'"
                class="text-xs transition-colors relative py-2 px-1 group"
              >
                <span class="relative z-10">02 · Cuộc thi & Đăng ký</span>
                <div
                  v-if="activeSlide === 1"
                  class="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full"
                  style="background: linear-gradient(90deg, #0F2342, #1B3B6F); animation: progress-bar 6000ms linear forwards; transform-origin: left center;"
                />
              </button>
            </div>

            <button
              class="w-9 h-9 rounded-full border border-slate-300 bg-white text-slate-700 hover:border-[#0F2342] hover:text-[#0F2342] transition-all duration-200 flex items-center justify-center"
              @click="next"
              aria-label="Slide tiếp"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch, nextTick } from 'vue';
import { useRouter } from 'vue-router';
import httpClient from '@/services/http/httpClient';
import { votingService } from '@/modules/voting/services/votingService';
import { resolveMediaUrl } from '@/utils/media';
import { createFireworksController } from '@/utils/fireworksCanvas';

const router = useRouter();

const activeSlide = ref(0);
let timer = null;

// Slide 1 data
const liveVotingCampaign = ref(null);
const liveVotingLeaderboard = ref([]);
const liveVotingLoading = ref(false);
const liveVotingError = ref(null);

const pastResultsData = ref(null);
const pastResultsLoading = ref(false);
const pastResultsError = ref(null);

// Slide 2 data
const openComp = ref(null);
const openCompLoading = ref(false);
const openCompError = ref(null);

// Mode: 'live' | 'past'
const leaderboardMode = ref('live');

// Fireworks Controller
const fireworksCanvas = ref(null);
const fireworksController = ref(null);

const hasLiveData = computed(() => liveVotingCampaign.value && liveVotingLeaderboard.value.length > 0);
const hasPastData = computed(() => pastResultsData.value && (pastResultsData.value.winners?.length > 0 || pastResultsData.value.votingLeaderboard?.length > 0));
const hasBothModes = computed(() => hasLiveData.value && hasPastData.value);

const currentTop3 = computed(() => {
  if (leaderboardMode.value === 'live') {
    return liveVotingLeaderboard.value.slice(0, 3);
  }
  const winners = pastResultsData.value?.winners || [];
  const leaderboard = pastResultsData.value?.votingLeaderboard || [];
  const sortedWinners = [...winners].sort((a, b) => (a.rank || '').localeCompare(b.rank || ''));
  return (sortedWinners.length ? sortedWinners : leaderboard).slice(0, 3);
});

const currentCompetitionName = computed(() => {
  if (leaderboardMode.value === 'live') {
    return liveVotingCampaign.value?.name || 'Cuộc thi SESS-CTUT';
  }
  return pastResultsData.value?.selected?.name || pastResultsData.value?.competition?.name || 'Cuộc thi SESS-CTUT';
});

const modeKicker = computed(() => {
  if (leaderboardMode.value === 'live' && liveVotingCampaign.value) return 'BẢNG XẾP HẠNG ĐANG BÌNH CHỌN';
  return 'BẢNG XẾP HẠNG & VINH DANH';
});

const modeDescription = computed(() => {
  if (leaderboardMode.value === 'live') {
    return liveVotingCampaign.value
      ? `Top 03 dự án đang dẫn đầu lượt bình chọn cộng đồng — ${liveVotingCampaign.value.name}`
      : 'Top 03 dự án đang dẫn đầu lượt bình chọn cộng đồng';
  }
  return 'Top 03 dự án đạt giải chính thức theo đánh giá Hội đồng & Bình chọn';
});

const rank1Label = computed(() => {
  if (leaderboardMode.value === 'live') return 'Hạng 01 · Dẫn đầu';
  return 'Hạng 01 · Giải Nhất';
});

const initials = (name) => (name || '').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'DA';

const categoryMap = { AGRI: 'Nông nghiệp công nghệ cao', ENV_TOUR: 'Môi trường & Du lịch', TECH: 'Công nghệ thông tin', EDU: 'Giáo dục' };
const categoryLabel = (code) => categoryMap[String(code || '').toUpperCase()] || code || '—';

const projectName = (item) => item?.project?.title || item?.project?.name || item?.projectName || item?.title || item?.name || 'Dự án';
const normalizeProject = (item) => ({ ...item, projectName: projectName(item), category: categoryLabel(item?.category || item?.project?.category) });

const fmtDate = (d) => {
  try { return new Date(d).toLocaleDateString('vi-VN'); } catch { return ''; }
};

const formatMetric = (project, showRealtime) => {
  if (!project) return '';
  if (leaderboardMode.value === 'live') {
    const showRealtimeResults = project.showRealtimeResults !== false;
    if (showRealtimeResults && project.voteCount != null) {
      return `${project.voteCount.toLocaleString('vi-VN')} lượt bình chọn`;
    }
    return 'Số phiếu ẩn';
  }
  const parts = [];
  if (project.finalScore != null && project.finalScore > 0) parts.push(`Điểm: ${project.finalScore}`);
  if (project.voteCount != null) parts.push(`${project.voteCount.toLocaleString('vi-VN')} lượt`);
  return parts.join(' · ') || '—';
};

const go = (i) => { activeSlide.value = i; };
const next = () => { activeSlide.value = (activeSlide.value + 1) % 2; };
const prev = () => { activeSlide.value = (activeSlide.value === 0 ? 1 : 0); };

const pause = () => { if (timer) { clearInterval(timer); timer = null; } };
const resume = () => { if (!timer) timer = setInterval(() => { activeSlide.value = (activeSlide.value + 1) % 2; }, 6000); };

const switchMode = (mode) => {
  leaderboardMode.value = mode;
  pause();
  resume();
};

// Watch activeSlide to control fireworks
watch(activeSlide, (newSlide) => {
  if (fireworksController.value) {
    if (newSlide === 0) {
      fireworksController.value.start();
    } else {
      fireworksController.value.pause();
    }
  }
});

// Load Live Voting Data (ACTIVE campaign + leaderboard)
async function loadLiveVotingData() {
  liveVotingLoading.value = true;
  liveVotingError.value = null;
  try {
    const res = await votingService.getPublicCampaigns({ page: 1, limit: 20 });
    const campaigns = res?.data?.items ?? res?.data ?? [];
    const activeCampaign = campaigns.find(c => c.status === 'ACTIVE');
    if (!activeCampaign) {
      liveVotingCampaign.value = null;
      liveVotingLeaderboard.value = [];
      return;
    }
    liveVotingCampaign.value = activeCampaign;

    const lbRes = await votingService.getLeaderboard({ campaignId: activeCampaign.id });
    const leaderboard = lbRes?.data ?? [];
    liveVotingLeaderboard.value = [...leaderboard].sort((a, b) => (b.voteCount || 0) - (a.voteCount || 0)).map(normalizeProject);
  } catch (error) {
    liveVotingError.value = error.response?.data?.message || 'Không tải được dữ liệu bình chọn trực tiếp.';
    liveVotingCampaign.value = null;
    liveVotingLeaderboard.value = [];
  } finally {
    liveVotingLoading.value = false;
  }
}

// Load Past Results Data
async function loadPastResultsData() {
  pastResultsLoading.value = true;
  pastResultsError.value = null;
  try {
    const res = await httpClient.get('/public/results');
    const data = res.data?.data || res.data || {};
    if (data.isResultsPublished && (data.winners?.length > 0 || data.votingLeaderboard?.length > 0)) {
      pastResultsData.value = {
        ...data,
        winners: (data.winners || []).map(normalizeProject),
        votingLeaderboard: (data.votingLeaderboard || []).map(normalizeProject),
      };
    } else {
      pastResultsData.value = null;
    }
  } catch (error) {
    pastResultsError.value = error.response?.data?.message || 'Không tải được kết quả mùa giải trước.';
    pastResultsData.value = null;
  } finally {
    pastResultsLoading.value = false;
  }
}

// Load Upcoming/Open Competition for Slide 2 - FIXED: case-insensitive, prioritize OPEN/ACTIVE/UPCOMING
async function loadOpenCompetition() {
  openCompLoading.value = true;
  openCompError.value = null;
  try {
    const res = await httpClient.get('/competitions');
    const list = Array.isArray(res.data) ? res.data : (res.data?.data || res.data?.items || []);

    // Normalize status to uppercase for case-insensitive matching
    const normalizedList = list.map(c => ({ ...c, statusNorm: String(c.status || '').toUpperCase() }));

    // Priority: OPEN > ACTIVE > UPCOMING > others
    const found = normalizedList.find(c => c.statusNorm === 'OPEN')
      || normalizedList.find(c => c.statusNorm === 'ACTIVE')
      || normalizedList.find(c => c.statusNorm === 'UPCOMING')
      || null;

    openComp.value = found || null;
  } catch (error) {
    openCompError.value = error.response?.data?.message || 'Không tải được thông tin cuộc thi.';
    openComp.value = null;
  } finally {
    openCompLoading.value = false;
  }
}

function determineInitialMode() {
  if (hasLiveData.value) {
    leaderboardMode.value = 'live';
  } else if (hasPastData.value) {
    leaderboardMode.value = 'past';
  }
}

onMounted(async () => {
  await Promise.allSettled([
    loadLiveVotingData(),
    loadPastResultsData(),
    loadOpenCompetition(),
  ]);
  determineInitialMode();
  timer = setInterval(() => { activeSlide.value = (activeSlide.value + 1) % 2; }, 6000);
  // Initialize fireworks controller after DOM ready
  await nextTick();
  if (fireworksCanvas.value) {
    fireworksController.value = createFireworksController(fireworksCanvas.value);
    // Auto-start when on slide 1
    if (activeSlide.value === 0) {
      fireworksController.value.start();
    }
  }
});

onUnmounted(() => {
  if (timer) clearInterval(timer);
  fireworksController.value?.destroy();
});
</script>

<style scoped>
/* Keyframe Animations */
@keyframes podium-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}

@keyframes podium-ring-pulse {
  0%, 100% { transform: scale(1); opacity: 0.2; }
  50% { transform: scale(1.08); opacity: 0.35; }
}

@keyframes progress-bar {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}

/* Pause progress bar on hover */
.group:hover [style*="progress-bar"] {
  animation-play-state: paused;
}

/* Respect reduced motion */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}

/* Smooth slide transition */
.flex.transition-transform {
  will-change: transform;
}
</style>