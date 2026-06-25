const router = require('express').Router();
const c = require('../controllers/pharmacyController');
const { protect } = require('../middleware/auth');
router.use(protect);
// Drugs
router.route('/drugs').get(c.getAllDrugs).post(c.createDrug);
router.route('/drugs/:id').get(c.getDrug).put(c.updateDrug).delete(c.deleteDrug);
router.put('/drugs/:id/stock', c.adjustStock);
// Dispensing
router.route('/dispense').get(c.getAllDispensing).post(c.dispense);
router.get('/dispense/:id', c.getDispensing);
module.exports = router;
