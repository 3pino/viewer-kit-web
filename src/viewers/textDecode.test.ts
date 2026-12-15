import { describe, expect, it } from 'vitest';
import { decodeTextBytes, headOf, looksLikeText, readHead } from './textDecode';

const enc = (s: string): Uint8Array => new TextEncoder().encode(s);

describe('text or binary, and the head lines', () => {
  it('a NUL means binary; Japanese and empty are text', () => {
    expect(looksLikeText(enc('hello\nworld'))).toBe(true);
    expect(looksLikeText(enc('日本語のテキスト'))).toBe(true);
    expect(looksLikeText(new Uint8Array())).toBe(true);
    expect(looksLikeText(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x00, 0x00]))).toBe(false);
  });

  it('bytes UTF-8 cannot read are binary; one cut-off character is allowed', () => {
    expect(looksLikeText(new Uint8Array(Array.from({ length: 200 }, (_, i) => 0x80 + (i % 40))))).toBe(false);
    expect(looksLikeText(enc('日本語').subarray(0, 7))).toBe(true);
  });

  it('keeps the first lines only, and says whether something was cut', () => {
    const text = Array.from({ length: 150 }, (_, i) => `line${i}`).join('\n');
    const r = headOf(text, false);
    expect(r.text.split('\n')).toHaveLength(100);
    expect(r.truncated).toBe(true);
    expect(headOf('a\r\nb', false)).toEqual({ text: 'a\nb', truncated: false });
    expect(headOf('a\nb', true)).toEqual({ text: 'a\nb', truncated: true });
  });
});

describe('legacy encodings', () => {
  it('decodes Shift-JIS and UTF-16 with a BOM', () => {
    // Shift-JIS "あいう"
    const sjis = new Uint8Array([0x82, 0xa0, 0x82, 0xa2, 0x82, 0xa4]);
    expect(looksLikeText(sjis)).toBe(true);
    expect(decodeTextBytes(sjis)).toBe('あいう');
    // UTF-16 LE BOM + "AB"
    expect(decodeTextBytes(new Uint8Array([0xff, 0xfe, 0x41, 0x00, 0x42, 0x00]))).toBe('AB');
  });
});

describe('reading the head', () => {
  const streamOf = (chunks: Uint8Array[]): Response =>
    new Response(
      new ReadableStream<Uint8Array>({
        pull(c) {
          const next = chunks.shift();
          if (next) c.enqueue(next);
          else c.close();
        },
      }),
    );

  it('stops at the limit and says there is more', async () => {
    const big = new Uint8Array(100).fill(97);
    const r = await readHead('x://a', new AbortController().signal, 150, async () => streamOf([big, big, big]));
    expect(r.bytes.length).toBe(150);
    expect(r.more).toBe(true);
  });

  it('reads all of a file shorter than the limit', async () => {
    const r = await readHead('x://a', new AbortController().signal, 1000, async () => streamOf([enc('abc'), enc('def')]));
    expect(new TextDecoder().decode(r.bytes)).toBe('abcdef');
    expect(r.more).toBe(false);
  });

  it('throws on a failed response', async () => {
    await expect(readHead('x://a', new AbortController().signal, 10, async () => new Response('', { status: 404 }))).rejects.toThrow('404');
  });
});
