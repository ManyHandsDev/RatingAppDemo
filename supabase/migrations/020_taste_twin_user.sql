-- Create a "taste twin" demo user with similar taste to zach33313
-- This user shares overlapping music/TV/park preferences with Zach

-- Generate a stable UUID for the new user
DO $$
DECLARE
  twin_id UUID := 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
BEGIN
  -- Insert into auth.users (required for FK constraint on profiles)
  INSERT INTO auth.users (
    id,
    instance_id,
    email,
    encrypted_password,
    email_confirmed_at,
    created_at,
    updated_at,
    raw_app_meta_data,
    raw_user_meta_data,
    aud,
    role
  ) VALUES (
    twin_id,
    '00000000-0000-0000-0000-000000000000',
    'echo_wave@demo.vibe',
    '$2a$10$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUVWXYZ012',
    NOW(),
    NOW(),
    NOW(),
    '{"provider":"email","providers":["email"]}',
    '{"username":"echo_wave"}',
    'authenticated',
    'authenticated'
  ) ON CONFLICT (id) DO NOTHING;

  -- Create profile
  INSERT INTO profiles (id, username, display_name, bio, avatar_url, theme_color, created_at)
  VALUES (
    twin_id,
    'echo_wave',
    'Echo',
    'Electronic music nerd. Club culture enthusiast. Binge watcher. Bay Area local.',
    NULL,
    '#8B5CF6',
    NOW() - INTERVAL '30 days'
  ) ON CONFLICT (id) DO UPDATE SET
    username = EXCLUDED.username,
    display_name = EXCLUDED.display_name,
    bio = EXCLUDED.bio;

  -- Reviews: overlap with Zach's items + similar taste profile
  -- Zach reviewed: Wett (4.5), egobaby (4.0), YUNG SHERMAN (5.0), Love Me (5.0), Lost (5.0), Burton Park (3.0)

  -- Review 1: Love Me (same as Zach - 4.5 vs Zach's 5.0)
  INSERT INTO reviews (user_id, item_id, overall_score, title, body, created_at)
  VALUES (
    twin_id,
    (SELECT id FROM items WHERE name = 'Love Me'),
    4.5,
    'Absolute bop',
    'This track is everything. The production is insane and the vocal layering is so satisfying. Had it on repeat for a week straight.',
    NOW() - INTERVAL '12 days'
  ) ON CONFLICT DO NOTHING;

  -- Review 2: Wett (same as Zach - 5.0 vs Zach's 4.5)
  INSERT INTO reviews (user_id, item_id, overall_score, title, body, created_at)
  VALUES (
    twin_id,
    (SELECT id FROM items WHERE name = 'Wett (Water2)'),
    5.0,
    'Water2 does not miss',
    'This is the kind of production that makes you rethink what music can be. Texturally incredible.',
    NOW() - INTERVAL '18 days'
  ) ON CONFLICT DO NOTHING;

  -- Review 3: YUNG SHERMAN (same as Zach - 4.5 vs Zach's 5.0)
  INSERT INTO reviews (user_id, item_id, overall_score, title, body, created_at)
  VALUES (
    twin_id,
    (SELECT id FROM items WHERE name = 'YUNG SHERMAN (feat Yung Sherman)'),
    4.5,
    'Shield Gang forever',
    'Yung Sherman production is always so ethereal. This track captures that dreamy SBE/GTB energy perfectly.',
    NOW() - INTERVAL '14 days'
  ) ON CONFLICT DO NOTHING;

  -- Review 4: Lost (same as Zach - 4.5 vs Zach's 5.0)
  INSERT INTO reviews (user_id, item_id, overall_score, title, body, created_at)
  VALUES (
    twin_id,
    (SELECT id FROM items WHERE name = 'Lost'),
    4.5,
    'Still holds up',
    'Rewatched the whole thing recently. The character arcs are so well done. Desmond episodes are peak TV.',
    NOW() - INTERVAL '8 days'
  ) ON CONFLICT DO NOTHING;

  -- Review 5: Random Access Memories (electronic music overlap)
  INSERT INTO reviews (user_id, item_id, overall_score, title, body, created_at)
  VALUES (
    twin_id,
    (SELECT id FROM items WHERE name = 'Random Access Memories'),
    5.0,
    'Daft Punk went out on top',
    'Perfect blend of electronic and live instrumentation. Giorgio by Moroder alone is worth the listen.',
    NOW() - INTERVAL '20 days'
  ) ON CONFLICT DO NOTHING;

  -- Review 6: egobaby (same as Zach - 4.5 vs Zach's 4.0)
  INSERT INTO reviews (user_id, item_id, overall_score, title, body, created_at)
  VALUES (
    twin_id,
    (SELECT id FROM items WHERE name = 'egobaby'),
    4.5,
    'Ego trip',
    'The beat switch halfway through is nasty. This kind of experimental production deserves more attention.',
    NOW() - INTERVAL '16 days'
  ) ON CONFLICT DO NOTHING;

  -- Review 7: Severance (TV binge overlap)
  INSERT INTO reviews (user_id, item_id, overall_score, title, body, created_at)
  VALUES (
    twin_id,
    (SELECT id FROM items WHERE name = 'Severance'),
    5.0,
    'The waffle party haunts me',
    'Most unsettling show in years. The way they build tension through mundane corporate aesthetics is genius.',
    NOW() - INTERVAL '6 days'
  ) ON CONFLICT DO NOTHING;

  -- Review 8: Burton Park (same as Zach - 3.5 vs Zach's 3.0)
  INSERT INTO reviews (user_id, item_id, overall_score, title, body, created_at)
  VALUES (
    twin_id,
    (SELECT id FROM items WHERE name = 'Burton Park'),
    3.5,
    'Solid neighborhood park',
    'Good for a quick walk. The playground area is nice. Nothing spectacular but a reliable local spot.',
    NOW() - INTERVAL '4 days'
  ) ON CONFLICT DO NOTHING;

  -- Review 9: Fleabag (TV taste)
  INSERT INTO reviews (user_id, item_id, overall_score, title, body, created_at)
  VALUES (
    twin_id,
    (SELECT id FROM items WHERE name = 'Fleabag'),
    4.5,
    'Breaking the fourth wall never gets old',
    'Phoebe Waller-Bridge is a genius. Season 2 with the hot priest is some of the best TV writing ever.',
    NOW() - INTERVAL '10 days'
  ) ON CONFLICT DO NOTHING;

  -- Review 10: Stardew Valley (chill gaming)
  INSERT INTO reviews (user_id, item_id, overall_score, title, body, created_at)
  VALUES (
    twin_id,
    (SELECT id FROM items WHERE name = 'Stardew Valley'),
    4.0,
    'Zen farming simulator',
    'Perfect game to wind down with after work. The community center grind is surprisingly addictive.',
    NOW() - INTERVAL '22 days'
  ) ON CONFLICT DO NOTHING;

END $$;

-- Add tags for all of echo_wave's reviews
-- Music tags matching Zach's taste profile (electronic, pop, club)
INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('pop'), ('dance'), ('club'), ('euro')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Love Me')
  AND r.user_id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('electronic'), ('experimental'), ('ambient'), ('production')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Wett (Water2)')
  AND r.user_id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('electronic'), ('cloud-rap'), ('ambient'), ('dreamy')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'YUNG SHERMAN (feat Yung Sherman)')
  AND r.user_id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('electronic'), ('experimental'), ('ego'), ('production')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'egobaby')
  AND r.user_id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('electronic'), ('disco'), ('funk'), ('dance')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Random Access Memories')
  AND r.user_id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('binge-worthy'), ('rewatchable'), ('gripping'), ('mystery')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Lost')
  AND r.user_id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('sci-fi'), ('thriller'), ('mystery'), ('binge-worthy')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Severance')
  AND r.user_id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('san-carlos'), ('local'), ('family-friendly'), ('neighborhood')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Burton Park')
  AND r.user_id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('comedy'), ('british'), ('drama'), ('rewatchable')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Fleabag')
  AND r.user_id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('simulation'), ('farming'), ('cozy'), ('indie')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Stardew Valley')
  AND r.user_id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
ON CONFLICT DO NOTHING;

-- Also add tags to Zach's reviews that are missing tags
-- (Wett, egobaby, YUNG SHERMAN have no tags currently)
INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('electronic'), ('experimental'), ('ambient'), ('production')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'Wett (Water2)')
  AND r.user_id = (SELECT id FROM profiles WHERE username = 'zach33313')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('electronic'), ('experimental'), ('ego'), ('production')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'egobaby')
  AND r.user_id = (SELECT id FROM profiles WHERE username = 'zach33313')
ON CONFLICT DO NOTHING;

INSERT INTO review_tags (review_id, tag)
SELECT r.id, t.tag
FROM reviews r
CROSS JOIN LATERAL (VALUES ('electronic'), ('cloud-rap'), ('dreamy'), ('ambient')) AS t(tag)
WHERE r.item_id = (SELECT id FROM items WHERE name = 'YUNG SHERMAN (feat Yung Sherman)')
  AND r.user_id = (SELECT id FROM profiles WHERE username = 'zach33313')
ON CONFLICT DO NOTHING;

-- Refresh materialized views
REFRESH MATERIALIZED VIEW user_tag_vectors;
