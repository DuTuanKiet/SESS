<template>
  <section class="relative w-full overflow-hidden">
    <!-- Editorial Header: signature navy background, left-aligned magazine style -->
    <header class="relative bg-[#0B1F4B] pt-16 pb-12 lg:pt-24 lg:pb-16">
      <div class="absolute inset-0 bg-gradient-to-b from-[#0B1F4B] via-[#0B1F4B] to-[#0F172A]"></div>
      <div class="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <span class="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300/80 mb-4">LIÊN HỆ BAN TỔ CHỨC</span>
        <h1 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.1] tracking-tight text-white max-w-[38ch]">
          Góp ý, hỏi đáp và hỗ trợ kỹ thuật
        </h1>
        <div class="mt-5 w-14 h-[3px] bg-[#1E56D9]"></div>
        <p class="mt-5 text-sm sm:text-base text-slate-200/70 leading-relaxed max-w-[480px]">
          Ban Tổ Chức SESS-CTUT tiếp nhận phản hồi qua biểu mẫu dưới đây và qua email sess@ctuet.edu.vn.
          Thời gian phản hồi: 1–2 ngày làm việc.
        </p>
      </div>
    </header>

    <!-- Main Content: asymmetric 5/7 two-column layout -->
    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        <!-- Left Column: Contact Info Card on signature navy -->
        <aside class="lg:col-span-5">
          <div class="bg-[#0B1F4B] rounded-2xl border border-white/10 overflow-hidden shadow-[0_20px_40px_-12px_rgba(11,31,75,0.45)]">
            <div class="p-6 sm:p-8 divide-y divide-white/10">
              <h2 class="text-lg font-bold text-white mb-6">Thông tin liên hệ chính thức</h2>

              <dl class="space-y-5">
                <div>
                  <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300/70 mb-1">Đơn vị phụ trách</dt>
                  <dd class="text-white/90 leading-relaxed">Trung tâm Hỗ trợ Sinh viên & Khởi nghiệp — CTUT</dd>
                </div>
                <div>
                  <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300/70 mb-1">Địa chỉ</dt>
                  <dd class="text-white/90 leading-relaxed">256 Nguyễn Văn Cừ, Phường An Hòa, Quận Ninh Kiều, Thành phố Cần Thơ</dd>
                </div>
                <div>
                  <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300/70 mb-1">Email hỗ trợ</dt>
                  <dd>
                    <a href="mailto:sess@ctuet.edu.vn" class="text-[#1E56D9] hover:text-[#60A5FA] underline underline-offset-2 transition-colors">sess@ctuet.edu.vn</a>
                  </dd>
                </div>
                <div>
                  <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300/70 mb-1">Điện thoại</dt>
                  <dd>
                    <a href="tel:02923890598" class="text-[#1E56D9] hover:text-[#60A5FA] underline underline-offset-2 transition-colors">(0292) 3890 598</a>
                  </dd>
                </div>
                <div>
                  <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300/70 mb-1">Giờ làm việc hành chính</dt>
                  <dd class="text-white/90 leading-relaxed">Thứ 2 – Thứ 6, 07:30 – 11:30 và 13:30 – 17:00</dd>
                </div>
              </dl>
            </div>

            <div class="px-6 sm:px-8 py-5 bg-white/5 border-t border-white/10">
              <p class="text-[12px] text-slate-300/60 leading-relaxed">
                Mọi thư từ, hồ sơ giấy vui lòng gửi về địa chỉ trên. Biểu mẫu bên cạnh được ưu tiên xử lý nhanh hơn.
              </p>
            </div>
          </div>
        </aside>

        <!-- Right Column: Minimal Contact Form -->
        <article class="lg:col-span-7">
          <div class="bg-white rounded-2xl border border-[#E4ECF7] shadow-sm overflow-hidden">
            <div class="p-6 sm:p-8 divide-y divide-[#E4ECF7]">
              <header>
                <h2 class="text-lg font-bold text-[#0B1F4B] mb-2">Gửi phản hồi cho Ban Tổ Chức</h2>
                <p class="text-sm text-[#4B5B7A]">Các trường đánh dấu <span class="text-rose-600">*</span> là bắt buộc.</p>
              </header>

              <!-- Success State -->
              <div v-if="status === 'sent'" class="rounded-lg border border-[#1E56D9]/30 bg-[#F1F7FF] px-4 py-4 text-sm text-[#1E56D9]">
                <p class="font-semibold">Đã gửi thành công.</p>
                <p class="mt-1">Cảm ơn bạn đã liên hệ. Ban Tổ Chức SESS-CTUT sẽ phản hồi qua email của bạn trong 1–2 ngày làm việc.</p>
              </div>

              <form v-else @submit.prevent="handleSubmit" class="space-y-5">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div class="space-y-1.5">
                    <label for="fullName" class="block text-sm font-semibold text-[#0B1F4B]">Họ và tên <span class="text-rose-600">*</span></label>
                    <input id="fullName" v-model="form.fullName" type="text" class="input-field w-full" placeholder="Nguyễn Văn A" aria-required="true" />
                    <p v-if="errors.fullName" class="text-[11px] text-rose-600" role="alert">{{ errors.fullName }}</p>
                  </div>
                  <div class="space-y-1.5">
                    <label for="email" class="block text-sm font-semibold text-[#0B1F4B]">Email liên hệ <span class="text-rose-600">*</span></label>
                    <input id="email" v-model="form.email" type="email" class="input-field w-full" placeholder="ten@ctuet.edu.vn" aria-required="true" />
                    <p v-if="errors.email" class="text-[11px] text-rose-600" role="alert">{{ errors.email }}</p>
                  </div>
                </div>
                <div class="space-y-1.5">
                  <label for="subject" class="block text-sm font-semibold text-[#0B1F4B]">Chủ đề <span class="text-rose-600">*</span></label>
                  <select id="subject" v-model="form.subject" class="input-field w-full" aria-required="true">
                    <option value="">-- Chọn chủ đề --</option>
                    <option value="technical">Hỗ trợ kỹ thuật / Đăng nhập / Lỗi hệ thống</option>
                    <option value="competition">Thắc mắc về cuộc thi, thể lệ, tiêu chí</option>
                    <option value="advisor">Kết nối cố vấn, hướng dẫn dự án</option>
                    <option value="judging">Phân công chấm điểm, rubric, kết quả</option>
                    <option value="general">Khác / Góp ý chung</option>
                  </select>
                  <p v-if="errors.subject" class="text-[11px] text-rose-600" role="alert">{{ errors.subject }}</p>
                </div>
                <div class="space-y-1.5">
                  <label for="message" class="block text-sm font-semibold text-[#0B1F4B]">Nội dung trao đổi <span class="text-rose-600">*</span></label>
                  <textarea id="message" v-model="form.message" rows="5" class="input-field w-full" placeholder="Mô tả chi tiết câu hỏi, lỗi hoặc ý kiến của bạn..." aria-required="true"></textarea>
                  <p v-if="errors.message" class="text-[11px] text-rose-600" role="alert">{{ errors.message }}</p>
                </div>
                <button
                  type="submit"
                  :disabled="status === 'submitting'"
                  class="inline-flex items-center justify-center gap-2 px-7 py-2.5 bg-[#1E56D9] text-white rounded-full font-medium hover:bg-[#1d4ed8] disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-[0_14px_44px_rgba(30,86,217,0.24)]"
                >
                  <span v-if="status === 'submitting'">Đang gửi...</span>
                  <span v-else>Gửi phản hồi</span>
                </button>
                <p v-if="status === 'error'" class="text-[11px] text-rose-600" role="alert">{{ errorMessage }}</p>
              </form>
            </div>
          </div>
        </article>
      </div>

      <!-- Google Maps Embed: full-width in container -->
      <section class="mt-14 lg:mt-20" aria-labelledby="map-title">
        <div class="flex items-center justify-between gap-4 mb-4">
          <div>
            <h3 id="map-title" class="text-lg font-bold text-[#0B1F4B]">Vị trí Ban Tổ Chức SESS-CTUT</h3>
            <p class="text-sm text-[#4B5B7A] mt-0.5">Trường Đại học Kỹ thuật - Công nghệ Cần Thơ, 256 Nguyễn Văn Cừ, Ninh Kiều, Cần Thơ</p>
          </div>
          <a
            href="https://maps.google.com/maps?q=Tr%C6%B0%E1%BB%9Dng+%C4%90%E1%BA%A1i+h%E1%BB%8Dc+K%E1%BB%B9+thu%E1%BA%ADt+-+C%C3%B4ng+ngh%E1%BB%87+C%E1%BA%A7n+Th%C6%A1,+256+Nguy%E1%BB%85n+V%C4%83n+C%E1%BB%AB,+Ninh+Ki%E1%BB%81u,+C%E1%BA%A7n+Th%C6%A1&t=&z=16&ie=UTF8&iwloc=&output=embed"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E56D9] hover:underline whitespace-nowrap"
          >
            Mở trên Google Maps
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
          </a>
        </div>
        <div class="rounded-2xl overflow-hidden border border-[#E4ECF7] shadow-sm">
          <iframe
            title="Bản đồ vị trí Trường Đại học Kỹ thuật - Công nghệ Cần Thơ"
            src="https://maps.google.com/maps?q=Tr%C6%B0%E1%BB%9Dng+%C4%91%E1%BA%A1i+h%E1%BB%8Dc+K%E1%BB%B9+thu%E1%BA%ADt+-+C%C3%B4ng+ngh%E1%BB%87+C%E1%BA%A7n+Th%C6%A1,+256+Nguy%E1%BB%85n+V%C4%83n+C%E1%BB%AB,+Ninh+Ki%E1%BB%81u,+C%E1%BA%A7n+Th%C6%A1&t=&z=16&ie=UTF8&iwloc=&output=embed"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            class="w-full h-[380px] md:h-[440px] border-0"
            allowfullscreen
          ></iframe>
        </div>
      </section>
    </main>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import httpClient from '@/services/http/httpClient';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const form = ref({ fullName: '', email: '', subject: '', message: '' });
const errors = ref({});
const status = ref('idle'); // 'idle' | 'submitting' | 'sent' | 'error'
const errorMessage = ref('');

function validate() {
  const next = {};
  const f = form.value;
  if (!f.fullName || !f.fullName.trim()) next.fullName = 'Vui lòng nhập họ và tên.';
  else if (f.fullName.trim().length < 2) next.fullName = 'Họ tên quá ngắn.';
  if (!f.email) next.email = 'Vui lòng nhập email.';
  else if (!EMAIL_RE.test(f.email)) next.email = 'Email không hợp lệ.';
  if (!f.subject) next.subject = 'Vui lòng chọn chủ đề.';
  if (!f.message || !f.message.trim()) next.message = 'Vui lòng nhập nội dung.';
  else if (f.message.trim().length < 10) next.message = 'Nội dung quá ngắn (tối thiểu 10 ký tự).';
  errors.value = next;
  return Object.keys(next).length === 0;
}

async function handleSubmit() {
  if (!validate()) return;
  status.value = 'submitting';
  errorMessage.value = '';
  errors.value = {};
  try {
    const res = await httpClient.post('/public/contact', form.value);
    if (res.status === 201 || (res.data && res.data.success)) {
      status.value = 'sent';
      form.value = { fullName: '', email: '', subject: '', message: '' };
    } else {
      throw new Error(res.data?.message || 'Gửi không thành công.');
    }
  } catch (e) {
    status.value = 'error';
    const backendErrors = e.response?.data?.errors;
    if (Array.isArray(backendErrors)) {
      const next = {};
      backendErrors.forEach((err) => { if (err.field) next[err.field] = err.message; });
      errors.value = next;
      errorMessage.value = e.response?.data?.message || 'Vui lòng kiểm tra lại thông tin nhập.';
    } else {
      errorMessage.value = e.response?.data?.message || e.message || 'Gửi không thành công, vui lòng thử lại sau.';
    }
  }
}
</script>