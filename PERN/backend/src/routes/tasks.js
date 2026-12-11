const express = require('express');
const router = express.Router();
const { index, store, show, update, destroy, stats } = require('../controllers/taskController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
    createTaskSchema,
    updateTaskSchema,
    taskIdParamSchema,
    listTasksQuerySchema,
} = require('../schemas/taskSchema');

router.use(authenticate);
router.get('/stats', stats);
router.get('/', validate(listTasksQuerySchema, 'query'), index);
router.post('/', validate(createTaskSchema), store);
router.get('/:id', validate(taskIdParamSchema, 'params'), show);
router.put('/:id', validate(taskIdParamSchema, 'params'), validate(updateTaskSchema), update);
router.delete('/:id', validate(taskIdParamSchema, 'params'), destroy);

module.exports = router;