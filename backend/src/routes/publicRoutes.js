const express = require('express');
const router = express.Router();
const { authLimiter } = require('../middlewares/rateLimitMiddleware');
const { createPublicEndpointLimiter } = require('../middlewares/redisRateLimitMiddleware');
const validate = require('../middlewares/validateMiddleware');
const { publicContactSchema } = require('../validations/publicContactValidation');
const { publicSearchQuerySchema } = require('../validations/publicSearchValidation');
const publicResultsController = require('../controllers/publicResultsController');
const publicContactController = require('../controllers/publicContactController');
const publicSearchController = require('../controllers/publicSearchController');

/** Rate limit nhẹ cho endpoint tìm kiếm công khai */
const publicSearchLimiter = createPublicEndpointLimiter({
  max: 400,
  windowSeconds: 15 * 60,
  scope: 'public-search',
  message: 'Bạn đã tìm kiếm quá nhiều lần. Vui lòng thử lại sau.',
  code: 'SEARCH_RATE_LIMIT_EXCEEDED',
});

router.get('/results', publicResultsController.listResults);
router.get('/results/:competitionId', publicResultsController.getResultByCompetition);
router.get(
  '/search',
  publicSearchLimiter,
  validate({ query: publicSearchQuerySchema }),
  publicSearchController.search,
);
router.post('/contact', authLimiter, validate({ body: publicContactSchema }), publicContactController.submitContact);

module.exports = router;
