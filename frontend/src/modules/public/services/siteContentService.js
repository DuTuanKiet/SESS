import httpClient from '@/services/http/httpClient';

/**
 * Dịch vụ đọc nội dung trang tĩnh công khai (Public) cho SESS-CTUT.
 * Trả về trực tiếp đối tượng nội dung { key, title, subtitle, sections, updatedAt }.
 */
export const siteContentService = {
  async getOne(key) {
    const res = await httpClient.get(`/public/site-content/${key}`);
    const body = res?.data ?? res;
    return body?.data ?? body;
  },
};

export default siteContentService;