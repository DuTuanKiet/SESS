<template>
  <section class="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]">
    <div class="border-b border-slate-100 px-5 py-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="relative whitespace-nowrap pl-3 text-[14px] font-semibold tracking-tight text-slate-900 before:absolute before:bottom-0.5 before:left-0 before:top-0.5 before:w-1 before:rounded-full before:bg-[#1E56D9]">
          Về chúng tôi
        </h2>
        <ActionBar :last-updated="lastUpdated" @save="emitSave" @reset="emitReset" @view-public="emitViewPublic" />
      </div>
    </div>

    <div class="p-5 space-y-6">
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Tiêu đề trang <span class="text-rose-500">*</span></label>
        <input v-model="form.title" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Hệ thống SESS tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ" />
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Mô tả trang</label>
        <textarea v-model="form.subtitle" rows="2" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15 resize-none" placeholder="Mô tả ngắn gọn..."></textarea>
      </div>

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
          <button type="button" class="btn-ghost text-xs" @click="addValue">+ Thêm giá trị</button>
        </div>
        <div v-for="(val, idx) in form.values" :key="idx" class="space-y-3 p-4 rounded-xl border border-slate-100 bg-slate-50">
          <div class="flex items-center justify-between">
            <h4 class="text-sm font-medium text-slate-900">Giá trị {{ idx + 1 }}</h4>
            <button type="button" class="btn-ghost text-xs text-rose-600 hover:bg-rose-50" @click="removeValue(idx)" :disabled="form.values.length <= 1">Xóa</button>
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

      <div class="space-y-3 pt-4 border-t border-slate-100">
        <h3 class="text-lg font-semibold text-slate-900">Các vai trò trong hệ thống</h3>
        <div v-for="role in form.roles" :key="role.role" class="space-y-3 p-4 rounded-xl border border-slate-100 bg-slate-50">
          <div class="flex items-center justify-between">
            <h4 class="text-sm font-medium text-slate-900">{{ roleLabels[role.role] || role.role }}</h4>
          </div>
          <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Tiêu đề hiển thị</label>
              <input v-model="role.title" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" :placeholder="roleLabels[role.role]" />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Mô tả vai trò</label>
              <textarea v-model="role.description" rows="2" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15 resize-none" placeholder="Mô tả chi tiết vai trò..."></textarea>
            </div>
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

const roleLabels = {
  student: 'Sinh viên & Nhóm dự án',
  mentor: 'Ban Cố vấn chuyên môn',
  judge: 'Hội đồng Ban Giám khảo',
  admin: 'Ban Tổ chức & Nhà trường',
};

const form = ref({
  title: props.content.title || 'Hệ thống SESS tại Trường Đại học Kỹ thuật - Công nghệ Cần Thơ',
  subtitle: props.content.subtitle || 'Nền tảng số đồng hành sinh viên CTUT từ ý tưởng đến dự án khởi nghiệp thực tế — quy trình minh bạch, đánh giá công bằng, dữ liệu trung tâm.',
  intro: sections.value.intro || 'SESS được triển khai tại CTUT nhằm số hóa toàn bộ quy trình quản lý cuộc thi khởi nghiệp sinh viên, thay thế hồ sơ giấy và bảng tính rời rạc bằng một luồng làm việc duy nhất, tập trung dữ liệu trên nền tảng của nhà trường.',
  mission: sections.value.mission || 'Luồng làm việc trên SESS: đăng ký dự án → phân công cố vấn → theo dõi mốc tiến độ → chấm điểm theo rubric công khai → bình chọn cộng đồng → công bố kết quả. Mọi dữ liệu được lưu trữ trung tâm, truy vết được và phục vụ báo cáo chính thức của nhà trường.',
  vision: sections.value.vision || 'Trở thành nền tảng chuẩn quốc gia cho quản lý cuộc thi khởi nghiệp sinh viên, đảm bảo tính minh bạch, công bằng và hiệu quả.',
  values: sections.value.values?.length ? [...sections.value.values] : [
    { title: 'Minh bạch', description: 'Tiêu chí đánh giá công khai trước khi mở đăng ký, áp dụng đồng nhất cho mọi dự án.' },
    { title: 'Công bằng', description: 'Quy trình chấm điểm, phối nghĩa và phúc khảo được quy định rõ trong Thể lệ cuộc thi.' },
    { title: 'Trách nhiệm', description: 'Kết quả và nhận xét của Ban Giám Khảo được lưu trữ, truy vết và công báo theo quy định nhà trường.' },
    { title: 'Hiệu quả', description: 'Dữ liệu cuộc thi tập trung trên SESS, phục vụ báo cáo chính thức và cải tiến liên tục — không có hồ sơ giấy rời rạc.' },
  ],
  roles: [
    { role: 'student', title: sections.value.roles?.[0]?.title || 'Sinh viên & Nhóm dự án', description: sections.value.roles?.[0]?.description || 'Đăng ký đề tài, nộp hồ sơ các vòng, theo dõi lịch chấm, nhận phản hồi cố vấn và kết quả đánh giá trên SESS.' },
    { role: 'mentor', title: sections.value.roles?.[1]?.title || 'Ban Cố vấn chuyên môn', description: sections.value.roles?.[1]?.description || 'Giảng viên và chuyên gia hướng dẫn nhóm phát triển ý tưởng, theo dõi các mốc tiến độ, rà soát minh chứng và góp ý hoàn thiện hồ sơ dự thi.' },
    { role: 'judge', title: sections.value.roles?.[2]?.title || 'Hội đồng Ban Giám khảo', description: sections.value.roles?.[2]?.description || 'Chuyên gia trong và ngoài trường nhận phân công, chấm theo rubric công khai, đưa ra nhận xét chuyên sâu, công bằng.' },
    { role: 'admin', title: sections.value.roles?.[3]?.title || 'Ban Tổ chức & Nhà trường', description: sections.value.roles?.[3]?.description || 'Xây dựng lịch trình, cấu hình thể lệ, duyệt hồ sơ, công bố kết quả, xuất báo cáo thống kê cho cấp quản lý CTUT.' },
  ],
});

function addValue() {
  form.value.values.push({ title: '', description: '' });
}

function removeValue(idx) {
  form.value.values.splice(idx, 1);
}

function emitSave() {
  const payload = {
    title: form.value.title,
    subtitle: form.value.subtitle,
    sections: {
      intro: form.value.intro,
      mission: form.value.mission,
      vision: form.value.vision,
      values: form.value.values,
      roles: form.value.roles,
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