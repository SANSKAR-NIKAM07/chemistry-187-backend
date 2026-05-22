const express = require('express');
const router = express.Router();

router.get('/doubts', (req, res) => {
    res.json([]);
});

router.post('/doubts', (req, res) => {
    res.json({ message: 'ok' });
});

router.get('/announcements', (req, res) => {
    res.json([]);
});

router.post('/announcements', (req, res) => {
    res.json({ message: 'ok' });
});

module.exports = router;