-- Function to refresh user_tag_vectors matview (called from API cron route)
CREATE OR REPLACE FUNCTION refresh_user_tag_vectors()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY user_tag_vectors;
END;
$$;
