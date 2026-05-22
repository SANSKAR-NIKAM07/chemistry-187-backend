const express = require('express');
const router = express.Router();

router.post('/register', (req, res) => {
    res.json({ message: 'ok' });
});

router.get('/me', (req, res) => {
    res.json({ message: 'ok' });
});

module.exports = router;