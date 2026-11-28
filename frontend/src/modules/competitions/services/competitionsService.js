import httpClient from '@/services/http/httpClient';

export const competitionsService = {
  async list(params = {}) {
    const res = await httpClient.get('/competitions', { params });
    return res.data;
  },
  async getById(id) {
    const res = await httpClient.get(`/competitions/${id}`);
    return res.data;
  },
  async getStats() {
    const res = await httpClient.get('/competitions/stats');
    return res.data;
  },
  async search(q) {
    const res = await httpClient.get('/public/search', { params: { q } });
    return res.data;
  },
  async getOpenCompetitions() {
    const res = await httpClient.get('/competitions', { params: { status: 'OPEN' } });
    const data = res.data;
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.items)) return data.items;
    return [];
  },
};
