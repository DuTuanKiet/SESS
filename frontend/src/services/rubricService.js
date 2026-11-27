import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const client = axios.create({ baseURL: API_BASE, timeout: 15000 });

function mapCriterion(c, idx) {
  return {
    id: c._id || c.id || `c-${idx}`,
    code: c.code || '',
    groupNo: Number(c.groupNo ?? 0),
    groupTitle: c.groupTitle || '',
    name: c.name || '',
    description: c.description || c.desc || '',
    desc: c.description || c.desc || '',
    weight: Number(c.weight) || 0,
    minScore: Number(c.minScore ?? c.min ?? 0),
    maxScore: Number(c.maxScore ?? c.max ?? 10),
    min: Number(c.minScore ?? c.min ?? 0),
    max: Number(c.maxScore ?? c.max ?? 10),
    order: Number(c.order ?? idx),
  };
}

/**
 * Lấy tất cả bộ tiêu chí đánh giá (Rubric) đang ACTIVE.
 * Trang công khai dùng endpoint /evaluation-rubrics/active (không cần đăng nhập).
 */
export async function getActiveRubrics() {
  try {
    const res = await client.get('/evaluation-rubrics/active');
    const body = res.data || {};
    const rubrics = body?.data?.rubrics || (Array.isArray(body?.data) ? body.data : []);
    if (!Array.isArray(rubrics)) return [];
    return rubrics.map((rubric) => {
      const criteria = (rubric.criteria || [])
        .map((c, idx) => mapCriterion(c, idx))
        .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
      return {
        _id: rubric._id || rubric.id || '',
        id: rubric._id || rubric.id || '',
        code: rubric.code || '',
        formType: rubric.formType || '',
        name: rubric.name || 'Bộ tiêu chí đánh giá',
        description: rubric.description || '',
        version: Number(rubric.version ?? 1),
        totalWeight:
          rubric.totalWeight != null
            ? Number(rubric.totalWeight)
            : criteria.reduce((s, c) => s + c.weight, 0),
        maxTotalScore: Number(rubric.maxTotalScore ?? 100),
        criteria,
      };
    });
  } catch (e) {
    return [];
  }
}

/**
 * Lấy bộ tiêu chí ACTIVE đầu tiên (tương thích ngược).
 */
export async function getActiveRubric() {
  const rubrics = await getActiveRubrics();
  return rubrics[0] || null;
}

export const rubricService = { getActiveRubric, getActiveRubrics };
export default rubricService;