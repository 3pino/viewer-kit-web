// A zoomed image is moved by the plain wheel (a mouse wheel, a two-finger scroll on a trackpad), like the page of a PDF, so the
// parts cut off at the top and bottom (or the sides) can be seen. Ctrl + wheel (and a trackpad pinch) is the zoom, not this.

import type { ZoomView } from '@3pino/app-kit-web/core/zoom';

/** One wheel step in px (a line or a page when the device reports those) */
export function wheelDelta(e: Pick<WheelEvent, 'deltaX' | 'deltaY' | 'deltaMode' | 'shiftKey'>): { dx: number; dy: number } {
  const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
  let dx = e.deltaX * unit;
  let dy = e.deltaY * unit;
  // Shift + wheel is a sideways move (a mouse has no sideways wheel)
  if (e.shiftKey && dx === 0) {
    dx = dy;
    dy = 0;
  }
  return { dx, dy };
}

/** The view after the content follows the wheel: turning down shows what is below, so the image moves up */
export function panByWheel(v: ZoomView, dx: number, dy: number): ZoomView {
  return { ...v, x: v.x - dx, y: v.y - dy };
}
