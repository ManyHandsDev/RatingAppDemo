#!/usr/bin/env node
/**
 * Seed demo data for Vibe app.
 * Creates 5 demo auth users, then inserts profiles, items, reviews,
 * likes, comments, follows, and notifications.
 *
 * Usage: node scripts/seed-demo.mjs
 */

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.");
  console.error("Make sure your .env.local is set up. You can source it with:");
  console.error("  export $(grep -v '^#' .env.local | xargs) && node scripts/seed-demo.mjs");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEMO_USERS = [
  { id: "11111111-aaaa-bbbb-cccc-000000000001", email: "luna@demo.vibe", username: "luna_vibes", displayName: "Luna Martinez", bio: "Music obsessed. Coffee addict. Always looking for the next hidden gem restaurant.", themeColor: "#8B5CF6" },
  { id: "11111111-aaaa-bbbb-cccc-000000000002", email: "jake@demo.vibe", username: "jake_eats", displayName: "Jake Thompson", bio: "Foodie who rates everything. If I haven't reviewed it, it's not worth eating.", themeColor: "#F43F5E" },
  { id: "11111111-aaaa-bbbb-cccc-000000000003", email: "priya@demo.vibe", username: "cinema_sage", displayName: "Priya Patel", bio: "Film student. Criterion collector. Will argue about Kubrick at any hour.", themeColor: "#3B82F6" },
  { id: "11111111-aaaa-bbbb-cccc-000000000004", email: "marcus@demo.vibe", username: "trail_blazer", displayName: "Marcus Chen", bio: "Hiker, photographer, nature enthusiast. Reviewed 200+ trails and counting.", themeColor: "#10B981" },
  { id: "11111111-aaaa-bbbb-cccc-000000000005", email: "bea@demo.vibe", username: "bookworm_bee", displayName: "Beatrice Okafor", bio: "Reads 100 books a year. Podcasts while cooking. Always has a recommendation.", themeColor: "#F59E0B" },
];

async function createDemoUsers() {
  console.log("Creating demo auth users...");
  for (const u of DEMO_USERS) {
    // Check if user already exists by email
    const { data: existing } = await supabase.auth.admin.listUsers();
    const existingUser = existing?.users?.find(eu => eu.email === u.email);

    if (existingUser) {
      u.id = existingUser.id; // Use actual ID
      console.log(`  ✓ ${u.username} already exists (${u.id})`);
      continue;
    }

    const { data, error } = await supabase.auth.admin.createUser({
      email: u.email,
      password: "DemoPass123!",
      email_confirm: true,
      user_metadata: { username: u.username, display_name: u.displayName },
    });
    if (error) {
      console.error(`  ✗ ${u.username}: ${error.message}`);
    } else {
      u.id = data.user.id; // Capture actual UUID
      console.log(`  ✓ ${u.username} created (${u.id})`);
    }
  }
}

async function upsertProfiles() {
  console.log("Upserting profiles...");
  for (const u of DEMO_USERS) {
    const { error } = await supabase.from("profiles").upsert({
      id: u.id,
      username: u.username,
      display_name: u.displayName,
      bio: u.bio,
      theme_color: u.themeColor,
    }, { onConflict: "id" });
    if (error) console.error(`  ✗ profile ${u.username}: ${error.message}`);
    else console.log(`  ✓ profile ${u.username}`);
  }
}

async function ensureItems() {
  console.log("Checking items...");
  const { data: items } = await supabase.from("items").select("id, name").order("id");
  if (!items || items.length === 0) {
    console.log("  No items found — inserting seed items...");
    // Check categories first
    const { data: cats } = await supabase.from("categories").select("id, name");
    if (!cats || cats.length === 0) {
      console.log("  No categories found — inserting seed categories...");
      await supabase.from("categories").insert([
        { id: 1, name: "Music", slug: "music", icon: "music", rating_dimensions: ["production", "lyrics", "vibe"] },
        { id: 2, name: "Movies", slug: "movies", icon: "film", rating_dimensions: ["story", "visuals", "acting"] },
        { id: 3, name: "Restaurants", slug: "restaurants", icon: "utensils", rating_dimensions: ["flavor", "ambiance", "service"] },
        { id: 4, name: "Books", slug: "books", icon: "book-open", rating_dimensions: ["writing", "plot", "characters"] },
        { id: 5, name: "Parks", slug: "parks", icon: "trees", rating_dimensions: ["scenery", "trails", "facilities"] },
      ]);
    }
    // Insert items
    const seedItems = [
      { id: 1, name: "Abbey Road", description: "The Beatles (1969)", category_id: 1 },
      { id: 2, name: "To Pimp a Butterfly", description: "Kendrick Lamar (2015)", category_id: 1 },
      { id: 3, name: "Random Access Memories", description: "Daft Punk (2013)", category_id: 1 },
      { id: 4, name: "Blue", description: "Joni Mitchell (1971)", category_id: 1 },
      { id: 5, name: "In Rainbows", description: "Radiohead (2007)", category_id: 1 },
      { id: 6, name: "Parasite", description: "Bong Joon-ho (2019)", category_id: 2 },
      { id: 7, name: "Everything Everywhere All at Once", description: "Daniels (2022)", category_id: 2 },
      { id: 8, name: "Spider-Man: Into the Spider-Verse", description: "Sony (2018)", category_id: 2 },
      { id: 9, name: "Noma", description: "Copenhagen, Denmark — New Nordic cuisine", category_id: 3 },
      { id: 10, name: "Joe's Pizza", description: "New York City — Classic NYC slice", category_id: 3 },
      { id: 11, name: "Dishoom", description: "London, UK — Bombay-style cafe", category_id: 3 },
      { id: 12, name: "Dune", description: "Frank Herbert (1965)", category_id: 4 },
      { id: 13, name: "Normal People", description: "Sally Rooney (2018)", category_id: 4 },
      { id: 14, name: "Piranesi", description: "Susanna Clarke (2020)", category_id: 4 },
      { id: 15, name: "Yosemite National Park", description: "California, USA", category_id: 5 },
      { id: 16, name: "Golden Circle", description: "Iceland", category_id: 5 },
      { id: 17, name: "Machu Picchu", description: "Cusco Region, Peru", category_id: 5 },
    ];
    const { error } = await supabase.from("items").upsert(seedItems, { onConflict: "id" });
    if (error) console.error(`  ✗ items: ${error.message}`);
    else console.log(`  ✓ ${seedItems.length} items inserted`);
  } else {
    console.log(`  ✓ ${items.length} items already exist`);
  }
}

async function insertReviews() {
  console.log("Inserting reviews...");
  const reviews = [
    // Music
    { user_id: DEMO_USERS[0].id, item_id: 1, overall_score: 5.0, title: "Timeless masterpiece", body: "Every track on Abbey Road is perfection. The medley on side two is the greatest thing ever recorded. 55 years later and nothing comes close.", photo_urls: [] },
    { user_id: DEMO_USERS[0].id, item_id: 2, overall_score: 4.5, title: "Changed hip-hop forever", body: "TPAB is a cultural landmark. The jazz fusion, the spoken word, the thematic depth — Kendrick created something truly unprecedented.", photo_urls: [] },
    { user_id: DEMO_USERS[0].id, item_id: 3, overall_score: 4.0, title: "Pure electronic bliss", body: "RAM brought disco and funk back in the most Daft Punk way possible. Get Lucky is a forever banger but the deep cuts are even better.", photo_urls: [] },
    { user_id: DEMO_USERS[2].id, item_id: 1, overall_score: 4.5, title: "The Beatles at their peak", body: "The songwriting craft on display here is unmatched. Something and Here Comes The Sun are standouts but the whole album flows beautifully.", photo_urls: [] },
    { user_id: DEMO_USERS[2].id, item_id: 4, overall_score: 5.0, title: "Raw emotional vulnerability", body: "Joni Mitchell poured her soul into Blue. A Case of You might be the most beautiful song ever written. Essential listening.", photo_urls: [] },
    { user_id: DEMO_USERS[4].id, item_id: 3, overall_score: 3.5, title: "Good but overhyped", body: "RAM has great production but feels a bit one-note after a while. Touch is an incredible track though. The rest blend together for me.", photo_urls: [] },
    { user_id: DEMO_USERS[4].id, item_id: 5, overall_score: 4.5, title: "Radiohead's warm side", body: "In Rainbows feels like a hug from your favorite album. Reckoner and Nude are devastatingly beautiful. Their most human record.", photo_urls: [] },
    { user_id: DEMO_USERS[3].id, item_id: 2, overall_score: 4.0, title: "A dense listen worth the effort", body: "Took me three listens to really get TPAB. Now it's one of my all-time favorites. The messaging is powerful and the musicality is insane.", photo_urls: [] },
    // Movies
    { user_id: DEMO_USERS[2].id, item_id: 6, overall_score: 5.0, title: "Perfect filmmaking", body: "Parasite is a masterclass in tone, pacing, and social commentary. Every scene serves a purpose. Bong Joon-ho at his absolute best.", photo_urls: [] },
    { user_id: DEMO_USERS[2].id, item_id: 7, overall_score: 4.5, title: "Wildest movie I've ever seen", body: "EEAAO is chaotic, emotional, hilarious, and profound all at once. Michelle Yeoh deserved every award. The bagel universe broke me.", photo_urls: [] },
    { user_id: DEMO_USERS[2].id, item_id: 8, overall_score: 4.0, title: "Visual revolution", body: "Spider-Verse pushed animation to new heights. The art style changes for each universe are genius. Story is solid too.", photo_urls: [] },
    { user_id: DEMO_USERS[0].id, item_id: 6, overall_score: 4.5, title: "Had me on the edge of my seat", body: "Went in blind and was absolutely floored. The tonal shift halfway through is genuinely shocking. Will never look at stairs the same way.", photo_urls: [] },
    { user_id: DEMO_USERS[1].id, item_id: 7, overall_score: 4.0, title: "Overstimulating in the best way", body: "My brain needed a reboot after watching this. But the mother-daughter story at its core is incredibly touching. Bring tissues.", photo_urls: [] },
    { user_id: DEMO_USERS[3].id, item_id: 6, overall_score: 4.5, title: "A thriller unlike any other", body: "The class dynamics in Parasite hit different. Every rewatch reveals new details. The peach metaphor still gives me chills.", photo_urls: [] },
    { user_id: DEMO_USERS[4].id, item_id: 8, overall_score: 5.0, title: "Animated perfection", body: "This is what happens when you let artists go wild. Every frame is a painting. Miles Morales is the best Spider-Man, full stop.", photo_urls: [] },
    // Restaurants
    { user_id: DEMO_USERS[1].id, item_id: 9, overall_score: 5.0, title: "Once in a lifetime dining", body: "Noma redefined what food can be. Every course was an experience. The fermented berry dessert haunts my dreams. Worth every penny.", photo_urls: [] },
    { user_id: DEMO_USERS[1].id, item_id: 10, overall_score: 4.5, title: "The GOAT of NYC pizza", body: "Joe's is proof that simplicity wins. That thin crust, that sauce ratio — perfection. Don't let anyone tell you dollar slices compare.", photo_urls: [] },
    { user_id: DEMO_USERS[1].id, item_id: 11, overall_score: 4.0, title: "Incredible Indian cuisine", body: "Dishoom nails the Bombay cafe vibe. The black daal is legendary — 24 hours of slow cooking and you can taste every minute.", photo_urls: [] },
    { user_id: DEMO_USERS[0].id, item_id: 10, overall_score: 4.0, title: "A New York institution", body: "Grabbed a slice at 2am after a concert. Perfect crispy bottom, foldable, exactly what pizza should be. No pretension, just great food.", photo_urls: [] },
    { user_id: DEMO_USERS[3].id, item_id: 11, overall_score: 3.5, title: "Good but overly hyped", body: "Dishoom has great atmosphere and the food is solid, but the 90-minute wait dampened the experience. Daal was incredible though.", photo_urls: [] },
    { user_id: DEMO_USERS[4].id, item_id: 9, overall_score: 4.5, title: "Art on a plate", body: "Noma is less a restaurant and more a performance. Some courses were confusing but the ones that landed were transcendent.", photo_urls: [] },
    // Books
    { user_id: DEMO_USERS[4].id, item_id: 12, overall_score: 5.0, title: "A staggering work of genius", body: "Dune builds a world so rich and detailed you feel the sand in your teeth. Herbert was decades ahead of his time.", photo_urls: [] },
    { user_id: DEMO_USERS[4].id, item_id: 13, overall_score: 4.5, title: "Quiet devastation", body: "Normal People captures the ache of young love so precisely it hurts. Rooney writes with surgical precision. Read it in one sitting.", photo_urls: [] },
    { user_id: DEMO_USERS[4].id, item_id: 14, overall_score: 4.0, title: "Mind-bending and beautiful", body: "Piranesi is unlike anything I've read. The world-building through journal entries is masterful. It unfolds like a dream.", photo_urls: [] },
    { user_id: DEMO_USERS[2].id, item_id: 12, overall_score: 4.0, title: "Epic but dense", body: "Dune rewards patience. The political intrigue is gripping but some chapters drag. The payoff is worth it.", photo_urls: [] },
    { user_id: DEMO_USERS[0].id, item_id: 13, overall_score: 4.0, title: "Uncomfortably relatable", body: "Rooney captures millennial love and miscommunication perfectly. Connell and Marianne feel real in a way most fictional characters don't.", photo_urls: [] },
    // Parks
    { user_id: DEMO_USERS[3].id, item_id: 15, overall_score: 5.0, title: "Nature at its most dramatic", body: "Yosemite in spring is indescribable. The waterfalls are thundering, the meadows are green, and El Capitan makes you feel tiny in the best way.", photo_urls: [] },
    { user_id: DEMO_USERS[3].id, item_id: 16, overall_score: 4.5, title: "Pure Icelandic magic", body: "The Golden Circle is a must-do. Geysir erupting, Gullfoss roaring, Thingvellir's tectonic plates — all in one day. Dress warm.", photo_urls: [] },
    { user_id: DEMO_USERS[3].id, item_id: 17, overall_score: 4.0, title: "Ancient wonder", body: "Seeing Machu Picchu at sunrise is a core memory. The Inca Trail is tough but absolutely worth the 4-day trek. Go in dry season.", photo_urls: [] },
    { user_id: DEMO_USERS[0].id, item_id: 15, overall_score: 4.5, title: "Bucket list checked", body: "Camped in Yosemite Valley for 3 nights. Woke up to deer outside the tent. Half Dome hike was the hardest and most rewarding thing I've done.", photo_urls: [] },
    { user_id: DEMO_USERS[1].id, item_id: 15, overall_score: 4.0, title: "Beautiful but crowded", body: "Yosemite is stunning but the crowds in summer are intense. Go early or visit in shoulder season. The food at the lodge is surprisingly good.", photo_urls: [] },
  ];

  let inserted = 0;
  for (const r of reviews) {
    // Check for existing review first
    const { data: existing } = await supabase
      .from("reviews")
      .select("id")
      .eq("user_id", r.user_id)
      .eq("item_id", r.item_id)
      .maybeSingle();

    if (existing) {
      inserted++;
      continue;
    }

    const { error } = await supabase.from("reviews").insert(r);
    if (error) {
      console.error(`  ✗ review "${r.title}": ${error.message}`);
    } else {
      inserted++;
    }
  }
  console.log(`  ✓ ${inserted}/${reviews.length} reviews`);
}

async function insertFollows() {
  console.log("Inserting follows...");
  const follows = [
    { follower_id: DEMO_USERS[0].id, following_id: DEMO_USERS[1].id },
    { follower_id: DEMO_USERS[0].id, following_id: DEMO_USERS[2].id },
    { follower_id: DEMO_USERS[0].id, following_id: DEMO_USERS[3].id },
    { follower_id: DEMO_USERS[1].id, following_id: DEMO_USERS[0].id },
    { follower_id: DEMO_USERS[1].id, following_id: DEMO_USERS[2].id },
    { follower_id: DEMO_USERS[2].id, following_id: DEMO_USERS[0].id },
    { follower_id: DEMO_USERS[2].id, following_id: DEMO_USERS[4].id },
    { follower_id: DEMO_USERS[3].id, following_id: DEMO_USERS[0].id },
    { follower_id: DEMO_USERS[3].id, following_id: DEMO_USERS[1].id },
    { follower_id: DEMO_USERS[4].id, following_id: DEMO_USERS[0].id },
    { follower_id: DEMO_USERS[4].id, following_id: DEMO_USERS[2].id },
    { follower_id: DEMO_USERS[4].id, following_id: DEMO_USERS[3].id },
  ];

  for (const f of follows) {
    await supabase.from("follows").upsert(f, { onConflict: "follower_id,following_id" });
  }
  console.log(`  ✓ ${follows.length} follows`);
}

async function insertLikesAndComments() {
  console.log("Inserting likes and comments...");

  // Get all demo reviews
  const { data: reviews } = await supabase
    .from("reviews")
    .select("id, user_id")
    .in("user_id", DEMO_USERS.map(u => u.id));

  if (!reviews || reviews.length === 0) {
    console.log("  No reviews found to like/comment on");
    return;
  }

  const commentTexts = [
    "Totally agree with this!",
    "This is such a great take.",
    "You put into words what I've been thinking.",
    "Hard disagree but I respect the opinion.",
    "Adding this to my list right now.",
    "This review convinced me to try it.",
    "Couldn't have said it better myself.",
    "Interesting perspective!",
    "Finally someone who gets it.",
    "I need to revisit this after reading your review.",
  ];

  let likeCount = 0;
  let commentCount = 0;

  for (const review of reviews) {
    for (const user of DEMO_USERS) {
      if (user.id === review.user_id) continue;

      // ~60% chance of like
      if (Math.random() < 0.6) {
        const { error } = await supabase.from("likes").upsert(
          { user_id: user.id, review_id: review.id },
          { onConflict: "user_id,review_id" }
        );
        if (!error) likeCount++;
      }

      // ~30% chance of comment
      if (Math.random() < 0.3) {
        const text = commentTexts[Math.floor(Math.random() * commentTexts.length)];
        const { error } = await supabase.from("comments").insert({
          review_id: review.id,
          user_id: user.id,
          body: text,
        });
        if (!error) commentCount++;
      }
    }
  }

  console.log(`  ✓ ${likeCount} likes, ${commentCount} comments`);
}

async function insertZachNotifications() {
  console.log("Setting up notifications for main user...");

  const { data: zach } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", "zach33313")
    .maybeSingle();

  if (!zach) {
    console.log("  ⚠ User 'zach33313' not found — skipping notifications");
    return;
  }

  // Demo users follow Zach
  for (const u of DEMO_USERS) {
    await supabase.from("follows").upsert(
      { follower_id: u.id, following_id: zach.id },
      { onConflict: "follower_id,following_id" }
    );
    await supabase.from("notifications").insert({
      user_id: zach.id,
      actor_id: u.id,
      type: "follow",
    });
  }

  // Like Zach's reviews
  const { data: zachReviews } = await supabase
    .from("reviews")
    .select("id")
    .eq("user_id", zach.id);

  if (zachReviews && zachReviews.length > 0) {
    for (const r of zachReviews) {
      for (let i = 0; i < 3; i++) {
        await supabase.from("likes").upsert(
          { user_id: DEMO_USERS[i].id, review_id: r.id },
          { onConflict: "user_id,review_id" }
        );
        await supabase.from("notifications").insert({
          user_id: zach.id,
          actor_id: DEMO_USERS[i].id,
          type: "like",
          review_id: r.id,
        });
      }

      await supabase.from("comments").insert([
        { review_id: r.id, user_id: DEMO_USERS[0].id, body: "Love this review! Totally agree." },
        { review_id: r.id, user_id: DEMO_USERS[3].id, body: "Great taste! Adding this to my list." },
      ]);

      await supabase.from("notifications").insert([
        { user_id: zach.id, actor_id: DEMO_USERS[0].id, type: "comment", review_id: r.id },
        { user_id: zach.id, actor_id: DEMO_USERS[3].id, type: "comment", review_id: r.id },
      ]);
    }
  }

  console.log(`  ✓ Notifications for zach33313`);
}

async function main() {
  console.log("═══ Vibe Demo Seed ═══\n");

  await createDemoUsers();
  await upsertProfiles();
  await ensureItems();
  await insertReviews();
  await insertFollows();
  await insertLikesAndComments();
  await insertZachNotifications();

  console.log("\n═══ Done! ═══");
}

main().catch(console.error);
