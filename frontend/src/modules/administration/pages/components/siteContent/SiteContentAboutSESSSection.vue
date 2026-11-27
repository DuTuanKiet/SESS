<template>
  <section class="overflow-hidden rounded-lg border border-slate-200/70 bg-white shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]">
    <div class="border-b border-slate-100 px-5 py-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="relative whitespace-nowrap pl-3 text-[14px] font-semibold tracking-tight text-slate-900 before:absolute before:bottom-0.5 before:left-0 before:top-0.5 before:w-1 before:rounded-full before:bg-[#1E56D9]">
          Khối Giới thiệu Về SESS
        </h2>
        <ActionBar :last-updated="lastUpdated" :is-submitting="isSubmitting" @save="emitSave" @reset="emitReset" @view-public="emitViewPublic" />
      </div>
    </div>

    <div class="p-5 space-y-6">
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Giới thiệu chung</label>
        <textarea v-model="form.intro" rows="4" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15 resize-none" placeholder="Mô tả chung về hệ thống SESS..."></textarea>
      </div>

      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Sứ mệnh</label>
        <textarea v-model="form.mission" rows="3" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15 resize-none" placeholder="Sứ mệnh của SESS..."></textarea>
      </div>

      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Tầm nhìn</label>
        <textarea v-model="form.vision" rows="3" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15 resize-none" placeholder="Tầm nhìn của SESS..."></textarea>
      </div>

      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-lg font-semibold text-slate-900">Giá trị cốt lõi</h3>
          <button type="button" class="gov-btn-secondary" @click="addValue">+ Thêm giá trị</button>
        </div>
        <div v-for="(val, idx) in form.values" :key="idx" class="space-y-3 p-4 rounded-md border border-slate-100 bg-slate-50">
          <div class="flex items-center justify-between">
            <h4 class="text-sm font-medium text-slate-900">Giá trị {{ idx + 1 }}</h4>
            <button type="button" class="gov-btn-danger" @click="removeValue(idx)" :disabled="form.values.length <= 1">Xóa</button>
          </div>
          <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Tiêu đề</label>
              <input v-model="val.title" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Minh bạch" />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Mô tả</label>
              <textarea v-model="val.description" rows="2" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15 resize-none" placeholder="Mô tả chi tiết..."></textarea>
            </div>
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
  const pillars = Array.isArray(s.pillars) ? s.pillars : [];
  const defs = [
    { title: 'Minh bạch', description: 'Tiêu chí đánh giá công khai trước khi mở đăng ký, áp dụng đồng nhất cho mọi dự án.' },
    { title: 'Công bằng', description: 'Quy trình chấm điểm, phối nghĩa và phúc khảo được quy định rõ trong Thể lệ cuộc thi.' },
    { title: 'Trách nhiệm', description: 'Kết quả và nhận xét của Ban Giám Khảo được lưu trữ, truy vết và công báo theo quy định nhà trường.' },
    { title: 'Hiệu quả', description: 'Dữ liệu cuộc thi tập trung trên SESS, phục vụ báo cáo chính thức và cải tiến liên tục — không có hồ sơ giấy rời rạc.' },
  ];
  return {
    intro: s.about?.desc || s.intro || 'SESS được triển khai tại CTUT nhằm số hóa toàn bộ quy trình quản lý cuộc thi khởi nghiệp sinh viên, thay thế hồ sơ giấy và bảng tính rời rạc bằng một luồng làm việc duy nhất, tập trung dữ liệu trên nền tảng của nhà trường.',
    mission: s.mission || 'Số hóa toàn bộ quy trình quản lý cuộc thi khởi nghiệp sinh viên, minh bạch và công bằng.',
    vision: s.vision || 'Trở thành nền tảng chuẩn quốc gia cho quản lý cuộc thi khởi nghiệp sinh viên.',
    values: defs.map((d, i) => ({ title: pillars[i]?.title || d.title, description: pillars[i]?.desc || d.description })),
  };
}

const form = ref(buildForm(props.content));

watch(
  () => props.content,
  (val) => {
    form.value = buildForm(val);
  },
);

function addValue() {
  form.value.values.push({ title: '', description: '' });
}

function removeValue(idx) {
  form.value.values.splice(idx, 1);
}

function emitSave() {
  const pillars = form.value.values.map((v, i) => ({
    num: String(i + 1).padStart(2, '0'),
    title: v.title,
    desc: v.description,
  }));
  const payload = {
    title: 'Hệ thống SESS tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ',
    subtitle: 'Nền tảng số đồng hành sinh viên CTUT từ ý tưởng đến dự án khởi nghiệp thực tế — quy trình minh bạch, đánh giá công bằng, dữ liệu trung tâm.',
    sections: {
      pillars,
      about: { desc: form.value.intro },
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