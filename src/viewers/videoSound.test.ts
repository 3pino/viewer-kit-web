// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import VideoPlayer from './VideoPlayer.svelte';

// The state at startup: this file must not set the sound, so that it sees what the module starts with
it('is muted at full volume until the user changes it', async () => {
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  const target = document.createElement('div');
  const instance = mount(VideoPlayer, { target, props: { src: 'a.mp4', label: 'a.mp4' } });
  flushSync();
  const video = target.querySelector('video')!;
  expect({ muted: video.muted, volume: video.volume }).toEqual({ muted: true, volume: 1 });
  await unmount(instance);
  vi.restoreAllMocks();
});
