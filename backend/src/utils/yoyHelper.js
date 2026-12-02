function calcYoY(current, previous) {
  const c = Number(current) || 0;
  const p = Number(previous) || 0;
  if (p === 0) {
    if (c === 0) return { current: c, previous: p, diff: c - p, growthPercent: 0, isNewGrowth: false };
    return { current: c, previous: p, diff: c - p, growthPercent: null, isNewGrowth: true };
  }
  return { current: c, previous: p, diff: c - p, growthPercent: ((c - p) / p) * 100, isNewGrowth: false };
}

module.exports = { calcYoY };
