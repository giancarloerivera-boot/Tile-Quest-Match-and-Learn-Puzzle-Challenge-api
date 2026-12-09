const { Router } = require('express');
const controller = require('../controllers/level.controller');
const rules = require('../validators/level.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');
const uploadCover = require('../middlewares/upload-cover');

const router = Router();


router.use(requireUser('HOST', 'ADMIN')); // every endpoint in this file is for hosts
router.use('/:id/questions', require('./question.routes'));

router.get('/', rules.listRules, validate, controller.list);
router.post('/', rules.createRules, validate, controller.create);
router.get('/:id', rules.idParam, rules.includeRules, validate, controller.get);
router.patch('/:id', rules.updateRules, validate, controller.update);
router.put('/:id/cover', rules.idParam, validate, uploadCover, controller.uploadCover);
router.delete('/:id', rules.idParam, validate, controller.remove);

module.exports = router;