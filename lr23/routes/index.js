'use strict';

const Router = require('@koa/router');
const students = require('../controllers/students');
const groups = require('../controllers/groups');
const metrics = require('../controllers/metrics');

const router = new Router({ prefix: '/api' });

// Статические пути — раньше динамического :id.
router.get('/students', students.list);
router.get('/students/stats', students.stats);
router.get('/students/search', students.search);
router.post('/students/batch', students.batch);
router.post('/students', students.create);
router.get('/students/:id', students.getOne);
router.put('/students/:id', students.update);
router.delete('/students/:id', students.remove);

router.get('/groups', groups.list);
router.post('/groups', groups.create);

router.get('/metrics', metrics.get);

module.exports = router;
