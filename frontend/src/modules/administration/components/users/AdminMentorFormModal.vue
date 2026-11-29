<template>
  <Teleport to="body">
    <div v-if="isOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm" @click.self="emit('close')">
      <div class="w-full max-w-2xl bg-white rounded-md shadow-xl overflow-hidden">
        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 class="text-lg font-semibold text-slate-900">
            {{ mentor ? 'Chỉnh sửa giảng viên cố vấn' : 'Thêm giảng viên cố vấn mới' }}
          </h3>
          <button type="button" class="text-slate-400 hover:text-slate-600 text-xl leading-none" @click="emit('close')">×</button>
        </div>

        <form @submit.prevent="handleSubmit" class="p-5 space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Họ và tên <span class="text-rose-500">*</span></label>
              <input
                type="text"
                v-model="form.fullName"
                class="input-field"
                placeholder="Nguyễn Văn A"
                required
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Mã giảng viên</label>
              <input
                type="text"
                v-model="form.staffCode"
                class="input-field"
                placeholder="GV001"
                maxlength="20"
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Email <span class="text-rose-500">*</span></label>
              <input
                type="email"
                v-model="form.email"
                class="input-field"
                placeholder="gv@ctuet.edu.vn"
                required
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Số điện thoại</label>
              <input
                type="tel"
                v-model="form.phone"
                class="input-field"
                placeholder="0912345678"
              />
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-medium text-slate-700 mb-1">Khoa / Đơn vị <span class="text-rose-500">*</span></label>
              <select v-model="form.faculty" class="input-field" required>
                <option value="">Chọn khoa / đơn vị</option>
                <option v-for="fac in facultyOptions" :key="fac" :value="fac">{{ fac }}</option>
              </select>
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-medium text-slate-700 mb-1">Chuyên môn / Lĩnh vực hướng dẫn</label>
              <div class="flex flex-wrap gap-2">
                <input
                  type="text"
                  v-model="newExpertise"
                  @keyup.enter="addExpertise"
                  class="input-field flex-1 min-w-[200px]"
                  placeholder="Nhập chuyên môn, nhấn Enter để thêm"
                />
              </div>
              <div class="flex flex-wrap gap-1.5 mt-2">
                <span
                  v-for="(exp, idx) in form.expertise"
                  :key="idx"
                  class="inline-flex items-center gap-1 gov-tag"
                >
                  {{ exp }}
                  <button type="button" class="ml-1 text-slate-500 hover:text-rose-500" @click="removeExpertise(idx)">×</button>
                </span>
              </div>
              <p class="text-[11px] text-slate-400 mt-1">Nhấn Enter sau mỗi chuyên môn để thêm vào danh sách</p>
            </div>
          </div>

          <div class="pt-2 border-t border-slate-100 flex justify-end gap-2">
            <button type="button" class="gov-btn-secondary" @click="emit('close')">Hủy</button>
            <button type="submit" class="gov-btn-primary" :disabled="isSubmitting">
              {{ isSubmitting ? 'Đang lưu...' : (mentor ? 'Cập nhật' : 'Thêm giảng viên') }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
  isOpen: Boolean,
  mentor: { type: Object, default: null },
  facultyOptions: { type: Array, default: () => [] },
  isSubmitting: Boolean,
});

const emit = defineEmits(['close', 'submit']);

const form = ref({
  fullName: '',
  staffCode: '',
  email: '',
  phone: '',
  faculty: '',
  expertise: [],
});

const newExpertise = ref('');

function addExpertise() {
  const val = newExpertise.value.trim();
  if (val && !form.value.expertise.includes(val)) {
    form.value.expertise.push(val);
    newExpertise.value = '';
  }
}

function removeExpertise(idx) {
  form.value.expertise.splice(idx, 1);
}

function resetForm() {
  form.value = {
    fullName: '',
    staffCode: '',
    email: '',
    phone: '',
    faculty: '',
    expertise: [],
  };
  newExpertise.value = '';
}

function handleSubmit() {
  if (!form.value.fullName || !form.value.email || !form.value.faculty) return;
  emit('submit', { ...form.value });
  resetForm();
}

watch(
  () => props.mentor,
  (newMentor) => {
    if (newMentor) {
      form.value = {
        fullName: newMentor.fullName || newMentor.name || '',
        staffCode: newMentor.staffCode || newMentor.code || '',
        email: newMentor.email || '',
        phone: newMentor.phone || '',
        faculty: newMentor.faculty || newMentor.unit || '',
        expertise: [...(newMentor.expertise || newMentor.fields || [])],
      };
    } else {
      resetForm();
    }
  },
  { immediate: true }
);

watch(
  () => props.isOpen,
  (open) => {
    if (!open) resetForm();
  }
);
</script>