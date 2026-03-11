-- Precomputed embedding-based cosine similarities
-- Populated by scripts/compute-embeddings.py using GloVe vectors

-- User-to-user similarity based on tag embeddings
CREATE TABLE user_embedding_similarities (
  user_a UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  user_b UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  cosine_similarity REAL NOT NULL,
  PRIMARY KEY (user_a, user_b),
  CHECK (user_a < user_b)
);
CREATE INDEX idx_ues_user_a ON user_embedding_similarities(user_a);
CREATE INDEX idx_ues_user_b ON user_embedding_similarities(user_b);

-- Item-to-item similarity based on tag embeddings
CREATE TABLE item_embedding_similarities (
  item_a INT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  item_b INT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  cosine_similarity REAL NOT NULL,
  PRIMARY KEY (item_a, item_b),
  CHECK (item_a < item_b)
);
CREATE INDEX idx_ies_item_a ON item_embedding_similarities(item_a);
CREATE INDEX idx_ies_item_b ON item_embedding_similarities(item_b);

-- RLS policies
ALTER TABLE user_embedding_similarities ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_embedding_similarities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read user embedding similarities"
  ON user_embedding_similarities FOR SELECT USING (true);

CREATE POLICY "Anyone can read item embedding similarities"
  ON item_embedding_similarities FOR SELECT USING (true);
