#!/usr/bin/env python3
"""
Compute GloVe-based cosine similarities for Vibe app users and items.

Reads tags from review_tags, loads only the needed GloVe vectors,
computes per-user and per-item average embeddings, then writes
pairwise cosine similarities to the database.

Usage:
    python3 scripts/compute-embeddings.py

Env vars (reads from .env.local automatically):
    NEXT_PUBLIC_SUPABASE_URL  - Supabase project URL
    SUPABASE_SERVICE_ROLE_KEY - Service role key for writes

Requires: numpy, requests (both pre-installed)
GloVe file: ~/Downloads/glove.840B.300d.txt
"""

import os
import sys
import time
import numpy as np
import requests
from pathlib import Path
from itertools import combinations

# ── Configuration ───────────────────────────────────

GLOVE_PATH = Path.home() / "Downloads" / "glove.840B.300d.txt"
EMBEDDING_DIM = 300

# Load env from .env.local
def load_env():
    env_path = Path(__file__).parent.parent / ".env.local"
    if env_path.exists():
        with open(env_path) as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    key, _, value = line.partition("=")
                    os.environ.setdefault(key.strip(), value.strip())

load_env()

SUPABASE_URL = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")

if not SUPABASE_URL or not SERVICE_KEY:
    print("Error: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set")
    sys.exit(1)

HEADERS = {
    "apikey": SERVICE_KEY,
    "Authorization": f"Bearer {SERVICE_KEY}",
    "Content-Type": "application/json",
    "Prefer": "return=minimal",
}


# ── Supabase REST helpers ───────────────────────────

def supabase_get(table: str, params: dict = None) -> list:
    """GET rows from a Supabase table via REST API."""
    url = f"{SUPABASE_URL}/rest/v1/{table}"
    resp = requests.get(url, headers=HEADERS, params=params or {})
    resp.raise_for_status()
    return resp.json()


def supabase_upsert(table: str, rows: list[dict]) -> None:
    """Upsert rows into a Supabase table via REST API."""
    if not rows:
        return
    url = f"{SUPABASE_URL}/rest/v1/{table}"
    headers = {**HEADERS, "Prefer": "resolution=merge-duplicates,return=minimal"}
    # Batch in chunks of 500
    for i in range(0, len(rows), 500):
        chunk = rows[i : i + 500]
        resp = requests.post(url, headers=headers, json=chunk)
        resp.raise_for_status()


def supabase_delete(table: str, params: str = "") -> None:
    """DELETE rows from a Supabase table."""
    url = f"{SUPABASE_URL}/rest/v1/{table}?{params}" if params else f"{SUPABASE_URL}/rest/v1/{table}"
    # Need a filter to delete - delete all by using a broad filter
    headers = {**HEADERS, "Prefer": "return=minimal"}
    resp = requests.delete(url, headers=headers)
    resp.raise_for_status()


# ── GloVe loading ───────────────────────────────────

def load_glove_vectors(needed_words: set[str]) -> dict[str, np.ndarray]:
    """Load only the GloVe vectors we need from the file."""
    print(f"Loading GloVe vectors for {len(needed_words)} unique words...")
    # Normalize needed words to lowercase for matching
    needed_lower = {w.lower() for w in needed_words}
    vectors = {}
    t0 = time.time()

    with open(GLOVE_PATH, "r", encoding="utf-8") as f:
        for line_num, line in enumerate(f):
            if line_num % 500000 == 0 and line_num > 0:
                print(f"  ...scanned {line_num:,} lines, found {len(vectors)}/{len(needed_lower)} vectors")

            # Fast check: first token before space
            space_idx = line.index(" ")
            word = line[:space_idx]

            if word.lower() in needed_lower:
                parts = line.rstrip().split(" ")
                vec = np.array([float(x) for x in parts[1:]], dtype=np.float32)
                if vec.shape[0] == EMBEDDING_DIM:
                    vectors[word.lower()] = vec

                # Stop early if we've found all words
                if len(vectors) >= len(needed_lower):
                    break

    elapsed = time.time() - t0
    print(f"Loaded {len(vectors)} vectors in {elapsed:.1f}s")
    return vectors


# ── Embedding computation ───────────────────────────

def compute_embedding(tags: list[str], vectors: dict[str, np.ndarray]) -> np.ndarray | None:
    """Compute average GloVe embedding for a list of tags."""
    vecs = []
    for tag in tags:
        # Tags may be multi-word (e.g. "open-world"), average each word
        words = tag.lower().replace("-", " ").replace("_", " ").split()
        for word in words:
            if word in vectors:
                vecs.append(vectors[word])

    if not vecs:
        return None
    return np.mean(vecs, axis=0)


def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    """Compute cosine similarity between two vectors."""
    dot = np.dot(a, b)
    norm_a = np.linalg.norm(a)
    norm_b = np.linalg.norm(b)
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return float(dot / (norm_a * norm_b))


# ── Main ────────────────────────────────────────────

def main():
    if not GLOVE_PATH.exists():
        print(f"Error: GloVe file not found at {GLOVE_PATH}")
        sys.exit(1)

    print("=" * 60)
    print("Vibe App - GloVe Embedding Similarity Computation")
    print("=" * 60)

    # Step 1: Fetch all tags from review_tags
    print("\n[1/6] Fetching tags from review_tags...")
    tags_data = supabase_get("review_tags", {"select": "review_id,tag"})
    print(f"  Found {len(tags_data)} review-tag pairs")

    # Step 2: Fetch reviews to map review_id → user_id and item_id
    print("\n[2/6] Fetching reviews for user/item mapping...")
    reviews_data = supabase_get("reviews", {"select": "id,user_id,item_id"})
    review_to_user = {r["id"]: r["user_id"] for r in reviews_data}
    review_to_item = {r["id"]: r["item_id"] for r in reviews_data}
    print(f"  Found {len(reviews_data)} reviews")

    # Group tags by user and by item
    user_tags: dict[str, list[str]] = {}
    item_tags: dict[int, list[str]] = {}

    for rt in tags_data:
        rid = rt["review_id"]
        tag = rt["tag"]
        uid = review_to_user.get(rid)
        iid = review_to_item.get(rid)

        if uid:
            user_tags.setdefault(uid, []).append(tag)
        if iid:
            item_tags.setdefault(iid, []).append(tag)

    print(f"  Users with tags: {len(user_tags)}")
    print(f"  Items with tags: {len(item_tags)}")

    # Collect all unique words needed for GloVe lookup
    all_tags = set()
    for tags in user_tags.values():
        all_tags.update(tags)
    for tags in item_tags.values():
        all_tags.update(tags)

    # Expand compound tags into individual words
    all_words = set()
    for tag in all_tags:
        words = tag.lower().replace("-", " ").replace("_", " ").split()
        all_words.update(words)

    print(f"  Unique tags: {len(all_tags)}, unique words: {len(all_words)}")

    # Step 3: Load GloVe vectors
    print(f"\n[3/6] Loading GloVe vectors from {GLOVE_PATH}...")
    vectors = load_glove_vectors(all_words)

    # Step 4: Compute embeddings
    print("\n[4/6] Computing user and item embeddings...")

    user_embeddings: dict[str, np.ndarray] = {}
    for uid, tags in user_tags.items():
        emb = compute_embedding(tags, vectors)
        if emb is not None:
            user_embeddings[uid] = emb

    item_embeddings: dict[int, np.ndarray] = {}
    for iid, tags in item_tags.items():
        emb = compute_embedding(tags, vectors)
        if emb is not None:
            item_embeddings[iid] = emb

    print(f"  User embeddings: {len(user_embeddings)}")
    print(f"  Item embeddings: {len(item_embeddings)}")

    # Step 5: Compute pairwise similarities
    print("\n[5/6] Computing pairwise cosine similarities...")

    # User-user similarities
    user_ids = sorted(user_embeddings.keys())
    user_pairs = []
    for uid_a, uid_b in combinations(user_ids, 2):
        # Ensure user_a < user_b (UUIDs sort lexicographically)
        a, b = (uid_a, uid_b) if uid_a < uid_b else (uid_b, uid_a)
        sim = cosine_similarity(user_embeddings[uid_a], user_embeddings[uid_b])
        user_pairs.append({
            "user_a": a,
            "user_b": b,
            "cosine_similarity": round(sim, 6),
        })

    print(f"  User pairs: {len(user_pairs)}")

    # Item-item similarities
    item_ids = sorted(item_embeddings.keys())
    item_pairs = []
    for iid_a, iid_b in combinations(item_ids, 2):
        a, b = (iid_a, iid_b) if iid_a < iid_b else (iid_b, iid_a)
        sim = cosine_similarity(item_embeddings[iid_a], item_embeddings[iid_b])
        item_pairs.append({
            "item_a": a,
            "item_b": b,
            "cosine_similarity": round(sim, 6),
        })

    print(f"  Item pairs: {len(item_pairs)}")

    # Step 6: Write to database
    print("\n[6/6] Writing similarities to database...")

    # Clear existing data first
    print("  Clearing existing user_embedding_similarities...")
    supabase_delete("user_embedding_similarities", "user_a=neq.00000000-0000-0000-0000-000000000000")
    print("  Clearing existing item_embedding_similarities...")
    supabase_delete("item_embedding_similarities", "item_a=neq.0")

    # Upsert new data
    print(f"  Writing {len(user_pairs)} user similarity pairs...")
    supabase_upsert("user_embedding_similarities", user_pairs)

    print(f"  Writing {len(item_pairs)} item similarity pairs...")
    supabase_upsert("item_embedding_similarities", item_pairs)

    # Print summary
    print("\n" + "=" * 60)
    print("DONE!")
    print(f"  Users processed: {len(user_embeddings)}")
    print(f"  Items processed: {len(item_embeddings)}")
    print(f"  User similarity pairs: {len(user_pairs)}")
    print(f"  Item similarity pairs: {len(item_pairs)}")

    # Show top user similarities
    if user_pairs:
        top_user = sorted(user_pairs, key=lambda x: x["cosine_similarity"], reverse=True)[:5]
        print("\n  Top 5 user similarities:")
        for p in top_user:
            print(f"    {p['user_a'][:8]}... <-> {p['user_b'][:8]}...: {p['cosine_similarity']:.4f}")

    # Show top item similarities
    if item_pairs:
        top_item = sorted(item_pairs, key=lambda x: x["cosine_similarity"], reverse=True)[:5]
        print("\n  Top 5 item similarities:")
        for p in top_item:
            print(f"    item {p['item_a']} <-> item {p['item_b']}: {p['cosine_similarity']:.4f}")

    print("=" * 60)


if __name__ == "__main__":
    main()
