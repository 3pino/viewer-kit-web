<script lang="ts">
  import Loader from '@3pino/ui-kit-web/Loader.svelte';
  import CodeBlock from './CodeBlock.svelte';
  import { highlightCode } from './highlight';
  import { decodeTextBytes, readHead } from './textDecode';
  import type { ViewerProps } from './types';

  // The text viewer (inside the lightbox). Reads the head of the file (up to MAX_BYTES), tells text from binary by the content
  // (so a file with an unknown extension, like .ahk, is shown when it is text), decodes UTF-8 / UTF-16 / Shift-JIS / EUC-JP,
  // and colours it by the language of the name (`alt` is the file name). Lines wrap: a sideways swipe belongs to the lightbox.
  let { src, alt, errorText }: ViewerProps = $props();

  /** The most that is read (a larger file is cut here and says so) */
  const MAX_BYTES = 1024 * 1024;

  let phase = $state<'loading' | 'ready' | 'binary' | 'error'>('loading');
  let text = $state('');
  let html = $state<string | null>(null);
  let truncated = $state(false);
  let error = $state('');

  $effect(() => {
    const url = src;
    const name = alt;
    phase = 'loading';
    html = null;
    const ctl = new AbortController();
    void (async () => {
      const { bytes, more } = await readHead(url, ctl.signal, MAX_BYTES);
      if (ctl.signal.aborted) return;
      const decoded = decodeTextBytes(bytes, more);
      if (decoded === null) {
        phase = 'binary';
        return;
      }
      text = decoded;
      truncated = more;
      phase = 'ready';
      // Colour afterwards: the plain text is already shown
      const coloured = await highlightCode(decoded, name);
      if (!ctl.signal.aborted) html = coloured;
    })().catch((e) => {
      if (ctl.signal.aborted) return;
      error = errorText ? errorText(e) : 'ファイルを読めませんでした';
      phase = 'error';
    });
    return () => ctl.abort();
  });
</script>

<div class="text-viewer scroll">
  {#if phase === 'error'}
    <p class="text-viewer-status selectable" role="alert">{error}</p>
  {:else if phase === 'binary'}
    <p class="text-viewer-status" role="alert">テキストとして表示できません</p>
  {:else if phase === 'loading'}
    <Loader center class="text-viewer-loading" />
  {:else}
    <!-- 文字のファイルの中身は、読んで写せるようにする（UI の文字を選ばせないアプリでも） -->
    <div class="text-viewer-page selectable">
      {#if text === ''}
        <p class="text-viewer-empty">空のファイルです</p>
      {:else}
        <CodeBlock {text} {html} wrap />
      {/if}
    </div>
    {#if truncated}
      <p class="text-viewer-more">先頭 1 MB のみ表示しています</p>
    {/if}
  {/if}
</div>

<style>
  /* Below the strip of controls (file name, download, close), full screen and scrolling */
  .text-viewer {
    position: absolute;
    inset: calc(env(safe-area-inset-top) + 52px) 0 0;
    overscroll-behavior: contain;
    /* One finger scrolls up and down; a sideways swipe changes the file (the lightbox) */
    touch-action: pan-y;
    padding: var(--space-4) var(--space-7) calc(env(safe-area-inset-bottom) + var(--space-7));
    box-sizing: border-box;
  }
  .text-viewer-page {
    width: min(900px, 100%);
    margin: 0 auto;
    padding: var(--space-5);
    box-sizing: border-box;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
  }
  .text-viewer-empty {
    margin: 0;
    color: var(--text-muted);
  }
  /* 開いた直後から出す（loader の 200ms の遅れは使わない） */
  .text-viewer :global(.text-viewer-loading) {
    position: absolute;
    inset: 0;
    color: var(--on-scrim);
    --loader-delay: 0ms;
  }
  .text-viewer-status,
  .text-viewer-more {
    margin: var(--space-6) 0;
    color: var(--on-scrim);
    font-size: var(--fs-sm);
    text-align: center;
    overflow-wrap: anywhere;
  }
</style>
