-- Decision rate: sessions with a contact tap / sessions with at least one swipe.
WITH active AS (
  SELECT session, MIN(anon) AS anon, MIN(at) AS at,
         MAX(type = 'contact_tapped') AS decided
  FROM events GROUP BY session
  HAVING MAX(type IN ('card_liked', 'card_passed')) = 1
),
first AS (SELECT anon, MIN(at) AS at FROM active GROUP BY anon),
-- Return rate counts only browsers whose 14-day window has finished.
ripe AS (SELECT * FROM first WHERE at <= (unixepoch() - 14 * 86400) * 1000),
returned AS (
  SELECT DISTINCT r.anon FROM ripe r JOIN active a ON a.anon = r.anon
  WHERE a.at <= r.at + 14 * 86400000
    AND date(a.at / 1000, 'unixepoch', '+2 hours') > date(r.at / 1000, 'unixepoch', '+2 hours')
)
SELECT
  (SELECT COUNT(*) FROM active) AS active_sessions,
  (SELECT ROUND(100.0 * AVG(decided), 1) FROM active) AS decision_rate_pct,
  (SELECT COUNT(*) FROM ripe) AS browsers_past_14_days,
  (SELECT ROUND(100.0 * COUNT(*) / NULLIF((SELECT COUNT(*) FROM ripe), 0), 1) FROM returned) AS return_rate_pct,
  (SELECT COUNT(*) FROM reports) AS mistake_reports;
