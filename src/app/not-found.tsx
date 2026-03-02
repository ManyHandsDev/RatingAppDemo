import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/shared/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <SearchX className="h-12 w-12 text-muted-foreground mb-4" />
      <h1 className="font-display text-2xl font-bold text-foreground mb-2">
        Page not found
      </h1>
      <p className="text-sm text-muted-foreground mb-6 max-w-xs">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <Button asChild>
        <Link href="/">Go home</Link>
      </Button>
    </div>
  );
}
