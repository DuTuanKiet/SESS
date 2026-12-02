import apiClient from '@/services/http/httpClient';

export const statisticsService = {
  async overview(year, compareYear) {
    const res = await apiClient.get('/admin/statistics/overview', { params: { year, compareYear } });
    return res.data?.data ?? res.data;
  },
};
export default statisticsService;
