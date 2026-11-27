<template>
  <footer class="relative bg-gradient-to-b from-[#1E293B] to-[#0F172A] text-white overflow-hidden text-xs font-sans border-t border-white/10">
    
    <!-- 1. Đường cong uốn lượn nhẹ nhàng ngăn cách phía trên -->
    <div class="absolute top-0 inset-x-0 w-full overflow-hidden leading-none pointer-events-none opacity-20">
      <svg class="relative block w-full h-6" viewBox="0 0 1440 30" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
        <path d="M0,0 C480,25 960,5 1440,20 L1440,0 L0,0 Z" fill="#FFFFFF" fill-opacity="0.15" />
      </svg>
    </div>

    <!-- 2. Ảnh tòa nhà CTUT với Mask Fade thụt lùi sâu hơn về bên trái (Kết thúc sớm ở 40% để nhường toàn bộ không gian cho chữ) -->
    <div 
      class="absolute bottom-0 left-0 w-[320px] sm:w-[380px] lg:w-[420px] h-auto pointer-events-none overflow-hidden z-0 select-none"
      style="mask-image: linear-gradient(to right, rgba(0,0,0,1) 35%, rgba(0,0,0,0) 75%); -webkit-mask-image: linear-gradient(to right, rgba(0,0,0,1) 35%, rgba(0,0,0,0) 75%);"
    >
      <img 
        :src="campusImg" 
        alt="CTUT Campus Architecture" 
        class="w-full h-full object-contain object-left-bottom brightness-150 contrast-125 opacity-20"
      />
    </div>

    <!-- 3. Họa tiết máy bay giấy ở góc phải -->
    <div class="absolute bottom-4 right-8 pointer-events-none opacity-60 hidden sm:block z-10">
      <svg width="130" height="45" viewBox="0 0 130 45" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M10 32C35 42 50 15 75 24C95 32 105 10 120 12" stroke="#93C5FD" stroke-width="1.2" stroke-dasharray="3 3" />
        <g transform="translate(100, 3) rotate(-10)">
          <path d="M0 10L18 0L11 16L7 10L0 10Z" fill="#93C5FD" />
          <path d="M18 0L11 16L7 10L18 0Z" fill="#60A5FA" />
        </g>
      </svg>
    </div>

    <!-- 4. Khối nội dung chân trang chuẩn mực doanh nghiệp -->
    <div class="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 relative z-10 pt-12 pb-7">
      
      <!-- Institutional Header (Tên trường & Slogan kèm Logo) -->
      <div class="text-center pb-4 mb-5 border-b border-white/10">
        <div class="flex items-center justify-center gap-3">
          <img 
            :src="logoCtut" 
            alt="Logo CTUT" 
            class="w-10 h-10 sm:w-11 sm:h-11 object-contain bg-white rounded-full p-0.5 shadow-sm" 
          />
          <h2 class="text-base sm:text-lg font-bold tracking-widest text-white uppercase">
            {{ site?.sections?.institutionName ?? 'Trường Đại học Kỹ thuật - Công nghệ Cần Thơ' }}
          </h2>
        </div>
        <p class="mt-2.5 text-xs sm:text-sm text-slate-300 font-light tracking-wider">
          <span v-for="(item, i) in sloganDisplay" :key="i" :class="item.kind === 'dot' ? 'mx-1.5 text-sky-400' : (item.p.highlight ? 'text-white font-medium' : 'text-slate-300')" aria-hidden="item.kind === 'dot'">
            {{ item.kind === 'dot' ? '•' : item.p.text }}
          </span>
        </p>
      </div>

      <!-- Information Grid (Tăng khoảng lùi cột 1 lên lg:pl-14 để nằm hoàn toàn ngoài vùng ảnh) -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 lg:gap-8 pb-5 text-xs">
        
        <!-- Cột 1: Thương hiệu -->
        <div class="lg:col-span-4 lg:pl-14 space-y-2">
          <div class="flex items-center gap-2">
            <span class="font-bold tracking-widest text-xs uppercase text-white">SESS</span>
          </div>
          <p class="text-slate-300 leading-relaxed pr-2 text-xs font-normal">
            {{ site?.sections?.description ?? 'Hệ thống quản lý, đồng hành và đánh giá dự án khởi nghiệp sinh viên Trường Đại học Kỹ thuật - Công nghệ Cần Thơ theo quy trình chuẩn hóa và minh bạch.' }}
          </p>
        </div>

        <!-- Cột 2: Khám phá -->
        <div class="lg:col-span-2 space-y-2">
          <h3 class="font-semibold uppercase tracking-widest text-white text-[11px]">Khám phá</h3>
          <ul class="space-y-1.5 text-slate-300 text-xs">
            <li><router-link to="/" class="hover:text-white transition-colors">Trang chủ</router-link></li>
            <li><router-link to="/competitions" class="hover:text-white transition-colors">Cuộc thi</router-link></li>
            <li><router-link to="/news" class="hover:text-white transition-colors">Tin tức & Sự kiện</router-link></li>
          </ul>
        </div>

        <!-- Cột 3: Hỗ trợ -->
        <div class="lg:col-span-2 space-y-2">
          <h3 class="font-semibold uppercase tracking-widest text-white text-[11px]">Hỗ trợ</h3>
          <ul class="space-y-1.5 text-slate-300 text-xs">
            <li><router-link to="/support" class="hover:text-white transition-colors">Hướng dẫn đăng ký</router-link></li>
            <li><router-link to="/rules" class="hover:text-white transition-colors">Điều khoản sử dụng</router-link></li>
            <li><router-link to="/support" class="hover:text-white transition-colors">Chính sách bảo mật</router-link></li>
          </ul>
        </div>

        <!-- Cột 4: Thông tin liên hệ -->
        <div class="lg:col-span-4 space-y-2">
          <h3 class="font-semibold uppercase tracking-widest text-white text-[11px]">Thông tin liên hệ</h3>
          <div class="space-y-1.5 text-slate-300 text-xs leading-relaxed">
            <div class="flex items-start gap-2">
              <span class="text-sky-300 font-medium shrink-0">Địa Chỉ:</span>
              <span>{{ site?.sections?.address ?? '256 Nguyễn Văn Cừ, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ' }}</span>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-sky-300 font-medium shrink-0">Email:</span>
              <span class="text-white">{{ site?.sections?.email ?? 'sess@ctuet.edu.vn' }}</span>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-sky-300 font-medium shrink-0">Hotline:</span>
              <span class="text-white">{{ site?.sections?.hotline ?? '(0292) 3890 598' }}</span>
            </div>
          </div>
        </div>

      </div>

      <!-- Bottom Bar -->
      <div class="pt-6 mt-10 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-400 tracking-wider">
        <p>{{ site?.sections?.copyright ?? '© 2026 SESS-CTUT. All rights reserved.' }}</p>
        <div class="mt-1 sm:mt-0 flex items-center gap-2 font-light">
          <img :src="logoCtut" alt="CTUT Logo mini" class="w-4 h-4 object-contain rounded-full bg-white p-0.5" />
          <span>Trường Đại học Kỹ thuật - Công nghệ Cần Thơ</span>
        </div>
      </div>

    </div>
  </footer>
</template>

<script setup>
import { computed } from 'vue';
import { useSiteContent } from '@/modules/public/composables/useSiteContent';
import campusImg from '@/assets/ctut-campus-lineart.png'
import logoCtut from '@/assets/logo-CTUT.png'

const { data: site } = useSiteContent('footer');

const sloganDisplay = computed(() => {
  const parts = site.value?.sections?.sloganParts ?? [];
  const items = [];
  parts.forEach((p, i) => {
    items.push({ kind: 'text', p });
    if (i < parts.length - 1) items.push({ kind: 'dot' });
  });
  return items;
});
</script>