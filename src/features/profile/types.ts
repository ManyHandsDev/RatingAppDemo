/**
 * Profile Feature Types
 */

/** Data shape for the profile edit form */
export interface ProfileFormData {
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  headerUrl: string | null;
  themeColor: string;
}

/** Image crop result from react-easy-crop */
export interface CropResult {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Supported image upload types */
export type ImageUploadType = "avatar" | "header" | "reviewPhoto";

/** Options for client-side image compression before upload */
export interface ImageUploadOptions {
  maxSizeMB: number;
  maxWidth: number;
}
