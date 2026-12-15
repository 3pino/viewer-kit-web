// Small images (128 px or less on both sides) are most likely pixel art or icons. They are shown enlarged by a whole number
// (every pixel the same size) and without smoothing, so they stay sharp instead of blurring.

/** The longest side (px) that still counts as a small image */
export const SMALL_IMAGE_EDGE = 128;

/** The most a small image is enlarged by */
export const MAX_PIXEL_SCALE = 16;

/** Whether an image of this size is a small one (a bitmap: an SVG has no pixels of its own, so the caller does not ask for it) */
export function isSmallImage(width: number, height: number): boolean {
  return width > 0 && height > 0 && width <= SMALL_IMAGE_EDGE && height <= SMALL_IMAGE_EDGE;
}

/**
 * By how many times a small image is enlarged to fill `fill` (0 to 1) of the box: a whole number, at least 1, at most
 * MAX_PIXEL_SCALE. 1 for an image that is not small, or when the box is unknown.
 */
export function pixelScale(width: number, height: number, boxWidth: number, boxHeight: number, fill = 1): number {
  if (!isSmallImage(width, height) || boxWidth <= 0 || boxHeight <= 0) return 1;
  const fit = Math.min(boxWidth / width, boxHeight / height) * fill;
  return Math.max(1, Math.min(MAX_PIXEL_SCALE, Math.floor(fit)));
}
