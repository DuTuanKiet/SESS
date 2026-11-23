<template>
  <section
    class="min-w-0 overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]"
  >
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
      <h2
        class="relative whitespace-nowrap pl-3 text-[14px] font-semibold tracking-tight text-slate-900 before:absolute before:bottom-0.5 before:left-0 before:top-0.5 before:w-1 before:rounded-full before:bg-[#1E56D9]"
      >
        Lịch sử vinh danh cố vấn
      </h2>
      <button
        type="button"
        class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9]"
        @click="$emit('load')"
        :disabled="isLoading"
      >
        {{ isLoading ? 'Đang tải...' : 'Làm mới' }}
      </button>
    </div>

    <div class="border-b border-slate-100 px-5 py-3">
      <button
        type="button"
        class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg bg-[#1E56D9] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#1d4ed8]"
        @click="openCreateModal"
      >
        Tạo vinh danh mới
      </button>
    </div>

    <div v-if="isLoading" class="px-5 py-10 text-center text-xs text-slate-400">
      Đang tải lịch sử vinh danh...
    </div>

    <div v-else class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-slate-100 bg-[#F8FAFC] text-left text-[11px] uppercase tracking-wider text-slate-500">
            <th class="whitespace-nowrap px-4 py-2.5">Cố vấn</th>
            <th class="whitespace-nowrap px-4 py-2.5">Tiêu đề</th>
            <th class="whitespace-nowrap px-4 py-2.5">Mô tả</th>
            <th class="whitespace-nowrap px-4 py-2.5">Ngày vinh danh</th>
            <th class="whitespace-nowrap px-4 py-2.5">Ngày tạo</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="item in rows"
            :key="item._id || item.id"
            class="border-b border-slate-100 last:border-0 hover:bg-[#F8FAFC]"
          >
            <td class="px-4 py-3 align-middle">
              <p class="font-medium text-slate-800">{{ item.mentorId?.fullName || item.mentorId?.email || '—' }}</p>
              <p class="mt-0.5 text-xs text-slate-400">{{ item.mentorId?.email || '' }}</p>
            </td>

            <td class="px-4 py-3 align-middle">
              <p class="font-semibold text-slate-800">{{ item.title || '—' }}</p>
            </td>

            <td class="px-4 py-3 align-middle max-w-md">
              <p class="text-xs text-slate-600 line-clamp-2">{{ item.description || '—' }}</p>
            </td>

            <td class="px-4 py-3 align-middle whitespace-nowrap text-xs text-slate-500">
              {{ formatDate(item.date) }}
            </td>

            <td class="px-4 py-3 align-middle whitespace-nowrap text-xs text-slate-500">
              {{ formatDate(item.createdAt) }}
            </td>
          </tr>

          <tr v-if="!rows.length">
            <td colspan="5" class="px-4 py-10 text-center text-sm text-slate-400">
              Chưa có bản ghi vinh danh nào
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <AdminPagination
      :page="page"
      :page-size="pageSize"
      :total="total"
      unit="bản ghi"
      @update:page="$emit('update:page', $event)"
      @update:page-size="$emit('update:pageSize', $event)"
    />

    <!-- Modal tạo vinh danh mới -->
    <AdminModal
      v-if="createModal.isOpen"
      :is-open="createModal.isOpen"
      title="Tạo vinh danh cố vấn"
      max-width="lg"
      is-form
      :close-disabled="isSubmittingCreate"
      @close="closeCreateModal"
      @submit="handleCreateSubmit"
    >
      <div>
        <label for="honorMentorId" class="mb-1.5 block text-xs font-semibold text-slate-700">
          Cố vấn <span class="text-rose-500">*</span>
        </label>
        <select
          id="honorMentorId"
          v-model="createForm.mentorId"
          class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
        >
          <option value="">Chọn cố vấn...</option>
          <option v-for="mentor in mentorOptions" :key="mentor.id" :value="mentor.id">
            {{ mentor.name }} ({{ mentor.email }})
          </option>
        </select>
        <p v-if="validationError.mentorId" class="mt-1 text-[11px] font-medium text-rose-600">
          {{ validationError.mentorId }}
        </p>
      </div>

      <div>
        <label for="honorTitle" class="mb-1.5 block text-xs font-semibold text-slate-700">
          Tiêu đề <span class="text-rose-500">*</span>
        </label>
        <input
          id="honorTitle"
          v-model="createForm.title"
          type="text"
          placeholder="Ví dụ: Cố vấn xuất sắc năm 2024"
          class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
        />
        <p v-if="validationError.title" class="mt-1 text-[11px] font-medium text-rose-600">
          {{ validationError.title }}
        </p>
      </div>

      <div>
        <label for="honorDescription" class="mb-1.5 block text-xs font-semibold text-slate-700">
          Mô tả
        </label>
        <textarea
          id="honorDescription"
          v-model="createForm.description"
          rows="3"
          placeholder="Mô tả chi tiết về lý do vinh danh..."
          class="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
        />
      </div>

      <div>
        <label for="honorDate" class="mb-1.5 block text-xs font-semibold text-slate-700">
          Ngày vinh danh <span class="text-rose-500">*</span>
        </label>
        <input
          id="honorDate"
          v-model="createForm.date"
          type="date"
          class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
        />
        <p v-if="validationError.date" class="mt-1 text-[11px] font-medium text-rose-600">
          {{ validationError.date }}
        </p>
      </div>

      <template #footer>
        <button
          type="button"
          :disabled="isSubmittingCreate"
          class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9] disabled:cursor-not-allowed disabled:opacity-40"
          @click="closeCreateModal"
        >
          Hủy
        </button>
        <button
          type="submit"
          :disabled="isSubmittingCreate"
          class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg bg-[#1E56D9] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {{ isSubmittingCreate ? 'Đang tạo...' : 'Tạo vinh danh' }}
        </button>
      </template>
    </AdminModal>
  </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useAdminMentorAssignmentsStore } from '@/modules/administration/stores/useAdminMentorAssignmentsStore';
import AdminPagination from '@/modules/administration/common/components/ui/AdminPagination.vue';
import AdminModal from '@/modules/administration/common/components/ui/AdminModal.vue';

defineProps({
  isLoading: {
    type: Boolean,
    default: false,
  },
  page: {
    type: Number,
    default: 1,
  },
  pageSize: {
    type: Number,
    default: 10,
  },
  rows: {
    type: Array,
    default: () => [],
  },
  total: {
    type: Number,
    default: 0,
  },
});

const emit = defineEmits(['update:page', 'update:pageSize', 'create', 'load']);

const mentorStore = useAdminMentorAssignmentsStore();

const createModal = reactive({
  isOpen: false,
});

const createForm = reactive({
  mentorId: '',
  title: '',
  description: '',
  date: '',
});

const validationError = reactive({
  mentorId: '',
  title: '',
  date: '',
});

const isSubmittingCreate = ref(false);

const mentorOptions = computed(() => {
  return (mentorStore.mentors || []).map((m) => ({
    id: m.id,
    name: m.name,
    email: m.email,
  }));
});

function formatDate(raw) {
  if (!raw) return '—';
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return '—';
  const pad2 = (n) => String(n).padStart(2, '0');
  const day = pad2(date.getDate());
  const month = pad2(date.getMonth() + 1);
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

function openCreateModal() {
  createForm.mentorId = '';
  createForm.title = '';
  createForm.description = '';
  createForm.date = formatDateForInput(new Date());
  validationError.mentorId = '';
  validationError.title = '';
  validationError.date = '';
  createModal.isOpen = true;
}

function closeCreateModal() {
  createModal.isOpen = false;
  createForm.mentorId = '';
  createForm.title = '';
  createForm.description = '';
  createForm.date = '';
}

function formatDateForInput(date) {
  const pad2 = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

async function handleCreateSubmit() {
  validationError.mentorId = '';
  validationError.title = '';
  validationError.date = '';

  let hasError = false;
  if (!createForm.mentorId) {
    validationError.mentorId = 'Vui lòng chọn cố vấn.';
    hasError = true;
  }
  if (!createForm.title.trim()) {
    validationError.title = 'Vui lòng nhập tiêu đề.';
    hasError = true;
  }
  if (!createForm.date) {
    validationError.date = 'Vui lòng chọn ngày vinh danh.';
    hasError = true;
  }
  if (hasError) return;

  isSubmittingCreate.value = true;
  try {
    await emit('create', {
      mentorId: createForm.mentorId,
      title: createForm.title.trim(),
      description: createForm.description.trim(),
      date: createForm.date,
    });
    closeCreateModal();
  } finally {
    isSubmittingCreate.value = false;
  }
}
</script>