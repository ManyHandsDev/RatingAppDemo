-- Add optional category filter to search_items_hybrid so filtering
-- happens server-side before the LIMIT is applied.
CREATE OR REPLACE FUNCTION search_items_hybrid(
  query TEXT,
  search_type TEXT DEFAULT 'auto',
  limit_count INT DEFAULT 20,
  filter_category TEXT DEFAULT NULL
)
RETURNS TABLE (
  id INT,
  name TEXT,
  description TEXT,
  category_slug TEXT,
  image_url TEXT,
  score FLOAT,
  match_type TEXT
) AS $$
BEGIN
  IF search_type = 'auto' AND char_length(query) <= 3 THEN
    search_type := 'prefix';
  ELSIF search_type = 'auto' THEN
    search_type := 'fulltext';
  END IF;

  IF search_type = 'prefix' THEN
    RETURN QUERY
    SELECT
      i.id,
      i.name,
      i.description,
      c.slug AS category_slug,
      i.image_url,
      CASE
        WHEN i.name ILIKE query || '%' THEN 100
        ELSE similarity(i.name, query)::FLOAT * 50
      END AS score,
      'prefix'::TEXT AS match_type
    FROM items i
    INNER JOIN categories c ON c.id = i.category_id
    WHERE (i.name ILIKE query || '%'
       OR similarity(i.name, query) > 0.3)
      AND (filter_category IS NULL OR c.slug = filter_category)
    ORDER BY
      CASE WHEN i.name ILIKE query || '%' THEN 0 ELSE 1 END,
      similarity(i.name, query) DESC
    LIMIT limit_count;
  ELSE
    RETURN QUERY
    SELECT
      i.id,
      i.name,
      i.description,
      c.slug AS category_slug,
      i.image_url,
      ts_rank(i.search_text, websearch_to_tsquery('english', query))::FLOAT * 100 AS score,
      'fulltext'::TEXT AS match_type
    FROM items i
    INNER JOIN categories c ON c.id = i.category_id
    WHERE i.search_text @@ websearch_to_tsquery('english', query)
      AND (filter_category IS NULL OR c.slug = filter_category)
    ORDER BY ts_rank(i.search_text, websearch_to_tsquery('english', query)) DESC
    LIMIT limit_count;
  END IF;
END;
$$ LANGUAGE plpgsql STABLE;
