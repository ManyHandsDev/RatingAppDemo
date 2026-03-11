-- ═══════════════════════════════════════════════════
-- Demo Seed Data for Vibe App
-- Creates 5 demo users with reviews, likes, comments,
-- follows, and notifications for a convincing demo.
-- ═══════════════════════════════════════════════════

-- NOTE: Run this AFTER 007_social_features.sql migration.
-- User IDs reference the auth.users table. We create profiles
-- directly since demo users log in via the main account.

-- ─── Demo User Profiles ──────────────────────────────
-- We'll use UUIDs that won't collide with real auth users.
-- These profiles exist for display only.

INSERT INTO profiles (id, username, display_name, bio, avatar_url, theme_color) VALUES
  ('11111111-aaaa-bbbb-cccc-000000000001', 'luna_vibes', 'Luna Martinez', 'Music obsessed. Coffee addict. Always looking for the next hidden gem restaurant.', NULL, '#8B5CF6'),
  ('11111111-aaaa-bbbb-cccc-000000000002', 'jake_eats', 'Jake Thompson', 'Foodie who rates everything. If I haven''t reviewed it, it''s not worth eating.', NULL, '#F43F5E'),
  ('11111111-aaaa-bbbb-cccc-000000000003', 'cinema_sage', 'Priya Patel', 'Film student. Criterion collector. Will argue about Kubrick at any hour.', NULL, '#3B82F6'),
  ('11111111-aaaa-bbbb-cccc-000000000004', 'trail_blazer', 'Marcus Chen', 'Hiker, photographer, nature enthusiast. Reviewed 200+ trails and counting.', NULL, '#10B981'),
  ('11111111-aaaa-bbbb-cccc-000000000005', 'bookworm_bee', 'Beatrice Okafor', 'Reads 100 books a year. Podcasts while cooking. Always has a recommendation.', NULL, '#F59E0B')
ON CONFLICT (id) DO NOTHING;

-- ─── Reviews from demo users ─────────────────────────
-- Music reviews (category_id = 1, items 1-5 from seed.sql)
INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls) VALUES
  ('11111111-aaaa-bbbb-cccc-000000000001', 1, 5.0, 'Timeless masterpiece', 'Every track on Abbey Road is perfection. The medley on side two is the greatest thing ever recorded. 55 years later and nothing comes close.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000001', 2, 4.5, 'Changed hip-hop forever', 'TPAB is a cultural landmark. The jazz fusion, the spoken word, the thematic depth — Kendrick created something truly unprecedented.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000001', 3, 4.0, 'Pure electronic bliss', 'RAM brought disco and funk back in the most Daft Punk way possible. Get Lucky is a forever banger but the deep cuts are even better.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000003', 1, 4.5, 'The Beatles at their peak', 'The songwriting craft on display here is unmatched. Something and Here Comes The Sun are standouts but the whole album flows beautifully.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000003', 4, 5.0, 'Raw emotional vulnerability', 'Joni Mitchell poured her soul into Blue. A Case of You might be the most beautiful song ever written. Essential listening.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000005', 3, 3.5, 'Good but overhyped', 'RAM has great production but feels a bit one-note after a while. Touch is an incredible track though. The rest blend together for me.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000005', 5, 4.5, 'Radiohead''s warm side', 'In Rainbows feels like a hug from your favorite album. Reckoner and Nude are devastatingly beautiful. Their most human record.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000004', 2, 4.0, 'A dense listen worth the effort', 'Took me three listens to really get TPAB. Now it''s one of my all-time favorites. The messaging is powerful and the musicality is insane.', '{}')
ON CONFLICT (user_id, item_id) DO NOTHING;

-- Movie reviews (category_id = 2, items 6-8 from seed.sql)
INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls) VALUES
  ('11111111-aaaa-bbbb-cccc-000000000003', 6, 5.0, 'Perfect filmmaking', 'Parasite is a masterclass in tone, pacing, and social commentary. Every scene serves a purpose. Bong Joon-ho at his absolute best.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000003', 7, 4.5, 'Wildest movie I''ve ever seen', 'EEAAO is chaotic, emotional, hilarious, and profound all at once. Michelle Yeoh deserved every award. The bagel universe broke me.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000003', 8, 4.0, 'Visual revolution', 'Spider-Verse pushed animation to new heights. The art style changes for each universe are genius. Story is solid too.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000001', 6, 4.5, 'Had me on the edge of my seat', 'Went in blind and was absolutely floored. The tonal shift halfway through is genuinely shocking. Will never look at stairs the same way.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000002', 7, 4.0, 'Overstimulating in the best way', 'My brain needed a reboot after watching this. But the mother-daughter story at its core is incredibly touching. Bring tissues.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000004', 6, 4.5, 'A thriller unlike any other', 'The class dynamics in Parasite hit different. Every rewatch reveals new details. The peach metaphor still gives me chills.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000005', 8, 5.0, 'Animated perfection', 'This is what happens when you let artists go wild. Every frame is a painting. Miles Morales is the best Spider-Man, full stop.', '{}')
ON CONFLICT (user_id, item_id) DO NOTHING;

-- Restaurant reviews (category_id = 3, items 9-11 from seed.sql)
INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls) VALUES
  ('11111111-aaaa-bbbb-cccc-000000000002', 9, 5.0, 'Once in a lifetime dining', 'Noma redefined what food can be. Every course was an experience. The fermented berry dessert haunts my dreams. Worth every penny.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000002', 10, 4.5, 'The GOAT of NYC pizza', 'Joe''s is proof that simplicity wins. That thin crust, that sauce ratio — perfection. Don''t let anyone tell you dollar slices compare.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000002', 11, 4.0, 'Incredible Indian cuisine', 'Dishoom nails the Bombay cafe vibe. The black daal is legendary — 24 hours of slow cooking and you can taste every minute. Breakfast naan rolls are elite.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000001', 10, 4.0, 'A New York institution', 'Grabbed a slice at 2am after a concert. Perfect crispy bottom, foldable, exactly what pizza should be. No pretension, just great food.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000004', 11, 3.5, 'Good but overly hyped', 'Dishoom has great atmosphere and the food is solid, but the 90-minute wait dampened the experience. Daal was incredible though.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000005', 9, 4.5, 'Art on a plate', 'Noma is less a restaurant and more a performance. Some courses were confusing but the ones that landed were transcendent. Book months ahead.', '{}')
ON CONFLICT (user_id, item_id) DO NOTHING;

-- Book reviews (category_id = 4, items 12-14 from seed.sql)
INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls) VALUES
  ('11111111-aaaa-bbbb-cccc-000000000005', 12, 5.0, 'A staggering work of genius', 'Dune builds a world so rich and detailed you feel the sand in your teeth. Herbert was decades ahead of his time. The ecology theme is more relevant than ever.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000005', 13, 4.5, 'Quiet devastation', 'Normal People captures the ache of young love so precisely it hurts. Rooney writes with surgical precision. Read it in one sitting.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000005', 14, 4.0, 'Mind-bending and beautiful', 'Piranesi is unlike anything I''ve read. The world-building through journal entries is masterful. It unfolds like a dream.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000003', 12, 4.0, 'Epic but dense', 'Dune rewards patience. The political intrigue is gripping but some chapters drag. The payoff is worth it. Read before watching the film.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000001', 13, 4.0, 'Uncomfortably relatable', 'Rooney captures millennial love and miscommunication perfectly. Connell and Marianne feel real in a way most fictional characters don''t.', '{}')
ON CONFLICT (user_id, item_id) DO NOTHING;

-- Park/Location reviews (category_id = 5, items 15-17 from seed.sql)
INSERT INTO reviews (user_id, item_id, overall_score, title, body, photo_urls) VALUES
  ('11111111-aaaa-bbbb-cccc-000000000004', 15, 5.0, 'Nature at its most dramatic', 'Yosemite in spring is indescribable. The waterfalls are thundering, the meadows are green, and El Capitan makes you feel tiny in the best way.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000004', 16, 4.5, 'Pure Icelandic magic', 'The Golden Circle is a must-do. Geysir erupting, Gullfoss roaring, Thingvellir''s tectonic plates — all in one day. Dress warm.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000004', 17, 4.0, 'Ancient wonder', 'Seeing Machu Picchu at sunrise is a core memory. The Inca Trail is tough but absolutely worth the 4-day trek. Go in dry season.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000001', 15, 4.5, 'Bucket list checked', 'Camped in Yosemite Valley for 3 nights. Woke up to deer outside the tent. Half Dome hike was the hardest and most rewarding thing I''ve done.', '{}'),
  ('11111111-aaaa-bbbb-cccc-000000000002', 15, 4.0, 'Beautiful but crowded', 'Yosemite is stunning but the crowds in summer are intense. Go early or visit in shoulder season. The food at the lodge is surprisingly good.', '{}')
ON CONFLICT (user_id, item_id) DO NOTHING;

-- ─── Dimension Ratings ───────────────────────────────
-- Add dimension ratings for some reviews to make the UI richer
INSERT INTO review_ratings (review_id, dimension, score)
SELECT r.id, d.dimension, d.score
FROM reviews r
CROSS JOIN LATERAL (
  VALUES
    ('production', r.overall_score - 0.5 + random()),
    ('vibe', r.overall_score + random() * 0.5)
) AS d(dimension, score)
WHERE r.user_id = '11111111-aaaa-bbbb-cccc-000000000001'
  AND r.item_id IN (1, 2, 3)
ON CONFLICT DO NOTHING;

-- ─── Follows ─────────────────────────────────────────
-- Create a follow network between demo users
INSERT INTO follows (follower_id, following_id) VALUES
  ('11111111-aaaa-bbbb-cccc-000000000001', '11111111-aaaa-bbbb-cccc-000000000002'),
  ('11111111-aaaa-bbbb-cccc-000000000001', '11111111-aaaa-bbbb-cccc-000000000003'),
  ('11111111-aaaa-bbbb-cccc-000000000001', '11111111-aaaa-bbbb-cccc-000000000004'),
  ('11111111-aaaa-bbbb-cccc-000000000002', '11111111-aaaa-bbbb-cccc-000000000001'),
  ('11111111-aaaa-bbbb-cccc-000000000002', '11111111-aaaa-bbbb-cccc-000000000003'),
  ('11111111-aaaa-bbbb-cccc-000000000003', '11111111-aaaa-bbbb-cccc-000000000001'),
  ('11111111-aaaa-bbbb-cccc-000000000003', '11111111-aaaa-bbbb-cccc-000000000005'),
  ('11111111-aaaa-bbbb-cccc-000000000004', '11111111-aaaa-bbbb-cccc-000000000001'),
  ('11111111-aaaa-bbbb-cccc-000000000004', '11111111-aaaa-bbbb-cccc-000000000002'),
  ('11111111-aaaa-bbbb-cccc-000000000005', '11111111-aaaa-bbbb-cccc-000000000001'),
  ('11111111-aaaa-bbbb-cccc-000000000005', '11111111-aaaa-bbbb-cccc-000000000003'),
  ('11111111-aaaa-bbbb-cccc-000000000005', '11111111-aaaa-bbbb-cccc-000000000004')
ON CONFLICT DO NOTHING;

-- ─── Likes ───────────────────────────────────────────
-- Cross-like reviews to build engagement
DO $$
DECLARE
  r RECORD;
  users UUID[] := ARRAY[
    '11111111-aaaa-bbbb-cccc-000000000001',
    '11111111-aaaa-bbbb-cccc-000000000002',
    '11111111-aaaa-bbbb-cccc-000000000003',
    '11111111-aaaa-bbbb-cccc-000000000004',
    '11111111-aaaa-bbbb-cccc-000000000005'
  ];
  u UUID;
BEGIN
  FOR r IN SELECT id, user_id FROM reviews WHERE user_id LIKE '11111111%' LOOP
    FOREACH u IN ARRAY users LOOP
      -- Each user likes reviews they didn't write, ~60% chance
      IF u != r.user_id AND random() < 0.6 THEN
        INSERT INTO likes (user_id, review_id) VALUES (u, r.id) ON CONFLICT DO NOTHING;
      END IF;
    END LOOP;
  END LOOP;
END $$;

-- ─── Comments ────────────────────────────────────────
-- Add comments to create conversation
DO $$
DECLARE
  r RECORD;
  comments TEXT[] := ARRAY[
    'Totally agree with this!',
    'This is such a great take.',
    'You put into words what I''ve been thinking.',
    'Hard disagree but I respect the opinion.',
    'Adding this to my list right now.',
    'This review convinced me to try it.',
    'Couldn''t have said it better myself.',
    'Interesting perspective!',
    'Finally someone who gets it.',
    'I need to revisit this after reading your review.'
  ];
  users UUID[] := ARRAY[
    '11111111-aaaa-bbbb-cccc-000000000001',
    '11111111-aaaa-bbbb-cccc-000000000002',
    '11111111-aaaa-bbbb-cccc-000000000003',
    '11111111-aaaa-bbbb-cccc-000000000004',
    '11111111-aaaa-bbbb-cccc-000000000005'
  ];
  u UUID;
  c_idx INT;
BEGIN
  FOR r IN SELECT id, user_id FROM reviews WHERE user_id LIKE '11111111%' LOOP
    FOREACH u IN ARRAY users LOOP
      -- ~30% chance of commenting on someone else's review
      IF u != r.user_id AND random() < 0.3 THEN
        c_idx := floor(random() * array_length(comments, 1)) + 1;
        INSERT INTO comments (review_id, user_id, body) VALUES (r.id, u, comments[c_idx]);
      END IF;
    END LOOP;
  END LOOP;
END $$;

-- ─── Notifications for the main user (zach33313) ─────
-- Get Zach's user ID dynamically
DO $$
DECLARE
  zach_id UUID;
  r RECORD;
BEGIN
  SELECT id INTO zach_id FROM profiles WHERE username = 'zach33313';
  IF zach_id IS NULL THEN RETURN; END IF;

  -- Demo users follow Zach
  INSERT INTO follows (follower_id, following_id) VALUES
    ('11111111-aaaa-bbbb-cccc-000000000001', zach_id),
    ('11111111-aaaa-bbbb-cccc-000000000002', zach_id),
    ('11111111-aaaa-bbbb-cccc-000000000003', zach_id),
    ('11111111-aaaa-bbbb-cccc-000000000004', zach_id),
    ('11111111-aaaa-bbbb-cccc-000000000005', zach_id)
  ON CONFLICT DO NOTHING;

  -- Follow notifications for Zach
  INSERT INTO notifications (user_id, actor_id, type) VALUES
    (zach_id, '11111111-aaaa-bbbb-cccc-000000000001', 'follow'),
    (zach_id, '11111111-aaaa-bbbb-cccc-000000000002', 'follow'),
    (zach_id, '11111111-aaaa-bbbb-cccc-000000000003', 'follow'),
    (zach_id, '11111111-aaaa-bbbb-cccc-000000000004', 'follow'),
    (zach_id, '11111111-aaaa-bbbb-cccc-000000000005', 'follow');

  -- If Zach has any reviews, add likes and notifications
  FOR r IN SELECT id FROM reviews WHERE user_id = zach_id LOOP
    INSERT INTO likes (user_id, review_id) VALUES
      ('11111111-aaaa-bbbb-cccc-000000000001', r.id),
      ('11111111-aaaa-bbbb-cccc-000000000002', r.id),
      ('11111111-aaaa-bbbb-cccc-000000000003', r.id)
    ON CONFLICT DO NOTHING;

    INSERT INTO notifications (user_id, actor_id, type, review_id) VALUES
      (zach_id, '11111111-aaaa-bbbb-cccc-000000000001', 'like', r.id),
      (zach_id, '11111111-aaaa-bbbb-cccc-000000000002', 'like', r.id),
      (zach_id, '11111111-aaaa-bbbb-cccc-000000000003', 'like', r.id);

    INSERT INTO comments (review_id, user_id, body) VALUES
      (r.id, '11111111-aaaa-bbbb-cccc-000000000001', 'Love this review! Totally agree.'),
      (r.id, '11111111-aaaa-bbbb-cccc-000000000004', 'Great taste! Adding this to my list.');

    INSERT INTO notifications (user_id, actor_id, type, review_id) VALUES
      (zach_id, '11111111-aaaa-bbbb-cccc-000000000001', 'comment', r.id),
      (zach_id, '11111111-aaaa-bbbb-cccc-000000000004', 'comment', r.id);
  END LOOP;
END $$;

-- ═══════════════════════════════════════════════════
-- Done! The app now has:
-- - 5 demo users with unique personalities
-- - 30+ reviews across Music, Movies, Restaurants, Books, Parks
-- - Cross-user likes (~60% engagement rate)
-- - Cross-user comments (~30% engagement rate)
-- - Follow network between all demo users
-- - Demo users following the main user (zach33313)
-- - Notifications for the main user (follows, likes, comments)
-- ═══════════════════════════════════════════════════
