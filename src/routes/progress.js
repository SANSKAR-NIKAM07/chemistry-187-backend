const express = require('express');
const router = express.Router();

router.get('/', (req, res) => { res.json({}); });
router.post('/update', (req, res) => { res.json({ message: 'ok' }); });
router.post('/bookmark', (req, res) => { res.json({ message: 'ok' }); });

module.exports = router;