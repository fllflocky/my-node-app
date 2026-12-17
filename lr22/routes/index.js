'use strict';

const Router = require('@koa/router');
const students = require('../controllers/students');
const groups = require('../controllers/groups');
const cache = require('../controllers/cache');
const metrics = require('../controllers/metrics');

const router = new Router({ prefix: '/api' });

// Студенты: статические пути объявляем раньше динамического :id.
router.get('/students', students.list);
router.get('/students/stats', students.stats);
router.post('/students/batch', students.batch);
router.get('/students/:id', students.getOne);
router.post('/students', students.create);
router.put('/students/:id', students.update);
router.delete('/students/:id', students.remove);

// Группы.
router.get('/groups', groups.list);
router.post('/groups', groups.create);
router.get('/groups/:id/students', groups.studentsByGroup);

// Кэш и метрики.
router.get('/cache/stats', cache.stats);
router.get('/metrics', metrics.get);

module.exports = router;
