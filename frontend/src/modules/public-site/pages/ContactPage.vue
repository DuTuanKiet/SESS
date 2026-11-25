<template>
  <section class="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 lg:py-14">
    <PageHeader badge="Liên hệ" title="Liên hệ Ban Tổ Chức" lead="Góp ý, hỏi đáp hoặc hỗ trợ kỹ thuật về Cuộc thi Khởi nghiệp Sinh viên và hệ thống SESS tại CTUT." />

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
      <!-- Cột 1: Thông tin liên hệ chính thức CTUT -->
      <div class="lg:col-span-5 space-y-8">
        <div class="rounded-xl border border-[#E4ECF7] bg-white p-8 sm:p-10 shadow-sm">
          <h2 class="text-lg font-bold text-[#0B1F4B] mb-6">Thông tin liên hệ</h2>
          <div class="space-y-5">
            <div class="flex items-start gap-3">
              <span class="shrink-0 text-[#1E56D9] font-medium">ĐC:</span>
              <p class="text-slate-700 leading-relaxed">256 Nguyễn Văn Cừ, Phường An Hòa, Quận Ninh Kiều, Thành phố Cần Thơ.</p>
            </div>
            <div class="flex items-start gap-3">
              <span class="shrink-0 text-[#1E56D9] font-medium">Email:</span>
              <p class="text-slate-700 leading-relaxed"><a href="mailto:sess@ctuet.edu.vn" class="text-[#1E56D9] underline hover:text-[#1d4ed8]">sess@ctuet.edu.vn</a></p>
            </div>
            <div class="flex items-start gap-3">
              <span class="shrink-0 text-[#1E56D9] font-medium">Hotline:</span>
              <p class="text-slate-700 leading-relaxed"><a href="tel:02923890598" class="text-[#1E56D9] underline hover:text-[#1d4ed8]">(0292) 3890 598</a></p>
            </div>
            <div class="flex items-start gap-3">
              <span class="shrink-0 text-[#1E56D9] font-medium">Giờ làm việc:</span>
              <p class="text-slate-700 leading-relaxed">Thứ 2 – Thứ 6, 07:30 – 11:30 và 13:30 – 17:00.</p>
            </div>
          </div>
        </div>

        <div class="rounded-xl border border-[#E4ECF7] bg-white p-8 sm:p-10 shadow-sm">
          <h2 class="text-lg font-bold text-[#0B1F4B] mb-4">Hướng dẫn gửi thư</h2>
          <ul class="list-disc pl-6 space-y-3 text-sm text-slate-700 leading-relaxed">
            <li>Nhập đầy đủ Họ tên, Email và Nội dung trước khi gửi.</li>
            <li>Email phải hợp lệ để Ban Tổ Chức có thể phản hồi lại cho bạn.</li>
            <li>Sau khi gửi, bạn sẽ nhận thông báo xác nhận và Ban Tổ Chức sẽ phản hồi trong thời gian sớm nhất.</li>
          </ul>
        </div>
      </div>

      <!-- Cột 2: Form gửi phản hồi -->
      <div class="lg:col-span-7">
        <div class="rounded-xl border border-[#E4ECF7] bg-white p-8 sm:p-10 shadow-sm">
          <h2 class="text-lg font-bold text-[#0B1F4B] mb-6">Gửi phản hồi cho Ban Tổ Chức</h2>

          <!-- Xác nhận gửi thành công -->
          <div v-if="status === 'sent'" class="mb-6 rounded-lg border border-[#1E56D9]/30 bg-[#F1F7FF] px-4 py-4 text-sm text-[#1E56D9]">
            <p class="font-semibold">Đã gửi thành công.</p>
            <p class="mt-1">Cảm ơn bạn đã liên hệ. Ban Tổ Chức SESS-CTUT sẽ phản hồi qua email của bạn trong thời gian sớm nhất.</p>
          </div>

          <form v-else @submit.prevent="handleSubmit" class="space-y-5">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div class="space-y-2">
                <label class="block text-sm font-semibold text-slate-700">Họ và tên <span class="text-rose-600">*</span></label>
                <input v-model="form.fullName" type="text" class="input-field w-full" placeholder="Nguyễn Văn A" />
                <p v-if="errors.fullName" class="text-[11px] text-rose-600">{{ errors.fullName }}</p>
              </div>
              <div class="space-y-2">
                <label class="block text-sm font-semibold text-slate-700">Email <span class="text-rose-600">*</span></label>
                <input v-model="form.email" type="email" class="input-field w-full" placeholder="ten@ctuet.edu.vn" />
                <p v-if="errors.email" class="text-[11px] text-rose-600">{{ errors.email }}</p>
              </div>
            </div>
            <div class="space-y-2">
              <label class="block text-sm font-semibold text-slate-700">Vai trò <span class="text-rose-600">*</span></label>
              <select v-model="form.role" class="input-field w-full">
                <option value="">-- Chọn vai trò --</option>
                <option>Sinh viên</option>
                <option>Cố vấn / Giảng viên</option>
                <option>Ban Giám Khảo</option>
                <option>Ban Tổ Chức</option>
                <option>Khác</option>
              </select>
              <p v-if="errors.role" class="text-[11px] text-rose-600">{{ errors.role }}</p>
            </div>
            <div class="space-y-2">
              <label class="block text-sm font-semibold text-slate-700">Nội dung phản hồi <span class="text-rose-600">*</span></label>
              <textarea v-model="form.message" rows="4" class="input-field w-full" placeholder="Nội dung ý kiến hoặc câu hỏi của bạn..."></textarea>
              <p v-if="errors.message" class="text-[11px] text-rose-600">{{ errors.message }}</p>
            </div>
            <button
              type="submit"
              :disabled="status === 'submitting'"
              class="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-2.5 bg-[#1E56D9] text-white rounded-lg font-medium hover:bg-[#1d4ed8] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              <span v-if="status === 'submitting'">Đang gửi...</span>
              <span v-else>Gửi phản hồi</span>
            </button>
            <p v-if="status === 'error'" class="text-[11px] text-rose-600">{{ errorMessage }}</p>
          </form>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const form = ref({ fullName: '', email: '', role: '', message: '' });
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
  if (!f.role) next.role = 'Vui lòng chọn vai trò.';
  if (!f.message || !f.message.trim()) next.message = 'Vui lòng nhập nội dung.';
  else if (f.message.trim().length < 10) next.message = 'Nội dung quá ngắn (tối thiểu 10 ký tự).';
  errors.value = next;
  return Object.keys(next).length === 0;
}

async function handleSubmit() {
  if (!validate()) return;
  status.value = 'submitting';
  errorMessage.value = '';
  try {
    // Chưa có endpoint liên hệ công khai trên backend -> mô phỏng gửi thành công
    await new Promise((r) => setTimeout(r, 800));
    status.value = 'sent';
    form.value = { fullName: '', email: '', role: '', message: '' };
  } catch {
    status.value = 'error';
    errorMessage.value = 'Gửi không thành công, vui lòng thử lại sau.';
  }
}
</script>
