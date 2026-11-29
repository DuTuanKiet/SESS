<template>
  <section class="overflow-hidden rounded-lg border border-slate-200/70 bg-white shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]">
    <div class="border-b border-slate-100 px-5 py-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="relative whitespace-nowrap pl-3 text-[14px] font-semibold tracking-tight text-slate-900 before:absolute before:bottom-0.5 before:left-0 before:top-0.5 before:w-1 before:rounded-full before:bg-[#1E56D9]">
          Trung tâm hỗ trợ
        </h2>
        <div class="flex flex-wrap items-center justify-end gap-2">
          <input ref="fileInput" type="file" accept=".json,.xlsx,.xls" class="hidden" @change="onImportFile" />
          <button type="button" class="gov-btn-secondary" @click="triggerImport">Nhập dữ liệu</button>
          <button type="button" class="gov-btn-secondary" @click="downloadTemplate">Tải file mẫu</button>
          <ActionBar :last-updated="lastUpdated" :is-submitting="isSubmitting" @save="emitSave" @reset="emitReset" @view-public="emitViewPublic" />
        </div>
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
          <button type="button" class="gov-btn-primary" @click="addCategory">+ Thêm nhóm câu hỏi</button>
        </div>

        <div v-for="(cat, cIdx) in form.categories" :key="cat.id" class="rounded-md border border-slate-200 bg-white overflow-hidden">
          <div class="flex items-center justify-between gap-2 bg-[#F8FAFC] px-4 py-3 border-b border-slate-200">
            <h4 class="text-sm font-semibold text-slate-900">Nhóm {{ cIdx + 1 }}: {{ cat.category }}</h4>
            <div class="flex items-center gap-2">
              <button type="button" class="gov-btn-secondary" @click="toggleCollapse(cat.id)">{{ isCollapsed(cat.id) ? 'Mở rộng' : 'Thu gọn' }}</button>
              <button type="button" class="gov-btn-secondary" @click="moveCategoryUp(cIdx)" :disabled="cIdx === 0">↑ Lên</button>
              <button type="button" class="gov-btn-secondary" @click="moveCategoryDown(cIdx)" :disabled="cIdx === form.categories.length - 1">↓ Xuống</button>
              <button type="button" class="gov-btn-danger" @click="removeCategory(cat.id)" :disabled="form.categories.length <= 1">Xóa nhóm</button>
            </div>
          </div>
          <div v-show="!isCollapsed(cat.id)" class="p-4 space-y-3">

          <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Tên nhóm <span class="text-rose-500">*</span></label>
              <input v-model="cat.category" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Đăng ký & Tài khoản sinh viên" />
            </div>
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <label class="text-sm font-medium text-slate-700">Câu hỏi - Trả lời</label>
              <button type="button" class="gov-btn-secondary" @click="addQA(cat)">+ Thêm câu hỏi</button>
            </div>
            <div v-for="(qa, qIdx) in cat.items" :key="qa.id" class="space-y-2 p-3 rounded-lg border border-slate-100 bg-slate-50">
              <div class="grid grid-cols-1 gap-2 md:grid-cols-2">
                <div>
                  <label class="block text-xs font-medium text-slate-700 mb-1">Câu hỏi <span class="text-rose-500">*</span></label>
                  <input v-model="qa.question" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Làm thế nào để đăng ký tài khoản sinh viên?" />
                </div>
                <div class="flex items-end">
                  <button type="button" class="gov-btn-danger w-full" @click="removeQA(cat, qIdx)">Xóa câu hỏi</button>
                </div>
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Câu trả lời <span class="text-rose-500">*</span></label>
                <textarea v-model="qa.answer" rows="3" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15 resize-none" placeholder="Câu trả lời chi tiết..."></textarea>
              </div>
            </div>
            <div v-if="!cat.items.length" class="text-xs text-slate-400 italic">Chưa có câu hỏi nào trong nhóm này</div>
          </div>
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
import { computed, ref, watch } from 'vue';
import ActionBar from './ActionBar.vue';
import { useToastStore } from '@/stores/toast';
import { parseSupportFile, downloadSupportTemplate } from './siteContentImport';

const props = defineProps({
  content: { type: Object, required: true },
  isSubmitting: { type: Boolean, default: false },
});

const emit = defineEmits(['save', 'reset', 'view-public']);
const toastStore = useToastStore();

const lastUpdated = computed(() => props.content?.updatedAt || null);
const fileInput = ref(null);

let catIdCounter = 0;
let qaIdCounter = 0;

function generateCatId() {
  return `cat-${Date.now()}-${catIdCounter++}`;
}
function generateQAId() {
  return `qa-${Date.now()}-${qaIdCounter++}`;
}

function buildForm(content) {
  const sections = Array.isArray(content?.sections) ? content.sections : [];
  return {
    title: content?.title || 'Trung tâm hỗ trợ SESS',
    subtitle: content?.subtitle || 'Tra cứu nhanh câu hỏi thường gặp và quy trình tham gia cuộc thi khởi nghiệp sinh viên CTUT.',
    categories: sections.map((c, i) => ({
      id: c.id || `cat-${i}`,
      category: c.category || '',
      items: (c.items || []).map((qa, qi) => ({
        id: (qa && qa.id) || `qa-${i}-${qi}`,
        question: typeof qa === 'string' ? qa : (qa?.question || ''),
        answer: typeof qa === 'string' ? '' : (qa?.answer || ''),
      })),
    })),
  };
}

const form = ref(buildForm(props.content));

// Đồng bộ 2 chiều: khi store đổi (Lưu/Khôi phục/Nhập) -> dựng lại form
watch(
  () => props.content,
  (val) => {
    form.value = buildForm(val);
  },
);

const collapsed = ref(new Set());
function isCollapsed(id) {
  return collapsed.value.has(id);
}
function toggleCollapse(id) {
  const s = new Set(collapsed.value);
  if (s.has(id)) s.delete(id);
  else s.add(id);
  collapsed.value = s;
}

function addCategory() {
  form.value.categories.push({ id: generateCatId(), category: '', items: [] });
}

function removeCategory(id) {
  const idx = form.value.categories.findIndex((c) => c.id === id);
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
    sections: form.value.categories.map((c) => ({
      id: c.id,
      category: c.category,
      items: c.items.map((qa) => ({ id: qa.id, question: qa.question, answer: qa.answer })),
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

function triggerImport() {
  fileInput.value?.click();
}

async function onImportFile(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  try {
    const parsed = await parseSupportFile(file);
    if (!parsed.sections.length) {
      toastStore.add({ type: 'error', message: 'Tệp nhập không chứa nhóm câu hỏi hợp lệ nào.' });
      return;
    }
    if (parsed.title) form.value.title = parsed.title;
    if (parsed.subtitle) form.value.subtitle = parsed.subtitle;
    form.value.categories = parsed.sections.map((c) => ({
      id: generateCatId(),
      category: c.category || '',
      items: (c.items || []).map((qa) => ({ id: generateQAId(), question: qa.question || '', answer: qa.answer || '' })),
    }));
    const totalQA = form.value.categories.reduce((s, c) => s + c.items.length, 0);
    toastStore.add({ type: 'success', message: `Đã nhập ${form.value.categories.length} nhóm / ${totalQA} câu hỏi. Kiểm tra rồi bấm "Lưu thay đổi".` });
  } catch (err) {
    toastStore.add({ type: 'error', message: `Nhập dữ liệu thất bại: ${err.message}` });
  }
}

async function downloadTemplate() {
  try {
    await downloadSupportTemplate();
  } catch (err) {
    toastStore.add({ type: 'error', message: `Không tải được file mẫu: ${err.message}` });
  }
}
</script>