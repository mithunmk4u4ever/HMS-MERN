const router = require('express').Router();
const c = require('../controllers/ipdController');
const { protect } = require('../middleware/auth');
router.use(protect);
router.get('/', c.getAll);
router.post('/', c.admit);
router.get('/:id', c.getOne);
router.put('/:id/discharge', c.discharge);
module.exports = router;
