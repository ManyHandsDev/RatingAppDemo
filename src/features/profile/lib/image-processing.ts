/**
 * Client-Side Image Processing
 *
 * Utilities for compressing, cropping, and uploading images from the browser.
 * Uses browser-image-compression for WebP conversion and react-easy-crop
 * compatible crop extraction via Canvas API.
 *
 * This module runs ONLY on the client. Never import in server components.
 *
 * Size limits:
 * - Avatar: max 300KB, max 512x512
 * - Header: max 800KB, max 1920px
 * - Review photo: max 1MB, max 2048px
 */

import imageCompression from "browser-image-compression";
import { createBrowserClient } from "@/shared/lib/supabase/client";
import { env } from "@/shared/config/env";

/**
 * Compress an image file to the specified size and dimension limits.
 * Outputs WebP format for optimal compression. Uses a Web Worker
 * when available to avoid blocking the main thread.
 *
 * @param file - The original image file selected by the user
 * @param options.maxSizeMB - Maximum output file size in megabytes
 * @param options.maxWidth - Maximum width or height in pixels
 * @returns Compressed image as a Blob in WebP format
 */
export async function compressImage(
  file: File,
  options: { maxSizeMB: number; maxWidth: number }
): Promise<Blob> {
  const compressed = await imageCompression(file, {
    maxSizeMB: options.maxSizeMB,
    maxWidthOrHeight: options.maxWidth,
    useWebWorker: true,
    fileType: "image/webp",
    initialQuality: 0.9,
  });

  return compressed;
}

/**
 * Construct the full public URL for a file in Supabase Storage.
 *
 * @param bucket - Storage bucket name (e.g. "avatars", "review-photos")
 * @param path - File path within the bucket (e.g. "user-id/1709234567890.webp")
 * @returns Full public URL string
 */
export function storagePathToUrl(bucket: string, path: string): string {
  return `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
}

/**
 * Upload a compressed image blob to Supabase Storage.
 *
 * Files are stored at {userId}/{timestamp}.webp within the specified bucket.
 * Returns the full public URL of the uploaded file.
 *
 * @param bucket - Target storage bucket ("avatars" or "review-photos")
 * @param userId - The authenticated user's ID (used as folder name)
 * @param blob - The compressed image blob to upload
 * @returns Full public URL of the uploaded image
 * @throws Error if the upload fails
 */
export async function uploadImage(
  bucket: "avatars" | "review-photos",
  userId: string,
  blob: Blob
): Promise<string> {
  const supabase = createBrowserClient();
  const path = `${userId}/${Date.now()}.webp`;

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(path, blob, {
      contentType: "image/webp",
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    throw new Error(`Upload failed: ${error.message}`);
  }

  return storagePathToUrl(bucket, data.path);
}

/**
 * Extract a cropped region from an image using the Canvas API.
 *
 * Takes pixel coordinates (as returned by react-easy-crop's
 * onCropComplete callback) and produces a WebP blob of just
 * the cropped area.
 *
 * @param imageSrc - Source image URL or data URI
 * @param crop - Crop rectangle in pixels { x, y, width, height }
 * @returns Cropped image as a Blob in WebP format
 * @throws Error if the image fails to load or canvas context is unavailable
 */
export async function getCroppedImage(
  imageSrc: string,
  crop: { x: number; y: number; width: number; height: number }
): Promise<Blob> {
  const image = new Image();
  image.crossOrigin = "anonymous";

  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("Failed to load image for cropping"));
    image.src = imageSrc;
  });

  const canvas = document.createElement("canvas");
  canvas.width = crop.width;
  canvas.height = crop.height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Failed to get 2D canvas context");
  }

  ctx.drawImage(
    image,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    crop.width,
    crop.height
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Failed to create blob from cropped canvas"));
        }
      },
      "image/webp",
      0.9
    );
  });
}
