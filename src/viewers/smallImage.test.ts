import { describe, expect, it } from 'vitest';
import { isSmallImage, MAX_PIXEL_SCALE, pixelScale } from './smallImage';

describe('isSmallImage', () => {
  it('is true up to 128 px on both sides', () => {
    expect(isSmallImage(16, 16)).toBe(true);
    expect(isSmallImage(128, 128)).toBe(true);
    expect(isSmallImage(129, 16)).toBe(false);
    expect(isSmallImage(16, 129)).toBe(false);
  });

  it('is false for an image with no size', () => {
    expect(isSmallImage(0, 0)).toBe(false);
  });
});

describe('pixelScale', () => {
  it('enlarges by the largest whole number that fits', () => {
    expect(pixelScale(16, 16, 300, 300)).toBe(16); // 18 fits, capped
    expect(pixelScale(100, 50, 300, 300)).toBe(3);
    expect(pixelScale(128, 128, 300, 300)).toBe(2);
  });

  it('fits the narrower side', () => {
    expect(pixelScale(32, 64, 640, 200)).toBe(3);
  });

  it('uses only part of the box when asked to', () => {
    expect(pixelScale(32, 32, 320, 320, 0.5)).toBe(5);
  });

  it('never exceeds the cap', () => {
    expect(pixelScale(4, 4, 4000, 4000)).toBe(MAX_PIXEL_SCALE);
  });

  it('stays 1 for a large image, a box that is too small, or an unknown box', () => {
    expect(pixelScale(300, 300, 3000, 3000)).toBe(1);
    expect(pixelScale(100, 100, 50, 50)).toBe(1);
    expect(pixelScale(16, 16, 0, 0)).toBe(1);
  });
});
