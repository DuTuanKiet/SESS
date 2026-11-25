const express = require('express');
const router = express.Router();
const { authLimiter } = require('../middlewares/rateLimitMiddleware');
const validate = require('../middlewares/validateMiddleware');
const { publicContactSchema } = require('../validations/publicContactValidation');
const publicResultsController = require('../controllers/publicResultsController');
const publicContactController = require('../controllers/publicContactController');

router.get('/results', publicResultsController.listResults);
router.get('/results/:competitionId', publicResultsController.getResultByCompetition);
router.post('/contact', authLimiter, validate({ body: publicContactSchema }), publicContactController.submitContact);

module.exports = router;
