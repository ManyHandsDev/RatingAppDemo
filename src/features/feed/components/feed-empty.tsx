"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Compass } from "lucide-react";
import { Button } from "@/shared/ui/button";

export function FeedEmpty() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col items-center justify-center py-20 text-center"
    >
      <div className="mb-4 rounded-full bg-secondary p-4">
        <Compass size={48} className="text-muted-foreground" />
      </div>
      <h2 className="font-display text-xl font-semibold text-foreground">
        Your feed is empty
      </h2>
      <p className="mt-2 max-w-xs text-sm text-muted-foreground">
        Rate something to find your people
      </p>
      <div className="mt-6">
        <Button asChild>
          <Link href="/discover">Browse items</Link>
        </Button>
      </div>
    </motion.div>
  );
}
