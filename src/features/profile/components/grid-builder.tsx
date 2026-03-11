"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Save,
  X,
  Check,
  Star,
  Image as ImageIcon,
  Type,
  Play,
  Search,
  Music,
  Loader2,
  BarChart3,
  PieChart,
  Hash,
  Radar,
  Radio,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/shared/ui/dialog";
import { cn } from "@/shared/lib/utils";
import { useEditorStore } from "@/shared/stores/editor-store";
import { GridItemCard } from "./grid-item-card";
import type { ProfileGridItem, GridItemContent, GridStatsData } from "@/shared/types/common";
import { MAX_GRID_ITEMS } from "@/shared/types/common";

interface GridBuilderProps {
  initialItems: ProfileGridItem[];
  initialThemeColor?: string;
  onSave: (items: ProfileGridItem[], themeColor?: string) => Promise<void>;
  hideActionBar?: boolean;
  gridStatsData?: GridStatsData;
}

/** Theme color presets */
const THEME_PRESETS = [
  { name: "Default", color: "#6366F1" },
  { name: "Ocean", color: "#0EA5E9" },
  { name: "Sunset", color: "#F97316" },
  { name: "Forest", color: "#22C55E" },
  { name: "Midnight", color: "#3B82F6" },
  { name: "Cherry", color: "#EF4444" },
  { name: "Gold", color: "#F59E0B" },
] as const;

/** Content widget types */
const CONTENT_WIDGETS = [
  {
    type: "text_block" as const,
    label: "Custom Text",
    icon: Type,
    description: "Add a text block, quote, or heading",
  },
  {
    type: "photo" as const,
    label: "Photo",
    icon: ImageIcon,
    description: "Add a photo to your grid",
  },
  {
    type: "embed" as const,
    label: "Embed",
    icon: Play,
    description: "Embed Spotify or YouTube content",
  },
  {
    type: "review" as const,
    label: "Pinned Review",
    icon: Star,
    description: "Pin one of your reviews",
  },
  {
    type: "now_playing" as const,
    label: "Now Playing",
    icon: Radio,
    description: "Show what you're listening to on Spotify",
  },
] as const;

/** Stats widget types with default spans */
const STATS_WIDGETS = [
  {
    type: "stat_avg_rating" as const,
    label: "Average Rating",
    icon: Star,
    description: "Your average star rating",
    defaultSpan: { col: 1 as const, row: 1 as const },
    sizeLabel: "1×1",
  },
  {
    type: "stat_review_count" as const,
    label: "Review Count",
    icon: Hash,
    description: "Total number of reviews",
    defaultSpan: { col: 1 as const, row: 1 as const },
    sizeLabel: "1×1",
  },
  {
    type: "stat_top_categories" as const,
    label: "Top Categories",
    icon: BarChart3,
    description: "Your most-reviewed categories",
    defaultSpan: { col: 2 as const, row: 1 as const },
    sizeLabel: "2×1",
  },
  {
    type: "stat_category_breakdown" as const,
    label: "Category Split",
    icon: PieChart,
    description: "Category distribution breakdown",
    defaultSpan: { col: 2 as const, row: 1 as const },
    sizeLabel: "2×1",
  },
  {
    type: "stat_rating_distribution" as const,
    label: "Rating Spread",
    icon: BarChart3,
    description: "How your ratings distribute",
    defaultSpan: { col: 2 as const, row: 2 as const },
    sizeLabel: "2×2",
  },
  {
    type: "stat_taste_radar" as const,
    label: "Taste Radar",
    icon: Radar,
    description: "Your taste profile radar chart",
    defaultSpan: { col: 2 as const, row: 2 as const },
    sizeLabel: "2×2",
  },
] as const;

/** Get effective cell count for capacity check */
function getEffectiveCellCount(items: ProfileGridItem[]): number {
  return items.reduce((sum, item) => {
    return sum + (item.colSpan ?? 1) * (item.rowSpan ?? 1);
  }, 0);
}

function SortableGridItem({
  item,
  onRemove,
  onContentChange,
  gridStatsData,
}: {
  item: ProfileGridItem;
  onRemove: () => void;
  onContentChange?: (content: GridItemContent) => void;
  gridStatsData?: GridStatsData;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: String(item.id) });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        "h-full",
        item.colSpan === 2 && "col-span-2",
        item.rowSpan === 2 && "row-span-2"
      )}
    >
      <GridItemCard
        item={item}
        isEditing={true}
        onRemove={onRemove}
        onContentChange={onContentChange}
        gridStatsData={gridStatsData}
      />
    </div>
  );
}

export function GridBuilder({
  initialItems,
  initialThemeColor,
  onSave,
  hideActionBar,
  gridStatsData,
}: GridBuilderProps) {
  const {
    items,
    isDirty,
    setItems,
    moveItem,
    addItem,
    removeItem,
    updateItemContent,
    setActiveId,
    reset,
  } = useEditorStore();

  const [isSaving, setIsSaving] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [showDiscardDialog, setShowDiscardDialog] = useState(false);
  const [showWidgetPicker, setShowWidgetPicker] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState<string>(initialThemeColor ?? THEME_PRESETS[0].color);
  const [editingWidget, setEditingWidget] = useState<number | null>(null);
  const [widgetInput, setWidgetInput] = useState("");

  // Spotify embed search state
  const [embedSpotifyQuery, setEmbedSpotifyQuery] = useState("");
  const [embedSpotifyResults, setEmbedSpotifyResults] = useState<Array<{
    spotifyId: string; name: string; artist: string; albumArt: string | null; type: string;
  }>>([]);
  const [isSearchingEmbed, setIsSearchingEmbed] = useState(false);
  const [embedMode, setEmbedMode] = useState<"spotify" | "url">("spotify");

  // Initialize editor state from props
  useEffect(() => {
    setItems(initialItems);
  }, [initialItems, setItems]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 5 },
    })
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      setActiveId(null);

      if (over && active.id !== over.id) {
        const oldIndex = items.findIndex(
          (item) => String(item.id) === String(active.id)
        );
        const newIndex = items.findIndex(
          (item) => String(item.id) === String(over.id)
        );
        if (oldIndex !== -1 && newIndex !== -1) {
          moveItem(oldIndex, newIndex);
        }
      }
    },
    [items, moveItem, setActiveId]
  );

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      await onSave(items, selectedTheme);
      reset(items);
      setShowSaved(true);
      setTimeout(() => setShowSaved(false), 2000);
    } finally {
      setIsSaving(false);
    }
  }, [items, selectedTheme, onSave, reset]);

  const handleDiscard = useCallback(() => {
    reset(initialItems);
    setShowDiscardDialog(false);
  }, [initialItems, reset]);

  const handleCancelClick = useCallback(() => {
    if (isDirty) {
      setShowDiscardDialog(true);
    } else {
      reset(initialItems);
    }
  }, [isDirty, initialItems, reset]);

  const handleAddWidget = useCallback(
    (widgetType: string) => {
      const nextId = Date.now();
      const nextPosition = items.length;

      let content: GridItemContent;
      let colSpan: 1 | 2 = 1;
      let rowSpan: 1 | 2 = 1;

      switch (widgetType) {
        case "text_block":
          content = { type: "text_block", text: "Your text here", style: "body" };
          break;
        case "photo":
          content = { type: "photo", url: "", caption: "" };
          break;
        case "embed":
          content = { type: "embed", provider: "spotify", embedUrl: "" };
          colSpan = 2; // Wide embed for better Spotify player layout
          break;
        case "review":
          content = { type: "review", reviewId: 0 };
          break;
        case "now_playing":
          content = { type: "now_playing" };
          colSpan = 2; // Wide layout for album art + track info
          break;
        case "stat_avg_rating":
          content = { type: "stat_avg_rating" };
          break;
        case "stat_review_count":
          content = { type: "stat_review_count" };
          break;
        case "stat_top_categories":
          content = { type: "stat_top_categories" };
          colSpan = 2;
          break;
        case "stat_category_breakdown":
          content = { type: "stat_category_breakdown" };
          colSpan = 2;
          break;
        case "stat_rating_distribution":
          content = { type: "stat_rating_distribution" };
          colSpan = 2;
          rowSpan = 2;
          break;
        case "stat_taste_radar":
          content = { type: "stat_taste_radar" };
          colSpan = 2;
          rowSpan = 2;
          break;
        default:
          return;
      }

      // Check capacity
      const newCellCount = getEffectiveCellCount(items) + colSpan * rowSpan;
      if (newCellCount > MAX_GRID_ITEMS) return;

      const newItem: ProfileGridItem = {
        id: nextId,
        position: nextPosition,
        type: widgetType as ProfileGridItem["type"],
        content,
        colSpan,
        rowSpan,
      };

      addItem(newItem);
      setShowWidgetPicker(false);

      // Open inline editor for widgets that need configuration
      if (widgetType === "photo" || widgetType === "embed") {
        setEditingWidget(nextId);
        setWidgetInput("");
      }
    },
    [items, addItem]
  );

  const handleRemoveItem = useCallback(
    (position: number) => {
      removeItem(position);
    },
    [removeItem]
  );

  const effectiveCells = getEffectiveCellCount(items);
  const canAddMore = effectiveCells < MAX_GRID_ITEMS;

  return (
    <div className={hideActionBar ? undefined : "pb-20"}>
      {/* Theme color picker */}
      <div className="mb-6">
        <h3 className="text-sm font-medium text-foreground mb-3">
          Theme Color
        </h3>
        <div className="flex gap-2">
          {THEME_PRESETS.map((preset) => (
            <button
              key={preset.color}
              onClick={() => setSelectedTheme(preset.color)}
              className={cn(
                "h-8 w-8 rounded-full border-2 transition-all duration-200",
                selectedTheme === preset.color
                  ? "border-foreground scale-110"
                  : "border-transparent hover:scale-105"
              )}
              style={{ backgroundColor: preset.color }}
              title={preset.name}
            />
          ))}
        </div>
      </div>

      {/* Grid editor */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={(event) => setActiveId(String(event.active.id))}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <SortableContext
          items={items.map((item) => String(item.id))}
          strategy={rectSortingStrategy}
        >
          <div
            className={cn(
              "grid gap-3",
              "grid-cols-2 sm:grid-cols-3 md:grid-cols-4",
              "auto-rows-[140px] sm:auto-rows-[170px]",
              "[grid-auto-flow:dense]"
            )}
          >
            {items.map((item) => (
              <SortableGridItem
                key={item.id}
                item={item}
                onRemove={() => handleRemoveItem(item.position)}
                onContentChange={(content) => updateItemContent(item.id, content)}
                gridStatsData={gridStatsData}
              />
            ))}

            {/* Add widget button */}
            {canAddMore && (
              <motion.button
                onClick={() => setShowWidgetPicker(true)}
                className="border-2 border-dashed border-border rounded-lg flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Plus className="h-6 w-6" />
                <span className="text-xs font-medium">Add Widget</span>
                <span className="text-[10px] text-muted-foreground">
                  {effectiveCells}/{MAX_GRID_ITEMS} cells
                </span>
              </motion.button>
            )}
          </div>
        </SortableContext>
      </DndContext>

      {/* Widget picker slide-up panel */}
      <AnimatePresence>
        {showWidgetPicker && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/50"
              onClick={() => setShowWidgetPicker(false)}
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="fixed inset-x-0 bottom-0 z-50 bg-card border-t border-border rounded-t-xl p-4 pb-8 max-h-[70vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-semibold text-lg text-foreground">
                  Add Widget
                </h3>
                <button
                  onClick={() => setShowWidgetPicker(false)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Content section */}
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
                Content
              </p>
              <div className="grid grid-cols-2 gap-3 mb-5">
                {CONTENT_WIDGETS.map((widget) => {
                  const Icon = widget.icon;
                  return (
                    <motion.button
                      key={widget.type}
                      onClick={() => handleAddWidget(widget.type)}
                      className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border bg-background hover:bg-secondary transition-colors text-center"
                      whileTap={{ scale: 0.95 }}
                    >
                      <Icon className="h-6 w-6 text-primary" />
                      <span className="text-sm font-medium text-foreground">
                        {widget.label}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {widget.description}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Stats section */}
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
                Stats & Data
              </p>
              <div className="grid grid-cols-2 gap-3">
                {STATS_WIDGETS.map((widget) => {
                  const Icon = widget.icon;
                  const cellCost = widget.defaultSpan.col * widget.defaultSpan.row;
                  const wouldExceed = effectiveCells + cellCost > MAX_GRID_ITEMS;
                  return (
                    <motion.button
                      key={widget.type}
                      onClick={() => !wouldExceed && handleAddWidget(widget.type)}
                      disabled={wouldExceed}
                      className={cn(
                        "flex flex-col items-center gap-2 p-4 rounded-lg border border-border bg-background transition-colors text-center relative",
                        wouldExceed
                          ? "opacity-40 cursor-not-allowed"
                          : "hover:bg-secondary"
                      )}
                      whileTap={wouldExceed ? undefined : { scale: 0.95 }}
                    >
                      <Icon className="h-6 w-6 text-primary" />
                      <span className="text-sm font-medium text-foreground">
                        {widget.label}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {widget.description}
                      </span>
                      <span className="absolute top-2 right-2 text-[10px] font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                        {widget.sizeLabel}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Sticky bottom save/cancel bar (hidden when parent provides its own) */}
      {!hideActionBar && (
        <div className="fixed bottom-0 inset-x-0 z-30 bg-card/95 backdrop-blur-sm border-t border-border px-4 py-3">
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
            <Button
              variant="ghost"
              onClick={handleCancelClick}
              disabled={isSaving}
            >
              Cancel
            </Button>

            <div className="flex items-center gap-2">
              <AnimatePresence>
                {showSaved && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="flex items-center gap-1 text-success text-sm"
                  >
                    <Check className="h-4 w-4" />
                    <span>Saved</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.div whileTap={{ scale: 0.97 }}>
                <Button
                  onClick={handleSave}
                  disabled={!isDirty || isSaving}
                >
                  <Save className="h-4 w-4 mr-2" />
                  {isSaving ? "Saving..." : "Save Changes"}
                </Button>
              </motion.div>
            </div>
          </div>
        </div>
      )}

      {/* Widget configuration dialog */}
      <Dialog open={editingWidget !== null} onOpenChange={(open) => {
        if (!open) {
          setEditingWidget(null);
          setEmbedSpotifyQuery("");
          setEmbedSpotifyResults([]);
          setEmbedMode("spotify");
        }
      }}>
        <DialogContent className="max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {items.find((i) => i.id === editingWidget)?.type === "photo"
                ? "Set Photo URL"
                : "Add Embed"}
            </DialogTitle>
            <DialogDescription>
              {items.find((i) => i.id === editingWidget)?.type === "photo"
                ? "Paste a direct image URL"
                : "Search Spotify or paste an embed URL"}
            </DialogDescription>
          </DialogHeader>

          {items.find((i) => i.id === editingWidget)?.type === "embed" ? (
            <div className="space-y-3">
              {/* Mode toggle */}
              <div className="flex gap-1 rounded-lg bg-muted p-1">
                <button
                  type="button"
                  onClick={() => setEmbedMode("spotify")}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    embedMode === "spotify"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Music className="h-3.5 w-3.5" />
                  Spotify
                </button>
                <button
                  type="button"
                  onClick={() => setEmbedMode("url")}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    embedMode === "url"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Play className="h-3.5 w-3.5" />
                  URL
                </button>
              </div>

              {embedMode === "spotify" ? (
                <div className="space-y-2">
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      value={embedSpotifyQuery}
                      onChange={(e) => {
                        setEmbedSpotifyQuery(e.target.value);
                        const q = e.target.value.trim();
                        if (q.length < 2) { setEmbedSpotifyResults([]); return; }
                        setIsSearchingEmbed(true);
                        fetch(`/api/spotify/search?q=${encodeURIComponent(q)}&type=track`)
                          .then((res) => res.json())
                          .then((data) => {
                            setEmbedSpotifyResults(data.results ?? []);
                          })
                          .catch(() => setEmbedSpotifyResults([]))
                          .finally(() => setIsSearchingEmbed(false));
                      }}
                      placeholder="Search for a song..."
                      className="w-full rounded-md border border-border bg-background pl-9 pr-3 py-2 text-sm outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                  {isSearchingEmbed && (
                    <div className="flex items-center gap-2 px-2 py-3 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Searching Spotify...
                    </div>
                  )}
                  {embedSpotifyResults.length > 0 && (
                    <div className="space-y-1 max-h-60 overflow-y-auto">
                      {embedSpotifyResults.map((result) => (
                        <button
                          key={result.spotifyId}
                          type="button"
                          onClick={() => {
                            if (editingWidget === null) return;
                            const embedUrl = `https://open.spotify.com/embed/track/${result.spotifyId}?utm_source=generator&theme=0`;
                            updateItemContent(editingWidget, { type: "embed", provider: "spotify", embedUrl });
                            setEditingWidget(null);
                            setEmbedSpotifyQuery("");
                            setEmbedSpotifyResults([]);
                          }}
                          className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm hover:bg-accent transition-colors"
                        >
                          {result.albumArt ? (
                            <img src={result.albumArt} alt="" className="h-10 w-10 rounded object-cover shrink-0" />
                          ) : (
                            <div className="h-10 w-10 rounded bg-muted flex items-center justify-center shrink-0">
                              <Music size={16} className="text-muted-foreground" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-medium truncate">{result.name}</div>
                            <div className="text-xs text-muted-foreground truncate">{result.artist}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  {embedSpotifyQuery.length >= 2 && !isSearchingEmbed && embedSpotifyResults.length === 0 && (
                    <p className="text-sm text-muted-foreground px-2 py-3">
                      No results found. Try a different search or switch to URL mode.
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    type="url"
                    value={widgetInput}
                    onChange={(e) => setWidgetInput(e.target.value)}
                    placeholder="https://open.spotify.com/embed/..."
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-primary"
                  />
                  <DialogFooter>
                    <Button variant="ghost" onClick={() => setEditingWidget(null)}>
                      Cancel
                    </Button>
                    <Button
                      onClick={() => {
                        if (editingWidget === null) return;
                        const item = items.find((i) => i.id === editingWidget);
                        if (!item) return;
                        updateItemContent(editingWidget, { ...item.content, embedUrl: widgetInput } as GridItemContent);
                        setEditingWidget(null);
                      }}
                    >
                      Save
                    </Button>
                  </DialogFooter>
                </div>
              )}
            </div>
          ) : (
            <>
              <input
                type="url"
                value={widgetInput}
                onChange={(e) => setWidgetInput(e.target.value)}
                placeholder="https://example.com/photo.jpg"
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-primary"
              />
              <DialogFooter>
                <Button variant="ghost" onClick={() => setEditingWidget(null)}>
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    if (editingWidget === null) return;
                    const item = items.find((i) => i.id === editingWidget);
                    if (!item || item.content.type !== "photo") return;
                    updateItemContent(editingWidget, { ...item.content, url: widgetInput });
                    setEditingWidget(null);
                  }}
                >
                  Save
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Discard changes confirmation dialog */}
      <Dialog open={showDiscardDialog} onOpenChange={setShowDiscardDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Discard changes?</DialogTitle>
            <DialogDescription>
              You have unsaved changes to your profile grid. Are you sure you
              want to discard them?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setShowDiscardDialog(false)}
            >
              Keep Editing
            </Button>
            <Button variant="destructive" onClick={handleDiscard}>
              Discard
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
