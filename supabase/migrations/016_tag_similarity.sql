-- Materialized view for per-user tag vectors (used in feed ranking)
CREATE MATERIALIZED VIEW user_tag_vectors AS
SELECT
  r.user_id,
  array_agg(DISTINCT rt.tag ORDER BY rt.tag) AS tags
FROM reviews r
INNER JOIN review_tags rt ON rt.review_id = r.id
GROUP BY r.user_id;

CREATE UNIQUE INDEX idx_user_tag_vectors ON user_tag_vectors(user_id);

-- Schedule refresh every 6 hours
SELECT cron.schedule(
  'refresh_user_tag_vectors',
  '30 */6 * * *',
  'REFRESH MATERIALIZED VIEW CONCURRENTLY user_tag_vectors'
);
