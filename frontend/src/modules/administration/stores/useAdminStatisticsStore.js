import { defineStore } from 'pinia';
import { statisticsService } from '../services/statisticsService';

export const useAdminStatisticsStore = defineStore('adminStatistics', {
  state: () => ({ loading: false, overview: null }),
  actions: {
     async fetchOverview(year, compareYear) {
       this.loading = true;
       try { const res = await statisticsService.overview(year, compareYear); this.overview = res?.data?.data ?? res?.data ?? res; }
       finally { this.loading = false; }
     },
  },
});
export default useAdminStatisticsStore;
