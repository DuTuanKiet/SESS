<template>
  <section class="overflow-hidden rounded-lg border border-slate-200/70 bg-white shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]">
    <div class="border-b border-slate-100 px-5 py-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="relative whitespace-nowrap pl-3 text-[14px] font-semibold tracking-tight text-slate-900 before:absolute before:bottom-0.5 before:left-0 before:top-0.5 before:w-1 before:rounded-full before:bg-[#1E56D9]">
          Chân trang (Footer)
        </h2>
        <ActionBar :last-updated="lastUpdated" @save="emitSave" @reset="emitReset" @view-public="emitViewPublic" />
      </div>
    </div>

    <div class="p-5 space-y-6">
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Tên trường <span class="text-rose-500">*</span></label>
        <input v-model="form.schoolName" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Trường Đại học Kỹ thuật - Công nghệ Cần Thơ" />
      </div>

      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Khẩu hiệu 1</label>
        <input v-model="form.slogan1" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Khẳng định vị thế - Tự chủ khoa học" />
      </div>

      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Khẩu hiệu 2</label>
        <input v-model="form.slogan2" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Đổi mới sáng tạo - Hội nhập quốc tế" />
      </div>

      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Khẩu hiệu 3</label>
        <input v-model="form.slogan3" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Phục vụ cộng đồng - Phát triển bền vững" />
      </div>

      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Mô tả ngắn</label>
        <textarea v-model="form.description" rows="3" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15 resize-none" placeholder="Mô tả ngắn gọn về trường..."></textarea>
      </div>

      <div class="pt-4 border-t border-slate-100">
        <h3 class="text-lg font-semibold text-slate-900 mb-4">Thông tin liên hệ chân trang</h3>
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Địa chỉ</label>
            <input v-model="form.address" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: 256 Nguyễn Văn Cừ, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Điện thoại</label>
            <input v-model="form.phone" type="tel" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: (0292) 3890 598" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Email</label>
            <input v-model="form.email" type="email" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: sess@ctuet.edu.vn" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Website</label>
            <input v-model="form.website" type="url" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: https://ctuet.edu.vn" />
          </div>
        </div>
      </div>

      <div class="pt-4 border-t border-slate-100">
        <label class="block text-xs font-medium text-slate-700 mb-1">Dòng bản quyền</label>
        <input v-model="form.copyright" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: © 2024 Trường Đại học Kỹ thuật - Công nghệ Cần Thơ. Bản quyền thuộc về SESS-CTUT." />
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import ActionBar from './ActionBar.vue';

const props = defineProps({
  content: { type: Object, required: true },
});

const emit = defineEmits(['save', 'reset', 'view-public']);

const sections = computed(() => props.content.sections || {});
const lastUpdated = computed(() => props.content.updatedAt || null);

const form = ref({
  schoolName: sections.value.schoolName || 'Trường Đại học Kỹ thuật - Công nghệ Cần Thơ',
  slogan1: sections.value.slogan1 || 'Khẳng định vị thế - Tự chủ khoa học',
  slogan2: sections.value.slogan2 || 'Đổi mới sáng tạo - Hội nhập quốc tế',
  slogan3: sections.value.slogan3 || 'Phục vụ cộng đồng - Phát triển bền vững',
  description: sections.value.description || 'Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT) là cơ sở đào tạo công lập hàng đầu khu vực Đồng bằng sông Cửu Long, đào tạo kỹ sư, cử nhân, thạc sĩ, tiến sĩ các ngành kỹ thuật, công nghệ.',
  address: sections.value.address || '256 Nguyễn Văn Cừ, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ',
  phone: sections.value.phone || '(0292) 3890 598',
  email: sections.value.email || 'sess@ctuet.edu.vn',
  website: sections.value.website || 'https://ctuet.edu.vn',
  copyright: sections.value.copyright || '© 2024 Trường Đại học Kỹ thuật - Công nghệ Cần Thơ. Bản quyền thuộc về SESS-CTUT.',
});

function emitSave() {
  const sloganParts = [form.value.slogan1, form.value.slogan2, form.value.slogan3].map((text, i) => ({
    text,
    highlight: i === 1,
  }));
  const payload = {
    title: 'Footer SESS CTUT',
    subtitle: 'Chân trang Cổng thông tin SESS',
    sections: {
      institutionName: form.value.schoolName,
      sloganParts,
      description: form.value.description,
      address: form.value.address,
      email: form.value.email,
      hotline: form.value.phone,
      copyright: form.value.copyright,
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