const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

function computeRubricMaxTotal(rubric) {
  const criteria = Array.isArray(rubric?.criteria) ? rubric.criteria : [];
  let weightedMax = 0;
  let rawMax = 0;
  for (const criterion of criteria) {
    const maxScore = Number(criterion.maxScore || 0);
    const weight = Number(criterion.weight || 0);
    weightedMax += (maxScore * weight) / 100;
    rawMax += maxScore;
  }
  if (Number.isFinite(weightedMax) && weightedMax > 0) return round2(weightedMax);
  if (Number.isFinite(rawMax) && rawMax > 0) return rawMax;
  return Number(rubric?.maxTotalScore) || 10;
}

function normalizeTo10Scale(rawTotal, maxTotal) {
  const score = Number(rawTotal || 0);
  if (!Number.isFinite(maxTotal) || maxTotal <= 10) return round2(score);
  const converted = (score / maxTotal) * 10;
  return round2(Math.min(10, Math.max(0, converted)));
}

function computeWeightedTotal(scores, rubric) {
  const criteria = Array.isArray(rubric?.criteria) ? rubric.criteria : [];
  const criteriaById = new Map(criteria.map((c) => [String(c._id || c.id || c.criterionId || ''), c]));
  // support rubric passed as criteria map too
  let total = 0;
  for (const scoreItem of Array.isArray(scores) ? scores : []) {
    const criterion = criteriaById.size ? criteriaById.get(String(scoreItem?.criterionId || '')) : null;
    const c = criterion || (Array.isArray(criteria) ? criteria.find((x) => String(x._id || x.id || x.criterionId) === String(scoreItem?.criterionId)) : null);
    if (!c || scoreItem?.score == null) continue;
    total += (Number(scoreItem.score) * Number(c.weight || 0)) / 100;
  }
  return round2(total);
}

module.exports = { computeRubricMaxTotal, normalizeTo10Scale, computeWeightedTotal };
