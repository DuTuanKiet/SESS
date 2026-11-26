<template>
  <section class="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]">
    <div class="border-b border-slate-100 px-5 py-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="relative whitespace-nowrap pl-3 text-[14px] font-semibold tracking-tight text-slate-900 before:absolute before:bottom-0.5 before:left-0 before:top-0.5 before:w-1 before:rounded-full before:bg-[#1E56D9]">
          Thể lệ Cuộc thi
        </h2>
        <ActionBar :last-updated="lastUpdated" @save="emitSave" @reset="emitReset" @view-public="emitViewPublic" />
      </div>
    </div>

    <div class="p-5 space-y-6">
      <div class="space-y-4">
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Tiêu đề trang <span class="text-rose-500">*</span></label>
          <input v-model="form.title" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Thể lệ cuộc thi Khởi nghiệp Sinh viên" />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Mô tả trang</label>
          <textarea v-model="form.subtitle" rows="2" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15 resize-none" placeholder="Mô tả ngắn gọn về thể lệ..."></textarea>
        </div>
      </div>

      <div class="space-y-3 pt-4 border-t border-slate-100">
        <div class="flex items-center justify-between">
          <h3 class="text-lg font-semibold text-slate-900">Các Điều khoản</h3>
          <button type="button" class="btn-primary text-xs" @click="addArticle">+ Thêm Điều khoản</button>
        </div>

        <div v-for="(article, idx) in form.articles" :key="article.id" class="space-y-3 p-4 rounded-xl border border-slate-200 bg-white">
          <div class="flex items-center justify-between">
            <h4 class="text-sm font-medium text-slate-900">Điều khoản {{ idx + 1 }}</h4>
            <div class="flex items-center gap-2">
              <button type="button" class="btn-ghost text-xs" @click="moveUp(idx)" :disabled="idx === 0">↑ Lên</button>
              <button type="button" class="btn-ghost text-xs" @click="moveDown(idx)" :disabled="idx === form.articles.length - 1">↓ Xuống</button>
              <button type="button" class="btn-ghost text-xs text-rose-600 hover:bg-rose-50" @click="removeArticle(article.id)" :disabled="form.articles.length <= 1">Xóa</button>
            </div>
          </div>

          <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Mã Điều <span class="text-rose-500">*</span></label>
              <input v-model="article.code" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: ARTICLE_1" />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Tiêu đề <span class="text-rose-500">*</span></label>
              <input v-model="article.title" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="VD: Đối tượng và điều kiện tham gia" />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Tóm tắt</label>
              <input v-model="article.summary" type="text" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="Tóm tắt ngắn gọn..." />
            </div>
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Ghi chú bổ sung</label>
            <textarea v-model="article.note" rows="2" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15 resize-none" placeholder="Ghi chú thêm cho điều khoản này..."></textarea>
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <label class="text-sm font-medium text-slate-700">Các ý chi tiết</label>
              <button type="button" class="btn-ghost text-xs" @click="addItem(article)">+ Thêm ý</button>
            </div>
            <div v-for="(item, iIdx) in article.items" :key="item.id" class="flex items-center gap-2">
              <span class="text-slate-400 text-sm w-6 text-center">{{ iIdx + 1 }}.</span>
              <input v-model="item.text" type="text" class="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15" placeholder="Nội dung ý chi tiết..." />
              <button type="button" class="btn-ghost text-xs text-rose-600 hover:bg-rose-50 p-1" @click="removeItem(article, iIdx)">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
            <div v-if="!article.items.length" class="text-xs text-slate-400 italic">Chưa có ý chi tiết nào</div>
          </div>
        </div>

        <div v-if="!form.articles.length" class="text-center py-8 text-slate-400">
          <p>Chưa có điều khoản nào. Nhấn "Thêm Điều khoản" để bắt đầu.</p>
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
  title: props.content.title || 'Thể lệ cuộc thi Khởi nghiệp Sinh viên',
  subtitle: props.content.subtitle || 'Quy trình và quy định tham gia cuộc thi, triển khai trên Hệ thống Hỗ trợ Sinh viên Khởi nghiệp (SESS) của Trường Đại học Kỹ thuật - Công nghệ Cần Thơ (CTUT).',
  articles: sections.value.length ? sections.value.map((a, i) => ({
    id: a.id || `d${i+1}`,
    code: a.code || `ARTICLE_${i+1}`,
    title: a.title || '',
    summary: a.summary || '',
    note: a.note || '',
    items: (a.items || []).map((item, idx) => ({ id: item.id || `item-${i}-${idx}`, text: item })),
  })) : [],
});

let articleIdCounter = 0;
let itemIdCounter = 0;

function generateArticleId() {
  return `d${Date.now()}-${articleIdCounter++}`;
}

function generateItemId() {
  return `item-${Date.now()}-${itemIdCounter++}`;
}

function addArticle() {
  const newIdx = form.value.articles.length;
  form.value.articles.push({
    id: generateArticleId(),
    code: `ARTICLE_${newIdx + 1}`,
    title: '',
    summary: '',
    note: '',
    items: [],
  });
}

function removeArticle(id) {
  const idx = form.value.articles.findIndex(a => a.id === id);
  if (idx !== -1) form.value.articles.splice(idx, 1);
}

function moveUp(idx) {
  if (idx > 0) {
    [form.value.articles[idx], form.value.articles[idx - 1]] = [form.value.articles[idx - 1], form.value.articles[idx]];
  }
}

function moveDown(idx) {
  if (idx < form.value.articles.length - 1) {
    [form.value.articles[idx], form.value.articles[idx + 1]] = [form.value.articles[idx + 1], form.value.articles[idx]];
  }
}

function addItem(article) {
  article.items.push({ id: generateItemId(), text: '' });
}

function removeItem(article, idx) {
  article.items.splice(idx, 1);
}

function emitSave() {
  const payload = {
    title: form.value.title,
    subtitle: form.value.subtitle,
    sections: form.value.articles.map(a => ({
      id: a.id,
      code: a.code,
      title: a.title,
      summary: a.summary,
      note: a.note,
      items: a.items.map(i => i.text),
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