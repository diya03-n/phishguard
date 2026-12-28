const express = require('express');
const router = express.Router();
const pool = require('../db');

// Save a scan result
router.post('/', async (req, res) => {
  const { scan_type, input_value, result, risk_score, details } = req.body;
  try {
    const { rows } = await pool.query(
      `INSERT INTO scan_history (scan_type, input_value, result, risk_score, details)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [scan_type, input_value, result, risk_score, JSON.stringify(details)]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get scan history (paginated)
router.get('/', async (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  const offset = parseInt(req.query.offset) || 0;
  try {
    const { rows } = await pool.query(
      `SELECT * FROM scan_history ORDER BY scanned_at DESC LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;