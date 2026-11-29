const councilService = require('../services/judgingCouncilService');

const listCouncils = async (req, res, next) => {
  try {
    const data = await councilService.listCouncils(req.query);
    res.json({ success: true, data });
  } catch (e) { next(e); }
};

const createCouncil = async (req, res, next) => {
  try {
    const council = await councilService.createCouncil(req.body, req.user);
    res.status(201).json({ success: true, message: 'Đã thành lập hội đồng.', data: council });
  } catch (e) { next(e); }
};

const updateCouncil = async (req, res, next) => {
  try {
    const council = await councilService.updateCouncil(req.params.id, req.body, req.user);
    res.json({ success: true, message: 'Đã cập nhật hội đồng.', data: council });
  } catch (e) { next(e); }
};

const deleteCouncil = async (req, res, next) => {
  try {
    const data = await councilService.deleteCouncil(req.params.id, req.user);
    res.json({ success: true, message: 'Đã xóa hội đồng.', data });
  } catch (e) { next(e); }
};

module.exports = { listCouncils, createCouncil, updateCouncil, deleteCouncil };