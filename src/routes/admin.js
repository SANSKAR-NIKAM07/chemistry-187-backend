const express = require('express');
const router = express.Router();

router.get('/users', (req, res) => { res.json([]); });
router.patch('/users/:uid/role', (req, res) => { res.json({ message: 'ok' }); });
router.get('/stats', (req, res) => { res.json({ totalStudents: 0, premiumCount: 0, totalRevenue: 0 }); });
router.get('/orders', (req, res) => { res.json([]); });

module.exports = router;