<template>
  <section class="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]">
    <div class="border-b border-slate-100 px-5 py-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="relative whitespace-nowrap pl-3 text-[14px] font-semibold tracking-tight text-slate-900 before:absolute before:bottom-0.5 before:left-0 before:top-0.5 before:w-1 before:rounded-full before:bg-[#1E56D9]">
          Trung tâm hỗ trợ
        </h2>
        <ActionBar :last-updated="lastUpdated" @save="emitSave" @reset="emitReset" @view-public="emitViewPublic" />
      </div>
    </div>

    <div class="p-5 space-y-6">
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Tiêu đề trang <span class="text-rose-500">*</span></label>
        <input v-model="form.title" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Trung tâm hỗ trợ SESS" />
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Mô tả trang</label>
        <textarea v-model="form.subtitle" rows="2" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15 resize-none" placeholder="Mô tả ngắn gọn về trung tâm hỗ trợ..."></textarea>
      </div>

      <div class="space-y-3 pt-4 border-t border-slate-100">
        <div class="flex items-center justify-between">
          <h3 class="text-lg font-semibold text-slate-900">Nhóm câu hỏi thường gặp</h3>
          <button type="button" class="btn-primary text-xs" @click="addCategory">+ Thêm nhóm câu hỏi</button>
        </div>

        <div v-for="(cat, cIdx) in form.categories" :key="cat.id" class="space-y-3 p-4 rounded-xl border border-slate-200 bg-white">
          <div class="flex items-center justify-between">
            <h4 class="text-sm font-medium text-slate-900">Nhóm {{ cIdx + 1 }}: {{ cat.category }}</h4>
            <div class="flex items-center gap-2">
              <button type="button" class="btn-ghost text-xs" @click="moveCategoryUp(cIdx)" :disabled="cIdx === 0">↑ Lên</button>
              <button type="button" class="btn-ghost text-xs" @click="moveCategoryDown(cIdx)" :disabled="cIdx === form.categories.length - 1">↓ Xuống</button>
              <button type="button" class="btn-ghost text-xs text-rose-600 hover:bg-rose-50" @click="removeCategory(cat.id)" :disabled="form.categories.length <= 1">Xóa nhóm</button>
            </div>
          </div>

          <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Tên nhóm <span class="text-rose-500">*</span></label>
              <input v-model="cat.category" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Đăng ký & Tài khoản sinh viên" />
            </div>
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <label class="text-sm font-medium text-slate-700">Câu hỏi - Trả lời</label>
              <button type="button" class="btn-ghost text-xs" @click="addQA(cat)">+ Thêm Q&A</button>
            </div>
            <div v-for="(qa, qIdx) in cat.items" :key="qa.id" class="space-y-2 p-3 rounded-lg border border-slate-100 bg-slate-50">
              <div class="grid grid-cols-1 gap-2 md:grid-cols-2">
                <div>
                  <label class="block text-xs font-medium text-slate-700 mb-1">Câu hỏi <span class="text-rose-500">*</span></label>
                  <input v-model="qa.question" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Làm thế nào để đăng ký tài khoản sinh viên?" />
                </div>
                <div class="flex items-end">
                  <button type="button" class="btn-ghost text-xs text-rose-600 hover:bg-rose-50 w-full" @click="removeQA(cat, qIdx)">Xóa Q&A</button>
                </div>
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Câu trả lời <span class="text-rose-500">*</span></label>
                <textarea v-model="qa.answer" rows="3" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15 resize-none" placeholder="Câu trả lời chi tiết..."></textarea>
              </div>
            </div>
            <div v-if="!cat.items.length" class="text-xs text-slate-400 italic">Chưa có cặp Q&A nào trong nhóm này</div>
          </div>
        </div>

        <div v-if="!form.categories.length" class="text-center py-8 text-slate-400">
          <p>Chưa có nhóm câu hỏi nào. Nhấn "Thêm nhóm câu hỏi" để bắt đầu.</p>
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

const sections = computed(() => props.content.sections || []);
const lastUpdated = computed(() => props.content.updatedAt || null);

const form = ref({
  title: props.content.title || 'Trung tâm hỗ trợ SESS',
  subtitle: props.content.subtitle || 'Tra cứu nhanh câu hỏi thường gặp và quy trình tham gia cuộc thi khởi nghiệp sinh viên CTUT.',
  categories: sections.value.length ? sections.value.map((c, i) => ({
    id: c.id || `cat-${i}`,
    category: c.category || '',
    items: (c.items || []).map((qa, qi) => ({ id: qa.id || `qa-${i}-${qi}`, question: qa.question, answer: qa.answer })),
  })) : [],
});

let catIdCounter = 0;
let qaIdCounter = 0;

function generateCatId() {
  return `cat-${Date.now()}-${catIdCounter++}`;
}

function generateQAId() {
  return `qa-${Date.now()}-${qaIdCounter++}`;
}

function addCategory() {
  form.value.categories.push({
    id: generateCatId(),
    category: '',
    items: [],
  });
}

function removeCategory(id) {
  const idx = form.value.categories.findIndex(c => c.id === id);
  if (idx !== -1) form.value.categories.splice(idx, 1);
}

function moveCategoryUp(idx) {
  if (idx > 0) {
    [form.value.categories[idx], form.value.categories[idx - 1]] = [form.value.categories[idx - 1], form.value.categories[idx]];
  }
}

function moveCategoryDown(idx) {
  if (idx < form.value.categories.length - 1) {
    [form.value.categories[idx], form.value.categories[idx + 1]] = [form.value.categories[idx + 1], form.value.categories[idx]];
  }
}

function addQA(cat) {
  cat.items.push({ id: generateQAId(), question: '', answer: '' });
}

function removeQA(cat, idx) {
  cat.items.splice(idx, 1);
}

function emitSave() {
  const payload = {
    title: form.value.title,
    subtitle: form.value.subtitle,
    sections: form.value.categories.map(c => ({
      id: c.id,
      category: c.category,
      items: c.items.map(qa => ({ id: qa.id, question: qa.question, answer: qa.answer })),
    })),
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