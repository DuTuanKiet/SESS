import { defineStore } from 'pinia';
import { sponsorService } from '../services/sponsorService';

export const useAdminSponsorsStore = defineStore('adminSponsors', {
  state: () => ({ loading: false, listLoading: false, listRequest: 0, items: [], meta: null, selected: null, detail: null }),
  actions: {
    async fetchList(params) {
      const request = ++this.listRequest;
      this.listLoading = true;
      try {
        const res = await sponsorService.list(params);
        if (request === this.listRequest) {
          this.items = res?.data?.data ?? [];
          this.meta = res?.data?.meta ?? null;
          return true;
        }
      } catch (error) {
        if (request === this.listRequest) throw error;
      } finally {
        if (request === this.listRequest) this.listLoading = false;
      }
      return false;
    },
    async fetchDetail(id) {
      this.loading = true;
      this.selected = id;
      this.detail = null;
      try { const res = await sponsorService.getById(id); if (this.selected === id) this.detail = res?.data?.data ?? res?.data ?? null; }
      finally { if (this.selected === id) this.loading = false; }
    },
  },
});
export default useAdminSponsorsStore;
