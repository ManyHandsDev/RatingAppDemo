-- ─── Categories ──────────────────────────────────────
-- Slugs MUST match SEED_CATEGORIES in src/shared/lib/constants.ts
INSERT INTO categories (name, slug, icon, rating_dimensions) VALUES
  ('Music', 'music', 'music', '["production", "lyrics", "vibe", "originality"]'),
  ('Movies', 'movies', 'film', '["story", "acting", "visuals", "soundtrack"]'),
  ('Restaurants', 'restaurants', 'utensils', '["flavor", "service", "ambiance", "value"]'),
  ('Books', 'books', 'book-open', '["writing", "story", "characters", "impact"]'),
  ('Parks', 'parks', 'trees', '["scenery", "activities", "accessibility", "cleanliness"]'),
  ('Games', 'games', 'gamepad-2', '["gameplay", "story", "graphics", "replayability"]'),
  ('TV Shows', 'tv-shows', 'tv', '["story", "acting", "production", "binge-factor"]'),
  ('Podcasts', 'podcasts', 'podcast', '["content", "hosts", "production", "consistency"]');

-- ─── Seed Items: Music (category_id = 1) ────────────
INSERT INTO items (name, description, category_id, metadata) VALUES
  ('Abbey Road', 'The iconic 1969 album by The Beatles featuring Come Together and Here Comes the Sun.', 1, '{"artist": "The Beatles", "year": 1969, "genre": "Rock"}'),
  ('To Pimp a Butterfly', 'Kendrick Lamar''s critically acclaimed 2015 album blending jazz, funk, and hip-hop.', 1, '{"artist": "Kendrick Lamar", "year": 2015, "genre": "Hip-Hop"}'),
  ('Random Access Memories', 'Daft Punk''s Grammy-winning 2013 album featuring Get Lucky and Giorgio by Moroder.', 1, '{"artist": "Daft Punk", "year": 2013, "genre": "Electronic"}'),
  ('Blue', 'Joni Mitchell''s 1971 masterpiece of confessional songwriting and folk artistry.', 1, '{"artist": "Joni Mitchell", "year": 1971, "genre": "Folk"}'),
  ('In Rainbows', 'Radiohead''s 2007 album known for its innovative release strategy and ethereal sound.', 1, '{"artist": "Radiohead", "year": 2007, "genre": "Alternative"}');

-- ─── Seed Items: Movies (category_id = 2) ────────────
INSERT INTO items (name, description, category_id, metadata) VALUES
  ('Parasite', 'Bong Joon-ho''s 2019 thriller about class divide that won the Palme d''Or and Best Picture.', 2, '{"director": "Bong Joon-ho", "year": 2019, "type": "Film"}'),
  ('Everything Everywhere All at Once', 'A multiverse-spanning adventure about a laundromat owner discovering her powers.', 2, '{"director": "Daniel Kwan, Daniel Scheinert", "year": 2022, "type": "Film"}'),
  ('Spider-Man: Across the Spider-Verse', 'Visually groundbreaking animated sequel following Miles Morales across dimensions.', 2, '{"director": "Joaquim Dos Santos", "year": 2023, "type": "Film"}');

-- ─── Seed Items: Restaurants (category_id = 3) ───────
INSERT INTO items (name, description, category_id, metadata) VALUES
  ('Noma', 'René Redzepi''s legendary Copenhagen restaurant redefining Nordic cuisine with foraged ingredients.', 3, '{"city": "Copenhagen", "cuisine": "Nordic", "price_range": "$$$$"}'),
  ('Joe''s Pizza', 'A beloved New York City institution serving classic thin-crust slices since 1975.', 3, '{"city": "New York", "cuisine": "Pizza", "price_range": "$"}'),
  ('Dishoom', 'Bombay-inspired café chain in London known for its naan rolls and black daal.', 3, '{"city": "London", "cuisine": "Indian", "price_range": "$$"}');

-- ─── Seed Items: Books (category_id = 4) ─────────────
INSERT INTO items (name, description, category_id, metadata) VALUES
  ('Dune', 'Frank Herbert''s 1965 science fiction epic set on the desert planet Arrakis.', 4, '{"author": "Frank Herbert", "year": 1965, "genre": "Science Fiction"}'),
  ('Normal People', 'Sally Rooney''s intimate novel exploring the complex relationship between Connell and Marianne.', 4, '{"author": "Sally Rooney", "year": 2018, "genre": "Literary Fiction"}'),
  ('Project Hail Mary', 'Andy Weir''s tale of an astronaut who must save Earth from an extinction-level threat.', 4, '{"author": "Andy Weir", "year": 2021, "genre": "Science Fiction"}');

-- ─── Seed Items: Parks (category_id = 5) ─────────────
INSERT INTO items (name, description, category_id, metadata) VALUES
  ('Yosemite National Park', 'Iconic California park known for its granite cliffs, waterfalls, and giant sequoias.', 5, '{"country": "USA", "type": "National Park", "best_season": "Spring"}'),
  ('Kyoto Bamboo Grove', 'A serene bamboo forest in Arashiyama, Kyoto, offering peaceful walking paths.', 5, '{"country": "Japan", "type": "Garden", "best_season": "Fall"}'),
  ('Lake District', 'England''s largest national park with stunning lakes, mountains, and literary history.', 5, '{"country": "UK", "type": "National Park", "best_season": "Summer"}');

-- ─── Seed Items: Games (category_id = 6) ─────────────
INSERT INTO items (name, description, category_id, metadata) VALUES
  ('The Legend of Zelda: Tears of the Kingdom', 'Nintendo''s 2023 open-world adventure pushing creative gameplay boundaries.', 6, '{"platform": "Nintendo Switch", "year": 2023, "genre": "Action-Adventure"}'),
  ('Baldur''s Gate 3', 'Larian Studios'' masterful CRPG bringing D&D to life with unprecedented narrative depth.', 6, '{"platform": "PC/PS5", "year": 2023, "genre": "RPG"}'),
  ('Hades', 'Supergiant Games'' roguelike dungeon crawler with exceptional storytelling and tight combat.', 6, '{"platform": "Multi-platform", "year": 2020, "genre": "Roguelike"}');

-- ─── Seed Items: TV Shows (category_id = 7) ──────────
INSERT INTO items (name, description, category_id, metadata) VALUES
  ('Breaking Bad', 'The AMC series following Walter White''s transformation from teacher to drug lord.', 7, '{"creator": "Vince Gilligan", "year": 2008, "seasons": 5}'),
  ('Succession', 'HBO drama chronicling the dysfunctional Roy family''s media empire power struggles.', 7, '{"creator": "Jesse Armstrong", "year": 2018, "seasons": 4}'),
  ('Severance', 'Apple TV+ thriller exploring a company that surgically divides employees'' memories.', 7, '{"creator": "Dan Erickson", "year": 2022, "seasons": 2}');

-- ─── Seed Items: Podcasts (category_id = 8) ──────────
INSERT INTO items (name, description, category_id, metadata) VALUES
  ('Radiolab', 'WNYC''s pioneering podcast blending science, philosophy, and storytelling.', 8, '{"host": "Lulu Miller, Latif Nasser", "genre": "Science", "active": true}'),
  ('99% Invisible', 'Roman Mars'' podcast about the unnoticed architecture and design that shapes our world.', 8, '{"host": "Roman Mars", "genre": "Design", "active": true}'),
  ('Serial', 'The investigative journalism podcast that launched the true crime genre into the mainstream.', 8, '{"host": "Sarah Koenig", "genre": "True Crime", "active": false}');
