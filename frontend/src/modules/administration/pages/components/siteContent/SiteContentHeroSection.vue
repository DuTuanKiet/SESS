<template>
  <section class="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]">
    <div class="border-b border-slate-100 px-5 py-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="relative whitespace-nowrap pl-3 text-[14px] font-semibold tracking-tight text-slate-900 before:absolute before:bottom-0.5 before:left-0 before:top-0.5 before:w-1 before:rounded-full before:bg-[#1E56D9]">
          Hero & Về SESS
        </h2>
        <ActionBar :last-updated="lastUpdated" @save="emitSave" @reset="emitReset" @view-public="emitViewPublic" />
      </div>
    </div>

    <div class="p-5 space-y-6">
      <!-- Hero Section -->
      <div class="space-y-4">
        <h3 class="text-lg font-semibold text-slate-900">Hero Banner</h3>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Tiêu đề dòng 1 <span class="text-rose-500">*</span></label>
            <input v-model="form.heroTitleLine1" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Hệ thống Hỗ trợ Sinh viên Khởi nghiệp" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Tiêu đề dòng 2</label>
            <input v-model="form.heroTitleLine2" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: SESS - CTUT" />
          </div>
        </div>

        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Mô tả Hero</label>
          <textarea v-model="form.heroDescription" rows="3" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15 resize-none" placeholder="Mô tả ngắn gọn về hệ thống SESS..."></textarea>
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Nhãn nút CTA 1</label>
            <input v-model="form.cta1Label" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Bắt đầu ngay" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Link nút CTA 1</label>
            <input v-model="form.cta1Link" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="/student/projects" />
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Nhãn nút CTA 2</label>
            <input v-model="form.cta2Label" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Xem thể lệ" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Link nút CTA 2</label>
            <input v-model="form.cta2Link" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="/rules" />
          </div>
        </div>
      </div>

      <!-- Values Grid (01-04) -->
      <div class="space-y-4 pt-4 border-t border-slate-100">
        <h3 class="text-lg font-semibold text-slate-900">4 Cột Giá trị (01–04)</h3>
        <div v-for="(val, idx) in form.values" :key="idx" class="space-y-3 p-4 rounded-xl border border-slate-100 bg-slate-50">
          <div class="flex items-center justify-between">
            <h4 class="text-sm font-medium text-slate-900">Giá trị {{ idx + 1 }} ({{ ['01','02','03','04'][idx] }})</h4>
          </div>
          <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Tiêu đề</label>
              <input v-model="val.title" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Minh bạch" />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Biểu tượng (lucide)</label>
              <input v-model="val.icon" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Shield, Lightbulb, Target, Users" />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Màu sắc</label>
              <input v-model="val.color" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: blue, emerald, amber, rose" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Mô tả</label>
            <textarea v-model="val.description" rows="2" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15 resize-none" placeholder="Mô tả ngắn gọn giá trị này..."></textarea>
          </div>
        </div>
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
  heroTitleLine1: sections.value.heroTitleLine1 || 'Hệ thống Hỗ trợ Sinh viên Khởi nghiệp',
  heroTitleLine2: sections.value.heroTitleLine2 || 'SESS - CTUT',
  heroDescription: sections.value.heroDescription || 'Nền tảng số đồng hành sinh viên CTUT từ ý tưởng đến dự án khởi nghiệp thực tế — quy trình minh bạch, đánh giá công bằng, dữ liệu trung tâm.',
  cta1Label: sections.value.cta1Label || 'Bắt đầu ngay',
  cta1Link: sections.value.cta1Link || '/student/projects',
  cta2Label: sections.value.cta2Label || 'Xem thể lệ',
  cta2Link: sections.value.cta2Link || '/rules',
  values: [
    { title: sections.value.value1Title || 'Minh bạch', icon: sections.value.value1Icon || 'Shield', color: sections.value.value1Color || 'blue', description: sections.value.value1Desc || 'Tiêu chí đánh giá công khai trước khi mở đăng ký, áp dụng đồng nhất cho mọi dự án.' },
    { title: sections.value.value2Title || 'Công bằng', icon: sections.value.value2Icon || 'Scale', color: sections.value.value2Color || 'emerald', description: sections.value.value2Desc || 'Quy trình chấm điểm, phối nghĩa và phúc khảo được quy định rõ trong Thể lệ cuộc thi.' },
    { title: sections.value.value3Title || 'Trách nhiệm', icon: sections.value.value3Icon || 'Target', color: sections.value.value3Color || 'amber', description: sections.value.value3Desc || 'Kết quả và nhận xét của Ban Giám Khảo được lưu trữ, truy vết và công báo theo quy định nhà trường.' },
    { title: sections.value.value4Title || 'Hiệu quả', icon: sections.value.value4Icon || 'Zap', color: sections.value.value4Color || 'rose', description: sections.value.value4Desc || 'Dữ liệu cuộc thi tập trung trên SESS, phục vụ báo cáo chính thức và cải tiến liên tục — không có hồ sơ giấy rời rạc.' },
  ],
});

function emitSave() {
  const payload = {
    title: 'Trang chủ SESS',
    subtitle: 'Cổng thông tin Khởi nghiệp Sinh viên CTUT',
    sections: {
      heroTitleLine1: form.value.heroTitleLine1,
      heroTitleLine2: form.value.heroTitleLine2,
      heroDescription: form.value.heroDescription,
      cta1Label: form.value.cta1Label,
      cta1Link: form.value.cta1Link,
      cta2Label: form.value.cta2Label,
      cta2Link: form.value.cta2Link,
      value1Title: form.value.values[0].title,
      value1Icon: form.value.values[0].icon,
      value1Color: form.value.values[0].color,
      value1Desc: form.value.values[0].description,
      value2Title: form.value.values[1].title,
      value2Icon: form.value.values[1].icon,
      value2Color: form.value.values[1].color,
      value2Desc: form.value.values[1].description,
      value3Title: form.value.values[2].title,
      value3Icon: form.value.values[2].icon,
      value3Color: form.value.values[2].color,
      value3Desc: form.value.values[2].description,
      value4Title: form.value.values[3].title,
      value4Icon: form.value.values[3].icon,
      value4Color: form.value.values[3].color,
      value4Desc: form.value.values[3].description,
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