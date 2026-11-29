<template>
  <section class="overflow-hidden rounded-lg border border-slate-200/70 bg-white shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]">
    <div class="border-b border-slate-100 px-5 py-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="relative whitespace-nowrap pl-3 text-[14px] font-semibold tracking-tight text-slate-900 before:absolute before:bottom-0.5 before:left-0 before:top-0.5 before:w-1 before:rounded-full before:bg-[#1E56D9]">
          Hero & Về SESS
        </h2>
        <ActionBar :last-updated="lastUpdated" :is-submitting="isSubmitting" @save="emitSave" @reset="emitReset" @view-public="emitViewPublic" />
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
        <div v-for="(val, idx) in form.values" :key="idx" class="space-y-3 p-4 rounded-md border border-slate-100 bg-slate-50">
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
  const hero = s.hero || {};
  const ctaP = s.ctaPrimary || {};
  const ctaS = s.ctaSecondary || {};
  const pillars = Array.isArray(s.pillars) ? s.pillars : [];
  const defs = [
    { title: 'Minh bạch', icon: 'Shield', color: 'blue', description: 'Tiêu chí đánh giá công khai trước khi mở đăng ký, áp dụng đồng nhất cho mọi dự án.' },
    { title: 'Công bằng', icon: 'Scale', color: 'emerald', description: 'Quy trình chấm điểm, phối nghĩa và phúc khảo được quy định rõ trong Thể lệ cuộc thi.' },
    { title: 'Trách nhiệm', icon: 'Target', color: 'amber', description: 'Kết quả và nhận xét của Ban Giám Khảo được lưu trữ, truy vết và công báo theo quy định nhà trường.' },
    { title: 'Hiệu quả', icon: 'Zap', color: 'rose', description: 'Dữ liệu cuộc thi tập trung trên SESS, phục vụ báo cáo chính thức và cải tiến liên tục — không có hồ sơ giấy rời rạc.' },
  ];
  const values = defs.map((d, i) => ({
    title: pillars[i]?.title || d.title,
    icon: d.icon,
    color: d.color,
    description: pillars[i]?.desc || d.description,
  }));
  return {
    heroTitleLine1: hero.line1 || 'Hệ thống Hỗ trợ',
    heroTitleLine2: hero.line2 || 'Sinh viên Khởi nghiệp – SESS',
    heroDescription: s.description || 'Nền tảng số đồng hành sinh viên CTUT từ ý tưởng đến dự án khởi nghiệp thực tế — quy trình minh bạch, đánh giá công bằng, dữ liệu trung tâm.',
    cta1Label: ctaP.label || 'Xem các cuộc thi',
    cta1Link: ctaP.to || '/competitions',
    cta2Label: ctaS.label || 'Giới thiệu SESS',
    cta2Link: ctaS.to || '/about',
    values,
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
    title: 'Trang chủ SESS',
    subtitle: 'Cổng thông tin Khởi nghiệp Sinh viên CTUT',
    sections: {
      hero: {
        line1: form.value.heroTitleLine1,
        line2: form.value.heroTitleLine2,
      },
      description: form.value.heroDescription,
      ctaPrimary: { label: form.value.cta1Label, to: form.value.cta1Link },
      ctaSecondary: { label: form.value.cta2Label, to: form.value.cta2Link },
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