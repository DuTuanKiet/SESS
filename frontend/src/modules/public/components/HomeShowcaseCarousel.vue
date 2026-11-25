<template>
  <section class="w-full bg-[#F5F7FA]">
    <!-- Carousel Track (full-bleed) -->
    <div class="overflow-hidden relative" @mouseenter="pause" @mouseleave="resume">
      <div
        class="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
        :style="{ transform: `translateX(-${activeSlide * 100}%)` }"
      >
        <!-- Slide 1: Top 3 Podium with Fireworks Canvas -->
        <div class="w-full shrink-0">
          <div
            class="relative"
            style="
               background: linear-gradient(180deg, #122747 0%, #0D1F3C 55%, #0B1A33 100%);
              border-bottom: 1px solid rgba(255,255,255,0.08);
            "
          >
            <!-- Fireworks Canvas (behind content) -->
            <canvas
               ref="fireworksCanvas"
               class="pointer-events-none absolute inset-0 h-full w-full opacity-80"
               aria-hidden="true"
               style="z-index: 0;"
            />

            <!-- Mode Toggle (when both live and past data exist) -->
            <div v-if="hasBothModes" class="absolute top-4 right-4 z-20 flex gap-1 bg-white/10 backdrop-blur-sm rounded-lg border border-white/15 p-1">
              <button
                type="button"
                class="px-3 py-1.5 text-[11px] font-semibold rounded-md transition-colors"
                :class="leaderboardMode === 'live' ? 'bg-white/20 text-white' : 'text-white/80 hover:bg-white/10'"
                @click="switchMode('live')"
                aria-label="Xem bảng xếp hạng đang bình chọn"
              >
                Đang bình chọn
              </button>
              <button
                type="button"
                class="px-3 py-1.5 text-[11px] font-semibold rounded-md transition-colors"
                :class="leaderboardMode === 'past' ? 'bg-white/20 text-white' : 'text-white/80 hover:bg-white/10'"
                @click="switchMode('past')"
                aria-label="Xem kết quả mùa giải trước"
              >
                Mùa giải trước
              </button>
            </div>

            <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
              <div class="flex items-center justify-between mb-6">
                <div>
                  <span
                    class="text-[11px] font-semibold uppercase tracking-[0.14em]"
                    :class="modeKickerClass"
                  >
                    {{ modeKicker }}
                  </span>
                   <h3 class="text-xl md:text-2xl font-bold text-white mt-1">{{ currentCompetitionName }}</h3>
                  <p class="text-xs text-white/60 mt-1">{{ modeDescription }}</p>
                </div>
                <router-link :to="modeCtaRoute" class="text-xs font-medium text-amber-300 hover:text-amber-200 transition-colors">{{ modeCtaLabel }}</router-link>
              </div>

              <!-- Podium with Data -->
              <div v-if="currentTop3.length" class="grid grid-cols-1 md:grid-cols-3 items-end gap-6 md:gap-8 max-w-4xl mx-auto pt-6 pb-2">
                <!-- Rank 2 (Left) -->
                <div class="flex flex-col items-center order-2 md:order-1 podium-item">
                  <div class="relative w-full flex flex-col items-center">
                    <div
                      class="relative w-24 h-24 md:w-28 md:h-28 rounded-full object-cover ring-4 ring-white/20 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.4)] transition-all duration-300 group-hover:-translate-y-1.5"
                      style="background: linear-gradient(135deg, rgba(148,163,184,0.4), rgba(100,116,139,0.3));"
                    >
                      <img
                        v-if="resolveMediaUrl(currentTop3[1]?.projectImage || currentTop3[1]?.posterUrl)"
                        :src="resolveMediaUrl(currentTop3[1]?.projectImage || currentTop3[1]?.posterUrl)"
                        class="w-full h-full rounded-full object-cover"
                        :alt="currentTop3[1]?.projectName"
                      />
<div v-else class="w-full h-full rounded-full flex items-center justify-center text-white font-bold text-lg bg-[#0D1F3C] border border-white/20">
  {{ initials(currentTop3[1]?.projectName) }}
</div>
                    </div>
                  </div>
                  <div class="mt-3.5 mb-4 text-center w-full">
                    <p class="text-sm md:text-[15px] font-semibold text-white text-center line-clamp-2 max-w-[230px]">{{ currentTop3[1]?.projectName }}</p>
                    <p class="text-xs text-white/50 text-center">{{ currentTop3[1]?.category }}</p>
                    <p class="text-xs font-semibold text-amber-300 mt-1">{{ formatMetric(currentTop3[1], true) }}</p>
                    <span class="inline-block mt-2 px-2 py-0.5 bg-slate-500/90 text-white text-[10px] font-bold rounded border border-slate-400/30">Hạng 02</span>
                  </div>
                  <!-- Pedestal for Rank 2 -->
                  <div class="w-[84%] h-14 rounded-t-2xl border border-white/15 backdrop-blur-sm relative" style="background: linear-gradient(to bottom, rgba(255,255,255,0.11), rgba(255,255,255,0.03));">
                    <div class="absolute inset-0 flex items-center justify-center text-white/20 font-bold text-2xl md:text-3xl select-none">02</div>
                  </div>
                </div>

                <!-- Rank 1 (Center - Largest) -->
                <div class="flex flex-col items-center order-1 md:order-2 podium-item">
                  <div class="relative w-full flex flex-col items-center">
                    <!-- Glow ring behind Rank 1 -->
                    <div
                      class="absolute -inset-2 rounded-full opacity-30 pointer-events-none"
                      style="background: radial-gradient(circle at center, rgba(217,174,86,0.5) 0%, transparent 70%); animation: podium-ring-pulse 4.5s ease-in-out infinite;"
                      aria-hidden="true"
                    />
                    <div
                      class="relative w-32 h-32 md:w-36 md:h-36 rounded-full object-cover ring-4 ring-amber-300/60 shadow-[0_12px_32px_-10px_rgba(217,174,86,0.35)] transition-all duration-300 group-hover:-translate-y-1.5"
                      style="animation: podium-float 4.5s ease-in-out infinite;"
                    >
                      <img
                        v-if="resolveMediaUrl(currentTop3[0]?.projectImage || currentTop3[0]?.posterUrl)"
                        :src="resolveMediaUrl(currentTop3[0]?.projectImage || currentTop3[0]?.posterUrl)"
                        class="w-full h-full rounded-full object-cover"
                        :alt="currentTop3[0]?.projectName"
                      />
<div v-else class="w-full h-full rounded-full flex items-center justify-center text-white font-bold text-xl bg-[#0D1F3C] border border-white/20">
  {{ initials(currentTop3[0]?.projectName) }}
</div>
                    </div>
                  </div>
                  <div class="mt-3.5 mb-4 text-center w-full">
                    <p class="text-sm md:text-[15px] font-semibold text-white text-center line-clamp-2 max-w-[230px]">{{ currentTop3[0]?.projectName }}</p>
                    <p class="text-xs text-white/50 text-center">{{ currentTop3[0]?.category }}</p>
                    <p class="text-xs font-semibold text-amber-300 mt-1">{{ formatMetric(currentTop3[0], true) }}</p>
                    <span class="inline-block mt-2 px-3 py-1 rounded bg-[#0F2342] text-white text-[11px] font-semibold border border-amber-300/40 shadow-[0_4px_16px_-4px_rgba(217,174,86,0.3)]">
                      {{ rank1Label }}
                    </span>
                    <!-- Live indicator dot -->
                    <span
                      v-if="leaderboardMode === 'live'"
                      class="absolute -top-2 right-2 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-white animate-pulse"
                      title="Đang mở bình chọn"
                      aria-label="Đang mở bình chọn"
                    ></span>
                  </div>
                  <!-- Pedestal for Rank 1 -->
                  <div class="w-[90%] h-20 rounded-t-2xl border border-white/15 backdrop-blur-sm relative" style="background: linear-gradient(to bottom, rgba(255,255,255,0.13), rgba(255,255,255,0.04));">
                    <div class="absolute top-0 left-0 right-0 h-1.5" style="background: linear-gradient(90deg, transparent, rgba(217,174,86,0.7), transparent);" aria-hidden="true" />
                    <div class="absolute inset-0 flex items-center justify-center text-white/30 font-bold text-3xl md:text-4xl select-none">01</div>
                  </div>
                </div>

                <!-- Rank 3 (Right) -->
                <div class="flex flex-col items-center order-3 podium-item">
                  <div class="relative w-full flex flex-col items-center">
                    <div
                      class="relative w-24 h-24 md:w-28 md:h-28 rounded-full object-cover ring-4 ring-white/20 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.4)] transition-all duration-300 group-hover:-translate-y-1.5"
                      style="background: linear-gradient(135deg, rgba(180,83,9,0.35), rgba(120,53,15,0.3));"
                    >
                      <img
                        v-if="resolveMediaUrl(currentTop3[2]?.projectImage || currentTop3[2]?.posterUrl)"
                        :src="resolveMediaUrl(currentTop3[2]?.projectImage || currentTop3[2]?.posterUrl)"
                        class="w-full h-full rounded-full object-cover"
                        :alt="currentTop3[2]?.projectName"
                      />
<div v-else class="w-full h-full rounded-full flex items-center justify-center text-white font-bold text-lg bg-[#0D1F3C] border border-white/20">
  {{ initials(currentTop3[2]?.projectName) }}
</div>
                    </div>
                  </div>
                  <div class="mt-3.5 mb-4 text-center w-full">
                    <p class="text-sm md:text-[15px] font-semibold text-white text-center line-clamp-2 max-w-[230px]">{{ currentTop3[2]?.projectName }}</p>
                    <p class="text-xs text-white/50 text-center">{{ currentTop3[2]?.category }}</p>
                    <p class="text-xs font-semibold text-amber-700 mt-1">{{ formatMetric(currentTop3[2], true) }}</p>
                    <span class="inline-block mt-2 px-2 py-0.5 bg-amber-700/90 text-white text-[10px] font-bold rounded border border-amber-600/30">Hạng 03</span>
                  </div>
                  <!-- Pedestal for Rank 3 -->
                  <div class="w-[84%] h-10 rounded-t-2xl border border-white/15 backdrop-blur-sm relative" style="background: linear-gradient(to bottom, rgba(255,255,255,0.11), rgba(255,255,255,0.03));">
                    <div class="absolute inset-0 flex items-center justify-center text-white/20 font-bold text-xl md:text-2xl select-none">03</div>
                  </div>
                </div>
              </div>

              <!-- Empty State Podium -->
              <div v-else class="grid grid-cols-1 md:grid-cols-3 items-end gap-6 md:gap-8 max-w-4xl mx-auto pt-6 pb-2">
                <!-- Rank 2 Empty -->
                <div class="flex flex-col items-center order-2 md:order-1">
                  <div class="relative w-full flex flex-col items-center">
                    <div class="relative w-24 h-24 md:w-28 md:h-28 rounded-full border-2 border-white/20 flex items-center justify-center text-white/40 font-bold text-xl" style="background: rgba(255,255,255,0.03);">
                      02
                    </div>
                  </div>
                  <div class="mt-3.5 mb-4 text-center w-full">
                    <p class="font-bold text-white text-sm md:text-[15px] text-center">Vị trí Hạng 02</p>
                  </div>
                  <div class="w-[84%] h-14 rounded-t-2xl border border-white/15 backdrop-blur-sm relative" style="background: linear-gradient(to bottom, rgba(255,255,255,0.08), rgba(255,255,255,0.02));">
                    <div class="absolute inset-0 flex items-center justify-center text-white/15 font-bold text-2xl md:text-3xl select-none">02</div>
                  </div>
                </div>
                <!-- Rank 1 Empty -->
                <div class="flex flex-col items-center order-1 md:order-2">
                  <div class="relative w-full flex flex-col items-center">
                    <div
                      class="absolute -inset-2 rounded-full opacity-20 pointer-events-none"
                      style="background: radial-gradient(circle at center, rgba(217,174,86,0.4) 0%, transparent 70%); animation: podium-ring-pulse 4.5s ease-in-out infinite;"
                      aria-hidden="true"
                    />
                    <div class="relative w-32 h-32 md:w-36 md:h-36 rounded-full border-2 border-amber-300/30 flex items-center justify-center text-amber-300/70 font-bold text-2xl" style="background: rgba(217,174,86,0.08); animation: podium-float 4.5s ease-in-out infinite;">
                      01
                    </div>
                  </div>
                  <div class="mt-3.5 mb-4 text-center w-full">
                    <p class="font-bold text-white text-base md:text-lg text-center">Vị trí Hạng 01</p>
                  </div>
                  <div class="w-[90%] h-20 rounded-t-2xl border border-white/15 backdrop-blur-sm relative" style="background: linear-gradient(to bottom, rgba(255,255,255,0.1), rgba(255,255,255,0.03));">
                    <div class="absolute top-0 left-0 right-0 h-1.5" style="background: linear-gradient(90deg, transparent, rgba(217,174,86,0.5), transparent);" aria-hidden="true" />
                    <div class="absolute inset-0 flex items-center justify-center text-white/25 font-bold text-3xl md:text-4xl select-none">01</div>
                  </div>
                </div>
                <!-- Rank 3 Empty -->
                <div class="flex flex-col items-center order-3">
                  <div class="relative w-full flex flex-col items-center">
                    <div class="relative w-24 h-24 md:w-28 md:h-28 rounded-full border-2 border-white/20 flex items-center justify-center text-white/40 font-bold text-xl" style="background: rgba(255,255,255,0.03);">
                      03
                    </div>
                  </div>
                  <div class="mt-3.5 mb-4 text-center w-full">
                    <p class="font-bold text-white text-sm md:text-[15px] text-center">Vị trí Hạng 03</p>
                  </div>
                  <div class="w-[84%] h-10 rounded-t-2xl border border-white/15 backdrop-blur-sm relative" style="background: linear-gradient(to bottom, rgba(255,255,255,0.08), rgba(255,255,255,0.02));">
                    <div class="absolute inset-0 flex items-center justify-center text-white/15 font-bold text-xl md:text-2xl select-none">03</div>
                  </div>
                </div>
              </div>

              <p v-if="!currentTop3.length" class="text-center text-xs text-white/50 mt-4">Top 03 dự án dẫn đầu sẽ hiển thị trực tiếp tại đây ngay khi Ban Tổ chức mở đợt bình chọn hoặc công bố kết quả.</p>
              <div v-if="!currentTop3.length" class="flex justify-center gap-3 mt-4 pb-10 md:pb-12">
                <router-link to="/voting" class="px-5 py-2.5 bg-white text-[#0F2342] font-semibold rounded-xl hover:bg-white/90 transition-all duration-200 shadow-[0_4px_16px_-4px_rgba(255,255,255,0.3)]">
                  Tham gia bình chọn
                </router-link>
                <router-link to="/results" class="px-5 py-2.5 bg-white/10 text-white font-semibold rounded-xl border border-white/20 hover:bg-white/15 hover:border-white/30 transition-all duration-200">
                  Xem kết quả
                </router-link>
              </div>

              <!-- Main CTA Button for Live Voting Mode -->
              <div v-if="leaderboardMode === 'live' && liveVotingCampaign && currentTop3.length" class="mt-6 text-center">
                <router-link
                  :to="`/voting/${liveVotingCampaign.slug || liveVotingCampaign.id}`"
                  class="px-6 py-3 bg-white text-[#0F2342] font-semibold rounded-xl hover:bg-white/90 transition-all duration-200 shadow-[0_10px_24px_-8px_rgba(255,255,255,0.3)] inline-flex items-center gap-2"
                >
                  Tham gia bình chọn ngay
                </router-link>
                <p class="mt-2 text-[11px] text-white/60">Bạn đang xem Top 3 dẫn đầu cuộc bình chọn <strong class="text-white">{{ liveVotingCampaign.name }}</strong></p>
              </div>
            </div>
          </div>
        </div>

        <!-- Slide 2: Competition & Registration (Bright Architectural) -->
        <div class="w-full shrink-0">
          <div
            class="relative"
            style="
              background: linear-gradient(to bottom right, #ffffff, #F4F8FF, #E6F0FD);
              border-bottom: 1px solid rgba(148,163,184,0.3);
            "
          >
            <!-- Architectural Grid Pattern (Top Right) -->
            <div
              class="absolute top-0 right-0 w-[40%] h-[60%] pointer-events-none opacity-50"
              style="
                background-image:
                  linear-gradient(rgba(15,35,66,0.035) 1px, transparent 1px),
                  linear-gradient(90deg, rgba(15,35,66,0.035) 1px, transparent 1px);
                background-size: 32px 32px;
              "
              aria-hidden="true"
            />
            <!-- Subtle Light Streak -->
            <div
              class="absolute top-1/3 right-1/4 w-[30%] h-[0.5px] pointer-events-none"
              style="background: linear-gradient(90deg, transparent, rgba(125,211,252,0.6), transparent); filter: blur(1px);"
              aria-hidden="true"
            />

            <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              <!-- Left Column: Info & CTA -->
              <div class="lg:col-span-6 lg:pl-2 p-2 md:p-4 flex flex-col justify-center relative z-10">
                <span class="w-fit px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.14em]" style="background: rgba(15,35,66,0.07); color: #0F2342;">
                  <span class="relative inline-flex items-center gap-1.5">
                    <span class="w-1.5 h-1.5 rounded-full bg-sky-500" style="animation: status-pulse 2s ease-in-out infinite;" aria-hidden="true" />
                    {{ openComp ? (openComp.status === 'OPEN' ? 'ĐANG MỞ ĐĂNG KÝ' : 'SẮP DIỄN RA') : 'MÙA GIẢI MỚI' }}
                  </span>
                </span>
                <h3 class="text-2xl md:text-[32px] lg:text-[36px] font-extrabold tracking-[-0.02em] leading-[1.2] mt-3" style="color: #0F2342;">
                  {{ openComp?.name || 'Chuẩn bị ý tưởng cho Mùa giải Khởi nghiệp Sinh viên CTUT' }}
                </h3>
                <p class="text-[15px] leading-relaxed mt-3" style="color: #475569;">
                  {{ openComp?.description || 'Đồng hành cùng Cố vấn chuyên môn, đánh giá Rubric minh bạch, cơ hội dự thi cấp Trường & cấp Bộ.' }}
                </p>

                <div v-if="openComp" class="mt-5 flex flex-wrap gap-4 text-sm" style="color: #334155;">
                  <div class="flex items-center gap-2" v-if="openComp.registrationDeadline">
                    <span class="w-1.5 h-1.5 rounded-full" style="background: #0F2342;" aria-hidden="true" />
                    <span>Hạn đăng ký: <strong>{{ fmtDate(openComp.registrationDeadline) }}</strong></span>
                  </div>
                  <div class="flex items-center gap-2 border-l border-slate-200 pl-4" v-if="openComp.registeredTeams != null">
                    <span class="w-1.5 h-1.5 rounded-full" style="background: #0F2342;" aria-hidden="true" />
                    <span>Số đội đăng ký: <strong>{{ openComp.registeredTeams }}</strong></span>
                  </div>
                  <div class="flex items-center gap-2 border-l border-slate-200 pl-4" v-if="openComp.organizerLevel">
                    <span class="w-1.5 h-1.5 rounded-full" style="background: #0F2342;" aria-hidden="true" />
                    <span>Cấp tổ chức: <strong>{{ openComp.organizerLevel }}</strong></span>
                  </div>
                </div>

                <!-- CTA Buttons -->
                <div class="mt-6 flex flex-wrap gap-3" style="min-height: 48px;">
                  <router-link
                    v-if="openComp"
                    :to="`/competitions/${openComp.id || openComp._id}`"
                    class="px-6 py-3 bg-[#0F2342] hover:bg-[#193A6E] text-white font-semibold rounded-xl shadow-[0_10px_24px_-8px_rgba(15,35,66,0.5)] hover:-translate-y-0.5 transition-all duration-200 inline-flex items-center justify-center"
                  >
                    Đăng ký tham gia ngay
                  </router-link>
                  <router-link
                    v-else
                    to="/register"
                    class="px-6 py-3 bg-[#0F2342] hover:bg-[#193A6E] text-white font-semibold rounded-xl shadow-[0_10px_24px_-8px_rgba(15,35,66,0.5)] hover:-translate-y-0.5 transition-all duration-200 inline-flex items-center justify-center"
                  >
                    Đăng ký tài khoản sinh viên
                  </router-link>

                  <router-link
                    v-if="openComp"
                    :to="`/competitions/${openComp.id || openComp._id}`"
                    class="px-6 py-3 bg-white hover:bg-slate-50 text-[#0F2342] font-semibold rounded-xl border border-slate-300 hover:border-[#0F2342] transition-all duration-200 inline-flex items-center justify-center"
                  >
                    Xem chi tiết cuộc thi
                  </router-link>
                  <router-link
                    v-else
                    to="/rules"
                    class="px-6 py-3 bg-white hover:bg-slate-50 text-[#0F2342] font-semibold rounded-xl border border-slate-300 hover:border-[#0F2342] transition-all duration-200 inline-flex items-center justify-center"
                  >
                    Xem thể lệ tham gia
                  </router-link>
                </div>
              </div>

              <!-- Right Column: Banner Image OR 3-Step Journey Card -->
              <div class="lg:col-span-6 lg:pr-2 p-2 md:p-4 flex items-center justify-center relative z-10 min-h-[280px]">
                <!-- Real Competition Banner -->
                <div v-if="openComp && resolveMediaUrl(openComp.coverImage || openComp.bannerUrl)" class="w-full group">
                  <div class="rounded-2xl overflow-hidden border border-white shadow-[0_18px_40px_-15px_rgba(15,23,42,0.22)] aspect-[16/10]">
                    <img
                      :src="resolveMediaUrl(openComp.coverImage || openComp.bannerUrl)"
                      :alt="openComp.name"
                      class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div class="absolute bottom-0 left-0 right-0 p-3 text-[11px] text-white/90 text-right" style="background: linear-gradient(to top, rgba(15,35,66,0.7), transparent); backdrop-filter: blur(8px);">
                      Ảnh minh họa cuộc thi
                    </div>
                  </div>
                </div>

                <!-- Architectural 3-Step Journey Card (When No Open Competition) -->
                <div v-else class="w-full rounded-2xl border border-slate-200/90 shadow-[0_14px_34px_-16px_rgba(15,23,42,0.14)] p-6 md:p-7" style="background: rgba(255,255,255,0.95); backdrop-filter: blur(12px);">
                  <div class="flex items-center justify-between mb-5">
                    <div>
                      <p class="text-[11px] font-bold uppercase tracking-[0.14em]" style="color: #0F2342;">LỘ TRÌNH THAM GIA · 03 BƯỚC</p>
                      <p class="text-[10px] font-medium mt-0.5" style="color: #64748B;">Trực tuyến trên SESS</p>
                    </div>
                    <div class="w-8 h-8 rounded-xl flex items-center justify-center text-white text-[11px] font-bold" style="background: linear-gradient(135deg, #0F2342, #1B3B6F);">SESS</div>
                  </div>

                  <div class="space-y-0 relative">
                    <!-- Connecting Line -->
                    <div class="absolute left-6 top-0 bottom-0 w-0.5" style="background: linear-gradient(to bottom, transparent, rgba(15,35,66,0.12), transparent);" aria-hidden="true" />

                    <!-- Step 1 -->
                    <div class="relative pl-14 py-3.5 group rounded-xl border border-transparent hover:border-slate-200 hover:bg-[#F8FAFC] transition-all duration-300 hover:-translate-x-0.5">
                      <div class="absolute left-0 top-1/2 -translate-y-1/2 w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-[13px]" style="background: linear-gradient(135deg, #0F2342, #1B3B6F); box-shadow: 0 4px 12px -4px rgba(15,35,66,0.4);">01</div>
                      <div class="ms-2">
                        <p class="font-semibold text-[14px]" style="color: #0F2342;">Tạo tài khoản & Lập nhóm dự thi</p>
                        <p class="text-[13px] mt-0.5" style="color: #64748B;">Đăng ký tài khoản sinh viên CTUT, lập nhóm 02–05 thành viên và kết nối Giảng viên Cố vấn.</p>
                      </div>
                    </div>

                    <!-- Step 2 -->
                    <div class="relative pl-14 py-3.5 group rounded-xl border border-transparent hover:border-slate-200 hover:bg-[#F8FAFC] transition-all duration-300 hover:-translate-x-0.5">
                      <div class="absolute left-0 top-1/2 -translate-y-1/2 w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-[13px]" style="background: linear-gradient(135deg, #1B3B6F, #2D5A9E); box-shadow: 0 4px 12px -4px rgba(27,59,111,0.4);">02</div>
                      <div class="ms-2">
                        <p class="font-semibold text-[14px]" style="color: #0F2342;">Nộp đề xuất & Cập nhật minh chứng</p>
                        <p class="text-[13px] mt-0.5" style="color: #64748B;">Đăng ký đề tài trực tuyến, hoàn thiện sản phẩm theo từng mốc tiến độ cùng Cố vấn.</p>
                      </div>
                    </div>

                    <!-- Step 3 -->
                    <div class="relative pl-14 py-3.5 group rounded-xl border border-transparent hover:border-slate-200 hover:bg-[#F8FAFC] transition-all duration-300 hover:-translate-x-0.5">
                      <div class="absolute left-0 top-1/2 -translate-y-1/2 w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-[13px]" style="background: linear-gradient(135deg, #2D5A9E, #7DD3FC); box-shadow: 0 4px 12px -4px rgba(45,90,158,0.4);">03</div>
                      <div class="ms-2">
                        <p class="font-semibold text-[14px]" style="color: #0F2342;">Chấm điểm Rubric & Bình chọn</p>
                        <p class="text-[13px] mt-0.5" style="color: #64748B;">Hội đồng chuyên môn đánh giá công khai, kết hợp bình chọn cộng đồng và vinh danh mùa giải.</p>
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

const modeKickerClass = computed(() => {
  if (leaderboardMode.value === 'live') return 'text-emerald-300';
  return 'text-amber-300';
});

const modeDescription = computed(() => {
  if (leaderboardMode.value === 'live') {
    return liveVotingCampaign.value
      ? `Top 03 dự án đang dẫn đầu lượt bình chọn cộng đồng — ${liveVotingCampaign.value.name}`
      : 'Top 03 dự án đang dẫn đầu lượt bình chọn cộng đồng';
  }
  return 'Top 03 dự án đạt giải chính thức theo đánh giá Hội đồng & Bình chọn';
});

const modeCtaRoute = computed(() => {
  if (leaderboardMode.value === 'live' && liveVotingCampaign.value) {
    return `/voting/${liveVotingCampaign.value.slug || liveVotingCampaign.value.id}`;
  }
  return '/results';
});

const modeCtaLabel = computed(() => {
  if (leaderboardMode.value === 'live') return 'Tham gia bình chọn →';
  return 'Xem bảng kết quả chi tiết →';
});

const rank1Label = computed(() => {
  if (leaderboardMode.value === 'live') return 'Hạng 01 · Đang dẫn đầu';
  return 'Hạng 01 · Giải Nhất';
});

const emptyStateMessage = computed(() => {
  return 'Top 03 dự án dẫn đầu sẽ hiển thị trực tiếp tại đây ngay khi Ban Tổ chức mở đợt bình chọn hoặc công bố kết quả.';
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

// Load Upcoming/Open Competition for Slide 2
async function loadOpenCompetition() {
  openCompLoading.value = true;
  openCompError.value = null;
  try {
    const res = await httpClient.get('/competitions');
    const list = Array.isArray(res.data) ? res.data : (res.data?.data || res.data?.items || []);
    const found = list.find(c => c.status === 'OPEN') || list.find(c => c.status === 'UPCOMING');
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

@keyframes status-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.5; transform: scale(0.85); }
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
</style>