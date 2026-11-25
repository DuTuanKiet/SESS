<template>
  <footer class="relative bg-[#0B1F4B] text-white overflow-hidden text-xs font-sans border-t border-white/10">
    
    <!-- Khối nội dung chân trang chuẩn mực doanh nghiệp -->
    <div class="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 relative z-10 pt-8 pb-6">
      
      <!-- Institutional Header (Tên trường & Slogan kèm Logo) -->
      <div class="text-center pb-6 mb-6 border-b border-white/10">
        <div class="flex items-center justify-center gap-3">
          <img 
            :src="logoCtut" 
            alt="Logo CTUT" 
            class="w-10 h-10 sm:w-11 sm:h-11 object-contain bg-white rounded-full p-0.5 shadow-sm" 
          />
          <h2 class="text-base sm:text-lg font-bold tracking-widest text-white uppercase">
            Trường Đại học Kỹ thuật - Công nghệ Cần Thơ
          </h2>
        </div>
        <div class="w-24 h-[1px] bg-[#1E56D9] mx-auto my-3"></div>
        <p class="text-xs sm:text-sm text-blue-200/90 font-light tracking-wider">
          Kiến tạo tri thức <span class="mx-1.5 text-[#1E56D9]">•</span> Kết nối cộng đồng <span class="mx-1.5 text-[#1E56D9]">•</span> <span class="font-normal text-white">Phát triển bền vững</span>
        </p>
      </div>

      <!-- Information Grid (4 cột gọn sạch) -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 pb-6 border-b border-white/10 text-xs">
        
        <!-- Cột 1: Thông tin SESS CTUT -->
        <div class="space-y-3">
          <div class="font-bold tracking-widest text-xs uppercase text-white">SESS CTUT</div>
          <p class="text-white/80 leading-relaxed text-xs font-normal">
            Hệ thống quản lý, đồng hành và đánh giá dự án khởi nghiệp sinh viên Trường Đại học Kỹ thuật - Công nghệ Cần Thơ theo quy trình chuẩn hóa và minh bạch.
          </p>
        </div>

        <!-- Cột 2: Liên kết nhanh -->
        <div class="space-y-3">
          <h3 class="font-semibold uppercase tracking-widest text-[#1E56D9] text-[11px]">Liên kết nhanh</h3>
          <ul class="space-y-2 text-white/80 text-xs">
            <li><router-link to="/" class="hover:text-white transition-colors">Trang chủ</router-link></li>
            <li><router-link to="/competitions" class="hover:text-white transition-colors">Cuộc thi</router-link></li>
            <li><router-link to="/results" class="hover:text-white transition-colors">Kết quả & Vinh danh</router-link></li>
            <li><router-link to="/news" class="hover:text-white transition-colors">Tin tức & Sự kiện</router-link></li>
            <li><router-link to="/voting" class="hover:text-white transition-colors">Bình chọn công khai</router-link></li>
            <li><router-link to="/about" class="hover:text-white transition-colors">Về SESS</router-link></li>
          </ul>
        </div>

        <!-- Cột 3: Quy chuẩn & Hỗ trợ -->
        <div class="space-y-3">
          <h3 class="font-semibold uppercase tracking-widest text-[#1E56D9] text-[11px]">Quy chuẩn & Hỗ trợ</h3>
          <ul class="space-y-2 text-white/80 text-xs">
            <li><router-link to="/rules" class="hover:text-white transition-colors">Hướng dẫn đăng ký</router-link></li>
            <li><router-link to="/rules" class="hover:text-white transition-colors">Điều khoản sử dụng</router-link></li>
            <li><router-link to="/support" class="hover:text-white transition-colors">Chính sách bảo mật</router-link></li>
            <li><router-link to="/support" class="hover:text-white transition-colors">Hỗ trợ kỹ thuật</router-link></li>
          </ul>
        </div>

        <!-- Cột 4: Liên hệ -->
        <div class="space-y-3">
          <h3 class="font-semibold uppercase tracking-widest text-[#1E56D9] text-[11px]">Liên hệ</h3>
          <div class="space-y-2 text-white/80 text-xs leading-relaxed">
            <div class="flex items-start gap-2">
              <span class="text-[#1E56D9] font-medium shrink-0">ĐC:</span>
              <span>256 Nguyễn Văn Cừ, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ</span>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-[#1E56D9] font-medium shrink-0">Email:</span>
              <span class="text-white">sess@ctuet.edu.vn</span>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-[#1E56D9] font-medium shrink-0">Hotline:</span>
              <span class="text-white">(0292) 3890 598</span>
            </div>
          </div>
        </div>

      </div>

      <!-- Bottom Bar -->
      <div class="pt-4 flex flex-col sm:flex-row items-center justify-between text-[11px] text-white/50 tracking-wider">
        <p>© 2026 SESS-CTUT. All rights reserved.</p>
        <div class="mt-2 sm:mt-0 flex items-center gap-2 font-light">
          <img :src="logoCtut" alt="CTUT Logo mini" class="w-4 h-4 object-contain rounded-full bg-white p-0.5" />
          <span>Trường Đại học Kỹ thuật - Công nghệ Cần Thơ</span>
        </div>
      </div>

    </div>
  </footer>
</template>

<script setup>
import logoCtut from '@/assets/logo-CTUT.png'
</script>