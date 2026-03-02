-- Migration 006: Atomic upsert RPCs and profile search
-- Depends on: 005_search_category_filter.sql
-- Adds:
--   1. upsert_review_ratings  — atomic replace of per-dimension scores
--   2. upsert_profile_grid    — atomic replace of profile grid items
--   3. search_profiles         — prefix + trigram profile search
--   4. Trigram indexes on profiles.username and profiles.display_name

-- ─── 1. upsert_review_ratings ──────────────────────────
-- Atomically replaces all review_ratings rows for a given review.
-- Validates that the calling user owns the review via auth.uid().
CREATE OR REPLACE FUNCTION upsert_review_ratings(
  p_review_id INT,
  p_ratings JSONB
)
RETURNS void AS $$
DECLARE
  rating JSONB;
BEGIN
  -- Validate ownership
  IF NOT EXISTS (
    SELECT 1 FROM reviews
    WHERE id = p_review_id AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  -- Delete existing ratings for this review
  DELETE FROM review_ratings WHERE review_id = p_review_id;

  -- Insert new ratings from the JSONB array (skip if empty/null)
  IF p_ratings IS NOT NULL AND jsonb_array_length(p_ratings) > 0 THEN
    FOR rating IN SELECT * FROM jsonb_array_elements(p_ratings)
    LOOP
      INSERT INTO review_ratings (review_id, dimension, score)
      VALUES (
        p_review_id,
        rating->>'dimension',
        (rating->>'score')::NUMERIC(2,1)
      );
    END LOOP;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ─── 2. upsert_profile_grid ────────────────────────────
-- Atomically replaces all profile_grid_items rows for a given profile.
-- Validates that the calling user owns the profile (auth.uid() = p_profile_id).
CREATE OR REPLACE FUNCTION upsert_profile_grid(
  p_profile_id UUID,
  p_items JSONB
)
RETURNS void AS $$
DECLARE
  item JSONB;
BEGIN
  -- Validate ownership (IS DISTINCT FROM handles NULL auth.uid() safely)
  IF auth.uid() IS DISTINCT FROM p_profile_id THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  -- Delete existing grid items for this profile
  DELETE FROM profile_grid_items WHERE profile_id = p_profile_id;

  -- Insert new grid items from the JSONB array (skip if empty/null)
  IF p_items IS NOT NULL AND jsonb_array_length(p_items) > 0 THEN
    FOR item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
      INSERT INTO profile_grid_items (profile_id, position, type, content)
      VALUES (
        p_profile_id,
        (item->>'position')::INTEGER,
        item->>'type',
        item->'content'
      );
    END LOOP;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ─── 3. search_profiles ────────────────────────────────
-- Searches profiles by username and display_name using prefix matching
-- and trigram similarity. Returns results ranked by relevance.
CREATE OR REPLACE FUNCTION search_profiles(
  query TEXT,
  limit_count INT DEFAULT 20
)
RETURNS TABLE (
  id UUID,
  username TEXT,
  display_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  score FLOAT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.username,
    p.display_name,
    p.avatar_url,
    p.bio,
    CASE
      WHEN p.username ILIKE query || '%' OR p.display_name ILIKE query || '%'
        THEN 100::FLOAT
      ELSE GREATEST(
        similarity(p.username, query),
        similarity(COALESCE(p.display_name, ''), query)
      )::FLOAT * 50
    END AS score
  FROM profiles p
  WHERE p.username ILIKE query || '%'
     OR p.display_name ILIKE query || '%'
     OR similarity(p.username, query) > 0.3
     OR similarity(COALESCE(p.display_name, ''), query) > 0.3
  ORDER BY
    CASE
      WHEN p.username ILIKE query || '%' OR p.display_name ILIKE query || '%'
        THEN 0
      ELSE 1
    END,
    score DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql STABLE;

-- ─── 4. Trigram indexes for profile search ─────────────
CREATE INDEX IF NOT EXISTS idx_profiles_username_trigram
  ON profiles USING GIST(username gist_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_profiles_display_name_trigram
  ON profiles USING GIST(display_name gist_trgm_ops);
