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
  ChevronUp,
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
import type { ProfileGridItem, GridItemContent } from "@/shared/types/common";
import { MAX_GRID_ITEMS } from "@/shared/types/common";

interface GridBuilderProps {
  initialItems: ProfileGridItem[];
  onSave: (items: ProfileGridItem[]) => Promise<void>;
  hideActionBar?: boolean;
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

/** Widget type definitions for the widget picker */
const WIDGET_TYPES = [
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
] as const;

function SortableGridItem({
  item,
  onRemove,
}: {
  item: ProfileGridItem;
  onRemove: () => void;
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
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <GridItemCard item={item} isEditing={true} onRemove={onRemove} />
    </div>
  );
}

export function GridBuilder({ initialItems, onSave, hideActionBar }: GridBuilderProps) {
  const {
    items,
    isDirty,
    setItems,
    moveItem,
    addItem,
    removeItem,
    setActiveId,
    reset,
  } = useEditorStore();

  const [isSaving, setIsSaving] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [showDiscardDialog, setShowDiscardDialog] = useState(false);
  const [showWidgetPicker, setShowWidgetPicker] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState<string>(THEME_PRESETS[0].color);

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
      await onSave(items);
      reset(items);
      setShowSaved(true);
      setTimeout(() => setShowSaved(false), 2000);
    } finally {
      setIsSaving(false);
    }
  }, [items, onSave, reset]);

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
    (widgetType: (typeof WIDGET_TYPES)[number]["type"]) => {
      if (items.length >= MAX_GRID_ITEMS) return;

      const nextId = Date.now();
      const nextPosition = items.length;

      let content: GridItemContent;
      switch (widgetType) {
        case "text_block":
          content = { type: "text_block", text: "Your text here", style: "body" };
          break;
        case "photo":
          content = { type: "photo", url: "", caption: "" };
          break;
        case "embed":
          content = { type: "embed", provider: "spotify", embedUrl: "" };
          break;
        case "review":
          content = { type: "review", reviewId: 0 };
          break;
      }

      const newItem: ProfileGridItem = {
        id: nextId,
        position: nextPosition,
        type: widgetType,
        content,
      };

      addItem(newItem);
      setShowWidgetPicker(false);
    },
    [items.length, addItem]
  );

  const handleRemoveItem = useCallback(
    (position: number) => {
      removeItem(position);
    },
    [removeItem]
  );

  const canAddMore = items.length < MAX_GRID_ITEMS;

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
              "auto-rows-[140px] sm:auto-rows-[160px]"
            )}
          >
            {items.map((item) => (
              <SortableGridItem
                key={item.id}
                item={item}
                onRemove={() => handleRemoveItem(item.position)}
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
              className="fixed inset-x-0 bottom-0 z-50 bg-card border-t border-border rounded-t-xl p-4 pb-8 max-h-[60vh] overflow-y-auto"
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
              <div className="grid grid-cols-2 gap-3">
                {WIDGET_TYPES.map((widget) => {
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
