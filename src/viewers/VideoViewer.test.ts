// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import LightboxHost from '../test-support/LightboxHost.svelte';
import { LightboxBox } from '../test-support/lightboxBox.svelte';
import VideoPlayer from './VideoPlayer.svelte';
import { SLIDE_GAP } from './lightboxSwipe';
import { setVideoSound, watchVideoSound } from './videoSound';
import type { LightboxItem, VideoSource } from './types';

// 動画のビューアー。jsdom は再生できないので、load・play・pause を差し替えて、読み込みの開始と手放し・案内・操作の通り道を確認する
// （実際の再生と全画面は、ここでは確認しない）。

const video = (name: string): LightboxItem => ({ src: name, alt: name, downloadUrl: `dl:${name}`, kind: 'video' });

let calls: string[] = [];
let instance: ReturnType<typeof mount> | undefined;
let target: HTMLElement;

beforeEach(() => {
  calls = [];
  setVideoSound({ muted: true, volume: 1 });
  const name = (el: HTMLMediaElement) => el.getAttribute('src') ?? '-';
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(function (this: HTMLMediaElement) {
    calls.push(`load ${name(this)}`);
  });
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
    calls.push(`pause ${name(this)}`);
  });
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (this: HTMLMediaElement) {
    calls.push(`play ${name(this)}`);
  });
  target = document.createElement('div');
  document.body.appendChild(target);
});
afterEach(async () => {
  if (instance) await unmount(instance);
  instance = undefined;
  target.remove();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function openLightbox(items: LightboxItem[]): LightboxBox {
  const box = new LightboxBox();
  box.open(items[0], () => items);
  instance = mount(LightboxHost, { target, props: { box } });
  flushSync();
  return box;
}

const current = (): HTMLVideoElement => target.querySelector('.lightbox-slide-current video')!;
const sources = (): (string | null)[] => [...target.querySelectorAll('video')].map((v) => v.getAttribute('src'));

/** 映像の大きさが分かった（jsdom の videoWidth はいつも 0 なので、決めて知らせる） */
function metadata(el: HTMLVideoElement, width: number): void {
  Object.defineProperty(el, 'videoWidth', { configurable: true, value: width });
  el.dispatchEvent(new Event('loadedmetadata'));
  flushSync();
}

describe('VideoViewer', () => {
  it('いま見ている 1 本だけを読み込み、移ったら前のものを手放す', () => {
    vi.useFakeTimers();
    openLightbox([video('a.mp4'), video('b.mp4')]);
    expect(sources()).toEqual(['a.mp4', null]);
    calls = [];
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    vi.advanceTimersByTime(300);
    flushSync();
    expect(sources()).toEqual([null, 'b.mp4']);
    expect(calls).toContain('pause a.mp4');
  });

  it('閉じたら、再生を止めて読み込みを手放す', () => {
    const box = openLightbox([video('a.mp4')]);
    const el = current();
    calls = [];
    box.current = null;
    flushSync();
    expect(calls).toEqual(['pause a.mp4', 'load -']);
    expect(el.getAttribute('src')).toBeNull();
  });

  it('同じファイルが渡され直しても（一覧の再読み込み）、読み込み直さない', () => {
    const box = openLightbox([video('a.mp4')]);
    calls = [];
    box.current = video('a.mp4');
    flushSync();
    expect(calls).toEqual([]);
    expect(current().getAttribute('src')).toBe('a.mp4');
  });

  it('再生できないときは、短い案内と、上のバーと同じ操作のボタンを出す', () => {
    const box = openLightbox([video('a.wmv')]);
    const el = current();
    el.dispatchEvent(new Event('error'));
    flushSync();
    expect(target.querySelector('[role="alert"]')?.textContent).toContain('再生できません');
    expect(el.hidden).toBe(true);
    expect(el.getAttribute('src')).toBeNull();
    vi.useFakeTimers();
    const download = target.querySelector<HTMLAnchorElement>('.lightbox-download')!;
    const clicked = vi.fn((ev: Event) => ev.preventDefault());
    download.addEventListener('click', clicked);
    [...target.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'ダウンロード')!.click();
    expect(clicked).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(1);
    expect(box.current).toBeNull();
  });

  it('映像の無いもの（映像を出せない形式）も、同じ案内にする', () => {
    openLightbox([video('a.avi')]);
    metadata(current(), 0);
    expect(target.querySelector('[role="alert"]')).not.toBeNull();
  });

  it.each(['a.mp4', 'a.WebM', 'a.m4v'])('音声のみの可能性がある形式は、映像が無くてもそのまま再生する（%s）', (name) => {
    openLightbox([video(name)]);
    metadata(current(), 0);
    expect(target.querySelector('[role="alert"]')).toBeNull();
    expect(current().getAttribute('src')).toBe(name);
  });

  it('映像があれば、案内は出さない', () => {
    openLightbox([video('a.mp4')]);
    metadata(current(), 320);
    expect(target.querySelector('[role="alert"]')).toBeNull();
    expect(current().hidden).toBe(false);
  });

  it('Space は再生と一時停止。プレイヤーにフォーカスがあっても切り替える。ボタンの上では、ボタンに任せる', () => {
    openLightbox([video('a.mp4')]);
    const space = (on: EventTarget) => {
      const ev = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
      on.dispatchEvent(ev);
      return ev.defaultPrevented;
    };
    calls = [];
    expect(space(document.body)).toBe(true);
    expect(calls).toEqual(['play a.mp4']);
    // プレイヤー自身のキーの操作には渡さない（二重に切り替えない）
    const own = vi.fn();
    current().addEventListener('keydown', own);
    calls = [];
    expect(space(current())).toBe(true);
    expect(calls).toEqual(['play a.mp4']);
    expect(own).not.toHaveBeenCalled();
    calls = [];
    expect(space(target.querySelector('.lightbox-close')!)).toBe(false);
    expect(calls).toEqual([]);
  });

  it('画面が隠れたら停めて手放し、戻ったら再読み込みして同じ位置にする', () => {
    openLightbox([video('a.mp4')]);
    const el = current();
    let time = 12;
    let ready = 1;
    Object.defineProperty(el, 'currentTime', { configurable: true, get: () => time, set: (v: number) => (time = v) });
    Object.defineProperty(el, 'readyState', { configurable: true, get: () => ready });
    const hidden = vi.spyOn(document, 'hidden', 'get');
    const show = (visible: boolean) => {
      hidden.mockReturnValue(!visible);
      document.dispatchEvent(new Event('visibilitychange'));
      flushSync();
    };
    calls = [];
    show(false);
    expect(calls).toEqual(['pause a.mp4', 'load -']);
    time = 0;
    ready = 0;
    show(true);
    expect(el.getAttribute('src')).toBe('a.mp4');
    // 読み込みが終わる前にもう一度隠れても、覚えた位置は残る
    show(false);
    show(true);
    metadata(el, 320);
    expect(time).toBe(12);
  });

  it('背景のタップで閉じ、プレイヤーの上では閉じない', () => {
    const box = openLightbox([video('a.mp4')]);
    current().click();
    expect(box.current).not.toBeNull();
    target.querySelector<HTMLElement>('.video-viewer')!.click();
    expect(box.current).toBeNull();
  });

  it('プレイヤーの下の帯から始まる指の動きは、前後の切り替えにしない', () => {
    vi.useFakeTimers();
    const box = openLightbox([video('a.mp4'), video('b.mp4')]);
    const root = target.querySelector<HTMLElement>('.lightbox')!;
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 400 });
    const el = current();
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({ top: 100, bottom: 400 } as DOMRect);
    const touch = (type: string, x: number, y: number) => {
      const ev = new Event(type, { bubbles: true, cancelable: true });
      const points = [{ clientX: x, clientY: y }];
      Object.assign(ev, { touches: type === 'touchend' ? [] : points, changedTouches: points });
      el.dispatchEvent(ev);
    };
    const swipe = (y: number) => {
      touch('touchstart', 300, y);
      touch('touchmove', 100, y);
      touch('touchend', 100, y);
      vi.advanceTimersByTime(300 + SLIDE_GAP);
      flushSync();
    };
    swipe(380);
    expect(box.current?.src).toBe('a.mp4');
    swipe(150);
    expect(box.current?.src).toBe('b.mp4');
  });

  it('全画面の間は、←→ で移らない', () => {
    vi.useFakeTimers();
    const box = openLightbox([video('a.mp4'), video('b.mp4')]);
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: current() });
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    vi.advanceTimersByTime(300);
    flushSync();
    expect(box.current?.src).toBe('a.mp4');
    delete (document as { fullscreenElement?: unknown }).fullscreenElement;
  });
});

describe('autoplay and sound', () => {
  const plays = () => calls.filter((c) => c.startsWith('play '));
  const sound = (el: HTMLVideoElement) => ({ muted: el.muted, volume: el.volume });
  /** The metadata of the video in view has arrived */
  const arrives = () => metadata(current(), 320);

  function open(items: LightboxItem[]): LightboxBox {
    const box = openLightbox(items);
    arrives();
    return box;
  }

  /** Moves to the previous or next file, as the arrow keys do */
  function arrow(key: 'ArrowLeft' | 'ArrowRight'): void {
    window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    vi.advanceTimersByTime(300);
    flushSync();
    arrives();
  }

  /** Hides and shows the screen */
  function screen(): (visible: boolean) => void {
    const hidden = vi.spyOn(document, 'hidden', 'get');
    return (visible) => {
      hidden.mockReturnValue(!visible);
      document.dispatchEvent(new Event('visibilitychange'));
      flushSync();
    };
  }

  it('starts by itself, muted, when the lightbox opens it', () => {
    openLightbox([video('a.mp4'), video('b.mp4')]);
    // Not before the metadata: WebKitGTK would download a video over HTTP whole
    expect(plays()).toEqual([]);
    arrives();
    expect(plays()).toEqual(['play a.mp4']);
    expect(sound(current())).toEqual({ muted: true, volume: 1 });
  });

  it('starts the video moved to, also on the way back', () => {
    vi.useFakeTimers();
    open([video('a.mp4'), video('b.mp4')]);
    arrow('ArrowRight');
    arrow('ArrowLeft');
    expect(plays()).toEqual(['play a.mp4', 'play b.mp4', 'play a.mp4']);
  });

  it('keeps the sound the user set for the videos opened next', async () => {
    vi.useFakeTimers();
    const box = open([video('a.mp4'), video('b.mp4')]);
    current().muted = false;
    current().volume = 0.4;
    arrow('ArrowRight');
    expect(current().getAttribute('src')).toBe('b.mp4');
    expect(sound(current())).toEqual({ muted: false, volume: 0.4 });
    // A lightbox opened later has new players
    box.current = null;
    flushSync();
    await unmount(instance!);
    open([video('c.mp4')]);
    expect(sound(current())).toEqual({ muted: false, volume: 0.4 });
    expect(plays().at(-1)).toBe('play c.mp4');
  });

  it('tells a watcher what the user changed, and takes over a sound set elsewhere', () => {
    vi.useFakeTimers();
    const changed = vi.fn();
    const stop = watchVideoSound(changed);
    open([video('a.mp4'), video('b.mp4')]);
    expect(changed).not.toHaveBeenCalled();
    current().muted = false;
    expect(changed.mock.calls).toEqual([[{ muted: false, volume: 1 }]]);
    setVideoSound({ muted: true, volume: 0.2 });
    arrow('ArrowRight');
    expect(sound(current())).toEqual({ muted: true, volume: 0.2 });
    expect(changed).toHaveBeenCalledOnce();
    stop();
    current().muted = false;
    expect(changed).toHaveBeenCalledOnce();
  });

  it('does not start again when the same file is passed again after a pause', () => {
    const box = open([video('a.mp4')]);
    current().pause();
    box.current = video('a.mp4');
    flushSync();
    expect(plays()).toEqual(['play a.mp4']);
  });

  it('does not start when the screen comes back, but the next video does', () => {
    vi.useFakeTimers();
    open([video('a.mp4'), video('b.mp4')]);
    const show = screen();
    show(false);
    show(true);
    arrives();
    expect(current().getAttribute('src')).toBe('a.mp4');
    expect(plays()).toEqual(['play a.mp4']);
    arrow('ArrowRight');
    expect(plays()).toEqual(['play a.mp4', 'play b.mp4']);
  });

  it('does not start a video that was still being prepared when the screen was hidden', async () => {
    const ready: (() => void)[] = [];
    instance = mount(VideoPlayer, {
      target,
      props: { src: 'a.mp4', label: 'a.mp4', autoplay: true, source: (src: string) => new Promise((resolve) => ready.push(() => resolve({ url: src }))) },
    });
    flushSync();
    const show = screen();
    show(false);
    show(true);
    ready.forEach((run) => run());
    await vi.waitFor(() => expect(sources()).toEqual(['a.mp4']));
    metadata(target.querySelector('video')!, 320);
    expect(plays()).toEqual([]);
  });

  it('stays paused without a notice when the WebView refuses to start it', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.reject(new DOMException('refused', 'NotAllowedError')));
    open([video('a.mp4')]);
    await Promise.resolve();
    flushSync();
    expect(play).toHaveBeenCalledOnce();
    expect(target.querySelector('[role="alert"]')).toBeNull();
    expect(current().getAttribute('src')).toBe('a.mp4');
  });

  it('does not start what cannot be shown (no picture)', () => {
    openLightbox([video('a.avi')]);
    metadata(current(), 0);
    expect(target.querySelector('[role="alert"]')).not.toBeNull();
    expect(plays()).toEqual([]);
  });

  it('does not start by itself without autoplay (the preview pane), and is muted there as well', () => {
    instance = mount(VideoPlayer, { target, props: { src: 'a.mp4', label: 'a.mp4' } });
    flushSync();
    const el = target.querySelector('video')!;
    metadata(el, 320);
    expect(el.getAttribute('src')).toBe('a.mp4');
    expect(sound(el)).toEqual({ muted: true, volume: 1 });
    expect(plays()).toEqual([]);
  });
});

describe('VideoPlayer の source', () => {
  function play(source: VideoSource): void {
    instance = mount(VideoPlayer, { target, props: { src: 'place:a.mp4', label: 'a.mp4', source } });
    flushSync();
  }

  it('用意した URL を再生し、外すときに返す', async () => {
    const release = vi.fn();
    play(async (src) => ({ url: `http://127.0.0.1/${src.length}`, release }));
    await vi.waitFor(() => expect(sources()).toEqual(['http://127.0.0.1/11']));
    expect(release).not.toHaveBeenCalled();
    await unmount(instance!);
    instance = undefined;
    expect(release).toHaveBeenCalledOnce();
  });

  it('用意できる前に外したら、用意できたものをすぐ返す', async () => {
    const release = vi.fn();
    let ready!: () => void;
    play(() => new Promise((resolve) => (ready = () => resolve({ url: 'late', release }))));
    const el = target.querySelector('video')!;
    await unmount(instance!);
    instance = undefined;
    ready();
    await vi.waitFor(() => expect(release).toHaveBeenCalledOnce());
    expect(el.getAttribute('src')).toBeNull();
  });

  it('用意に失敗したら、案内を出す', async () => {
    play(() => Promise.reject(new Error('x')));
    await vi.waitFor(() => expect(target.querySelector('[role="alert"]')).not.toBeNull());
  });
});
