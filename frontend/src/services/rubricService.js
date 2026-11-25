import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const client = axios.create({ baseURL: API_BASE, timeout: 15000 });

/**
 * Lấy bộ tiêu chí đánh giá (Rubric) đang ACTIVE.
 * Trang công khai không bắt buộc đăng nhập: nếu backend chưa kích hoạt rubric
 * nào (hoặc yêu cầu đăng nhập), trả về null và để trang fallback bảng tĩnh.
 */
export async function getActiveRubric() {
  try {
    const res = await client.get('/evaluation-rubrics', { params: { status: 'ACTIVE', limit: 5 } });
    const body = res.data || {};
    const rubrics = body?.data?.rubrics || (Array.isArray(body?.data) ? body.data : []);
    if (!Array.isArray(rubrics) || rubrics.length === 0) return null;
    const rubric = rubrics[0];
    const criteria = (rubric.criteria || [])
      .map((c) => ({
        name: c.name || '',
        description: c.description || '',
        weight: Number(c.weight) || 0,
        minScore: Number(c.minScore ?? 0),
        maxScore: Number(c.maxScore ?? 10),
        order: Number(c.order ?? 0),
      }))
      .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
    return {
      _id: rubric._id || rubric.id || '',
      name: rubric.name || 'Bộ tiêu chí đánh giá',
      description: rubric.description || '',
      version: Number(rubric.version ?? 1),
      totalWeight: rubric.totalWeight != null ? Number(rubric.totalWeight) : criteria.reduce((s, c) => s + c.weight, 0),
      criteria,
    };
  } catch (e) {
    return null;
  }
}

export const rubricService = { getActiveRubric };
export default rubricService;
