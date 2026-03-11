export interface OpenLibrarySearchResult {
  openLibraryKey: string;
  name: string;
  author: string;
  firstPublishYear: number | null;
  coverUrl: string | null;
  isbn: string | null;
  subjects: string[];
}

export function isOpenLibraryConfigured(): boolean {
  return true; // No API key needed
}

export async function searchBooks(query: string, limit = 8): Promise<OpenLibrarySearchResult[]> {
  const res = await fetch(
    `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=${limit}&fields=key,title,author_name,first_publish_year,cover_edition_key,isbn,subject`
  );

  if (!res.ok) throw new Error(`Open Library search failed: ${res.status}`);
  const data = await res.json();

  return (data.docs ?? []).slice(0, limit).map((doc: Record<string, unknown>) => {
    const coverKey = doc.cover_edition_key as string | undefined;
    const isbn = (doc.isbn as string[] | undefined)?.[0] ?? null;

    let coverUrl: string | null = null;
    if (coverKey) {
      coverUrl = `https://covers.openlibrary.org/b/olid/${coverKey}-M.jpg`;
    } else if (isbn) {
      coverUrl = `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg`;
    }

    return {
      openLibraryKey: (doc.key as string) ?? "",
      name: (doc.title as string) ?? "",
      author: (doc.author_name as string[] | undefined)?.[0] ?? "Unknown",
      firstPublishYear: (doc.first_publish_year as number) ?? null,
      coverUrl,
      isbn,
      subjects: ((doc.subject as string[]) ?? []).slice(0, 10).map((s) => s.toLowerCase()),
    };
  });
}
