import { defineStore } from 'pinia';
import { statisticsService } from '../services/statisticsService';

export const useAdminStatisticsStore = defineStore('adminStatistics', {
  state: () => ({ overview: null, rows: [], sponsorRanking: [], loading: false, error: '', requestId: 0 }),
  actions: {
    async fetchReport(tab, year, compareYear) {
      const requestId = ++this.requestId;
      this.loading = true;
      this.error = '';
      this.rows = [];
      this.sponsorRanking = [];
      this.overview = null;
      try {
        const [result, sponsorRanking] = await Promise.all([
          statisticsService.fetch(tab, year, compareYear),
          tab === 'sponsors' ? statisticsService.fetch('sponsor-ranking', year) : [],
        ]);
        if (requestId !== this.requestId) return;
        if (tab === 'overview') this.overview = result;
        else if (Array.isArray(result)) this.rows = result;
        else throw new Error('Invalid statistics payload');
        this.sponsorRanking = sponsorRanking;
      } catch {
        if (requestId === this.requestId) this.error = 'Không tải được dữ liệu thống kê.';
      } finally {
        if (requestId === this.requestId) this.loading = false;
      }
    },
  },
});
export default useAdminStatisticsStore;
