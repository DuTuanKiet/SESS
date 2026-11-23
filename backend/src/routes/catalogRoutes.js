const express = require('express');
const catalogController = require('../controllers/catalogController');
const { authenticate, checkRole } = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validateMiddleware');
const { USER_ROLES } = require('../utils/constants');
const {
  typeParamSchema,
  listCatalogQuerySchema,
  createCatalogBodySchema,
  updateCatalogBodySchema,
} = require('../validations/catalogValidation');

const router = express.Router();

router.use(authenticate, checkRole(USER_ROLES.ADMIN));

router.get(
  '/:type',
  validate({ params: { type: typeParamSchema }, query: listCatalogQuerySchema }),
  catalogController.handleListCatalogItems,
);

router.post(
  '/:type',
  validate({ params: { type: typeParamSchema }, body: createCatalogBodySchema }),
  catalogController.handleCreateCatalogItem,
);

router.put(
  '/:type/:id',
  validate({ params: { type: typeParamSchema }, body: updateCatalogBodySchema }),
  catalogController.handleUpdateCatalogItem,
);

router.patch(
  '/:type/:id',
  validate({ params: { type: typeParamSchema }, body: updateCatalogBodySchema }),
  catalogController.handleUpdateCatalogItem,
);

router.delete(
  '/:type/:id',
  validate({ params: { type: typeParamSchema } }),
  catalogController.handleDeleteCatalogItem,
);

module.exports = router;