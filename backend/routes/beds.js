const router = require('express').Router();
const c = require('../controllers/bedController');
const { protect } = require('../middleware/auth');
router.use(protect);
router.get('/', c.getAll);
router.put('/:id', c.update);
module.exports = router;
