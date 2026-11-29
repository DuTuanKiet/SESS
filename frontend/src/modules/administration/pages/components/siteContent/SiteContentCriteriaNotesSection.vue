<template>
  <section class="overflow-hidden rounded-lg border border-slate-200/70 bg-white shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]">
    <div class="border-b border-slate-100 px-5 py-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="relative whitespace-nowrap pl-3 text-[14px] font-semibold tracking-tight text-slate-900 before:absolute before:bottom-0.5 before:left-0 before:top-0.5 before:w-1 before:rounded-full before:bg-[#1E56D9]">
          Ghi chú Tiêu chí
        </h2>
        <ActionBar :last-updated="lastUpdated" :is-submitting="isSubmitting" @save="emitSave" @reset="emitReset" @view-public="emitViewPublic" />
      </div>
    </div>

    <div class="p-5 space-y-6">
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Tiêu đề trang <span class="text-rose-500">*</span></label>
        <input v-model="form.title" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Tiêu chí đánh giá cuộc thi" />
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Mô tả trang</label>
        <textarea v-model="form.subtitle" rows="2" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15 resize-none" placeholder="Mô tả ngắn gọn..."></textarea>
      </div>

      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Tiêu đề Công thức tính điểm</label>
        <input v-model="form.formulaTitle" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Công thức tính điểm tổng kết" />
      </div>

      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Công thức tính điểm <span class="text-rose-500">*</span></label>
        <textarea v-model="form.formulaText" rows="5" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15 resize-none font-mono" placeholder="VD: Điểm tổng = Σ (Điểm tiêu chí × Trọng số / 100)..."></textarea>
      </div>

      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Tiêu đề Lưu ý</label>
        <input v-model="form.noteTitle" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Nguyên tắc tính điểm & kiểm soát minh bạch" />
      </div>

      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-lg font-semibold text-slate-900">Danh sách lưu ý</h3>
          <button type="button" class="gov-btn-secondary" @click="addNote">+ Thêm lưu ý</button>
        </div>
        <div v-for="(note, idx) in form.notes" :key="idx" class="flex items-center gap-2">
          <span class="text-slate-400 text-sm w-6 text-center">{{ idx + 1 }}.</span>
          <textarea :value="note" @input="updateNote(idx, $event.target.value)" rows="2" class="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15 resize-none" placeholder="Nội dung lưu ý..."></textarea>
          <button type="button" class="gov-btn-danger p-1" @click="removeNote(idx)">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        <div v-if="!form.notes.length" class="text-xs text-slate-400 italic">Chưa có lưu ý nào</div>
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
    title: content?.title || 'Tiêu chí đánh giá cuộc thi',
    subtitle: content?.subtitle || 'Khung chấm điểm chuẩn của Cuộc thi Khởi nghiệp Sinh viên CTUT: bảng tiêu chí, trọng số phần trăm và công thức tính điểm tổng kết.',
    formulaTitle: s.formulaTitle || 'Công thức tính điểm tổng kết',
    formulaText: s.formulaText || 'Điểm tổng = Σ (Điểm tiêu chí × Trọng số / 100)\n\nTrong đó: trọng số quy đổi từ phần trăm sang hệ số (ví dụ 25% = 0,25), điểm từng tiêu chí chấm trên thang 0–10 theo rubric. Tổng điểm tối đa là 100 điểm.',
    noteTitle: s.noteTitle || 'Nguyên tắc tính điểm & kiểm soát minh bạch',
    notes: Array.isArray(s.notes) && s.notes.length ? [...s.notes] : [
      'Chấm độc lập: Mỗi giám khảo chấm điểm trên cơ sở hồ sơ nộp của mình, không trao đổi điểm với giám khảo khác trước khi công bố kết quả.',
      'Kiểm soát chênh lệch điểm: Nếu chênh lệch điểm giữa các giám khảo đối cùng một mục vượt ngưỡng cho phép, Ban Tổ Chức điều phối chấm lại mục đó hoặc triển khai phúc khảo theo quy định thể lệ.',
      'Minh bạch: Trọng số và thang điểm được công khai trước khi cuộc thi mở đăng ký; công thức tính áp dụng đồng nhất cho mọi dự án.',
    ],
  };
}

const form = ref(buildForm(props.content));

watch(
  () => props.content,
  (val) => {
    form.value = buildForm(val);
  },
);

function updateNote(idx, value) {
  form.value.notes[idx] = value;
}

function addNote() {
  form.value.notes.push('');
}

function removeNote(idx) {
  form.value.notes.splice(idx, 1);
}

function emitSave() {
  const payload = {
    title: form.value.title,
    subtitle: form.value.subtitle,
    sections: {
      formulaTitle: form.value.formulaTitle,
      formulaText: form.value.formulaText,
      noteTitle: form.value.noteTitle,
      notes: form.value.notes,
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