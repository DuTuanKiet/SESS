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

          <!-- Thông tin Định danh, Học hàm/Học vị & Kế toán -->
          <div class="pt-3 border-t border-slate-100">
            <div
              class="flex items-center justify-between px-0 cursor-pointer border-b border-slate-200 hover:bg-slate-50 transition"
              @click="mentorExtraOpen = !mentorExtraOpen"
            >
              <span class="text-xs font-semibold text-slate-700">
                Thông tin Định danh, Học hàm/Học vị &amp; Kế toán
              </span>
              <span
                class="inline-flex items-center gap-1 text-[10px] text-slate-400 transition-transform"
                :class="mentorExtraOpen ? 'rotate-180' : ''"
              >
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                </svg>
              </span>
            </div>
            <div v-show="mentorExtraOpen" class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 px-0 pt-2 pb-3">
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Ngày sinh</label>
                <input
                  type="date"
                  v-model="form.dateOfBirth"
                  class="input-field"
                />
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Giới tính</label>
                <select v-model="form.gender" class="input-field">
                  <option value="">— Chọn —</option>
                  <option value="Nam">Nam</option>
                  <option value="Nữ">Nữ</option>
                  <option value="Khác">Khác</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Số Căn cước / CMND</label>
                <input
                  type="text"
                  v-model="form.citizenId"
                  class="input-field font-mono text-xs"
                  placeholder="VD: 001234567890"
                />
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Học hàm</label>
                <input
                  type="text"
                  v-model="form.academicTitle"
                  class="input-field"
                  placeholder="VD: PGS.TS"
                />
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Học vị</label>
                <input
                  type="text"
                  v-model="form.academicDegree"
                  class="input-field"
                  placeholder="VD: Thạc sĩ, Tiến sĩ"
                />
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Mã số thuế</label>
                <input
                  type="text"
                  v-model="form.taxCode"
                  class="input-field font-mono text-xs"
                  placeholder="VD: 0123456789"
                />
              </div>
              <div class="sm:col-span-2 lg:col-span-3">
                <label class="block text-xs font-medium text-slate-700 mb-1">Tài khoản ngân hàng</label>
                <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label class="block text-[11px] font-medium text-slate-500 uppercase mb-1">
                      Số tài khoản
                    </label>
                    <input
                      type="text"
                      v-model="form.bankAccountNumber"
                      class="input-field font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label class="block text-[11px] font-medium text-slate-500 uppercase mb-1">
                      Tên ngân hàng
                    </label>
                    <input
                      type="text"
                      v-model="form.bankName"
                      class="input-field"
                    />
                  </div>
                  <div>
                    <label class="block text-[11px] font-medium text-slate-500 uppercase mb-1">
                      Chi nhánh
                    </label>
                    <input
                      type="text"
                      v-model="form.bankBranch"
                      class="input-field"
                    />
                  </div>
                  <div>
                    <label class="block text-[11px] font-medium text-slate-500 uppercase mb-1">
                      Chủ tài khoản
                    </label>
                    <input
                      type="text"
                      v-model="form.accountHolderName"
                      class="input-field"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Trường bổ sung -->
          <div class="pt-3 border-t border-slate-100">
            <div
              class="flex items-center justify-between cursor-pointer border-b border-slate-200 hover:bg-slate-50 transition"
              @click="mentorDynamicOpen = !mentorDynamicOpen"
            >
              <span class="text-xs font-semibold text-slate-700">Trường bổ sung (từ Excel)</span>
              <span
                class="inline-flex items-center gap-1 text-[10px] text-slate-400 transition-transform"
                :class="mentorDynamicOpen ? 'rotate-180' : ''"
              >
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                </svg>
              </span>
            </div>
            <div v-show="mentorDynamicOpen" class="pt-2 pb-3 space-y-2">
              <div
                v-for="(field, idx) in mentorExtraFieldsList"
                :key="idx"
                class="flex flex-wrap items-center gap-2"
              >
                <input
                  type="text"
                  v-model="field.key"
                  placeholder="Tên trường"
                  class="flex-1 min-w-[120px] input-field text-xs"
                />
                <input
                  type="text"
                  v-model="field.value"
                  placeholder="Giá trị"
                  class="flex-1 min-w-[140px] input-field text-xs"
                />
                <button
                  type="button"
                  class="text-[10px] text-rose-600 hover:text-rose-800 underline px-1"
                  @click="mentorExtraFieldsList.splice(idx, 1)"
                >
                  Xoá
                </button>
              </div>
              <button
                type="button"
                class="text-[10px] font-semibold text-[#1E56D9] hover:underline px-1"
                @click="mentorExtraFieldsList.push({ key: '', value: '' })"
              >
                + Thêm trường bổ sung
              </button>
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
import { reactive, ref, watch } from 'vue';

const props = defineProps({
  isOpen: Boolean,
  mentor: { type: Object, default: null },
  facultyOptions: { type: Array, default: () => [] },
  isSubmitting: Boolean,
});

const emit = defineEmits(['close', 'submit']);

const mentorExtraOpen = ref(false);
const mentorDynamicOpen = ref(false);
const mentorExtraFieldsList = reactive([]);

const form = reactive({
  fullName: '',
  staffCode: '',
  email: '',
  phone: '',
  faculty: '',
  expertise: [],
  dateOfBirth: '',
  gender: '',
  citizenId: '',
  academicTitle: '',
  academicDegree: '',
  taxCode: '',
  bankAccountNumber: '',
  bankName: '',
  bankBranch: '',
  accountHolderName: '',
});

const newExpertise = ref('');

function addExpertise() {
  const val = newExpertise.value.trim();
  if (val && !form.expertise.includes(val)) {
    form.expertise.push(val);
    newExpertise.value = '';
  }
}

function removeExpertise(idx) {
  form.expertise.splice(idx, 1);
}

function resetForm() {
  form.fullName = '';
  form.staffCode = '';
  form.email = '';
  form.phone = '';
  form.faculty = '';
  form.expertise = [];
  form.dateOfBirth = '';
  form.gender = '';
  form.citizenId = '';
  form.academicTitle = '';
  form.academicDegree = '';
  form.taxCode = '';
  form.bankAccountNumber = '';
  form.bankName = '';
  form.bankBranch = '';
  form.accountHolderName = '';
  mentorExtraFieldsList.length = 0;
  newExpertise.value = '';
}

function handleSubmit() {
  if (!form.fullName || !form.email || !form.faculty) return;
  const extraFields = {};
  const extraFieldLabels = {};
  for (const field of mentorExtraFieldsList) {
    const key = String(field.key || '').trim();
    if (!key) continue;
    extraFields[key] = field.value;
    extraFieldLabels[key] = String(field.label || key);
  }
  emit('submit', {
    ...form,
    extraFields,
    extraFieldLabels,
  });
  resetForm();
}

watch(
  () => props.mentor,
  (newMentor) => {
    if (newMentor) {
      form.fullName = newMentor.fullName || newMentor.name || '';
      form.staffCode = newMentor.staffCode || newMentor.code || '';
      form.email = newMentor.email || '';
      form.phone = newMentor.phone || '';
      form.faculty = newMentor.faculty || newMentor.unit || '';
      form.expertise = [...(newMentor.expertise || newMentor.fields || [])];
      form.dateOfBirth = newMentor.dateOfBirth || '';
      form.gender = newMentor.gender || '';
      form.citizenId = newMentor.citizenId || '';
      form.academicTitle = newMentor.academicTitle || '';
      form.academicDegree = newMentor.academicDegree || '';
      form.taxCode = newMentor.taxCode || '';
      form.bankAccountNumber = newMentor.bankAccountNumber || '';
      form.bankName = newMentor.bankName || '';
      form.bankBranch = newMentor.bankBranch || '';
      form.accountHolderName = newMentor.accountHolderName || '';
      mentorExtraFieldsList.length = 0;
      const ef = newMentor.extraFields || {};
      const labels = newMentor.extraFieldLabels || {};
      for (const key of Object.keys(ef)) {
        mentorExtraFieldsList.push({
          key,
          label: String(labels[key] || key),
          value: String(ef[key] ?? ''),
        });
      }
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