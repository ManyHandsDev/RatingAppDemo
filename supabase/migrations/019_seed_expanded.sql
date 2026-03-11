-- ═══════════════════════════════════════════════════
-- Expanded Seed Data for Vibe App
-- Run AFTER seed.sql and migrations 013-018.
-- Demo users already exist in DB (created by seed-demo.mjs script).
-- This migration looks them up by username and uses their real IDs.
-- ═══════════════════════════════════════════════════

-- ─── Add images to ALL existing items ──────────────
-- Music items (1-5)
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&h=400&fit=crop' WHERE name = 'Abbey Road';
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop' WHERE name = 'To Pimp a Butterfly';
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&h=400&fit=crop' WHERE name = 'Random Access Memories';
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=400&h=400&fit=crop' WHERE name = 'Blue';
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=400&h=400&fit=crop' WHERE name = 'In Rainbows';

-- Movie items (6-8)
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=400&h=400&fit=crop' WHERE name = 'Parasite';
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=400&h=400&fit=crop' WHERE name = 'Everything Everywhere All at Once';
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1635805737707-575885ab0820?w=400&h=400&fit=crop' WHERE name = 'Spider-Man: Across the Spider-Verse';

-- Restaurant items (9-11)
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=400&h=400&fit=crop' WHERE name = 'Noma';
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400&h=400&fit=crop' WHERE name = 'Joe''s Pizza';
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&h=400&fit=crop' WHERE name = 'Dishoom';

-- Book items (12-14)
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=400&fit=crop' WHERE name = 'Dune';
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&h=400&fit=crop' WHERE name = 'Normal People';
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?w=400&h=400&fit=crop' WHERE name = 'Project Hail Mary';

-- Park items (15-17)
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1472396961693-142e6e269027?w=400&h=400&fit=crop' WHERE name = 'Yosemite National Park';
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1545569341-9eb8b30979d9?w=400&h=400&fit=crop' WHERE name = 'Kyoto Bamboo Grove';
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=400&fit=crop' WHERE name = 'Lake District';

-- Game items (18-20)
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?w=400&h=400&fit=crop' WHERE name = 'The Legend of Zelda: Tears of the Kingdom';
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=400&h=400&fit=crop' WHERE name = 'Baldur''s Gate 3';
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=400&h=400&fit=crop' WHERE name = 'Hades';

-- TV Show items (21-23)
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1522869635100-9f4c5e86aa37?w=400&h=400&fit=crop' WHERE name = 'Breaking Bad';
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=400&h=400&fit=crop' WHERE name = 'Succession';
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=400&h=400&fit=crop' WHERE name = 'Severance';

-- Podcast items (24-26)
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=400&h=400&fit=crop' WHERE name = 'Radiolab';
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=400&h=400&fit=crop' WHERE name = '99% Invisible';
UPDATE items SET image_url = 'https://images.unsplash.com/photo-1589903308904-1010c2294adc?w=400&h=400&fit=crop' WHERE name = 'Serial';


-- ─── New Items: Games (category_id = 6) ────────────
INSERT INTO items (name, description, category_id, metadata, image_url) VALUES
  ('Elden Ring', 'FromSoftware''s massive open-world action RPG set in the Lands Between, co-created with George R.R. Martin.', 6, '{"platform": "Multi-platform", "year": 2022, "genre": "Action RPG"}', 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=400&h=400&fit=crop'),
  ('Celeste', 'A challenging platformer about climbing a mountain and overcoming inner demons.', 6, '{"platform": "Multi-platform", "year": 2018, "genre": "Platformer"}', 'https://images.unsplash.com/photo-1551103782-8ab07afd45c1?w=400&h=400&fit=crop'),
  ('Stardew Valley', 'ConcernedApe''s beloved farming simulation game about rural life and community.', 6, '{"platform": "Multi-platform", "year": 2016, "genre": "Simulation"}', 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?w=400&h=400&fit=crop'),
  ('Disco Elysium', 'A groundbreaking RPG where you solve a murder using thought and dialogue rather than combat.', 6, '{"platform": "PC/PS5", "year": 2019, "genre": "RPG"}', 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=400&h=400&fit=crop'),
  ('Hollow Knight', 'Team Cherry''s atmospheric Metroidvania set in a vast underground insect kingdom.', 6, '{"platform": "Multi-platform", "year": 2017, "genre": "Metroidvania"}', 'https://images.unsplash.com/photo-1578303512597-81e6cc155b3e?w=400&h=400&fit=crop');

-- ─── New Items: TV Shows (category_id = 7) ─────────
INSERT INTO items (name, description, category_id, metadata, image_url) VALUES
  ('The Bear', 'FX drama about a fine-dining chef returning to run his family''s Chicago sandwich shop.', 7, '{"creator": "Christopher Storer", "year": 2022, "seasons": 3}', 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=400&h=400&fit=crop'),
  ('Fleabag', 'Phoebe Waller-Bridge''s brutally honest comedy about a woman navigating modern London life.', 7, '{"creator": "Phoebe Waller-Bridge", "year": 2016, "seasons": 2}', 'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?w=400&h=400&fit=crop'),
  ('Shogun', 'FX''s sweeping historical epic set in feudal Japan, based on James Clavell''s novel.', 7, '{"creator": "Rachel Kondo, Justin Marks", "year": 2024, "seasons": 1}', 'https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=400&h=400&fit=crop'),
  ('Arcane', 'Netflix''s animated series set in the League of Legends universe, praised for its stunning animation.', 7, '{"creator": "Christian Linke, Alex Yee", "year": 2021, "seasons": 2}', 'https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?w=400&h=400&fit=crop'),
  ('The Last of Us', 'HBO adaptation of the acclaimed video game about survival in a post-apocalyptic America.', 7, '{"creator": "Craig Mazin, Neil Druckmann", "year": 2023, "seasons": 2}', 'https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?w=400&h=400&fit=crop');

-- ─── New Items: Podcasts (category_id = 8) ─────────
INSERT INTO items (name, description, category_id, metadata, image_url) VALUES
  ('Hardcore History', 'Dan Carlin''s deep-dive podcast exploring dramatic historical events in epic multi-hour episodes.', 8, '{"host": "Dan Carlin", "genre": "History", "active": true}', 'https://images.unsplash.com/photo-1461360228754-6e81c478b882?w=400&h=400&fit=crop'),
  ('Stuff You Should Know', 'Josh and Chuck explain how everything works, from black holes to the history of chocolate.', 8, '{"host": "Josh Clark, Chuck Bryant", "genre": "Education", "active": true}', 'https://images.unsplash.com/photo-1516321497487-e288fb19713f?w=400&h=400&fit=crop'),
  ('The Daily', 'The New York Times'' flagship daily news podcast providing in-depth analysis of top stories.', 8, '{"host": "Michael Barbaro", "genre": "News", "active": true}', 'https://images.unsplash.com/photo-1504711434969-e33886168d5c?w=400&h=400&fit=crop'),
  ('Conan O''Brien Needs a Friend', 'Conan O''Brien''s comedy podcast featuring candid conversations with celebrities and comedians.', 8, '{"host": "Conan O''Brien", "genre": "Comedy", "active": true}', 'https://images.unsplash.com/photo-1527150122806-f682d2fd8b09?w=400&h=400&fit=crop'),
  ('Lex Fridman Podcast', 'Long-form conversations with scientists, engineers, and thinkers exploring the nature of intelligence.', 8, '{"host": "Lex Fridman", "genre": "Technology", "active": true}', 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=400&h=400&fit=crop');

-- ─── New Items: Misc (category_id = 9) ─────────────
INSERT INTO items (name, description, category_id, metadata, image_url) VALUES
  ('Swiss Army Knife', 'Victorinox''s iconic multi-tool — a pocket-sized toolkit for every situation.', 9, '{"brand": "Victorinox", "type": "Multi-tool"}', 'https://images.unsplash.com/photo-1567361808960-dec9cb578182?w=400&h=400&fit=crop'),
  ('Moleskine Classic Notebook', 'The legendary Italian notebook beloved by artists, writers, and thinkers for centuries.', 9, '{"brand": "Moleskine", "type": "Stationery"}', 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=400&h=400&fit=crop'),
  ('AeroPress Coffee Maker', 'The cult-favorite manual coffee brewer delivering smooth, rich espresso-style coffee.', 9, '{"brand": "AeroPress", "type": "Kitchen"}', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&h=400&fit=crop'),
  ('Lego Botanical Collection', 'Lego''s stunning buildable flower bouquets and bonsai trees for adults.', 9, '{"brand": "Lego", "type": "Hobby"}', 'https://images.unsplash.com/photo-1587654780291-39c9404d7dd0?w=400&h=400&fit=crop'),
  ('Dyson Airwrap', 'Revolutionary hair styling tool using Coanda airflow for salon-quality results at home.', 9, '{"brand": "Dyson", "type": "Beauty/Tech"}', 'https://images.unsplash.com/photo-1522338242992-e1a54571a36a?w=400&h=400&fit=crop');


-- ─── Reviews for existing Game items ───────────────
INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'luna_vibes'), id, 5.0, 'A masterpiece of open-world design', 'Tears of the Kingdom takes everything great about Breath of the Wild and adds incredible building mechanics. The sky islands are breathtaking. 200 hours in and still finding new things.', '{}'
FROM items WHERE name = 'The Legend of Zelda: Tears of the Kingdom'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'jake_eats'), id, 4.5, 'D&D brought to life', 'BG3 is the deepest RPG I''ve ever played. The sheer number of choices and consequences is staggering. Every playthrough feels completely different. Larian outdid themselves.', '{}'
FROM items WHERE name = 'Baldur''s Gate 3'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'trail_blazer'), id, 4.5, 'Roguelike perfection', 'Hades makes dying fun. The combat is tight, the story unfolds beautifully through repetition, and every run feels different. Supergiant knows how to make games.', '{}'
FROM items WHERE name = 'Hades'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'cinema_sage'), id, 4.0, 'Zelda for builders', 'TotK is incredible but the building system can feel overwhelming. When it clicks though, it''s pure magic. The story doesn''t hit as hard as BotW for me.', '{}'
FROM items WHERE name = 'The Legend of Zelda: Tears of the Kingdom'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'bookworm_bee'), id, 5.0, 'Best RPG ever made', 'BG3 ruined other RPGs for me. The writing, the voice acting, the tactical combat — everything is top tier. The romance options are also surprisingly deep.', '{}'
FROM items WHERE name = 'Baldur''s Gate 3'
ON CONFLICT (user_id, item_id) DO NOTHING;

-- Reviews for existing TV Show items
INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'cinema_sage'), id, 5.0, 'The greatest TV show ever made', 'Breaking Bad is a masterclass in character development. Watching Walter White''s transformation is simultaneously thrilling and horrifying. The finale is perfection.', '{}'
FROM items WHERE name = 'Breaking Bad'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'jake_eats'), id, 4.5, 'Shakespearean corporate drama', 'Succession is addictive. The Roy family is terrible but you can''t look away. The writing is razor-sharp and the acting is phenomenal. "L to the OG" lives rent free in my head.', '{}'
FROM items WHERE name = 'Succession'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'luna_vibes'), id, 4.5, 'The most unsettling show on TV', 'Severance is a slow burn that gets under your skin. The work-life balance metaphor hits too close to home. The waffle party scene is genuinely disturbing.', '{}'
FROM items WHERE name = 'Severance'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'trail_blazer'), id, 4.0, 'Intense but rewarding', 'Breaking Bad demands your attention. Some middle episodes drag but the payoff is always worth it. Bryan Cranston deserved every Emmy.', '{}'
FROM items WHERE name = 'Breaking Bad'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'bookworm_bee'), id, 4.5, 'Corporate satire at its finest', 'Succession proves that rich people being awful can be incredibly entertaining. The dialogue is so quotable. Season 3 finale had me screaming.', '{}'
FROM items WHERE name = 'Succession'
ON CONFLICT (user_id, item_id) DO NOTHING;

-- Reviews for existing Podcast items
INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'bookworm_bee'), id, 5.0, 'My gateway to podcasts', 'Radiolab changed how I think about science. The sound design is incredible and the stories are mind-blowing. The Colors episode is still my favorite.', '{}'
FROM items WHERE name = 'Radiolab'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'cinema_sage'), id, 4.5, 'Design is everywhere', '99% Invisible makes you see the world differently. Roman Mars has the perfect podcast voice. The flag episodes are legendary.', '{}'
FROM items WHERE name = '99% Invisible'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'luna_vibes'), id, 4.0, 'Pioneering true crime', 'Serial Season 1 was a cultural moment. Binge-listened in one weekend and couldn''t stop talking about it. Later seasons didn''t quite capture the same magic.', '{}'
FROM items WHERE name = 'Serial'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'trail_blazer'), id, 4.0, 'Science made beautiful', 'Radiolab''s production quality is unmatched. Every episode feels like an adventure. The newer hosts are growing on me but the classic episodes are untouchable.', '{}'
FROM items WHERE name = 'Radiolab'
ON CONFLICT (user_id, item_id) DO NOTHING;


-- ─── Reviews for NEW Game items ────────────────────
INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'trail_blazer'), id, 5.0, 'The hardest game I love', 'Elden Ring is brutal but fair. The open world gives you options when you''re stuck, and the sense of accomplishment after beating a boss is unmatched. Margit took me 30 tries.', '{}'
FROM items WHERE name = 'Elden Ring'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'luna_vibes'), id, 4.5, 'A beautiful struggle', 'Elden Ring consumed my life for 3 months. The world design is on another level. Getting lost in the underground areas was one of my best gaming experiences ever.', '{}'
FROM items WHERE name = 'Elden Ring'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'cinema_sage'), id, 5.0, 'Gaming as therapy', 'Celeste is a perfect game. The difficulty is tough but never unfair, and the story about anxiety and self-acceptance hit me hard. The B-sides are insane.', '{}'
FROM items WHERE name = 'Celeste'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'jake_eats'), id, 4.5, 'The coziest game ever made', 'Stardew Valley is my go-to relaxation game. Building the perfect farm, marrying Shane, and completing the community center. Pure comfort.', '{}'
FROM items WHERE name = 'Stardew Valley'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'bookworm_bee'), id, 5.0, 'A literary RPG masterpiece', 'Disco Elysium is more of a novel than a game, and I mean that as the highest compliment. The Thought Cabinet system is genius. Kim Kitsuragi is the best NPC ever.', '{}'
FROM items WHERE name = 'Disco Elysium'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'trail_blazer'), id, 4.5, 'Atmospheric perfection', 'Hollow Knight is one of the best $15 I''ve ever spent. The world is hauntingly beautiful and the combat is crisp. The True ending broke me.', '{}'
FROM items WHERE name = 'Hollow Knight'
ON CONFLICT (user_id, item_id) DO NOTHING;


-- ─── Reviews for NEW TV Show items ─────────────────
INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'jake_eats'), id, 5.0, 'Anxiety in the kitchen', 'The Bear captures the chaos and beauty of restaurant life like nothing else. The Christmas episode is a cinematic achievement. Yes, chef.', '{}'
FROM items WHERE name = 'The Bear'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'luna_vibes'), id, 5.0, 'Perfect television', 'Fleabag is the most honest show I''ve ever watched. The fourth wall breaks, the Hot Priest, that final scene — Phoebe Waller-Bridge is a genius.', '{}'
FROM items WHERE name = 'Fleabag'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'cinema_sage'), id, 5.0, 'Epic historical drama', 'Shogun is what prestige TV should be. The performances are incredible, the political intrigue is gripping, and the attention to historical detail is remarkable.', '{}'
FROM items WHERE name = 'Shogun'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'trail_blazer'), id, 4.5, 'Animation''s finest hour', 'Arcane proves that video game adaptations can be incredible. The animation style is breathtaking. Jinx is one of the best characters in recent TV history.', '{}'
FROM items WHERE name = 'Arcane'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'bookworm_bee'), id, 4.5, 'Faithful and heartbreaking', 'The Last of Us is the best video game adaptation ever. Episode 3 with Bill and Frank had me sobbing. Pedro Pascal was born for this role.', '{}'
FROM items WHERE name = 'The Last of Us'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'luna_vibes'), id, 4.5, 'Made me want to cook', 'The Bear is pure adrenaline. The single-take episode is a technical marvel. Carmy is frustrating but deeply relatable. Season 2 is even better.', '{}'
FROM items WHERE name = 'The Bear'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'cinema_sage'), id, 4.0, 'Emotional gut punch', 'The Last of Us translates the game beautifully. Some episodes are better than others but the highs are extraordinary. The infected are terrifying.', '{}'
FROM items WHERE name = 'The Last of Us'
ON CONFLICT (user_id, item_id) DO NOTHING;


-- ─── Reviews for NEW Podcast items ─────────────────
INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'bookworm_bee'), id, 5.0, 'History at its most gripping', 'Dan Carlin''s Hardcore History is a masterwork. The Wrath of the Khans series is 20+ hours and I''d listen again tomorrow. Blueprint for Armageddon is essential.', '{}'
FROM items WHERE name = 'Hardcore History'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'jake_eats'), id, 4.0, 'Reliable knowledge drops', 'Stuff You Should Know is the perfect commute podcast. Josh and Chuck have great chemistry and can make any topic interesting. Over 1000 episodes and still going strong.', '{}'
FROM items WHERE name = 'Stuff You Should Know'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'cinema_sage'), id, 4.0, 'Essential daily news', 'The Daily does a great job making complex news accessible. Michael Barbaro''s voice is instantly recognizable. Not every episode hits but the deep dives are excellent.', '{}'
FROM items WHERE name = 'The Daily'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'luna_vibes'), id, 4.5, 'Conan being Conan', 'This podcast is pure joy. Conan''s self-deprecating humor is even better without a TV format. The Sona and Matt dynamic is gold. I always finish episodes smiling.', '{}'
FROM items WHERE name = 'Conan O''Brien Needs a Friend'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'trail_blazer'), id, 4.0, 'Long-form done right', 'Lex Fridman''s podcast is great for deep thinking. Some episodes are 4+ hours but never feel like it. His conversations with scientists are particularly compelling.', '{}'
FROM items WHERE name = 'Lex Fridman Podcast'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'trail_blazer'), id, 5.0, 'History podcast GOAT', 'Hardcore History set the bar impossibly high. Supernova in the East about the Pacific Theater is the best podcast content ever created. Period.', '{}'
FROM items WHERE name = 'Hardcore History'
ON CONFLICT (user_id, item_id) DO NOTHING;


-- ─── Reviews for NEW Misc items ────────────────────
INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'trail_blazer'), id, 5.0, 'My everyday carry essential', 'The Swiss Army Knife has gotten me out of more situations than I can count. Bottle opener, screwdriver, blade — it''s the perfect pocket companion. Buy the Huntsman model.', '{}'
FROM items WHERE name = 'Swiss Army Knife'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'bookworm_bee'), id, 4.5, 'The perfect journal', 'There''s something about a Moleskine that makes you want to write. The paper quality is excellent and the binding holds up beautifully. My go-to for journaling.', '{}'
FROM items WHERE name = 'Moleskine Classic Notebook'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'jake_eats'), id, 5.0, 'Coffee game changer', 'The AeroPress makes the best coffee I''ve had at home. So easy to clean, travel-friendly, and the recipe possibilities are endless. My French press is collecting dust.', '{}'
FROM items WHERE name = 'AeroPress Coffee Maker'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'cinema_sage'), id, 4.5, 'Surprisingly meditative', 'Building the Lego Bonsai Tree was the most relaxing 3 hours I''ve spent in ages. It looks gorgeous on my desk. The cherry blossom leaves are adorable. Need more sets.', '{}'
FROM items WHERE name = 'Lego Botanical Collection'
ON CONFLICT (user_id, item_id) DO NOTHING;

INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls)
SELECT (SELECT id FROM profiles WHERE username = 'luna_vibes'), id, 4.0, 'Expensive but worth it', 'The Dyson Airwrap lives up to the hype. My hair has never looked this good without professional styling. The learning curve is real but YouTube tutorials help.', '{}'
FROM items WHERE name = 'Dyson Airwrap'
ON CONFLICT (user_id, item_id) DO NOTHING;


-- ─── Tags for ALL reviews ──────────────────────────
-- Music review tags
INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('rock'), ('classic'), ('british-invasion'), ('vinyl')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Abbey Road')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('hip-hop'), ('jazz'), ('conscious-rap'), ('experimental')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'To Pimp a Butterfly')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('electronic'), ('disco'), ('funk'), ('dance')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Random Access Memories')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('folk'), ('singer-songwriter'), ('confessional'), ('acoustic')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Blue')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('alternative'), ('indie'), ('experimental'), ('atmospheric')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'In Rainbows')
ON CONFLICT DO NOTHING;

-- Movie review tags
INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('thriller'), ('social-commentary'), ('korean'), ('drama')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Parasite')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('sci-fi'), ('comedy'), ('multiverse'), ('action')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Everything Everywhere All at Once')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('animation'), ('superhero'), ('action'), ('visual-art')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Spider-Man: Across the Spider-Verse')
ON CONFLICT DO NOTHING;

-- Restaurant review tags
INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('fine-dining'), ('nordic'), ('tasting-menu'), ('innovative')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Noma')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('pizza'), ('casual'), ('new-york'), ('late-night')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Joe''s Pizza')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('indian'), ('brunch'), ('london'), ('cafe')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Dishoom')
ON CONFLICT DO NOTHING;

-- Book review tags
INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('sci-fi'), ('epic'), ('world-building'), ('classic')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Dune')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('literary-fiction'), ('romance'), ('contemporary'), ('irish')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Normal People')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('sci-fi'), ('adventure'), ('space'), ('humor')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Project Hail Mary')
ON CONFLICT DO NOTHING;

-- Park review tags
INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('hiking'), ('camping'), ('scenic'), ('photography')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Yosemite National Park')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('zen'), ('walking'), ('peaceful'), ('photography')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Kyoto Bamboo Grove')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('hiking'), ('scenic'), ('lakes'), ('literary')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Lake District')
ON CONFLICT DO NOTHING;

-- Game review tags (existing items)
INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('open-world'), ('adventure'), ('nintendo'), ('creative')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'The Legend of Zelda: Tears of the Kingdom')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('rpg'), ('crpg'), ('story-rich'), ('tactical')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Baldur''s Gate 3')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('roguelike'), ('action'), ('indie'), ('mythology')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Hades')
ON CONFLICT DO NOTHING;

-- Game review tags (new items)
INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('souls-like'), ('open-world'), ('dark-fantasy'), ('challenging')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Elden Ring')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('platformer'), ('indie'), ('mental-health'), ('pixel-art')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Celeste')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('simulation'), ('farming'), ('cozy'), ('indie')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Stardew Valley')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('rpg'), ('detective'), ('story-rich'), ('literary')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Disco Elysium')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('metroidvania'), ('indie'), ('atmospheric'), ('exploration')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Hollow Knight')
ON CONFLICT DO NOTHING;

-- TV Show review tags (existing items)
INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('drama'), ('thriller'), ('crime'), ('character-study')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Breaking Bad')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('drama'), ('satire'), ('corporate'), ('family')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Succession')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('sci-fi'), ('thriller'), ('mystery'), ('psychological')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Severance')
ON CONFLICT DO NOTHING;

-- TV Show review tags (new items)
INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('drama'), ('food'), ('kitchen'), ('intense')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'The Bear')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('comedy'), ('british'), ('drama'), ('feminist')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Fleabag')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('historical'), ('drama'), ('japanese'), ('epic')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Shogun')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('animation'), ('action'), ('fantasy'), ('video-game')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Arcane')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('drama'), ('horror'), ('post-apocalyptic'), ('adaptation')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'The Last of Us')
ON CONFLICT DO NOTHING;

-- Podcast review tags (existing items)
INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('science'), ('storytelling'), ('audio-art'), ('educational')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Radiolab')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('design'), ('architecture'), ('storytelling'), ('culture')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = '99% Invisible')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('true-crime'), ('investigative'), ('journalism'), ('narrative')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Serial')
ON CONFLICT DO NOTHING;

-- Podcast review tags (new items)
INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('history'), ('storytelling'), ('long-form'), ('educational')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Hardcore History')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('educational'), ('trivia'), ('fun'), ('conversational')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Stuff You Should Know')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('news'), ('journalism'), ('daily'), ('politics')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'The Daily')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('comedy'), ('interview'), ('celebrity'), ('conversational')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Conan O''Brien Needs a Friend')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('technology'), ('interview'), ('science'), ('long-form')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Lex Fridman Podcast')
ON CONFLICT DO NOTHING;

-- Misc review tags
INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('tool'), ('edc'), ('practical'), ('durable')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Swiss Army Knife')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('stationery'), ('journal'), ('writing'), ('creative')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Moleskine Classic Notebook')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('coffee'), ('kitchen'), ('manual-brew'), ('portable')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'AeroPress Coffee Maker')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('hobby'), ('building'), ('relaxing'), ('decor')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Lego Botanical Collection')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('beauty'), ('tech'), ('styling'), ('premium')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Dyson Airwrap')
ON CONFLICT DO NOTHING;


-- ─── Threaded comment replies ──────────────────────
-- Add replies to some existing comments to test the threading system
DO $$
DECLARE
  parent_comment RECORD;
  reply_texts TEXT[] := ARRAY[
    'I couldn''t agree more with this take!',
    'Interesting point, but I see it differently.',
    'This is exactly how I felt too.',
    'You should check out the sequel, it''s even better.',
    'Great perspective, thanks for sharing!'
  ];
  users UUID[] := ARRAY[
    (SELECT id FROM profiles WHERE username = 'luna_vibes'),
    (SELECT id FROM profiles WHERE username = 'jake_eats'),
    (SELECT id FROM profiles WHERE username = 'cinema_sage'),
    (SELECT id FROM profiles WHERE username = 'trail_blazer'),
    (SELECT id FROM profiles WHERE username = 'bookworm_bee')
  ];
  reply_idx INT;
  user_idx INT;
BEGIN
  -- Get first 10 top-level comments and add a reply to each
  FOR parent_comment IN
    SELECT c.id, c.user_id, c.review_id
    FROM comments c
    WHERE c.parent_id IS NULL
    AND c.user_id IN (SELECT id FROM profiles WHERE username IN ('luna_vibes', 'jake_eats', 'cinema_sage', 'trail_blazer', 'bookworm_bee'))
    ORDER BY c.id
    LIMIT 10
  LOOP
    -- Pick a different user than the comment author for the reply
    user_idx := 1;
    WHILE users[user_idx] = parent_comment.user_id AND user_idx < 5 LOOP
      user_idx := user_idx + 1;
    END LOOP;

    reply_idx := floor(random() * array_length(reply_texts, 1)) + 1;

    INSERT INTO comments (review_id, user_id, body, parent_id)
    VALUES (parent_comment.review_id, users[user_idx], reply_texts[reply_idx], parent_comment.id);
  END LOOP;
END $$;


-- ═══════════════════════════════════════════════════
-- Done! The expanded seed adds:
-- - Images for all 26 existing items
-- - 20 new items across Games, TV, Podcasts, and Misc
-- - 30+ new reviews with realistic content
-- - Tags for ALL reviews (4 tags each)
-- - Threaded comment replies (10 reply threads)
-- ═══════════════════════════════════════════════════
