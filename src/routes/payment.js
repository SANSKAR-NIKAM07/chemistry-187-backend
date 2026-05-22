const express = require('express');
const router = express.Router();

router.post('/create-order', (req, res) => { res.json({ message: 'ok' }); });
router.post('/verify', (req, res) => { res.json({ message: 'ok' }); });
router.get('/history', (req, res) => { res.json([]); });

module.exports = router;