const competitionService = require('../services/competitionService');

const competitionController = {
  /**
   * GET /api/v1/competitions
   */
  list: async (req, res, next) => {
    try {
      const data = await competitionService.list(req.query);
      res.status(200).json({ success: true, message: 'Lay danh sach cuoc thi thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * GET /api/v1/competitions/stats
   */
  stats: async (req, res, next) => {
    try {
      const data = await competitionService.getStats();
      res.status(200).json({ success: true, message: 'Lay thong ke cuoc thi thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * GET /api/v1/competitions/:id
   */
  getById: async (req, res, next) => {
    try {
      const data = await competitionService.getById(req.params.id);
      res.status(200).json({ success: true, message: 'Lay chi tiet cuoc thi thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * ADMIN - GET /api/v1/admin/competitions
   */
  handleListAdminCompetitions: async (req, res, next) => {
    try {
      const data = await competitionService.listAdmin(req.query);
      res.status(200).json({ success: true, message: 'Lay danh sach cuoc thi (admin) thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * ADMIN - GET /api/v1/admin/competitions/:id
   */
  handleGetAdminCompetitionById: async (req, res, next) => {
    try {
      const data = await competitionService.getAdminById(req.params.id);
      res.status(200).json({ success: true, message: 'Lay chi tiet cuoc thi (admin) thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * ADMIN - POST /api/v1/admin/competitions
   */
  handleCreateCompetition: async (req, res, next) => {
    try {
      const data = await competitionService.createCompetition(req.body, req.user);
      res.status(201).json({ success: true, message: 'Tao cuoc thi thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * ADMIN - PUT /api/v1/admin/competitions/:id
   */
  handleUpdateCompetition: async (req, res, next) => {
    try {
      const data = await competitionService.updateCompetition(req.params.id, req.body, req.user);
      res.status(200).json({ success: true, message: 'Cap nhat cuoc thi thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * ADMIN - PATCH /api/v1/admin/competitions/:id/status
   */
  handleUpdateCompetitionStatus: async (req, res, next) => {
    try {
      const data = await competitionService.updateCompetitionStatus(req.params.id, req.body, req.user);
      res.status(200).json({ success: true, message: 'Cap nhat trang thai cuoc thi thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },
};

module.exports = competitionController;