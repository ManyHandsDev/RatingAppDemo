"use client";

import { useSearchParams } from "next/navigation";
import { ReviewForm } from "@/features/review/components/review-form";

export default function NewReviewPage() {
  const searchParams = useSearchParams();
  const itemId = searchParams.get("item");
  const category = searchParams.get("category");

  return (
    <div className="mx-auto max-w-lg py-6">
      <h1 className="font-display text-2xl font-bold text-foreground mb-6">
        New Review
      </h1>
      <ReviewForm
        preselectedItemId={itemId ? Number(itemId) : undefined}
        preselectedCategory={category ?? undefined}
      />
    </div>
  );
}
