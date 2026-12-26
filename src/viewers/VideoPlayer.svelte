<script lang="ts">
  import { untrack } from 'svelte';
  import VideoOff from '@lucide/svelte/icons/video-off';
  import Button from '@3pino/ui-kit-web/Button.svelte';
  import type { PlayableSource, VideoSource } from './types';

  // 動画のプレイヤー（再生・一時停止・位置・音量・全画面は、WebView の <video controls>）。拡大表示の VideoViewer と、一覧の横のプレビューの欄が使う。
  // 出している間だけ読み込む。別のファイルへ移る・閉じる・部品を外すと、再生を止めて読み込みも手放す。WebView が画面が隠れたと伝える
  // とき（Android で他のアプリに切り替えた・画面を消したなど）も同じで、戻ったら再読み込みして、停めた位置から続けられる。PC は、他の
  // アプリに切り替えても止まらない（Linux の Wayland は、最小化も伝わらない可能性がある）。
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
    // 読み込みが終わる前（readyState 0）の位置は 0 なので、前に覚えた位置を残す
    if (document.hidden && element && element.readyState > 0) resume = { src: url, time: element.currentTime };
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

  /** 音声のみのこともある形式（ファイルの名前で見る） */
  const MAY_BE_SOUND_ONLY = /\.(mp4|m4v|webm)$/i;

  function loaded(video: HTMLVideoElement): void {
    // 映像の大きさが無いものは、映像を出せない（対応していない形式は、音だけが鳴ることがある）。ただし mp4・webm は、音声のみのファイルの
    // 可能性があるので、そのまま再生する（WebView は、デコードできない映像と、映像の無いものを区別しない）
    if (video.videoWidth === 0 && !MAY_BE_SOUND_ONLY.test(label)) return fail();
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
