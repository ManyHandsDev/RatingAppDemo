-- review_tags: stores tags selected by users on reviews
CREATE TABLE review_tags (
  review_id INTEGER NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
  tag TEXT NOT NULL CHECK (char_length(tag) >= 1 AND char_length(tag) <= 50),
  PRIMARY KEY (review_id, tag)
);

CREATE INDEX idx_review_tags_review ON review_tags(review_id);
CREATE INDEX idx_review_tags_tag ON review_tags(tag);
CREATE INDEX idx_review_tags_tag_review ON review_tags(tag, review_id);

-- RLS
ALTER TABLE review_tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Review tags are viewable by everyone"
  ON review_tags FOR SELECT USING (true);

CREATE POLICY "Users can insert tags on own reviews"
  ON review_tags FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM reviews WHERE reviews.id = review_id AND reviews.user_id = auth.uid())
  );

CREATE POLICY "Users can delete tags on own reviews"
  ON review_tags FOR DELETE
  USING (
    EXISTS (SELECT 1 FROM reviews WHERE reviews.id = review_id AND reviews.user_id = auth.uid())
  );
