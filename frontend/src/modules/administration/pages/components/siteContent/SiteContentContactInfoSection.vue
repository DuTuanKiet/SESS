<template>
  <section class="overflow-hidden rounded-lg border border-slate-200/70 bg-white shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]">
    <div class="border-b border-slate-100 px-5 py-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="relative whitespace-nowrap pl-3 text-[14px] font-semibold tracking-tight text-slate-900 before:absolute before:bottom-0.5 before:left-0 before:top-0.5 before:w-1 before:rounded-full before:bg-[#1E56D9]">
          Thông tin Liên hệ
        </h2>
        <ActionBar :last-updated="lastUpdated" :is-submitting="isSubmitting" @save="emitSave" @reset="emitReset" @view-public="emitViewPublic" />
      </div>
    </div>

    <div class="p-5 space-y-6">
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Tiêu đề trang <span class="text-rose-500">*</span></label>
        <input v-model="form.title" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Liên hệ & Tiếp nhận phản hồi" />
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Mô tả trang</label>
        <textarea v-model="form.subtitle" rows="2" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15 resize-none" placeholder="Mô tả ngắn gọn..."></textarea>
      </div>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Tên đơn vị <span class="text-rose-500">*</span></label>
          <input v-model="form.organization" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Trung tâm Hỗ trợ Sinh viên & Khởi nghiệp — Trường Đại học Kỹ thuật - Công nghệ Cần Thơ" />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Địa chỉ</label>
          <input v-model="form.address" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: 256 Nguyễn Văn Cừ, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ" />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Email <span class="text-rose-500">*</span></label>
          <input v-model="form.email" type="email" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: sess@ctuet.edu.vn" />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Hotline</label>
          <input v-model="form.hotline" type="tel" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: (0292) 3890 598" />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Giờ làm việc</label>
          <input v-model="form.workingHours" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Thứ 2 – Thứ 6 (07:30 – 11:30 | 13:30 – 17:00)" />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Link bản đồ (Google Maps embed URL)</label>
          <input v-model="form.mapUrl" type="url" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="https://maps.google.com/..." />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import ActionBar from './ActionBar.vue';

const props = defineProps({
  content: { type: Object, required: true },
  isSubmitting: { type: Boolean, default: false },
});

const emit = defineEmits(['save', 'reset', 'view-public']);

const lastUpdated = computed(() => props.content?.updatedAt || null);

function buildForm(content) {
  const s = content?.sections || {};
  return {
    title: content?.title || 'Liên hệ & Tiếp nhận phản hồi',
    subtitle: content?.subtitle || 'Ban Tổ Chức SESS-CTUT tiếp nhận ý kiến, góp ý và yêu cầu hỗ trợ từ sinh viên, giảng viên và đối tác.',
    organization: s.organization || 'Trung tâm Hỗ trợ Sinh viên & Khởi nghiệp — Trường Đại học Kỹ thuật - Công nghệ Cần Thơ',
    address: s.address || '256 Nguyễn Văn Cừ, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ',
    email: s.email || 'sess@ctuet.edu.vn',
    hotline: s.hotline || '(0292) 3890 598',
    workingHours: s.workingHours || 'Thứ 2 – Thứ 6 (07:30 – 11:30 | 13:30 – 17:00)',
    mapUrl: s.mapUrl || '',
  };
}

const form = ref(buildForm(props.content));

watch(
  () => props.content,
  (val) => {
    form.value = buildForm(val);
  },
);

function emitSave() {
  const payload = {
    title: form.value.title,
    subtitle: form.value.subtitle,
    sections: {
      organization: form.value.organization,
      address: form.value.address,
      email: form.value.email,
      hotline: form.value.hotline,
      workingHours: form.value.workingHours,
      mapUrl: form.value.mapUrl,
    },
  };
  emit('save', payload);
}

function emitReset() {
  emit('reset');
}

function emitViewPublic() {
  emit('view-public');
}
</script>