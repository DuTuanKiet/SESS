<template>
  <div class="space-y-5">
    <!-- Tiêu đề trang Nội dung Cổng thông tin (CMS) -->
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="min-w-0">
        <h1 class="text-[20px] font-bold tracking-tight text-[#0B2545]">Nội dung Cổng thông tin (CMS)</h1>
        <p class="mt-1 text-sm text-slate-500">
          Chỉnh sửa trực quan toàn bộ nội dung hiển thị trên trang công khai: Hero, Thể lệ, Về chúng tôi, Hỗ trợ,
          Tiêu chí, Liên hệ, Chân trang.
        </p>
      </div>
    </div>

    <div v-if="store.errorMessage" class="gov-panel border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700" role="alert">
      {{ store.errorMessage }}
    </div>

    <!-- Thanh chuyển 7 tab trực quan -->
    <AdminSubTabs
      :tabs="tabs"
      :active-key="activeTab"
      aria-label="Phân mục Nội dung Cổng thông tin"
      @update:active-key="activeTab = $event"
    />

    <AdminSmoothTabTransition>
      <!-- Tab 1: Trang chủ (Hero & Về SESS) -->
      <div v-if="activeTab === 'home'" key="tab-home" class="space-y-5">
        <SiteContentHeroSection :content="store.getContent('home')" :is-submitting="store.isSubmitting" @save="handleSave('home')" @reset="handleReset('home')" @view-public="openPublicPage('/')" />
        <SiteContentAboutSESSSection :content="store.getContent('home')" :is-submitting="store.isSubmitting" @save="handleSave('home')" @reset="handleReset('home')" @view-public="openPublicPage('/')" />
      </div>

      <!-- Tab 2: Thể lệ (/rules) -->
      <div v-else-if="activeTab === 'rules'" key="tab-rules" class="space-y-5">
        <SiteContentRulesSection :content="store.getContent('rules')" :is-submitting="store.isSubmitting" @save="handleSave('rules')" @reset="handleReset('rules')" @view-public="openPublicPage('/rules')" />
      </div>

      <!-- Tab 3: Về chúng tôi (/about) -->
      <div v-else-if="activeTab === 'about'" key="tab-about" class="space-y-5">
        <SiteContentAboutSection :content="store.getContent('about')" :is-submitting="store.isSubmitting" @save="handleSave('about')" @reset="handleReset('about')" @view-public="openPublicPage('/about')" />
      </div>

      <!-- Tab 4: Trung tâm hỗ trợ (/support) -->
      <div v-else-if="activeTab === 'support'" key="tab-support" class="space-y-5">
        <SiteContentSupportSection :content="store.getContent('support')" :is-submitting="store.isSubmitting" @save="handleSave('support')" @reset="handleReset('support')" @view-public="openPublicPage('/support')" />
      </div>

      <!-- Tab 5: Ghi chú Tiêu chí (/criteria) -->
      <div v-else-if="activeTab === 'criteria_notes'" key="tab-criteria" class="space-y-5">
        <SiteContentCriteriaNotesSection :content="store.getContent('criteria_notes')" :is-submitting="store.isSubmitting" @save="handleSave('criteria_notes')" @reset="handleReset('criteria_notes')" @view-public="openPublicPage('/criteria')" />
      </div>

      <!-- Tab 6: Thông tin Liên hệ (/contact) -->
      <div v-else-if="activeTab === 'contact_info'" key="tab-contact" class="space-y-5">
        <SiteContentContactInfoSection :content="store.getContent('contact_info')" :is-submitting="store.isSubmitting" @save="handleSave('contact_info')" @reset="handleReset('contact_info')" @view-public="openPublicPage('/contact')" />
      </div>

      <!-- Tab 7: Chân trang (Footer) -->
      <div v-else-if="activeTab === 'footer'" key="tab-footer" class="space-y-5">
        <SiteContentFooterSection :content="store.getContent('footer')" :is-submitting="store.isSubmitting" @save="handleSave('footer')" @reset="handleReset('footer')" @view-public="openPublicPage('/')" />
      </div>
    </AdminSmoothTabTransition>

    <!-- Modal xác nhận khôi phục mặc định -->
    <AdminModal
      v-if="resetConfirm.isOpen"
      :title="'Khôi phục nội dung mặc định'"
      :is-open="resetConfirm.isOpen"
      size="sm"
      @close="resetConfirm.isOpen = false"
      @confirm="executeReset"
    >
      <p class="text-sm text-slate-600">
        Bạn có chắc chắn muốn khôi phục nội dung mặc định CTUT cho <strong>{{ resetConfirm.keyLabel }}</strong>?
        Tất cả chỉnh sửa hiện tại sẽ bị ghi đè và không thể hoàn tác.
      </p>
      <template #footer>
        <button type="button" class="gov-btn-secondary" @click="resetConfirm.isOpen = false">Hủy</button>
        <button type="button" class="gov-btn-primary" :disabled="store.isSubmitting" @click="executeReset">
          {{ store.isSubmitting ? 'Đang khôi phục...' : 'Xác nhận khôi phục' }}
        </button>
      </template>
    </AdminModal>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAdminSiteContentStore } from '@/modules/administration/stores/useAdminSiteContentStore';
import AdminSubTabs from '@/modules/administration/common/components/ui/AdminSubTabs.vue';
import AdminSmoothTabTransition from '@/modules/administration/common/components/ui/AdminSmoothTabTransition.vue';
import AdminModal from '@/modules/administration/common/components/ui/AdminModal.vue';

// Sub-components for each tab
import SiteContentHeroSection from './components/siteContent/SiteContentHeroSection.vue';
import SiteContentAboutSESSSection from './components/siteContent/SiteContentAboutSESSSection.vue';
import SiteContentRulesSection from './components/siteContent/SiteContentRulesSection.vue';
import SiteContentAboutSection from './components/siteContent/SiteContentAboutSection.vue';
import SiteContentSupportSection from './components/siteContent/SiteContentSupportSection.vue';
import SiteContentCriteriaNotesSection from './components/siteContent/SiteContentCriteriaNotesSection.vue';
import SiteContentContactInfoSection from './components/siteContent/SiteContentContactInfoSection.vue';
import SiteContentFooterSection from './components/siteContent/SiteContentFooterSection.vue';

const router = useRouter();
const route = useRoute();
const store = useAdminSiteContentStore();

const tabs = [
  { key: 'home', label: 'Trang chủ (Hero & Về SESS)' },
  { key: 'rules', label: 'Thể lệ (/rules)' },
  { key: 'about', label: 'Về chúng tôi (/about)' },
  { key: 'support', label: 'Trung tâm hỗ trợ (/support)' },
  { key: 'criteria_notes', label: 'Ghi chú Tiêu chí (/criteria)' },
  { key: 'contact_info', label: 'Thông tin Liên hệ (/contact)' },
  { key: 'footer', label: 'Chân trang (Footer)' },
];

const activeTab = ref('home');

const resetConfirm = ref({ isOpen: false, key: '', keyLabel: '' });

const tabLabels = {
  home: 'Trang chủ (Hero & Về SESS)',
  rules: 'Thể lệ',
  about: 'Về chúng tôi',
  support: 'Trung tâm hỗ trợ',
  criteria_notes: 'Ghi chú Tiêu chí',
  contact_info: 'Thông tin Liên hệ',
  footer: 'Chân trang (Footer)',
};

function handleSave(key) {
  return (payload) => store.updateContent(key, payload);
}

function handleReset(key) {
  resetConfirm.value = { isOpen: true, key, keyLabel: tabLabels[key] };
}

async function executeReset() {
  const { key } = resetConfirm.value;
  if (!key) return;
  await store.resetContent(key);
  resetConfirm.value = { isOpen: false, key: '', keyLabel: '' };
}

function openPublicPage(path) {
  window.open(`${window.location.origin}${path}`, '_blank');
}

onMounted(async () => {
  await store.loadAll({ silent: true });
  const queryTab = route.query?.tab;
  if (queryTab && tabs.some((t) => t.key === queryTab)) {
    activeTab.value = queryTab;
  }
});
</script>