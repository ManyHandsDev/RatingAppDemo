-- Enable pg_cron
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- ─── Stored procedure: compute pairwise similarity ───
CREATE OR REPLACE FUNCTION compute_user_similarities(
  p_user_id UUID,
  p_category TEXT DEFAULT NULL
)
RETURNS TABLE(other_user_id UUID, correlation NUMERIC, sample_size INT) AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT
    r2.user_id AS other_user_id,
    CORR(rr1.score, rr2.score)::NUMERIC(4, 3) AS correlation,
    COUNT(*)::INT AS sample_size
  FROM reviews r1
  INNER JOIN review_ratings rr1 ON rr1.review_id = r1.id
  INNER JOIN reviews r2 ON r2.item_id = r1.item_id AND r2.user_id != r1.user_id
  INNER JOIN review_ratings rr2 ON rr2.review_id = r2.id AND rr2.dimension = rr1.dimension
  INNER JOIN items i ON i.id = r1.item_id
  INNER JOIN categories c ON c.id = i.category_id
  WHERE
    r1.user_id = p_user_id
    AND (p_category IS NULL OR c.slug = p_category)
  GROUP BY r2.user_id
  HAVING COUNT(*) >= 3
  ORDER BY correlation DESC;
END;
$$ LANGUAGE plpgsql STABLE;

-- ─── Materialized view: all pairwise similarities ────
CREATE MATERIALIZED VIEW user_taste_similarities AS
SELECT
  r1.user_id AS user_a,
  r2.user_id AS user_b,
  CORR(rr1.score, rr2.score)::NUMERIC(4, 3) AS correlation,
  COUNT(*)::INT AS shared_ratings,
  NOW() AS computed_at
FROM reviews r1
INNER JOIN review_ratings rr1 ON rr1.review_id = r1.id
INNER JOIN reviews r2 ON r2.item_id = r1.item_id AND r2.user_id != r1.user_id
INNER JOIN review_ratings rr2 ON rr2.review_id = r2.id AND rr2.dimension = rr1.dimension
WHERE r1.user_id < r2.user_id
GROUP BY r1.user_id, r2.user_id
HAVING COUNT(*) >= 3;

CREATE UNIQUE INDEX idx_taste_sim_pair ON user_taste_similarities(user_a, user_b);
CREATE INDEX idx_taste_sim_user_a ON user_taste_similarities(user_a);
CREATE INDEX idx_taste_sim_user_b ON user_taste_similarities(user_b);
CREATE INDEX idx_taste_sim_corr ON user_taste_similarities(correlation DESC);

-- ─── Per-category materialized view ──────────────────
CREATE MATERIALIZED VIEW user_taste_similarities_by_category AS
SELECT
  r1.user_id AS user_a,
  r2.user_id AS user_b,
  c.slug AS category,
  CORR(rr1.score, rr2.score)::NUMERIC(4, 3) AS correlation,
  COUNT(*)::INT AS shared_ratings,
  NOW() AS computed_at
FROM reviews r1
INNER JOIN review_ratings rr1 ON rr1.review_id = r1.id
INNER JOIN reviews r2 ON r2.item_id = r1.item_id AND r2.user_id != r1.user_id
INNER JOIN review_ratings rr2 ON rr2.review_id = r2.id AND rr2.dimension = rr1.dimension
INNER JOIN items i ON i.id = r1.item_id
INNER JOIN categories c ON c.id = i.category_id
WHERE r1.user_id < r2.user_id
GROUP BY r1.user_id, r2.user_id, c.slug
HAVING COUNT(*) >= 2;

CREATE UNIQUE INDEX idx_taste_cat_pair ON user_taste_similarities_by_category(user_a, user_b, category);
CREATE INDEX idx_taste_cat_user_a ON user_taste_similarities_by_category(user_a, category);
CREATE INDEX idx_taste_cat_user_b ON user_taste_similarities_by_category(user_b, category);

-- ─── Callable functions for on-demand refresh via RPC ─
CREATE OR REPLACE FUNCTION refresh_taste_similarities()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY user_taste_similarities;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION refresh_taste_similarities_by_category()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY user_taste_similarities_by_category;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ─── Schedule nightly refresh via pg_cron ────────────
-- DO NOT use triggers — they cause 30-50x write slowdown.
SELECT cron.schedule(
  'refresh_taste_similarities',
  '0 2 * * *',
  'REFRESH MATERIALIZED VIEW CONCURRENTLY user_taste_similarities'
);

SELECT cron.schedule(
  'refresh_taste_similarities_category',
  '0 */6 * * *',
  'REFRESH MATERIALIZED VIEW CONCURRENTLY user_taste_similarities_by_category'
);
