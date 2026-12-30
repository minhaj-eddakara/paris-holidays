const express = require('express');
const {
  listMaintenance,
  createMaintenance,
  updateMaintenance,
  deleteMaintenance,
} = require('../controllers/maintenanceController');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(requireAdmin);

router.get('/', listMaintenance);
router.post('/', createMaintenance);
router.put('/:id', updateMaintenance);
router.patch('/:id', updateMaintenance);
router.delete('/:id', deleteMaintenance);

module.exports = router;
