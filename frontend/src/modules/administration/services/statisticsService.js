import apiClient from '@/services/http/httpClient';

export const statisticsService = {
  async fetch(tab, year, compareYear) {
    const res = await apiClient.get('/admin/statistics/' + tab, { params: { year, compareYear } });
    return res.data.data;
  },
  export(year, compareYear) {
    return apiClient.get('/admin/statistics/export-excel', { params: { year, compareYear }, responseType: 'blob' });
  },
};
export default statisticsService;
