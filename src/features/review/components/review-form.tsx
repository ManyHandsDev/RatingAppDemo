"use client";

import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { createReview } from "@/features/review/actions/review-actions";
import { compressImage, uploadImage } from "@/features/profile/lib/image-processing";
import {
  Music,
  Film,
  UtensilsCrossed,
  BookOpen,
  Trees,
  Gamepad2,
  Tv,
  Podcast,
  Plus,
  X,
  ImagePlus,
  Search,
} from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { useDebounce } from "@/shared/hooks/use-debounce";
import { createBrowserClient } from "@/shared/lib/supabase/client";
import {
  SEED_CATEGORIES,
  STARTER_TAGS,
  CATEGORY_COLORS,
  CATEGORY_COLOR_CLASSES,
} from "@/shared/lib/constants";
import {
  MAX_REVIEW_BODY_LENGTH,
  MAX_REVIEW_TITLE_LENGTH,
  MAX_REVIEW_PHOTOS,
} from "@/shared/types/common";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { StarRating } from "@/features/review/components/star-rating";

const CATEGORY_ICON_MAP: Record<string, React.ElementType> = {
  music: Music,
  movies: Film,
  restaurants: UtensilsCrossed,
  books: BookOpen,
  parks: Trees,
  games: Gamepad2,
  "tv-shows": Tv,
  podcasts: Podcast,
};

interface ReviewFormProps {
  preselectedItemId?: number;
  preselectedCategory?: string;
}

interface ItemOption {
  id: number | null;
  name: string;
  categorySlug: string;
}

export function ReviewForm({
  preselectedItemId,
  preselectedCategory,
}: ReviewFormProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(
    preselectedCategory ?? null
  );
  const [itemSearch, setItemSearch] = useState("");
  const [selectedItem, setSelectedItem] = useState<ItemOption | null>(
    preselectedItemId
      ? { id: preselectedItemId, name: "", categorySlug: preselectedCategory ?? "" }
      : null
  );
  const [showItemDropdown, setShowItemDropdown] = useState(false);
  const [overallScore, setOverallScore] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  // Debounced search query for server-side item lookup
  const debouncedItemSearch = useDebounce(itemSearch, 300);
  const [searchResults, setSearchResults] = useState<ItemOption[]>([]);
  const [isSearchingItems, setIsSearchingItems] = useState(false);

  // Fetch matching items from the server when the debounced query changes
  useEffect(() => {
    if (!debouncedItemSearch.trim() || !selectedCategory) {
      setSearchResults([]);
      setIsSearchingItems(false);
      return;
    }

    let cancelled = false;
    setIsSearchingItems(true);

    async function fetchItems() {
      try {
        const supabase = createBrowserClient();
        const { data, error } = await supabase.rpc("search_items_hybrid", {
          query: debouncedItemSearch,
          search_type: "auto",
          limit_count: 10,
          filter_category: selectedCategory,
        });

        if (cancelled) return;

        if (error) {
          console.error("Item search error:", error.message);
          setSearchResults([]);
        } else {
          setSearchResults(
            (data ?? []).map((row: { id: number; name: string; category_slug: string }) => ({
              id: row.id,
              name: row.name,
              categorySlug: row.category_slug,
            }))
          );
        }
      } catch {
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setIsSearchingItems(false);
      }
    }

    fetchItems();
    return () => { cancelled = true; };
  }, [debouncedItemSearch, selectedCategory]);

  // Tag suggestions based on selected category
  const tagSuggestions = useMemo(() => {
    if (!selectedCategory) return [];
    const available = STARTER_TAGS[selectedCategory] ?? [];
    return available.filter(
      (t) =>
        !tags.includes(t) &&
        t.toLowerCase().includes(tagInput.toLowerCase())
    );
  }, [selectedCategory, tags, tagInput]);

  const bodyCharCount = body.length;
  const bodyCharColor =
    bodyCharCount > MAX_REVIEW_BODY_LENGTH
      ? "text-destructive"
      : bodyCharCount > MAX_REVIEW_BODY_LENGTH * 0.8
        ? "text-star"
        : "text-success";

  const handlePhotoSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files) return;

      const remainingSlots = MAX_REVIEW_PHOTOS - photoFiles.length;
      const filesToProcess = Array.from(files).slice(0, remainingSlots);

      for (const file of filesToProcess) {
        const objectUrl = URL.createObjectURL(file);
        setPhotoPreviews((prev) => [...prev, objectUrl]);
        setPhotoFiles((prev) => [...prev, file]);
      }

      // Reset the input so the same file can be selected again
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    [photoFiles.length]
  );

  const handleRemovePhoto = useCallback((index: number) => {
    setPhotoFiles((prev) => prev.filter((_, i) => i !== index));
    setPhotoPreviews((prev) => {
      const urlToRevoke = prev[index];
      URL.revokeObjectURL(urlToRevoke);
      return prev.filter((_, i) => i !== index);
    });
  }, []);

  const handleAddTag = useCallback(
    (tag: string) => {
      const trimmed = tag.trim().toLowerCase();
      if (trimmed && !tags.includes(trimmed) && tags.length < 8) {
        setTags((prev) => [...prev, trimmed]);
        setTagInput("");
        setShowTagSuggestions(false);
      }
    },
    [tags]
  );

  const handleRemoveTag = useCallback((tag: string) => {
    setTags((prev) => prev.filter((t) => t !== tag));
  }, []);

  const handleTagKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter" || e.key === ",") {
        e.preventDefault();
        handleAddTag(tagInput);
      }
    },
    [tagInput, handleAddTag]
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedItem || overallScore === 0 || !title.trim()) return;

      setIsSubmitting(true);
      setSubmitError(null);
      try {
        // Upload photos to Supabase Storage
        let uploadedUrls: string[] | undefined;
        if (photoFiles.length > 0) {
          const supabase = createBrowserClient();
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) {
            setSubmitError("You must be logged in to upload photos.");
            setIsSubmitting(false);
            return;
          }

          uploadedUrls = [];
          for (const file of photoFiles) {
            const compressed = await compressImage(file, { maxSizeMB: 1, maxWidth: 2048 });
            const url = await uploadImage("review-photos", user.id, compressed);
            uploadedUrls.push(url);
          }
        }

        const isNewItem = selectedItem.id === null;
        const result = await createReview({
          itemId: isNewItem ? null : selectedItem.id,
          overallScore,
          title: title.trim(),
          body: body.trim() || undefined,
          photoUrls: uploadedUrls && uploadedUrls.length > 0 ? uploadedUrls : undefined,
          dimensionRatings: [],
          ...(isNewItem && {
            newItemName: selectedItem.name,
            newItemCategorySlug: selectedItem.categorySlug,
          }),
        });

        if (!result.success) {
          setSubmitError(result.error);
          return;
        }

        router.push(`/item/${result.data.itemId}`);
      } catch {
        setSubmitError("An unexpected error occurred. Please try again.");
      } finally {
        setIsSubmitting(false);
      }
    },
    [selectedItem, overallScore, title, body, photoFiles, router]
  );

  const isValid =
    selectedCategory &&
    (selectedItem || preselectedItemId) &&
    overallScore >= 0.5 &&
    title.trim().length >= 1 &&
    title.trim().length <= MAX_REVIEW_TITLE_LENGTH &&
    bodyCharCount <= MAX_REVIEW_BODY_LENGTH;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Category Picker */}
      {!preselectedCategory && (
        <div>
          <label className="mb-2 block text-sm font-medium text-foreground">
            Category
          </label>
          <div className="grid grid-cols-4 gap-2">
            {SEED_CATEGORIES.map((cat) => {
              const IconComp = CATEGORY_ICON_MAP[cat.slug];
              const color = CATEGORY_COLORS[cat.slug] ?? "violet";
              const isSelected = selectedCategory === cat.slug;

              return (
                <motion.button
                  key={cat.slug}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-lg border p-3 text-xs transition-colors",
                    isSelected
                      ? CATEGORY_COLOR_CLASSES[color]?.selected
                      : "border-border bg-card text-muted-foreground hover:border-muted-foreground"
                  )}
                >
                  {IconComp && <IconComp size={20} />}
                  <span>{cat.name}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      {/* Item Search */}
      {!preselectedItemId && selectedCategory && (
        <div className="relative">
          <label className="mb-2 block text-sm font-medium text-foreground">
            What are you reviewing?
          </label>
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={itemSearch}
              onChange={(e) => {
                setItemSearch(e.target.value);
                setShowItemDropdown(true);
              }}
              onFocus={() => setShowItemDropdown(true)}
              onBlur={() => setTimeout(() => setShowItemDropdown(false), 200)}
              placeholder="Search for an item..."
              className="pl-9"
            />
          </div>

          <AnimatePresence>
            {showItemDropdown && itemSearch.trim() && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="absolute z-10 mt-1 w-full rounded-md border border-border bg-popover p-1 shadow-lg"
              >
                {isSearchingItems && (
                  <div className="px-3 py-2 text-sm text-muted-foreground">
                    Searching...
                  </div>
                )}
                {searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedItem(item);
                      setItemSearch(item.name);
                      setShowItemDropdown(false);
                    }}
                    className="w-full rounded-sm px-3 py-2 text-left text-sm hover:bg-accent transition-colors"
                  >
                    {item.name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const newItem: ItemOption = {
                      id: null,
                      name: itemSearch.trim(),
                      categorySlug: selectedCategory,
                    };
                    setSelectedItem(newItem);
                    setShowItemDropdown(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm text-primary hover:bg-accent transition-colors"
                >
                  <Plus size={14} />
                  Create &ldquo;{itemSearch.trim()}&rdquo;
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {selectedItem && (
            <div className="mt-2 flex items-center gap-2">
              <Badge variant="secondary">{selectedItem.name}</Badge>
              <button
                type="button"
                onClick={() => {
                  setSelectedItem(null);
                  setItemSearch("");
                }}
                className="text-muted-foreground hover:text-foreground"
              >
                <X size={14} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Overall Rating */}
      <div>
        <label className="mb-2 block text-sm font-medium text-foreground">
          Overall Rating
        </label>
        <StarRating
          value={overallScore}
          onChange={setOverallScore}
          size="lg"
        />
      </div>

      {/* Title */}
      <div>
        <label className="mb-2 block text-sm font-medium text-foreground">
          Title
        </label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Sum it up in a few words..."
          maxLength={MAX_REVIEW_TITLE_LENGTH}
        />
      </div>

      {/* Photo Upload Zone */}
      <div>
        <label className="mb-2 block text-sm font-medium text-foreground">
          Photos
        </label>
        <div className="grid grid-cols-4 gap-2">
          {photoPreviews.map((url, index) => (
            <div key={url} className="relative aspect-square rounded-lg overflow-hidden bg-muted">
              <Image
                src={url}
                alt={`Upload ${index + 1}`}
                fill
                className="object-cover"
              />
              <button
                type="button"
                onClick={() => handleRemovePhoto(index)}
                className="absolute right-1 top-1 rounded-full bg-background/80 p-0.5 text-foreground hover:bg-background transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          ))}
          {photoFiles.length < MAX_REVIEW_PHOTOS && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex aspect-square items-center justify-center rounded-lg border-2 border-dashed border-border bg-card text-muted-foreground hover:border-muted-foreground hover:text-foreground transition-colors"
            >
              <ImagePlus size={24} />
            </button>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handlePhotoSelect}
          className="hidden"
        />
      </div>

      {/* Review Body */}
      <div>
        <label className="mb-2 block text-sm font-medium text-foreground">
          Review
        </label>
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Share your thoughts..."
          rows={4}
        />
        <motion.div
          className={cn("mt-1 text-right text-xs", bodyCharColor)}
          animate={{ opacity: bodyCharCount > 0 ? 1 : 0 }}
        >
          {bodyCharCount}/{MAX_REVIEW_BODY_LENGTH}
        </motion.div>
      </div>

      {/* Tags */}
      <div>
        <label className="mb-2 block text-sm font-medium text-foreground">
          Tags
        </label>
        <div className="flex flex-wrap items-center gap-1.5 mb-2">
          {tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="gap-1">
              {tag}
              <button
                type="button"
                onClick={() => handleRemoveTag(tag)}
                className="ml-0.5 hover:text-foreground"
              >
                <X size={12} />
              </button>
            </Badge>
          ))}
        </div>
        {tags.length < 8 && (
          <div className="relative">
            <Input
              value={tagInput}
              onChange={(e) => {
                setTagInput(e.target.value);
                setShowTagSuggestions(true);
              }}
              onFocus={() => setShowTagSuggestions(true)}
              onBlur={() => setTimeout(() => setShowTagSuggestions(false), 200)}
              onKeyDown={handleTagKeyDown}
              placeholder="Add tags..."
            />
            <AnimatePresence>
              {showTagSuggestions && tagSuggestions.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="absolute z-10 mt-1 w-full rounded-md border border-border bg-popover p-1 shadow-lg"
                >
                  {tagSuggestions.slice(0, 6).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleAddTag(tag)}
                      className="w-full rounded-sm px-3 py-1.5 text-left text-sm hover:bg-accent transition-colors"
                    >
                      {tag}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Error Message */}
      {submitError && (
        <p className="text-sm text-destructive">{submitError}</p>
      )}

      {/* Submit */}
      <motion.div whileTap={{ scale: 0.97 }}>
        <Button
          type="submit"
          disabled={!isValid || isSubmitting}
          className="w-full bg-gradient-to-r from-primary to-accent text-primary-foreground font-medium"
          size="lg"
        >
          {isSubmitting ? "Posting..." : "Post Review"}
        </Button>
      </motion.div>
    </form>
  );
}
