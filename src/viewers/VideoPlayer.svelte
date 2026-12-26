<script lang="ts">
  import { untrack } from 'svelte';
  import VideoOff from '@lucide/svelte/icons/video-off';
  import Button from '@3pino/ui-kit-web/Button.svelte';
  import type { PlayableSource, VideoSource } from './types';

  // 動画のプレイヤー（再生・一時停止・位置・音量・全画面は、WebView の <video controls>）。拡大表示の VideoViewer と、一覧の横のプレビューの欄が使う。
  // 出している間だけ読み込む。別のファイルへ移る・閉じる・部品を外す・画面が隠れる（最小化、他のアプリへの切り替え）と、再生を
  // 止めて読み込みも手放す。画面に戻ったら再読み込みし、停めた位置から続けられる。
  // 再生できないもの（対応していない形式・壊れたファイル・映像を出せないもの）は、短い案内と「開く」に替える
  let {
    src,
    label,
    active = true,
    source,
    onopen,
    openLabel = 'ダウンロード',
    element = $bindable(null),
  }: {
    src: string;
    label: string;
    active?: boolean;
    source?: VideoSource;
    onopen?: () => void;
    openLabel?: string;
    element?: HTMLVideoElement | null;
  } = $props();

  // 親が同じファイルの値を渡し直しても（一覧の再読み込みなど）、再生を最初からにしない
  const url = $derived(src);
  /** 再生できなかったもの。別のファイルに移れば、また試す */
  let failedSrc = $state<string | null>(null);
  const failed = $derived(failedSrc === url);

  /** 画面が隠れている */
  let away = $state(document.hidden);
  /** 画面が隠れたときの位置 */
  let resume: { src: string; time: number } | null = null;

  function onvisibility(): void {
    if (document.hidden && element?.getAttribute('src')) resume = { src: url, time: element.currentTime };
    away = document.hidden;
  }

  /** 読み込みをやめて、デコーダとバッファを手放す */
  function unload(video: HTMLVideoElement): void {
    video.pause();
    video.removeAttribute('src');
    video.load();
  }

  const loading = $derived(active && !away);

  $effect(() => {
    const video = element;
    const file = url;
    if (!video || !loading) return;
    failedSrc = null;
    let done = false;
    let release: PlayableSource['release'];
    const resolve = untrack(() => source);
    if (!resolve) video.src = file;
    else
      resolve(file).then(
        (playable) => {
          // 待つ間に離れたら、すぐ返す
          if (done) return playable.release?.();
          release = playable.release;
          video.src = playable.url;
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

  function loaded(video: HTMLVideoElement): void {
    if (video.videoWidth === 0) return fail();
    if (resume?.src === url) video.currentTime = resume.time;
    resume = null;
  }

  function fail(): void {
    // 読み込みをやめたあとに届くイベントは、扱わない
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
<!-- 映像の大きさが無いものは、映像を出せない（対応していない形式は、音だけが鳴ることがある） -->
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
