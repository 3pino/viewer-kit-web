<script lang="ts">
  import X from '@lucide/svelte/icons/x';
  import Download from '@lucide/svelte/icons/download';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import type { Component, Snippet } from 'svelte';
  import IconButton from '@3pino/ui-kit-web/IconButton.svelte';
  import Loader from '@3pino/ui-kit-web/Loader.svelte';
  import { tooltip } from '@3pino/ui-kit-web/tooltip';
  import { swipeOutcome, SLIDE_GAP, SWIPE_EDGE_RESISTANCE } from './lightboxSwipe';
  import { adjacentItem, type LightboxItem, type ViewerRegistry, type TapMode } from './types';

  // 拡大表示の本体（全画面）。表示するもの・前後の一覧・閉じる・切り替えは、呼び出し側から受ける。
  // ファイルの種類ごとの見え方・拡大はビューアーが受け持ち、
  // ここは前後の切り替え（←→ キー・ボタン・1 本指の左右のスワイプ）・ファイル名・ダウンロード・閉じるを受け持つ。
  // 前後の切り替えは、ビューアーが等倍のときだけ（拡大中の 1 本指・←→ は、ビューアーの移動・スクロールに使う）。
  // 中の要素（動画）が全画面の間は、←→・Escape・スワイプを受けない（プレイヤーと WebView の操作）

  let {
    item,
    gallery = null,
    onchange,
    onclose,
    open: openProp,
    layer = 100,
    navigable = true,
    hideNeighbors = false,
    closeOnEscape = true,
    chrome = true,
    tapMode = 'close',
    onmediatap,
    download = true,
    ondownload,
    downloadIcon: DownloadIcon = Download,
    downloadLabel,
    openLabel,
    viewers,
    errorText,
    class: className = '',
    title,
    actions,
    empty,
    element = $bindable<HTMLElement | null>(null),
    tabIndex,
  }: {
    /** いま見ているもの。無ければ（open でなければ）出さない */
    item: LightboxItem | null;
    gallery?: (() => LightboxItem[]) | null;
    onchange?: (item: LightboxItem) => void;
    onclose?: () => void;
    /** 出すか（既定は item があるとき）。item が無いまま出すと、empty を出す */
    open?: boolean;
    layer?: number;
    /** ←→ キー・スワイプで前後へ移るか */
    navigable?: boolean;
    /** 前後のファイルは、移るまで中身を見せずに loader を置く（中身は裏で用意する） */
    hideNeighbors?: boolean;
    closeOnEscape?: boolean;
    /** 上のバーと前後のボタンを出すか。この部品が自分で隠すことはない */
    chrome?: boolean;
    /** 背景・画像のタップの扱い。'media' は画像の上のタップを onmediatap に渡し、閉じない（既定 'close'） */
    tapMode?: TapMode;
    /** tapMode が 'media' のとき、画像の上を 1 回タップした（ダブルタップの拡大には使わない） */
    onmediatap?: () => void;
    download?: boolean;
    /** ダウンロードを押したとき。保存を済ませたら true を返す（すぐ閉じる）。false なら、ブラウザの既定の保存の後に閉じる */
    ondownload?: (ev: MouseEvent, item: LightboxItem) => boolean;
    /** ダウンロードのボタンのアイコン。ondownload が保存ではないことをするときは、downloadLabel と一緒に変える */
    downloadIcon?: Component<{ size?: number }>;
    /** ダウンロードのボタンの名前（渡すと、マウスを合わせたときにも出る）。省くと「ダウンロード」 */
    downloadLabel?: string;
    /** ビューアーが表示できないファイルに出す、開くボタンの名前（押すと、ダウンロードと同じ）。省くと「ダウンロード」 */
    openLabel?: string;
    /** 種類 → ビューアーの部品。既定の部品は @3pino/viewer-kit-web/viewers の defaultViewers */
    viewers: ViewerRegistry;
    /** 読めなかったときの文（無ければ既定の文）。ビューアーへそのまま渡す */
    errorText?: (e: unknown) => string;
    class?: string;
    /** ファイル名の代わりに出すもの */
    title?: Snippet;
    /** ダウンロード・閉じるの前に並べるボタン */
    actions?: Snippet;
    /** item が無いときの中身 */
    empty?: Snippet;
    element?: HTMLElement | null;
    tabIndex?: number;
  } = $props();

  const open = $derived(openProp ?? item !== null);

  const SLIDE_MS = 220;

  let zoomed = $state(false);
  /** 並びのずれ（px。スワイプ中は指に合わせる） */
  let dx = $state(0);
  let sliding = $state(false);
  let slideTimer: ReturnType<typeof setTimeout> | undefined;
  let rootEl = $state<HTMLElement | null>(null);
  let downloadEl = $state<HTMLAnchorElement | null>(null);
  $effect(() => {
    element = rootEl;
  });

  /** 前後（一覧が無い・端のときは null）。一覧は移るたびに取り直す */
  const items = $derived(item && navigable && gallery ? gallery() : []);
  const prev = $derived(item ? adjacentItem(items, item.src, -1) : null);
  const next = $derived(item ? adjacentItem(items, item.src, 1) : null);
  /** 並べるもの（前・いま・次）。前後のビューアーは、スワイプで見えるよう隣に置く */
  const slides = $derived.by(() => {
    const lb = item;
    if (!lb) return [];
    const out: { item: LightboxItem; offset: -1 | 0 | 1 }[] = [];
    if (prev) out.push({ item: prev, offset: -1 });
    out.push({ item: lb, offset: 0 });
    if (next) out.push({ item: next, offset: 1 });
    return out;
  });

  function width(): number {
    return rootEl?.clientWidth || window.innerWidth;
  }

  /** 前（-1）か次（+1）へ、横に流してから移る。端・動いている最中は動かさない */
  function step(delta: -1 | 1): void {
    const target = delta < 0 ? prev : next;
    if (!target || sliding) {
      if (!sliding) settle();
      return;
    }
    sliding = true;
    dx = -delta * (width() + SLIDE_GAP);
    clearTimeout(slideTimer);
    slideTimer = setTimeout(() => {
      // 隣にあったビューアーが真ん中に来る（keyed なので部品は作り直さない）。ずれは同時に 0 に戻す
      sliding = false;
      dx = 0;
      zoomed = false;
      onchange?.(target);
    }, SLIDE_MS);
  }

  /** 元の位置に戻す（スワイプが足りなかった） */
  function settle(): void {
    if (dx === 0) return;
    sliding = true;
    dx = 0;
    clearTimeout(slideTimer);
    slideTimer = setTimeout(() => (sliding = false), SLIDE_MS);
  }

  /** スワイプの始まり。axis は向きが決まったら x（スワイプ）か y（縦のスクロールに任せる） */
  let swipe: { x: number; y: number; t: number; axis: 'x' | 'y' | null } | null = null;

  function onTouchStart(e: TouchEvent): void {
    if (e.touches.length !== 1 || zoomed || sliding || document.fullscreenElement) {
      // 2 本指になったら（ピンチ）、スワイプはやめて元に戻す
      if (swipe?.axis === 'x') settle();
      swipe = null;
      return;
    }
    const t = e.touches[0];
    swipe = { x: t.clientX, y: t.clientY, t: Date.now(), axis: null };
  }

  function onTouchMove(e: TouchEvent): void {
    if (!swipe || e.touches.length !== 1) return;
    const t = e.touches[0];
    const mx = t.clientX - swipe.x;
    const my = t.clientY - swipe.y;
    if (swipe.axis === null) {
      if (Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my)) swipe.axis = 'x';
      else if (Math.abs(my) > 10) swipe.axis = 'y';
    }
    if (swipe.axis !== 'x') return;
    if (e.cancelable) e.preventDefault();
    const blocked = (mx > 0 && !prev) || (mx < 0 && !next);
    dx = blocked ? mx * SWIPE_EDGE_RESISTANCE : mx;
  }

  function onTouchEnd(e: TouchEvent): void {
    if (!swipe || e.touches.length > 0) return;
    const s = swipe;
    swipe = null;
    if (s.axis !== 'x') return;
    const t = e.changedTouches[0];
    const mx = (t?.clientX ?? s.x) - s.x;
    const delta = swipeOutcome(mx, Date.now() - s.t, width());
    if (delta) step(delta);
    else settle();
  }

  $effect(() => {
    const el = rootEl;
    if (!el) return;
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('touchcancel', onTouchEnd);
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
  });

  /** ← → キーで前後へ（等倍のときだけ）。拡大表示が開いている間は、入力欄などより先に受ける（その分は伝えない） */
  function onKeyCapture(e: KeyboardEvent): void {
    if (!open || !navigable || !item || zoomed || e.isComposing || document.fullscreenElement) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    e.stopPropagation();
    step(e.key === 'ArrowLeft' ? -1 : 1);
  }

  function close(): void {
    onclose?.();
  }

  /** ブラウザの既定の保存のときは、押しの処理が終わってから閉じる */
  function onDownload(ev: MouseEvent, item: LightboxItem): void {
    const handled = ondownload?.(ev, item) ?? false;
    if (handled) close();
    else setTimeout(close, 0);
  }

  $effect(() => {
    if (open) return;
    clearTimeout(slideTimer);
    sliding = false;
    dx = 0;
    zoomed = false;
    swipe = null;
  });
</script>

<svelte:window onkeydown={(e) => closeOnEscape && e.key === 'Escape' && open && !document.fullscreenElement && close()} onkeydowncapture={onKeyCapture} />

{#if open}
  {@const lb = item}
  <div class={`lightbox ${className}`} style:z-index={layer} role="dialog" aria-modal="true" aria-label={lb?.alt ?? ''} tabindex={tabIndex} bind:this={rootEl}>
    <div class="lightbox-track" class:lightbox-sliding={sliding} style:transform="translateX({dx}px)" style:--lightbox-slide-ms="{SLIDE_MS}ms">
      {#each slides as s (s.item.key ?? s.item.src)}
        {@const Viewer = viewers[s.item.kind ?? 'image']}
        {@const hidden = hideNeighbors && s.offset !== 0}
        <div
          class="lightbox-slide"
          class:lightbox-slide-current={s.offset === 0}
          class:lightbox-slide-hidden={hidden}
          style:transform="translateX(calc({s.offset * 100}% + {s.offset * SLIDE_GAP}px))"
          aria-hidden={s.offset !== 0}
        >
          <Viewer
            src={s.item.src}
            errorText={errorText}
            alt={s.item.alt}
            active={s.offset === 0}
            onzoom={(z) => {
              if (s.offset === 0) zoomed = z;
            }}
            ontap={close}
            {tapMode}
            onimagetap={onmediatap}
            onopen={chrome && download && s.offset === 0 ? () => downloadEl?.click() : undefined}
            {openLabel}
          />
          {#if hidden}<Loader center label="" class="lightbox-slide-loader" />{/if}
        </div>
      {/each}
    </div>
    {#if !item && empty}{@render empty()}{/if}
    <!-- 前後（端では出さない）。PC 向けの押すボタン。タッチはスワイプで移る -->
    {#if chrome && prev}
      <button type="button" class="icon-btn lightbox-nav lightbox-prev" aria-label="前のファイル" onclick={() => step(-1)}><ChevronLeft size={28} /></button>
    {/if}
    {#if chrome && next}
      <button type="button" class="icon-btn lightbox-nav lightbox-next" aria-label="次のファイル" onclick={() => step(1)}><ChevronRight size={28} /></button>
    {/if}
    {#if chrome}
      <div class="lightbox-toolbar">
        {#if title}{@render title()}{:else}<span class="lightbox-file-name">{lb?.alt ?? ''}</span>{/if}
        {#if actions}{@render actions()}{/if}
        {#if download && lb}
          <a bind:this={downloadEl} class="icon-btn lightbox-download" href={lb.downloadUrl} download={lb.alt} target="_blank" rel="noopener" aria-label={downloadLabel ?? 'ダウンロード'} {@attach tooltip(downloadLabel)} onclick={(ev) => onDownload(ev, lb)}
            ><DownloadIcon size={20} /></a
          >
        {/if}
        <IconButton class="lightbox-close" label="閉じる" onclick={close}><X size={22} /></IconButton>
      </div>
    {/if}
  </div>
{/if}

<style>
  .lightbox {
    position: fixed;
    inset: 0;
    z-index: 100;
    overflow: hidden;
    background: var(--scrim-strong);
    animation: fade 0.15s;
  }
  .lightbox-track {
    position: absolute;
    inset: 0;
  }
  .lightbox-sliding {
    transition: transform var(--lightbox-slide-ms) ease-out;
  }
  .lightbox-slide {
    position: absolute;
    inset: 0;
  }
  .lightbox-slide:not(.lightbox-slide-current) {
    pointer-events: none;
  }
  .lightbox-slide-hidden > :global(:not(.lightbox-slide-loader)) {
    opacity: 0;
  }
  .lightbox-slide > :global(.lightbox-slide-loader) {
    position: absolute;
    inset: 0;
    color: var(--on-scrim);
  }
  .lightbox-toolbar {
    position: absolute;
    top: calc(env(safe-area-inset-top) + 8px);
    left: max(12px, env(safe-area-inset-left));
    right: max(8px, env(safe-area-inset-right));
    display: flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--on-scrim);
  }
  .lightbox-toolbar > :global(.icon-btn) {
    color: inherit;
  }
  .lightbox-toolbar > :global(.icon-btn:hover) {
    background: var(--on-scrim-soft);
  }
  .lightbox-nav {
    position: absolute;
    top: 50%;
    z-index: 1;
    transform: translateY(-50%);
    color: var(--on-scrim);
  }
  .lightbox-prev {
    left: max(8px, env(safe-area-inset-left));
  }
  .lightbox-next {
    right: max(8px, env(safe-area-inset-right));
  }
  .lightbox-nav:hover {
    background: var(--on-scrim-soft);
  }
  .lightbox-file-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: var(--fs-base);
  }
  @keyframes fade {
    from {
      opacity: 0;
    }
  }
</style>
