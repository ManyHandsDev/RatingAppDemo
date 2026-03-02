"use client";

import { Search } from "lucide-react";

interface SearchEmptyProps {
  query: string;
}

export function SearchEmpty({ query }: SearchEmptyProps) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10">
      <Search className="h-12 w-12 text-muted-foreground/40 mb-3" />
      <p className="text-sm font-medium text-foreground mb-1">
        No results for &ldquo;{query}&rdquo;
      </p>
      <p className="text-xs text-muted-foreground text-center max-w-[240px]">
        Try different keywords or check the spelling. You can also browse
        categories to discover items.
      </p>
    </div>
  );
}
