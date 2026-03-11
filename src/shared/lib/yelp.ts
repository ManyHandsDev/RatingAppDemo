import { env } from "@/shared/config/env";

export interface YelpSearchResult {
  yelpId: string;
  name: string;
  imageUrl: string | null;
  rating: number;
  categories: string[];
  price: string | null;
  location: {
    address: string;
    city: string;
    state: string;
  };
}

export function isYelpConfigured(): boolean {
  return !!env.YELP_API_KEY;
}

export async function searchRestaurants(
  query: string,
  location: string,
  limit = 8
): Promise<YelpSearchResult[]> {
  const params = new URLSearchParams({
    term: query,
    location,
    limit: String(limit),
    categories: "restaurants,food",
  });

  const res = await fetch(
    `https://api.yelp.com/v3/businesses/search?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${env.YELP_API_KEY}` },
    }
  );

  if (!res.ok) throw new Error(`Yelp search failed: ${res.status}`);
  const data = await res.json();

  return (data.businesses ?? []).slice(0, limit).map((b: Record<string, unknown>) => {
    const loc = b.location as Record<string, unknown> | undefined;
    return {
      yelpId: b.id as string,
      name: b.name as string,
      imageUrl: (b.image_url as string) ?? null,
      rating: (b.rating as number) ?? 0,
      categories: ((b.categories as Array<{ title: string }>) ?? []).map((c) => c.title),
      price: (b.price as string) ?? null,
      location: {
        address: (loc?.address1 as string) ?? "",
        city: (loc?.city as string) ?? "",
        state: (loc?.state as string) ?? "",
      },
    };
  });
}
