<template>
  <section class="bg-[var(--sess-bg-page)] min-h-screen">
    <PublicPageHeader
      kicker="LIÊN HỆ BAN TỔ CHỨC"
      :breadcrumbs="[
        { label: 'Trang chủ', to: '/' },
        { label: 'Giới thiệu', to: '/about' },
        { label: 'Liên hệ' }
      ]"
      :title="content?.title || 'Liên hệ &amp; Tiếp nhận phản hồi'"
      :description="content?.subtitle || 'Ban Tổ Chức SESS-CTUT tiếp nhận ý kiến, góp ý và yêu cầu hỗ trợ từ sinh viên, giảng viên và đối tác qua biểu mẫu trực tuyến bên dưới.'"
    />

    <main class="public-container pt-8 pb-14 md:pt-10 md:pb-16">
      <!-- Khối thống nhất: thông tin liên hệ + biểu mẫu phản hồi -->
      <div class="sess-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">

        <!-- Cột trái: thông tin liên hệ chính thức -->
        <div class="lg:col-span-5 sess-well lg:border-b-0 lg:border-r p-7 md:p-9 flex flex-col justify-between">
          <div>
            <span class="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">CƠ QUAN THƯỞNG TRỰC</span>
            <h2 class="text-lg font-bold text-[var(--sess-navy-900)]">Thông tin liên hệ chính thức</h2>
            <div class="border-b border-slate-200 pb-4 mb-5"></div>

            <dl class="divide-y divide-slate-200/80">
              <div class="py-4">
                <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 mb-1">Đơn vị phụ trách</dt>
                <dd class="text-sm text-slate-700 leading-relaxed">{{ content?.sections?.organization ?? 'Trung tâm Hỗ trợ Sinh viên &amp; Khởi nghiệp — Trường Đại học Kỹ thuật - Công nghệ Cần Thơ' }}</dd>
              </div>
              <div class="py-4">
                <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 mb-1">Địa chỉ trụ sở</dt>
                <dd class="text-sm text-slate-700 leading-relaxed">{{ content?.sections?.address ?? '256 Nguyễn Văn Cừ, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ' }}</dd>
              </div>
              <div class="py-4">
                <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 mb-1">Thư điện tử</dt>
                <dd>
                  <a :href="'mailto:' + (content?.sections?.email || 'sess@ctuet.edu.vn')" class="text-sm text-[var(--sess-navy-900)] font-semibold hover:underline leading-relaxed">{{ content?.sections?.email ?? 'sess@ctuet.edu.vn' }}</a>
                </dd>
              </div>
              <div class="py-4">
                <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 mb-1">Điện thoại văn phòng</dt>
                <dd>
                  <a :href="'tel:' + (content?.sections?.hotline || '(0292) 3890 598').replace(/\D/g, '')" class="text-sm text-[var(--sess-navy-900)] font-semibold hover:underline leading-relaxed">{{ content?.sections?.hotline ?? '(0292) 3890 598' }}</a>
                </dd>
              </div>
              <div class="py-4">
                <dt class="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 mb-1">Thời gian tiếp nhận</dt>
                <dd class="text-sm text-slate-700 leading-relaxed">{{ content?.sections?.workingHours ?? 'Thứ 2 – Thứ 6 (07:30 – 11:30 | 13:30 – 17:00)' }}</dd>
              </div>
            </dl>
          </div>

          <div class="pt-5 mt-6 border-t border-slate-200">
            <p class="text-xs leading-relaxed text-slate-500">
              Mọi thư từ và hồ sơ giấy vui lòng gửi về địa chỉ trụ sở trên. Biểu mẫu trực tuyến được ưu tiên xử lý nhanh hơn.
            </p>
          </div>
        </div>

        <!-- Cột phải: biểu mẫu phản hồi trực tuyến -->
        <div class="lg:col-span-7 bg-white p-7 md:p-9">
          <div class="pb-5 mb-6 border-b border-slate-100">
            <h2 class="text-lg font-bold text-[var(--sess-navy-900)]">Gửi phản hồi trực tuyến</h2>
            <p class="text-sm text-slate-500">Các trường có dấu (<span class="font-semibold">*</span>) là thông tin bắt buộc.</p>
          </div>

          <div v-if="status === 'sent'" class="rounded-lg border border-slate-200/50 bg-[#F8FAFC] px-4 py-4 text-sm text-slate-700">
            <p class="font-semibold text-[var(--sess-navy-900)]">Đã gửi thành công.</p>
            <p class="mt-1">Cảm ơn bạn đã liên hệ. Ban Tổ Chức SESS-CTUT sẽ phản hồi qua thư điện tử của bạn trong 1–2 ngày làm việc.</p>
          </div>

          <form v-else @submit.prevent="handleSubmit" class="space-y-5">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div class="space-y-1.5">
                <label for="fullName" class="text-[13px] font-semibold text-slate-700 mb-1.5">Họ và tên <span class="text-slate-400">*</span></label>
                <input
                  id="fullName"
                  v-model="form.fullName"
                  type="text"
                  class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[var(--sess-navy-900)] focus:ring-2 focus:ring-slate-900/10 outline-none"
                  placeholder="Nguyễn Văn A"
                  aria-required="true"
                />
                <p v-if="errors.fullName" class="text-[11px] text-rose-600" role="alert">{{ errors.fullName }}</p>
              </div>
              <div class="space-y-1.5">
                <label for="email" class="text-[13px] font-semibold text-slate-700 mb-1.5">Email liên hệ <span class="text-slate-400">*</span></label>
                <input
                  id="email"
                  v-model="form.email"
                  type="email"
                  class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[var(--sess-navy-900)] focus:ring-2 focus:ring-slate-900/10 outline-none"
                  placeholder="ten@ctuet.edu.vn"
                  aria-required="true"
                />
                <p v-if="errors.email" class="text-[11px] text-rose-600" role="alert">{{ errors.email }}</p>
              </div>
            </div>
            <div class="space-y-1.5">
              <label for="subject" class="text-[13px] font-semibold text-slate-700 mb-1.5">Chủ đề <span class="text-slate-400">*</span></label>
              <select
                id="subject"
                v-model="form.subject"
                class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[var(--sess-navy-900)] focus:ring-2 focus:ring-slate-900/10 outline-none"
                aria-required="true"
              >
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
              <label for="message" class="text-[13px] font-semibold text-slate-700 mb-1.5">Nội dung trao đổi <span class="text-slate-400">*</span></label>
              <textarea
                id="message"
                v-model="form.message"
                rows="4"
                class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[var(--sess-navy-900)] focus:ring-2 focus:ring-slate-900/10 outline-none"
                placeholder="Mô tả chi tiết câu hỏi, lỗi hoặc ý kiến của bạn..."
                aria-required="true"
              ></textarea>
              <p v-if="errors.message" class="text-[11px] text-rose-600" role="alert">{{ errors.message }}</p>
            </div>
            <button
              type="submit"
              :disabled="status === 'submitting'"
              class="sess-btn-primary"
            >
              <span v-if="status === 'submitting'">Đang gửi...</span>
              <span v-else>Gửi phản hồi</span>
            </button>
            <p v-if="status === 'error'" class="text-[11px] text-rose-600" role="alert">{{ errorMessage }}</p>
            <p class="text-xs text-slate-500">Thời gian phản hồi dự kiến: 1–2 ngày làm việc.</p>
          </form>
        </div>
      </div>

      <!-- Bản đồ vị trí -->
      <section class="mt-10 lg:mt-14" aria-labelledby="map-title">
        <div class="sess-card overflow-hidden">
          <div class="px-6 py-4 border-b border-[var(--sess-border)] bg-slate-50 flex items-center justify-between gap-4">
            <div>
              <h3 id="map-title" class="text-base font-bold text-[var(--sess-navy-900)]">Vị trí Ban Tổ Chức SESS-CTUT</h3>
              <p class="text-xs text-[var(--sess-ink-muted)] mt-0.5">Trường Đại học Kỹ thuật - Công nghệ Cần Thơ, 256 Nguyễn Văn Cừ, Ninh Kiều, Cần Thơ</p>
            </div>
            <a
              href="https://maps.google.com/maps?q=Tr%C6%B0%E1%BB%9Dng+%C4%90%E1%BA%A1i+h%E1%BB%8Dc+K%E1%BB%B9+thu%E1%BA%ADt+-+C%C3%B4ng+ngh%E1%BB%87+C%E1%BA%A7n+Th%C6%A1,+256+Nguy%E1%BB%85n+V%C4%83n+C%E1%BB%AB,+Ninh+Ki%E1%BB%81u,+C%E1%BA%A7n+Th%C6%A1&t=&z=16&ie=UTF8&iwloc=&output=embed"
              target="_blank"
              rel="noopener noreferrer"
              class="text-sm text-[var(--sess-navy-900)] font-medium hover:underline underline-offset-4"
            >
              Mở trên Google Maps
            </a>
          </div>
          <iframe
            title="Bản đồ vị trí Trường Đại học Kỹ thuật - Công nghệ Cần Thơ"
            src="https://maps.google.com/maps?q=Tr%C6%B0%E1%BB%9Dng+%C4%90%E1%BA%A1i+h%E1%BB%8Dc+K%E1%BB%B9+thu%E1%BA%ADt+-+C%C3%B4ng+ngh%E1%BB%87+C%E1%BA%A7n+Th%C6%A1,+256+Nguy%E1%BB%85n+V%C4%83n+C%E1%BB%AB,+Ninh+Ki%E1%BB%81u,+C%E1%BA%A7n+Th%C6%A1&t=&z=16&ie=UTF8&iwloc=&output=embed"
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
import { useSiteContent } from '@/modules/public/composables/useSiteContent';
import PublicPageHeader from '@/components/common/PublicPageHeader.vue';
import httpClient from '@/services/http/httpClient';

const { data: content } = useSiteContent('contact_info');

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
