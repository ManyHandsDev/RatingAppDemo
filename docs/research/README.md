# Research Documentation

This directory contains research and recommendations for architectural and technical decisions in the project.

## Available Research Documents

### [feed_pagination_strategy.md](./feed_pagination_strategy.md)

**Topic**: Feed pagination for re-ranked/re-scored results

**Key Decision**: Use keyset pagination with composite cursor (score + created_at + reviewId)

**When to Use**:
- Implementing infinite scroll feeds with dynamic scoring
- Personalizing feed results based on user taste similarity
- Ensuring correct pagination when items are re-ranked between requests

**Summary**:
- Current implementation uses time-based cursor which can miss/duplicate items when scoring function changes
- Recommended approach: encode composite key as base64 cursor containing (score, createdAt, reviewId)
- Provides O(log n) performance with deterministic ordering
- Prevents duplicate items and missing items across pagination boundaries
- Fully compatible with Supabase and current codebase

**Implementation Time**: ~2-3 hours for implementation + testing

**Files to Modify**:
1. Create: `src/shared/lib/cursor-utils.ts`
2. Update: `src/features/feed/lib/feed-queries.ts`

---

## How to Use This Research

1. **Read the full document** (e.g., `feed_pagination_strategy.md`) for:
   - Detailed problem analysis
   - Comparison of alternatives
   - Complete implementation examples
   - Testing strategies
   - Database optimization tips

2. **Reference the RECOMMENDATION section** for the quick decision

3. **Use the QUICK START section** at the bottom for implementation workers to begin coding immediately

4. **Check SOURCES** for links to external references and further reading

---

## Contributing to Research

When adding new research documents:

1. Use markdown format with `.md` extension
2. Start with a clear **RECOMMENDATION** section
3. Include **INSTALLATION** or **USAGE EXAMPLE** if applicable
4. Document **ALTERNATIVES CONSIDERED** with trade-off analysis
5. Add **SOURCES** section with web search results
6. Link from this README with a brief description
7. Keep documents focused on a single architectural decision

---

Last Updated: March 2026
