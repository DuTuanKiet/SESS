import { defineStore } from 'pinia';
import { sponsorService } from '../services/sponsorService';

export const useAdminSponsorsStore = defineStore('adminSponsors', {
  state: () => ({ loading: false, items: [], selected: null, detail: null }),
  actions: {
    async fetchList(params) {
      this.loading = true;
      try { const res = await sponsorService.list(params); this.items = res?.data?.data ?? res?.data ?? []; }
      finally { this.loading = false; }
    },
    async fetchDetail(id) {
      this.loading = true;
      try { const res = await sponsorService.getById(id); this.detail = res?.data?.data ?? res?.data ?? null; }
      finally { this.loading = false; }
    },
  },
});
export default useAdminSponsorsStore;
