<script lang="ts">
  // Text in a monospace block, coloured when `html` is given (the result of highlightCode). No scrolling of its own:
  // the place that holds it decides (a .scroll box in the viewer, the preview pane of an explorer).
  let { text, html = null, wrap = false }: { text: string; html?: string | null; wrap?: boolean } = $props();
</script>

<pre class="code-block" class:code-block-wrap={wrap}><code>{#if html !== null}{@html html}{:else}{text}{/if}</code></pre>

<style>
  .code-block {
    /* Fallback colours (mid tones: readable on a light and on a dark surface) */
    --syn-comment: #7f8a6a;
    --syn-keyword: #c0599f;
    --syn-string: #5f9a2e;
    --syn-number: #c9791d;
    --syn-title: #2f8fd6;
    --syn-type: #1f9e95;
    --syn-attr: #b8922f;
    --syn-tag: #d6504a;
    --syn-meta: var(--text-muted, #8a8aa0);
    margin: 0;
    font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
    font-size: 0.85em;
    line-height: 1.5;
    white-space: pre;
    tab-size: 4;
    color: var(--text);
  }
  /* The lightness follows the theme (dark on a light surface, light on a dark one), so the colours are readable in both */
  @supports (color: oklch(from red l c h)) {
    .code-block {
      --syn-comment: oklch(from var(--surface) calc(0.9 - l * 0.45) 0.04 130);
      --syn-keyword: oklch(from var(--surface) calc(0.95 - l * 0.5) 0.14 340);
      --syn-string: oklch(from var(--surface) calc(0.95 - l * 0.5) 0.14 140);
      --syn-number: oklch(from var(--surface) calc(0.95 - l * 0.5) 0.14 60);
      --syn-title: oklch(from var(--surface) calc(0.95 - l * 0.5) 0.14 250);
      --syn-type: oklch(from var(--surface) calc(0.95 - l * 0.5) 0.12 190);
      --syn-attr: oklch(from var(--surface) calc(0.95 - l * 0.5) 0.13 90);
      --syn-tag: oklch(from var(--surface) calc(0.95 - l * 0.5) 0.15 25);
    }
  }
  .code-block-wrap {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .code-block :global(.hljs-comment),
  .code-block :global(.hljs-quote) {
    color: var(--syn-comment);
    font-style: italic;
  }
  .code-block :global(.hljs-keyword),
  .code-block :global(.hljs-selector-tag),
  .code-block :global(.hljs-doctag) {
    color: var(--syn-keyword);
  }
  .code-block :global(.hljs-string),
  .code-block :global(.hljs-regexp),
  .code-block :global(.hljs-addition) {
    color: var(--syn-string);
  }
  .code-block :global(.hljs-number),
  .code-block :global(.hljs-literal),
  .code-block :global(.hljs-symbol),
  .code-block :global(.hljs-bullet) {
    color: var(--syn-number);
  }
  .code-block :global(.hljs-title),
  .code-block :global(.hljs-section) {
    color: var(--syn-title);
  }
  .code-block :global(.hljs-built_in),
  .code-block :global(.hljs-type) {
    color: var(--syn-type);
  }
  .code-block :global(.hljs-attr),
  .code-block :global(.hljs-attribute),
  .code-block :global(.hljs-variable),
  .code-block :global(.hljs-template-variable),
  .code-block :global(.hljs-params) {
    color: var(--syn-attr);
  }
  .code-block :global(.hljs-tag),
  .code-block :global(.hljs-name),
  .code-block :global(.hljs-selector-id),
  .code-block :global(.hljs-selector-class),
  .code-block :global(.hljs-deletion) {
    color: var(--syn-tag);
  }
  .code-block :global(.hljs-meta),
  .code-block :global(.hljs-link) {
    color: var(--syn-meta);
  }
  .code-block :global(.hljs-emphasis) {
    font-style: italic;
  }
  .code-block :global(.hljs-strong) {
    font-weight: bold;
  }
</style>
