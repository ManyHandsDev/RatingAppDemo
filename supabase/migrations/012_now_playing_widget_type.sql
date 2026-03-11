-- Add now_playing widget type to profile_grid_items.type column
ALTER TABLE profile_grid_items
  DROP CONSTRAINT profile_grid_items_type_check,
  ADD CONSTRAINT profile_grid_items_type_check
    CHECK (type IN (
      'review', 'photo', 'text_block', 'embed', 'now_playing',
      'stat_avg_rating', 'stat_review_count', 'stat_top_categories',
      'stat_rating_distribution', 'stat_taste_radar', 'stat_category_breakdown'
    ));
