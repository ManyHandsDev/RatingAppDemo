"use client";

import { useCallback, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import type { Area, Point } from "react-easy-crop";
import { motion } from "framer-motion";
import { Camera, Loader2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/shared/ui/dialog";
import { cn } from "@/shared/lib/utils";
import {
  getCroppedImage,
  compressImage,
  uploadImage,
} from "@/features/profile/lib/image-processing";

interface HeaderUploadProps {
  currentUrl: string | null;
  userId: string;
  onUpload: (url: string) => void;
  className?: string;
}

export function HeaderUpload({
  currentUrl,
  userId,
  onUpload,
  className,
}: HeaderUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showCropDialog, setShowCropDialog] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        setImageSrc(reader.result as string);
        setShowCropDialog(true);
        setCrop({ x: 0, y: 0 });
        setZoom(1);
      };
      reader.readAsDataURL(file);

      // Reset input so the same file can be selected again
      e.target.value = "";
    },
    []
  );

  const handleCropComplete = useCallback(
    (_croppedArea: Area, croppedAreaPixels: Area) => {
      setCroppedAreaPixels(croppedAreaPixels);
    },
    []
  );

  const handleConfirmCrop = useCallback(async () => {
    if (!imageSrc || !croppedAreaPixels) return;

    setIsUploading(true);
    setUploadError(null);
    try {
      // Extract cropped area
      const croppedBlob = await getCroppedImage(imageSrc, croppedAreaPixels);

      // Compress: header is max 800KB, 1920px
      const compressed = await compressImage(
        new File([croppedBlob], "header.webp", { type: "image/webp" }),
        { maxSizeMB: 0.8, maxWidth: 1920 }
      );

      // Upload to Supabase Storage (avatars bucket used for profile images)
      const url = await uploadImage("avatars", userId, compressed);

      onUpload(url);
      setShowCropDialog(false);
      setImageSrc(null);
    } catch (err) {
      console.error("Header upload failed:", err);
      setUploadError(
        err instanceof Error ? err.message : "Upload failed. Please try again."
      );
    } finally {
      setIsUploading(false);
    }
  }, [imageSrc, croppedAreaPixels, userId, onUpload]);

  const handleCancel = useCallback(() => {
    setShowCropDialog(false);
    setImageSrc(null);
  }, []);

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={() => fileInputRef.current?.click()}
        className={cn(
          "relative group w-full h-48 sm:h-56 rounded-lg overflow-hidden",
          className
        )}
      >
        {currentUrl ? (
          <img
            src={currentUrl}
            alt="Current header"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-muted flex flex-col items-center justify-center gap-2">
            <Camera className="h-8 w-8 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              Add header image
            </span>
          </div>
        )}
        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <Camera className="h-5 w-5 text-white" />
          <span className="text-sm text-white font-medium">Change Header</span>
        </div>
      </motion.button>

      <Dialog open={showCropDialog} onOpenChange={setShowCropDialog}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Crop Header Image</DialogTitle>
          </DialogHeader>

          <div className="relative w-full aspect-[3/1] bg-black rounded-lg overflow-hidden">
            {imageSrc && (
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={3 / 1}
                showGrid={false}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={handleCropComplete}
              />
            )}
          </div>

          {/* Zoom control */}
          <div className="flex items-center gap-3 px-2">
            <span className="text-xs text-muted-foreground">Zoom</span>
            <input
              type="range"
              min={1}
              max={3}
              step={0.1}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 accent-primary"
            />
          </div>

          {uploadError && (
            <p className="text-sm text-destructive" role="alert">
              {uploadError}
            </p>
          )}

          <DialogFooter>
            <Button variant="ghost" onClick={handleCancel} disabled={isUploading}>
              Cancel
            </Button>
            <motion.div whileTap={{ scale: 0.97 }}>
              <Button onClick={handleConfirmCrop} disabled={isUploading}>
                {isUploading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  "Save Header"
                )}
              </Button>
            </motion.div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
