<script lang="ts">
  import VideoPlayer from './VideoPlayer.svelte';
  import type { ViewerProps, VideoSource } from './types';

  // The video viewer (inside the lightbox). A video starts by itself when it comes into view. Moving between files is the same as
  // for images (←→ keys, buttons, horizontal swipe), and a tap on the backdrop closes. Space plays and pauses. A finger movement
  // that starts on the control band at the bottom of the player moves the position
  let { src, alt, active, ontap, onopen, openLabel, source }: ViewerProps & { source?: VideoSource } = $props();
  let video = $state<HTMLVideoElement | null>(null);

  /** プレイヤーの下の、操作の帯の高さ（px） */
  const CONTROLS_BAND = 96;

  $effect(() => {
    const el = video;
    if (!el) return;
    // LightboxView は要素に直接つないで聞くので、ここで止めれば、スワイプは始まらない
    const keep = (ev: TouchEvent) => {
      if (ev.touches[0].clientY > el.getBoundingClientRect().bottom - CONTROLS_BAND) ev.stopPropagation();
    };
    el.addEventListener('touchstart', keep, { passive: true });
    return () => el.removeEventListener('touchstart', keep);
  });

  // プレイヤーを押した後は <video> にフォーカスがあり、WebKitGTK は Space を扱わないので、プレイヤーの上でもここで切り替える。
  // 先に受けて伝わらないようにするので、Space を扱う WebView でも、二重には切り替わらない
  function onKey(ev: KeyboardEvent): void {
    if (!active || ev.key !== ' ' || ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    // ボタンの上では、そのボタンに任せる
    if (!video?.getAttribute('src') || (ev.target instanceof Element && ev.target.closest('button, a'))) return;
    ev.preventDefault();
    ev.stopPropagation();
    if (video.paused) void video.play()?.catch(() => {});
    else video.pause();
  }
</script>

<svelte:window onkeydowncapture={onKey} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="video-viewer" onclick={(ev) => ev.target === ev.currentTarget && ontap?.()}>
  <VideoPlayer {src} label={alt} {active} autoplay {source} {onopen} {openLabel} bind:element={video} />
</div>

<style>
  .video-viewer {
    position: absolute;
    inset: calc(env(safe-area-inset-top) + 52px) var(--space-4) calc(env(safe-area-inset-bottom) + var(--space-4));
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--on-scrim);
  }
</style>
