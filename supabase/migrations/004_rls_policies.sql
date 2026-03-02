-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_grid_items ENABLE ROW LEVEL SECURITY;

-- ─── Profiles ────────────────────────────────────────
CREATE POLICY "Profiles are viewable by everyone"
  ON profiles FOR SELECT USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- ─── Categories ──────────────────────────────────────
CREATE POLICY "Categories are viewable by everyone"
  ON categories FOR SELECT USING (true);

-- ─── Items ───────────────────────────────────────────
CREATE POLICY "Items are viewable by everyone"
  ON items FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create items"
  ON items FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- ─── Reviews ─────────────────────────────────────────
CREATE POLICY "Reviews are viewable by everyone"
  ON reviews FOR SELECT USING (true);

CREATE POLICY "Users can create own reviews"
  ON reviews FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own reviews"
  ON reviews FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own reviews"
  ON reviews FOR DELETE USING (auth.uid() = user_id);

-- ─── Review Ratings ──────────────────────────────────
CREATE POLICY "Review ratings are viewable by everyone"
  ON review_ratings FOR SELECT USING (true);

CREATE POLICY "Users can manage ratings on own reviews"
  ON review_ratings FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM reviews WHERE reviews.id = review_id AND reviews.user_id = auth.uid())
  );

CREATE POLICY "Users can update ratings on own reviews"
  ON review_ratings FOR UPDATE
  USING (
    EXISTS (SELECT 1 FROM reviews WHERE reviews.id = review_id AND reviews.user_id = auth.uid())
  );

CREATE POLICY "Users can delete ratings on own reviews"
  ON review_ratings FOR DELETE
  USING (
    EXISTS (SELECT 1 FROM reviews WHERE reviews.id = review_id AND reviews.user_id = auth.uid())
  );

-- ─── Follows ─────────────────────────────────────────
CREATE POLICY "Follows are viewable by everyone"
  ON follows FOR SELECT USING (true);

CREATE POLICY "Users can follow others"
  ON follows FOR INSERT WITH CHECK (auth.uid() = follower_id);

CREATE POLICY "Users can unfollow"
  ON follows FOR DELETE USING (auth.uid() = follower_id);

-- ─── Profile Grid Items ─────────────────────────────
CREATE POLICY "Grid items are viewable by everyone"
  ON profile_grid_items FOR SELECT USING (true);

CREATE POLICY "Users can manage own grid"
  ON profile_grid_items FOR INSERT WITH CHECK (auth.uid() = profile_id);

CREATE POLICY "Users can update own grid"
  ON profile_grid_items FOR UPDATE USING (auth.uid() = profile_id);

CREATE POLICY "Users can delete own grid items"
  ON profile_grid_items FOR DELETE USING (auth.uid() = profile_id);
