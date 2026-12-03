const express = require('express');
const multer = require('multer');
const { randomUUID } = require('node:crypto');
const { Types } = require('mongoose');
const { publicLogoDir, privateDocumentDir } = require('../services/sponsorService');
const ApiError = require('../utils/apiError');
const fs = require('fs');
const { authenticate, checkRole } = require('../middlewares/authMiddleware');
const { USER_ROLES } = require('../utils/constants');
const sponsorController = require('../controllers/sponsorController');
const { buildUploadMiddleware } = require('../utils/ctutExcelImporter');

const createUpload = (directory, extensions, filename) => multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdir(directory, { recursive: true }, (error) => cb(error, directory));
    },
    filename: (_req, file, cb) => cb(null, filename(extensions[file.mimetype])),
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 4 },
  fileFilter: (_req, file, cb) => {
    if (!Object.hasOwn(extensions, file.mimetype)) return cb(ApiError.badRequest('Định dạng tệp không hợp lệ.'));
    return cb(null, true);
  },
});

const images = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const logoUpload = createUpload(publicLogoDir, images, (extension) => randomUUID() + extension);
const documentUpload = createUpload(privateDocumentDir, { ...images, 'application/pdf': '.pdf' }, () => String(new Types.ObjectId()));

const router = express.Router();
router.use(authenticate, checkRole(USER_ROLES.ADMIN));
router.get('/', sponsorController.listSponsors);
router.post('/', sponsorController.createSponsor);
router.post('/upload-logo', logoUpload.single('file'), sponsorController.uploadLogo);
router.post('/upload-document', documentUpload.single('file'), sponsorController.uploadDocument);
router.get('/competitions/:competitionId/documents/:documentId', sponsorController.downloadDocument);
router.get('/import-template', sponsorController.importTemplate);
router.post('/import/preview', buildUploadMiddleware(multer).single('file'), sponsorController.importPreview);
router.post('/import/commit', sponsorController.importCommit);
router.get('/export-excel', sponsorController.exportListExcel);
router.post('/competitions', sponsorController.createSponsorCompetition);
router.patch('/competitions/:id/disbursement', sponsorController.updateDisbursement);
router.patch('/deliverables/:deliverableId', sponsorController.updateDeliverable);
router.post('/:id/contact-logs', sponsorController.addContactLog);
router.patch('/:id/status', sponsorController.updateSponsorStatus);
router.put('/:id', sponsorController.updateSponsor);
router.get('/:id', sponsorController.getSponsorDetail);
router.get('/:id/export-excel', sponsorController.exportDetailExcel);
router.delete('/:id', sponsorController.deleteSponsor);
module.exports = router;
