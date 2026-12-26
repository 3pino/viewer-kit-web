<script lang="ts">
  import { untrack } from 'svelte';
  import VideoOff from '@lucide/svelte/icons/video-off';
  import Button from '@3pino/ui-kit-web/Button.svelte';
  import { applyVideoSound, keepVideoSound } from './videoSound';
  import type { PlayableSource, VideoSource } from './types';

  // The video player (play, pause, position, volume and full screen are the WebView's <video controls>). The lightbox's VideoViewer
  // and the preview pane beside a list use it.
  // It loads only while it is shown. Moving to another file, closing or removing it stops the playback and releases what was loaded.
  // So does the WebView reporting the screen as hidden (Android: another app, the screen turned off); on return it loads again and
  // can go on from where it stopped. On a PC, switching to another app does not stop it (Linux on Wayland may not even report a
  // minimized window).
  // With `autoplay`, it starts by itself once each time a file comes into view: not when the screen comes back, and not after a
  // pause. Where the WebView refuses, it stays paused. Muted and volume are shared by all players (videoSound.ts).
  // What cannot be played (an unsupported format, a broken file, no picture) is replaced by a short notice and an open button
  let {
    src,
    label,
    active = true,
    autoplay = false,
    source,
    onopen,
    openLabel = 'ダウンロード',
    element = $bindable(null),
  }: {
    src: string;
    label: string;
    active?: boolean;
    autoplay?: boolean;
    source?: VideoSource;
    onopen?: () => void;
    openLabel?: string;
    element?: HTMLVideoElement | null;
  } = $props();

  // Deriveds, so that a parent passing the same value again (a reloaded list) does not load the file from the start
  const url = $derived(src);
  const shown = $derived(active);
  /** What could not be played. Another file is tried again */
  let failedSrc = $state<string | null>(null);
  const failed = $derived(failedSrc === url);

  /** The screen is hidden */
  let away = $state(document.hidden);
  /** The position when the screen was hidden */
  let resume: { src: string; time: number } | null = null;

  function onvisibility(): void {
    // Before loading finishes (readyState 0) the position is 0, so the one remembered earlier is kept
    if (document.hidden && element && element.readyState > 0) resume = { src: url, time: element.currentTime };
    away = document.hidden;
  }

  /** Stops loading and releases the decoder and the buffers */
  function unload(video: HTMLVideoElement): void {
    video.pause();
    video.removeAttribute('src');
    video.load();
  }

  /** The file that has had its turn to start by itself; forgotten when the player leaves the view */
  let turned: string | null = null;
  /** The load under way is to start once its metadata is there */
  let starting = false;
  $effect(() => {
    if (!shown) turned = null;
  });

  $effect(() => {
    const video = element;
    const file = url;
    if (!video || !shown) return;
    // The turn is used up even while the screen is hidden, so that coming back to it never starts a video
    const start = turned !== file && untrack(() => autoplay);
    turned = file;
    if (away) return;
    failedSrc = null;
    starting = start;
    let done = false;
    let release: PlayableSource['release'];
    const load = (playableUrl: string) => {
      applyVideoSound(video);
      video.src = playableUrl;
    };
    const resolve = untrack(() => source);
    if (!resolve) load(file);
    else
      resolve(file).then(
        (playable) => {
          // Left while waiting: give it back at once
          if (done) return playable.release?.();
          release = playable.release;
          load(playable.url);
        },
        () => {
          if (!done) failedSrc = file;
        },
      );
    return () => {
      done = true;
      unload(video);
      release?.();
    };
  });

  /** Formats that may hold sound only (judged by the file name) */
  const MAY_BE_SOUND_ONLY = /\.(mp4|m4v|webm)$/i;

  function loaded(video: HTMLVideoElement): void {
    // Without a picture size the picture cannot be shown (an unsupported format may play the sound only). But mp4 and webm may be
    // sound-only files, so they are played as they are (the WebView does not tell a picture it cannot decode from none)
    if (video.videoWidth === 0 && !MAY_BE_SOUND_ONLY.test(label)) return fail();
    if (resume?.src === url) video.currentTime = resume.time;
    resume = null;
    // Not before this: play() right after src makes WebKitGTK download an HTTP video whole into /var/tmp before it is watched
    // (the relay of Fixplor's network places). A refusal leaves it paused, with the controls
    if (starting) void video.play()?.catch(() => {});
    starting = false;
  }

  function fail(): void {
    // Events that arrive after loading was stopped are ignored
    if (!element?.getAttribute('src')) return;
    failedSrc = url;
    unload(element);
  }
</script>

<svelte:document onvisibilitychange={onvisibility} />

{#if failed}
  <div class="media-failed" role="alert">
    <VideoOff size={40} aria-hidden="true" />
    <p>再生できません</p>
    {#if onopen}<Button onclick={onopen}>{openLabel}</Button>{/if}
  </div>
{/if}
<!-- svelte-ignore a11y_media_has_caption -->
<video
  bind:this={element}
  class="media-player"
  hidden={failed}
  aria-label={label}
  controls
  controlslist="nodownload"
  disableremoteplayback
  playsinline
  preload="metadata"
  onerror={fail}
  onloadedmetadata={(ev) => loaded(ev.currentTarget)}
  onvolumechange={(ev) => keepVideoSound(ev.currentTarget)}
></video>

<style>
  .media-player {
    max-width: 100%;
    max-height: 100%;
    background: #000;
    outline: none;
  }
  .media-failed {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-3);
  }
  .media-failed p {
    margin: 0;
  }
</style>
