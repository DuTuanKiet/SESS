<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-opacity duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="isOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="broadcastModalTitle"
        @click.self="handleClose"
      >
        <div class="w-full max-w-3xl overflow-hidden rounded-md bg-white shadow-2xl transition-all">
          <div class="flex items-start justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h3 id="broadcastModalTitle" class="text-base font-bold text-[#0B2545]">
                Ban hành thông báo hệ thống
              </h3>
              <p class="mt-0.5 text-xs text-slate-500">
                Soạn thảo và phát thông báo chính thức tới nhóm người dùng trên Cổng thông tin SESS-CTUT
              </p>
            </div>
            <button
              type="button"
              class="-mr-1 cursor-pointer rounded px-2 text-xl leading-none text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Đóng"
              @click="handleClose"
            >
              ×
            </button>
          </div>

          <form class="no-scrollbar max-h-[72vh] space-y-4 overflow-y-auto px-6 py-5" @submit.prevent="handleSubmit">
            <!-- 4 mẫu soạn nhanh -->
            <div>
              <label class="mb-1.5 block text-xs font-semibold text-slate-700">Mẫu soạn nhanh hành chính</label>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  v-for="tpl in templates"
                  :key="tpl.key"
                  type="button"
                  class="gov-btn-secondary justify-start text-left text-xs whitespace-normal"
                  @click="applyTemplate(tpl)"
                >
                  {{ tpl.label }}
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label for="broadcastCategory" class="mb-1.5 block text-xs font-semibold text-slate-700">Phân loại</label>
                <select id="broadcastCategory" v-model="form.category" class="gov-input">
                  <option v-for="opt in categoryOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
                </select>
              </div>
              <div>
                <label for="broadcastSeverity" class="mb-1.5 block text-xs font-semibold text-slate-700">Mức độ</label>
                <select id="broadcastSeverity" v-model="form.severity" class="gov-input">
                  <option v-for="opt in severityOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
                </select>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label for="broadcastIssuer" class="mb-1.5 block text-xs font-semibold text-slate-700">Đơn vị ban hành</label>
                <input id="broadcastIssuer" v-model="form.issuer" type="text" maxlength="160" class="gov-input" />
              </div>
              <div>
                <label for="broadcastRole" class="mb-1.5 block text-xs font-semibold text-slate-700">Đối tượng nhận</label>
                <select id="broadcastRole" v-model="form.recipientRole" class="gov-input">
                  <option v-for="opt in recipientOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
                </select>
              </div>
            </div>

            <div>
              <label for="broadcastTitle" class="mb-1.5 block text-xs font-semibold text-slate-700">
                Tiêu đề thông báo <span class="text-rose-500">*</span>
              </label>
              <input
                id="broadcastTitle"
                v-model="form.title"
                type="text"
                maxlength="200"
                placeholder="Nhập tiêu đề thông báo..."
                class="gov-input"
              />
            </div>

            <div>
              <label class="mb-2 flex items-center gap-2 text-xs">
                <input v-model="form.isPinned" type="checkbox" /> Ghim trong hộp thông báo người nhận
              </label>
              <label for="broadcastMessage" class="mb-1.5 block text-xs font-semibold text-slate-700">
                Nội dung chi tiết <span class="text-rose-500">*</span>
              </label>
              <textarea
                id="broadcastMessage"
                v-model="form.message"
                rows="5"
                maxlength="1000"
                placeholder="Nhập nội dung thông báo gửi đến người dùng..."
                class="gov-input resize-none leading-relaxed"
              ></textarea>
            </div>

            <!-- Xem trước bản hiển thị -->
            <div>
              <label class="mb-1.5 block text-xs font-semibold text-slate-700">Xem trước bản hiển thị</label>
              <div class="rounded-md border border-[#CFD8E3] bg-[#F8FAFC] p-4">
                <div class="mx-auto max-w-xl rounded-sm border border-[#E2E8F0] bg-white p-5 shadow-sm">
                  <p class="text-center text-[11px] font-bold uppercase tracking-wide text-[#0B2545]">
                    TRƯỜNG ĐẠI HỌC KỸ THUẬT - CÔNG NGHỆ CẦN THƠ
                  </p>
                  <p class="text-center text-[11px] text-slate-600">{{ form.issuer || 'Ban Tổ chức Cuộc thi SESS-CTUT' }}</p>
                  <div class="my-3 border-t border-[#E2E8F0]"></div>
                  <div class="flex items-center justify-between gap-2">
                    <span class="notif-type-tag" :class="previewTagClass">{{ previewCategoryLabel }}</span>
                    <span class="text-[11px] text-slate-500 tabular-nums">{{ todayLabel }}</span>
                  </div>
                  <h4 class="mt-2 text-sm font-bold text-[#0B2545]">{{ form.title || 'Tiêu đề thông báo' }}</h4>
                  <p class="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-slate-700">
                    {{ form.message || 'Nội dung chi tiết của thông báo sẽ hiển thị tại đây.' }}
                  </p>
                </div>
              </div>
            </div>

            <section aria-label="Đợt phát gần đây" class="space-y-2 rounded border border-slate-200 p-3">
              <h4 class="text-sm font-semibold text-[#0B2545]">Đợt phát gần đây</h4>
              <p v-if="broadcastError" role="alert" class="text-sm text-red-700">{{ broadcastError }}</p>
              <p v-else-if="broadcastLoading" role="status" class="text-sm text-slate-600">Đang tải đợt phát…</p>
              <p v-else-if="!broadcasts.length" class="text-sm text-slate-600">Chưa có đợt phát mới để quản lý.</p>
              <div v-for="item in broadcasts" :key="item._id" class="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 text-sm">
                <span>{{ item.title }} · {{ item.recipientCount }} người nhận</span>
                <button type="button" class="gov-btn-secondary shrink-0" :disabled="Boolean(pinning)" @click="toggleBroadcastPin(item)">
                  {{ item.isPinned ? 'Bỏ ghim' : 'Ghim' }}
                </button>
              </div>
            </section>
            <div class="flex justify-end gap-2 border-t border-slate-100 bg-[#F8FAFC] -mx-6 -mb-5 px-6 py-3">
              <button
                type="button"
                class="gov-btn-secondary"
                @click="handleClose"
              >
                Hủy
              </button>
              <button
                type="submit"
                :disabled="isSubmitting"
                class="gov-btn-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                {{ isSubmitting ? 'Đang ban hành...' : 'Ban hành thông báo' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { adminService } from '../../services/adminService';

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false,
  },
  isSubmitting: {
    type: Boolean,
    default: false,
  },
  roleOptions: {
    type: Object,
    default: () => ({}),
  },
});

const emit = defineEmits(['close', 'submit']);
const broadcasts = ref([]);
const broadcastLoading = ref(false);
const broadcastError = ref('');
const pinning = ref('');

async function loadBroadcasts() {
  broadcastLoading.value = true;
  broadcastError.value = '';
  try {
    const result = await adminService.listNotificationBroadcasts();
    broadcasts.value = result?.data ?? [];
  } catch {
    broadcastError.value = 'Không tải được danh sách đợt phát.';
  } finally {
    broadcastLoading.value = false;
  }
}

async function toggleBroadcastPin(item) {
  if (pinning.value) return;
  pinning.value = item._id;
  broadcastError.value = '';
  try {
    await adminService.setNotificationBroadcastPin(item._id, !item.isPinned);
    await loadBroadcasts();
  } catch {
    broadcastError.value = 'Không lưu được trạng thái ghim của đợt phát.';
  } finally {
    pinning.value = '';
  }
}

const categoryOptions = [
  { value: 'general', label: 'Thông báo chung' },
  { value: 'schedule', label: 'Lịch trình & Thời hạn' },
  { value: 'supplement', label: 'Yêu cầu bổ sung hồ sơ' },
  { value: 'result', label: 'Công bố kết quả' },
];

const severityOptions = [
  { value: 'normal', label: 'Thông thường' },
  { value: 'important', label: 'Quan trọng' },
  { value: 'urgent', label: 'Khẩn' },
];

const recipientOptions = [
  { value: 'ALL', label: 'Toàn hệ thống' },
  { value: 'student', label: 'Sinh viên' },
  { value: 'mentor', label: 'Giảng viên cố vấn' },
  { value: 'judge', label: 'Ban Giám khảo' },
];

const templates = [
  {
    key: 'deadline',
    label: 'Thông báo hạn nộp hồ sơ',
    category: 'schedule',
    severity: 'important',
    title: 'Thông báo hạn nộp hồ sơ dự án Cuộc thi SESS-CTUT',
    message:
      'Ban Tổ chức Cuộc thi SESS-CTUT thông báo thời hạn cuối cùng tiếp nhận hồ sơ dự án là 17:00 ngày [DD/MM/YYYY].\n\nĐề nghị các nhóm hoàn thiện đầy đủ bài viết, poster và phiếu đánh giá theo mẫu quy định, nộp trực tuyến trên hệ thống trước thời hạn nêu trên. Hồ sơ nộp sau thời hạn sẽ không được xem xét.\n\nTrân trọng.',
  },
  {
    key: 'training',
    label: 'Thông báo lịch tập huấn & cố vấn',
    category: 'schedule',
    severity: 'normal',
    title: 'Thông báo lịch tập huấn và cố vấn dự án SESS-CTUT',
    message:
      'Ban Tổ chức thông báo lịch tập huấn và cố vấn dành cho các nhóm tham gia Cuộc thi SESS-CTUT như sau:\n\nThời gian: [DD/MM/YYYY], [HH:mm].\nĐịa điểm: [Phòng/Hội trường - Cơ sở đào tạo].\nNội dung: Hướng dẫn hoàn thiện mô hình khởi nghiệp và kỹ năng thuyết trình.\n\nĐề nghị các nhóm và Giảng viên cố vấn bố trí thời gian tham dự đầy đủ, đúng giờ.\n\nTrân trọng.',
  },
  {
    key: 'final',
    label: 'Thông báo lịch thuyết trình vòng Chung kết',
    category: 'schedule',
    severity: 'important',
    title: 'Thông báo lịch thuyết trình vòng Chung kết Cuộc thi SESS-CTUT',
    message:
      'Ban Tổ chức thông báo lịch thuyết trình vòng Chung kết Cuộc thi SESS-CTUT được tổ chức vào [DD/MM/YYYY] tại [Địa điểm].\n\nMỗi nhóm có [Số] phút trình bày và [Số] phút phản biện trước Ban Giám khảo. Đề nghị các nhóm chuẩn bị đầy đủ tài liệu, thiết bị trình chiếu và có mặt trước giờ thi 30 phút để ổn định.\n\nTrân trọng.',
  },
  {
    key: 'result',
    label: 'Thông báo công bố kết quả xét giải',
    category: 'result',
    severity: 'normal',
    title: 'Thông báo công bố kết quả xét giải Cuộc thi SESS-CTUT',
    message:
      'Ban Tổ chức trân trọng công bố kết quả xét giải Cuộc thi Khởi nghiệp Đổi mới Sáng tạo Sinh viên SESS-CTUT năm [Năm].\n\nDanh sách các dự án đạt giải được đăng tải trên Cổng thông tin của Trường. Đề nghị các nhóm đạt giải theo dõi thông báo để nhận giấy chứng nhận và phần thưởng theo quy định.\n\nXin chúc mừng và cảm ơn các nhóm đã tham gia.\n\nTrân trọng.',
  },
];

const form = reactive({
  category: 'general',
  severity: 'normal',
  issuer: 'Ban Tổ chức Cuộc thi SESS-CTUT',
  recipientRole: 'ALL',
  isPinned: false,
  title: '',
  message: '',
});

const severityToType = { normal: 'info', important: 'warning', urgent: 'error' };

const previewCategoryLabel = computed(
  () => categoryOptions.find((opt) => opt.value === form.category)?.label || 'Thông báo chung',
);

const previewTagClass = computed(() => {
  if (form.severity === 'urgent') return 'notif-type-tag--urgent';
  if (form.category === 'schedule') return 'notif-type-tag--deadline';
  if (form.category === 'result') return 'notif-type-tag--success';
  return 'notif-type-tag--system';
});

const todayLabel = computed(() => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
});

watch(
  () => props.isOpen,
  (opened) => {
    if (opened) {
      form.category = 'general';
      form.severity = 'normal';
      form.issuer = 'Ban Tổ chức Cuộc thi SESS-CTUT';
      form.recipientRole = 'ALL';
      form.isPinned = false;
      form.title = '';
      form.message = '';
      loadBroadcasts();
    }
  }, { immediate: true },
);

function applyTemplate(tpl) {
  form.category = tpl.category;
  form.severity = tpl.severity;
  form.title = tpl.title;
  form.message = tpl.message;
}

function handleClose() {
  if (props.isSubmitting) return;
  emit('close');
}

function handleSubmit() {
  const cleanTitle = form.title.trim();
  const cleanMessage = form.message.trim();
  if (!cleanTitle || !cleanMessage) return;
  emit('submit', {
    recipientRole: form.recipientRole,
    isPinned: form.isPinned,
    title: cleanTitle,
    message: cleanMessage,
    type: severityToType[form.severity] || 'info',
    category: form.category,
    severity: form.severity,
    issuer: form.issuer.trim(),
  });
}

function handleEscapeKey(event) {
  if (event.key === 'Escape' && props.isOpen) {
    handleClose();
  }
}

onMounted(() => document.addEventListener('keydown', handleEscapeKey));
onBeforeUnmount(() => document.removeEventListener('keydown', handleEscapeKey));
</script>
