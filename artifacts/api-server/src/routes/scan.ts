import { Router } from "express";
import { db } from "@workspace/db";
import { scansTable } from "@workspace/db";
import { ScanUrlBody, GetScanHistoryQueryParams } from "@workspace/api-zod";
import { analyzeUrl } from "../lib/phishing.js";
import { desc, eq, count, sql } from "drizzle-orm";

const router = Router();

// POST /api/scan
router.post("/scan", async (req, res) => {
  const parsed = ScanUrlBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { url } = parsed.data;

  // Basic URL validation
  try {
    let testUrl = url.trim();
    if (!testUrl.startsWith("http://") && !testUrl.startsWith("https://")) {
      testUrl = "https://" + testUrl;
    }
    new URL(testUrl);
  } catch {
    res.status(400).json({ error: "Invalid URL format" });
    return;
  }

  const analysis = analyzeUrl(url);

  const [inserted] = await db
    .insert(scansTable)
    .values({
      url,
      domain: analysis.domain,
      verdict: analysis.verdict,
      riskScore: analysis.riskScore,
      indicators: analysis.indicators,
    })
    .returning();

  res.json({
    id: inserted.id,
    url: inserted.url,
    domain: inserted.domain,
    verdict: inserted.verdict,
    riskScore: inserted.riskScore,
    indicators: inserted.indicators,
    scannedAt: inserted.scannedAt,
  });
});

// GET /api/history
router.get("/history", async (req, res) => {
  const parsed = GetScanHistoryQueryParams.safeParse(req.query);
  const limit = parsed.success ? parsed.data.limit : 20;
  const offset = parsed.success ? parsed.data.offset : 0;
  const verdict = parsed.success ? parsed.data.verdict : undefined;

  const conditions = verdict ? [eq(scansTable.verdict, verdict)] : [];

  const [scans, totalResult] = await Promise.all([
    db
      .select()
      .from(scansTable)
      .where(...(conditions.length ? conditions : []))
      .orderBy(desc(scansTable.scannedAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: count() })
      .from(scansTable)
      .where(...(conditions.length ? conditions : [])),
  ]);

  res.json({
    scans: scans.map((s) => ({
      id: s.id,
      url: s.url,
      domain: s.domain,
      verdict: s.verdict,
      riskScore: s.riskScore,
      indicators: s.indicators,
      scannedAt: s.scannedAt,
    })),
    total: totalResult[0]?.count ?? 0,
  });
});

// GET /api/stats
router.get("/stats", async (req, res) => {
  const [counts, indicatorRows, activityRows] = await Promise.all([
    db
      .select({
        verdict: scansTable.verdict,
        count: count(),
      })
      .from(scansTable)
      .groupBy(scansTable.verdict),

    db
      .select({ indicators: scansTable.indicators })
      .from(scansTable)
      .orderBy(desc(scansTable.scannedAt))
      .limit(500),

    db.execute(sql`
      SELECT DATE(scanned_at) as date, COUNT(*)::int as count
      FROM scans
      WHERE scanned_at >= NOW() - INTERVAL '30 days'
      GROUP BY DATE(scanned_at)
      ORDER BY date DESC
      LIMIT 30
    `),
  ]);

  const totalScans = counts.reduce((sum, r) => sum + Number(r.count), 0);
  const safeCount = Number(counts.find((r) => r.verdict === "safe")?.count ?? 0);
  const suspiciousCount = Number(counts.find((r) => r.verdict === "suspicious")?.count ?? 0);
  const phishingCount = Number(counts.find((r) => r.verdict === "phishing")?.count ?? 0);

  // Aggregate triggered indicators
  const indicatorCounts: Record<string, number> = {};
  for (const row of indicatorRows) {
    const inds = row.indicators as Array<{ name: string; triggered: boolean }>;
    if (Array.isArray(inds)) {
      for (const ind of inds) {
        if (ind.triggered) {
          indicatorCounts[ind.name] = (indicatorCounts[ind.name] ?? 0) + 1;
        }
      }
    }
  }

  const topIndicators = Object.entries(indicatorCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, count]) => ({ name, count }));

  const recentActivity = (activityRows.rows as Array<{ date: string; count: number }>).map((r) => ({
    date: String(r.date).split("T")[0],
    count: Number(r.count),
  }));

  res.json({
    totalScans,
    safeCount,
    suspiciousCount,
    phishingCount,
    topIndicators,
    recentActivity,
  });
});

export default router;
