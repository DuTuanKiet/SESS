const catalogService = require('../services/catalogService');

async function handleListCatalogItems(req, res, next) {
  try {
    const data = await catalogService.listCatalogItems(req.params.type, req.query);
    res.json({ success: true, data });
  } catch (e) { next(e); }
}

async function handleCreateCatalogItem(req, res, next) {
  try {
    const data = await catalogService.createCatalogItem(req.params.type, req.body, req.user);
    res.status(201).json({ success: true, data });
  } catch (e) { next(e); }
}

async function handleUpdateCatalogItem(req, res, next) {
  try {
    const data = await catalogService.updateCatalogItem(req.params.type, req.params.id, req.body, req.user);
    res.json({ success: true, data });
  } catch (e) { next(e); }
}

async function handleDeleteCatalogItem(req, res, next) {
  try {
    await catalogService.deleteCatalogItem(req.params.type, req.params.id, req.user);
    res.json({ success: true, data: null });
  } catch (e) { next(e); }
}

module.exports = {
  handleListCatalogItems,
  handleCreateCatalogItem,
  handleUpdateCatalogItem,
  handleDeleteCatalogItem,
};