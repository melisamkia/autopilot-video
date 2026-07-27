export type PlatformTarget =
  | "tiktok"
  | "instagram_reel"
  | "youtube_short"
  | "linkedin"
  | "youtube"
  | "generic_vertical"
  | "generic_square"
  | "generic_landscape";

export interface SafeZoneInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * Conservative delivery zones for the project's fixed 1080/1920 canvases.
 * They intentionally leave more room than the minimum because social UI
 * changes by device, account type and placement.
 */
export const SAFE_ZONES: Record<PlatformTarget, SafeZoneInsets> = {
  tiktok: {top: 170, right: 180, bottom: 330, left: 80},
  instagram_reel: {top: 160, right: 100, bottom: 320, left: 100},
  youtube_short: {top: 150, right: 190, bottom: 300, left: 80},
  linkedin: {top: 90, right: 90, bottom: 110, left: 90},
  youtube: {top: 90, right: 110, bottom: 100, left: 110},
  generic_vertical: {top: 150, right: 110, bottom: 250, left: 100},
  generic_square: {top: 90, right: 90, bottom: 100, left: 90},
  generic_landscape: {top: 96, right: 110, bottom: 96, left: 110},
};

export const getSafeZone = (platform: PlatformTarget): SafeZoneInsets =>
  SAFE_ZONES[platform] || SAFE_ZONES.generic_vertical;

export const defaultPlatformForFormat = (
  format: "vertical" | "square" | "landscape",
): PlatformTarget => {
  if (format === "square") return "generic_square";
  if (format === "landscape") return "generic_landscape";
  return "generic_vertical";
};

export const formatForPlatform = (
  platform: PlatformTarget,
): "vertical" | "square" | "landscape" => {
  if (platform === "linkedin" || platform === "generic_square") return "square";
  if (platform === "youtube" || platform === "generic_landscape") return "landscape";
  return "vertical";
};
