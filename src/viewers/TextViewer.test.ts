// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import TextViewer from './TextViewer.svelte';

const bytesOf = (s: string | number[]): Uint8Array => (typeof s === 'string' ? new TextEncoder().encode(s) : new Uint8Array(s));

const respond = (body: Uint8Array) => vi.fn(async () => new Response(body.slice().buffer as ArrayBuffer));
let instance: ReturnType<typeof mount> | undefined;

async function show(body: Uint8Array | null, alt: string): Promise<HTMLElement> {
  vi.stubGlobal('fetch', body ? respond(body) : vi.fn(async () => new Response('', { status: 404 })));
  instance = mount(TextViewer, { target: document.body, props: { src: 'x://a', alt, active: true } });
  // read → decode → colour
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 10));
    flushSync();
  }
  return document.body.querySelector('.text-viewer') as HTMLElement;
}

afterEach(async () => {
  if (instance) await unmount(instance);
  instance = undefined;
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
});

describe('TextViewer', () => {
  it('shows text of a file with an unknown extension (by its content)', async () => {
    const el = await show(bytesOf('#Requires AutoHotkey v2.0\n^j::MsgBox "hi"\n'), 'script.ahk');
    expect(el.textContent).toContain('MsgBox');
    expect(el.querySelector('.code-block')).not.toBeNull();
  });

  it('colours the text by the language of the name', async () => {
    const el = await show(bytesOf('const a = 1;\n'), 'a.js');
    expect(el.querySelector('.hljs-keyword')?.textContent).toBe('const');
  });

  it('decodes Shift-JIS', async () => {
    const el = await show(bytesOf([0x82, 0xa0, 0x82, 0xa2, 0x82, 0xa4]), 'a.txt');
    expect(el.textContent).toContain('あいう');
  });

  it('says so for a binary file', async () => {
    const el = await show(bytesOf([0x50, 0x4b, 0x03, 0x04, 0x00, 0x00, 0x01]), 'a.dat');
    expect(el.textContent).toContain('テキストとして表示できません');
    expect(el.querySelector('.code-block')).toBeNull();
  });

  it('says so for an empty file', async () => {
    const el = await show(bytesOf(''), 'a.txt');
    expect(el.textContent).toContain('空のファイルです');
  });

  it('draws the loader, not words, while the file is read', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
    instance = mount(TextViewer, { target: document.body, props: { src: 'x://a', alt: 'a.txt', active: true } });
    flushSync();
    const loader = document.body.querySelector('.text-viewer .loader')!;
    expect(loader.getAttribute('role')).toBe('status');
    expect(document.body.querySelector('.text-viewer')!.textContent?.trim()).toBe('読み込み中');
    expect(loader.querySelector('.sr-only')?.textContent).toBe('読み込み中');
  });

  it('shows the error text when the file cannot be read', async () => {
    const el = await show(null, 'a.txt');
    expect(el.textContent).toContain('ファイルを読み込めませんでした');
  });
});
