<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <button class="gov-btn-secondary" @click="$emit('back')">← Quay lại danh sách</button>
      <button class="gov-btn-secondary" :disabled="exporting || !detail?.sponsor?._id" @click="exportDetail">Xuất Excel hồ sơ (4 sheet)</button>
    </div>
    <AdminSubTabs :tabs="tabs.map((label) => ({ key: label, label }))" v-model:active-key="activeTab" />
    <p v-if="exportError" role="alert">{{ exportError }}</p>
    <p v-if="operationError" role="alert" class="text-sm text-red-700">{{ operationError }}</p>
    <p v-if="operationNotice" role="status" class="text-sm text-amber-800">{{ operationNotice }}</p>
    <div v-if="activeTab==='Thông tin chung'">
      <div class="gov-panel p-4">
        <div v-if="detail?.sponsor" class="mb-3 flex flex-wrap items-center gap-4">
          <SponsorAvatar :sponsor="detail.sponsor" large />
          <div>
            <h2 class="font-bold">{{ detail.sponsor.name }}</h2>
            <label class="mt-2 block text-sm">
              Tải hoặc thay logo
              <input type="file" accept="image/png,image/jpeg,image/webp" :disabled="uploadingLogo" class="mt-1 block" @change="uploadLogo" />
            </label>
            <p v-if="logoError" role="alert" class="text-sm text-red-700">{{ logoError }}</p>
          </div>
        </div>
        <p>MST: {{ detail?.sponsor?.taxCode }}</p>
        <p>Trạng thái: {{ detail?.sponsor?.partnershipStatus }}</p>
      </div>
    </div>
    <div v-else-if="activeTab==='Tài chính & Hiện vật'">
      <form v-if="detail?.sponsor" class="gov-panel mb-3 flex flex-wrap items-end gap-3 p-3" @submit.prevent="createFunding">
        <label class="grid gap-1 text-sm">Cuộc thi
          <select v-model="funding.competitionId" required class="rounded border px-2 py-1">
            <option value="">Chọn cuộc thi</option>
            <option v-for="item in competitions" :key="item._id" :value="item._id">{{ item.name }}</option>
          </select>
        </label>
        <label class="grid gap-1 text-sm">Năm tài trợ
          <input v-model.number="funding.year" type="number" required min="1900" max="2100" class="w-28 rounded border px-2 py-1" />
        </label>
        <label class="grid gap-1 text-sm">Cam kết (VNĐ)
          <input v-model.number="funding.committedCash" type="number" required min="0" step="1" class="w-40 rounded border px-2 py-1" />
        </label>
        <button class="gov-btn-primary" :disabled="saving">Thêm đợt tài trợ</button>
      </form>
      <table class="w-full text-sm border">
        <thead><tr><th class="border px-2">Năm</th><th class="border px-2">Cuộc thi</th><th class="border px-2">Cam kết</th><th class="border px-2">Thực nhận</th></tr></thead>
        <tbody>
          <tr v-for="sc in (detail?.sponsorCompetitions||[])" :key="sc._id">
            <td class="border px-2">{{ sc.year }}</td>
            <td class="border px-2">{{ sc.competitionId?.name || sc.competitionId?.code }}</td>
            <td class="border px-2">{{ sc.committedCash }}</td>
            <td class="border px-2">
              <form class="flex flex-wrap items-center gap-2" @submit.prevent="saveReceipt(sc, $event)">
                <input name="receivedCash" type="number" required min="0" step="1" :value="sc.receivedCash"
                  :aria-label="'Tiền thực nhận: ' + (sc.competitionId?.name || sc.year)" class="w-32 rounded border px-2 py-1" />
                <button class="gov-btn-secondary" :disabled="saving || sc.disbursementStatus === 'CANCELLED'">Lưu thực nhận</button>
              </form>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-if="downloadError" role="alert">{{ downloadError }}</p>
      <div v-for="sc in detail?.sponsorCompetitions || []" :key="sc._id">
        <label class="my-2 block text-sm">Tải chứng từ cho {{ sc.competitionId?.name || sc.year }}
          <input type="file" class="mt-1 block" :disabled="saving" @change="addDocument(sc._id, $event)" />
        </label>
        <button
          v-for="item in sc.documents || []"
          :key="item._id"
          class="gov-btn-secondary"
          :disabled="downloading"
          @click="downloadDocument(sc._id, item)"
        >{{ item.name || 'Tải tài liệu' }}</button>
      </div>
    </div>
    <div v-else-if="activeTab==='Quyền lợi & Nghiệm thu'">
      <div v-for="d in (detail?.deliverables||[])" :key="d._id" class="border p-2 mb-1">{{ d.benefitName }} - {{ d.status }}</div>
    </div>
    <div v-else-if="activeTab==='Lịch sử đồng hành & Vinh danh'">
      <div class="gov-panel p-4">
        <p>Số năm: {{ detail?.yearsOfPartnership }}</p>
        <p>Tổng cam kết: {{ detail?.totalCommittedCash }}</p>
        <p>Tổng thực nhận: {{ detail?.totalReceivedCash }}</p>
        <p>Tổng hiện vật: {{ detail?.totalInKindValue }}</p>
      </div>
    </div>
    <div v-else>
      <form v-if="detail?.sponsor" class="gov-panel mb-3 space-y-2 p-3" @submit.prevent="addContact">
        <label class="block text-sm">Nội dung trao đổi
          <textarea v-model.trim="contactSummary" required maxlength="2000" rows="3" class="mt-1 block w-full rounded border px-2 py-1"></textarea>
        </label>
        <button class="gov-btn-primary" :disabled="saving || !contactSummary">Lưu trao đổi</button>
      </form>
      <p v-if="!detail?.contactLogs?.length" class="text-sm text-slate-600">Chưa có trao đổi được ghi nhận.</p>
      <div v-for="log in (detail?.contactLogs||[])" :key="log._id" class="border p-2 mb-1">{{ log.summary }}</div>
    </div>
  </div>
</template>
<script setup>
import { ref, watch } from 'vue';
import { sponsorService } from '../../services/sponsorService';
import AdminSubTabs from '../../common/components/ui/AdminSubTabs.vue';
import SponsorAvatar from '@/components/common/SponsorAvatar.vue';

const props = defineProps({ detail: Object, competitions: { type: Array, default: () => [] }, sponsorId: String });
const emit = defineEmits(['back', 'updated']);
const activeTab = ref('Thông tin chung');
const tabs = ['Thông tin chung', 'Tài chính & Hiện vật', 'Quyền lợi & Nghiệm thu', 'Lịch sử đồng hành & Vinh danh', 'Lịch sử trao đổi'];

const downloadError = ref('');
const downloading = ref(false);
const uploadingLogo = ref(false);
const logoError = ref('');
const saving = ref(false);
const operationError = ref('');
const operationNotice = ref('');
const contactSummary = ref('');
const newFunding = () => ({ competitionId: '', year: new Date().getFullYear(), committedCash: 0 });
const funding = ref(newFunding());
watch(() => props.sponsorId, () => {
  funding.value = newFunding();
  contactSummary.value = '';
  operationError.value = '';
  operationNotice.value = '';
});

async function saveOperation(action) {
  const id = props.sponsorId;
  if (!id || saving.value) return;
  saving.value = true;
  operationError.value = '';
  operationNotice.value = '';
  try {
    await action(id);
    emit('updated', id);
  } catch (error) {
    operationError.value = error.response?.data?.message || 'Không lưu được hồ sơ nhà tài trợ.';
  } finally {
    saving.value = false;
  }
}

const createFunding = () => saveOperation(async (sponsorId) => {
  await sponsorService.createCompetition({ sponsorId, ...funding.value });
  funding.value = newFunding();
});
function saveReceipt(relation, event) {
  const value = new FormData(event.currentTarget).get('receivedCash');
  return saveOperation(async () => {
    const result = await sponsorService.updateDisbursement(relation._id, Number(value));
    if (result.data?.warning) operationNotice.value = 'Tiền thực nhận vượt mức cam kết.';
  });
}
async function addDocument(id, event) {
  const input = event.target;
  const file = input.files?.[0];
  if (file) await saveOperation(() => sponsorService.uploadDocument(file, id));
  input.value = '';
}
const addContact = () => saveOperation(async (id) => {
  await sponsorService.createContactLog(id, { summary: contactSummary.value });
  contactSummary.value = '';
});

async function uploadLogo(event) {
  const input = event.target;
  const file = input.files?.[0];
  const id = props.detail?.sponsor?._id;
  if (!file || !id || uploadingLogo.value) return;
  uploadingLogo.value = true;
  logoError.value = '';
  try {
    await sponsorService.uploadLogo(file, id);
    emit('updated', id);
  } catch (error) {
    logoError.value = error.response?.data?.message || 'Không tải được logo.';
  } finally {
    input.value = '';
    uploadingLogo.value = false;
  }
}

async function downloadDocument(competitionId, item) {
  downloadError.value = '';
  downloading.value = true;
  try {
    const res = await sponsorService.downloadDocument(competitionId, item._id);
    const url = URL.createObjectURL(res.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = item.name || 'tai-lieu';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    downloadError.value = 'Không tải được tài liệu tài trợ.';
  } finally {
    downloading.value = false;
  }
}

const exportError = ref('');
const exporting = ref(false);
async function exportDetail() {
  const id = props.detail?.sponsor?._id;
  if (!id || exporting.value) return;
  exporting.value = true;
  exportError.value = '';
  try {
    const response = await sponsorService.exportDetail(id);
    const url = URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sponsor_' + id + '.xlsx';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    exportError.value = 'Không xuất được hồ sơ nhà tài trợ.';
  } finally {
    exporting.value = false;
  }
}
</script>
