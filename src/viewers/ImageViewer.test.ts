// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import ImageViewer from './ImageViewer.svelte';

let instance: ReturnType<typeof mount> | undefined;

/** Shows an image of the given size (jsdom loads nothing, so the size is set and `load` is sent by hand) */
function show(alt: string, natural: { w: number; h: number }, stage = { w: 1000, h: 800 }): { stage: HTMLElement; img: HTMLImageElement } {
  instance = mount(ImageViewer, { target: document.body, props: { src: 'x://a', alt, active: true } });
  flushSync();
  const stageEl = document.body.querySelector('.image-viewer') as HTMLElement;
  const img = document.body.querySelector('.image-viewer-image') as HTMLImageElement;
  Object.defineProperty(stageEl, 'clientWidth', { value: stage.w, configurable: true });
  Object.defineProperty(stageEl, 'clientHeight', { value: stage.h, configurable: true });
  Object.defineProperty(img, 'naturalWidth', { value: natural.w, configurable: true });
  Object.defineProperty(img, 'naturalHeight', { value: natural.h, configurable: true });
  img.dispatchEvent(new Event('load'));
  flushSync();
  return { stage: stageEl, img };
}

afterEach(async () => {
  if (instance) await unmount(instance);
  instance = undefined;
  document.body.innerHTML = '';
});

describe('ImageViewer: the wheel', () => {
  function wheel(el: HTMLElement, init: WheelEventInit): WheelEvent {
    const ev = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...init });
    el.dispatchEvent(ev);
    flushSync();
    return ev;
  }

  /** An image shown at 1000 x 800 in a 1000 x 800 stage, zoomed to 2x by Ctrl + wheel */
  function zoomed(): { stage: HTMLElement; img: HTMLImageElement } {
    const s = show('photo.jpg', { w: 3000, h: 2400 });
    Object.defineProperty(s.img, 'offsetWidth', { value: 1000, configurable: true });
    Object.defineProperty(s.img, 'offsetHeight', { value: 800, configurable: true });
    wheel(s.stage, { ctrlKey: true, deltaY: -140 }); // exp(0.7) = about 2x
    expect(s.img.style.transform).toContain('scale(2');
    return s;
  }

  it('moves a zoomed image with the plain wheel, to see the cut-off bottom', () => {
    const { stage, img } = zoomed();
    const before = img.style.transform;
    const ev = wheel(stage, { deltaY: 100 });
    expect(ev.defaultPrevented).toBe(true);
    expect(img.style.transform).not.toBe(before);
    // Turning down moves the image up: y is smaller
    const y = (t: string) => Number(/translate\([^,]+, (-?[\d.]+)px\)/.exec(t)?.[1]);
    expect(y(img.style.transform)).toBeLessThan(y(before));
  });

  it('does not move it beyond the edge', () => {
    const { stage, img } = zoomed();
    wheel(stage, { deltaY: 100000 });
    const bottom = img.style.transform;
    wheel(stage, { deltaY: 100 });
    expect(img.style.transform).toBe(bottom);
  });

  it('leaves the plain wheel alone when the image is not zoomed', () => {
    const { stage } = show('photo.jpg', { w: 3000, h: 2400 });
    const ev = wheel(stage, { deltaY: 100 });
    expect(ev.defaultPrevented).toBe(false);
  });
});

describe('ImageViewer: small images', () => {
  it('enlarges a small image by a whole number and draws it without smoothing', () => {
    const { img } = show('dot.png', { w: 16, h: 16 });
    expect(img.classList.contains('image-viewer-pixelated')).toBe(true);
    // The box is (1000 - 32) x (800 - 96), used up to 80 %: 563 / 16 = 35, capped at 16
    expect(img.style.width).toBe('256px');
    expect(img.style.height).toBe('256px');
  });

  it('leaves a large image alone', () => {
    const { img } = show('photo.jpg', { w: 3000, h: 2000 });
    expect(img.classList.contains('image-viewer-pixelated')).toBe(false);
    expect(img.style.width).toBe('');
  });

  it('leaves an SVG alone (it has no pixels of its own)', () => {
    const { img } = show('logo.svg', { w: 24, h: 24 });
    expect(img.classList.contains('image-viewer-pixelated')).toBe(false);
    expect(img.style.width).toBe('');
  });
});
