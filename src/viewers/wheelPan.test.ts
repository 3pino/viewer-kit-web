import { describe, expect, it } from 'vitest';
import { panByWheel, wheelDelta } from './wheelPan';

describe('wheelDelta', () => {
  it('takes pixels as they are', () => {
    expect(wheelDelta({ deltaX: 3, deltaY: 40, deltaMode: 0, shiftKey: false })).toEqual({ dx: 3, dy: 40 });
  });

  it('turns lines and pages into pixels', () => {
    expect(wheelDelta({ deltaX: 0, deltaY: 3, deltaMode: 1, shiftKey: false })).toEqual({ dx: 0, dy: 48 });
    expect(wheelDelta({ deltaX: 0, deltaY: 1, deltaMode: 2, shiftKey: false })).toEqual({ dx: 0, dy: 400 });
  });

  it('moves sideways with Shift', () => {
    expect(wheelDelta({ deltaX: 0, deltaY: 100, deltaMode: 0, shiftKey: true })).toEqual({ dx: 100, dy: 0 });
    // a device that already sends a sideways move is left alone
    expect(wheelDelta({ deltaX: 30, deltaY: 5, deltaMode: 0, shiftKey: true })).toEqual({ dx: 30, dy: 5 });
  });
});

describe('panByWheel', () => {
  it('moves the image up when the wheel turns down', () => {
    expect(panByWheel({ scale: 2, x: 10, y: 20 }, 0, 50)).toEqual({ scale: 2, x: 10, y: -30 });
  });

  it('moves the image left when the wheel turns right', () => {
    expect(panByWheel({ scale: 2, x: 10, y: 20 }, 30, 0)).toEqual({ scale: 2, x: -20, y: 20 });
  });
});
