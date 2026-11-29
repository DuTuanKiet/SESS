const express = require('express');
const { z } = require('zod');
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

const typeParamsSchema = z.object({ type: typeParamSchema, id: z.string().optional() });

router.use(authenticate, checkRole(USER_ROLES.ADMIN));

router.get(
  '/:type',
  validate({ params: typeParamsSchema, query: listCatalogQuerySchema }),
  catalogController.handleListCatalogItems,
);

router.post(
  '/:type',
  validate({ params: typeParamsSchema, body: createCatalogBodySchema }),
  catalogController.handleCreateCatalogItem,
);

router.put(
  '/:type/:id',
  validate({ params: typeParamsSchema, body: updateCatalogBodySchema }),
  catalogController.handleUpdateCatalogItem,
);

router.patch(
  '/:type/:id',
  validate({ params: typeParamsSchema, body: updateCatalogBodySchema }),
  catalogController.handleUpdateCatalogItem,
);

router.delete(
  '/:type/:id',
  validate({ params: typeParamsSchema }),
  catalogController.handleDeleteCatalogItem,
);

module.exports = router;