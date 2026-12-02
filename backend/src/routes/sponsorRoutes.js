const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { authenticate, checkRole } = require('../middlewares/authMiddleware');
const { USER_ROLES } = require('../utils/constants');
const sponsorController = require('../controllers/sponsorController');

const uploadDir = path.join(process.cwd(), 'uploads', 'sponsors');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /jpeg|jpg|png|webp|pdf/i.test(file.mimetype);
    cb(ok ? null : new Error('Invalid file type'), ok);
  },
});

const router = express.Router();
router.use(authenticate, checkRole(USER_ROLES.ADMIN));
router.get('/', sponsorController.listSponsors);
router.post('/', sponsorController.createSponsor);
router.post('/upload-logo', upload.single('file'), sponsorController.uploadLogo);
router.post('/upload-document', upload.single('file'), sponsorController.uploadDocument);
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
