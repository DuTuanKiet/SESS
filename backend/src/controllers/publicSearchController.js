const Competition = require('../models/Competition');
const News = require('../models/News');
const { escapeRegex } = require('../utils/validation');
const ApiError = require('../utils/apiError');

/** So luong toi da ket qua tra ve cho moi loai */
const SEARCH_LIMIT = 5;

/** GET /api/v1/public/search?q=... - Tim kiem song song cuoc thi cong khai va tin tuc da xuat ban */
async function search(req, res, next) {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) throw ApiError.badRequest('Thieu tu khoa tim kiem', 'MISSING_QUERY');

    const rx = new RegExp(escapeRegex(q), 'i');

    const [competitions, news] = await Promise.all([
      Competition.find({
        isPublic: true,
        status: { $ne: 'DRAFT' },
        $or: [{ name: rx }, { code: rx }, { description: rx }],
      })
        .sort({ createdAt: -1 })
        .limit(SEARCH_LIMIT)
        .lean(),
      News.find({ isPublished: true, $or: [{ title: rx }, { summary: rx }] })
        .sort({ publishedAt: -1 })
        .limit(SEARCH_LIMIT)
        .lean(),
    ]);

    res.status(200).json({
      success: true,
      message: 'Tim kiem thanh cong.',
      data: {
        competitions: competitions.map((c) => ({
          id: String(c._id),
          title: c.name,
          code: c.code,
        })),
        news: news.map((n) => ({
          id: String(n._id),
          slug: n.slug,
          title: n.title,
        })),
      },
    });
  } catch (e) {
    next(e);
  }
}

module.exports = { search };
