import { notFound } from "next/navigation";
import { createServerClient } from "@/shared/lib/supabase/server";
import { getItemById, getRatingDistribution, getSimilarItems } from "@/features/item/lib/item-queries";
import { ItemDetail } from "@/features/item/components/item-detail";
import { ItemReviewList } from "@/features/item/components/item-review-list";
import { SimilarItems } from "@/features/item/components/similar-items";
import type { ReviewWithAuthor } from "@/shared/types/common";

interface ItemPageProps {
  params: Promise<{ id: string }>;
}

export default async function ItemPage({ params }: ItemPageProps) {
  const { id: rawId } = await params;
  const itemId = Number(rawId);

  if (Number.isNaN(itemId) || itemId <= 0) {
    notFound();
  }

  const [item, ratingDistribution, similarItems] = await Promise.all([
    getItemById(itemId),
    getRatingDistribution(itemId),
    getSimilarItems(itemId, 6),
  ]);

  if (!item) {
    notFound();
  }

  // Check if the current user has already reviewed this item
  let userReview: ReviewWithAuthor | null = null;
  const supabase = await createServerClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (authUser) {
    const { data: reviewRow } = await supabase
      .from("reviews")
      .select(
        `
        id,
        overall_score,
        title,
        body,
        photo_urls,
        created_at,
        profiles:user_id (
          id,
          username,
          display_name,
          avatar_url
        ),
        items:item_id (
          id,
          name,
          image_url,
          categories:category_id (
            slug
          )
        ),
        review_ratings (
          dimension,
          score
        )
      `
      )
      .eq("item_id", itemId)
      .eq("user_id", authUser.id)
      .single();

    if (reviewRow) {
      const profile = reviewRow.profiles as unknown as {
        id: string;
        username: string;
        display_name: string | null;
        avatar_url: string | null;
      };
      const itemData = reviewRow.items as unknown as {
        id: number;
        name: string;
        image_url: string | null;
        categories: { slug: string };
      };
      const ratings = (reviewRow.review_ratings ?? []) as Array<{
        dimension: string;
        score: number;
      }>;

      userReview = {
        id: reviewRow.id,
        author: {
          id: profile.id,
          username: profile.username,
          displayName: profile.display_name ?? profile.username,
          avatarUrl: profile.avatar_url,
        },
        item: {
          id: itemData.id,
          name: itemData.name,
          categorySlug: itemData.categories.slug,
          imageUrl: itemData.image_url,
        },
        overallScore: reviewRow.overall_score,
        title: reviewRow.title,
        body: (reviewRow.body as string | null) ?? "",
        photoUrls: (reviewRow.photo_urls as string[] | null) ?? [],
        dimensionRatings: ratings.map((r) => ({
          dimension: r.dimension,
          score: r.score,
        })),
        createdAt: new Date(reviewRow.created_at),
      };
    }
  }

  return (
    <div className="space-y-8">
      <ItemDetail
        item={item}
        userReview={userReview}
        ratingDistribution={ratingDistribution}
      />
      <ItemReviewList itemId={itemId} />
      <SimilarItems items={similarItems} />
    </div>
  );
}
