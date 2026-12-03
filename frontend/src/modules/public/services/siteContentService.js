import httpClient from '@/services/http/httpClient';

/**
 * Dịch vụ đọc nội dung trang tĩnh công khai (Public) cho SESS-CTUT.
 * Trả về trực tiếp đối tượng nội dung { key, title, subtitle, sections, updatedAt }.
 */
export const siteContentService = {
  async getSponsors(competitionId) {
    const response = await httpClient.get('/public/sponsors', { params: { competitionId } });
    return response.data.data;
  },
  async getOne(key) {
    const res = await httpClient.get(`/public/site-content/${key}`);
    const body = res?.data ?? res;
    return body?.data ?? body;
  },
};

export default siteContentService;