const express = require('express');
const router = express.Router();
const pool = require('../db');

// Dashboard stats for charts
router.get('/stats', async (req, res) => {
  try {
    // Counts by result type
    const { rows: totals } = await pool.query(`
      SELECT result, COUNT(*) as count
      FROM scan_history
      GROUP BY result
    `);

    // Daily scans for line chart (last 30 days)
    const { rows: daily } = await pool.query(`
      SELECT DATE(scanned_at) as date, result, COUNT(*) as count
      FROM scan_history
      WHERE scanned_at >= NOW() - INTERVAL '30 days'
      GROUP BY DATE(scanned_at), result
      ORDER BY date ASC
    `);

    // By scan type for bar chart
    const { rows: byType } = await pool.query(`
      SELECT scan_type, result, COUNT(*) as count
      FROM scan_history
      GROUP BY scan_type, result
    `);

    res.json({ totals, daily, byType });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;