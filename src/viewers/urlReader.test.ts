import { afterEach, describe, expect, it, vi } from 'vitest';
import { urlReader } from './urlReader';

describe('URL を Range で読む', () => {
  afterEach(() => vi.unstubAllGlobals());

  const data = new Uint8Array(100).map((_, i) => i);

  it('短い答えは、続きを頼む', async () => {
    const asked: string[] = [];
    vi.stubGlobal('fetch', async (_url: string, init: { headers: { Range: string } }) => {
      asked.push(init.headers.Range);
      const [from, to] = init.headers.Range.slice(6).split('-').map(Number);
      return new Response(data.slice(from, Math.min(to + 1, from + 30)), { status: 206 });
    });
    expect([...(await urlReader('u', 100).read(10, 50))]).toEqual([...data.slice(10, 60)]);
    expect(asked).toEqual(['bytes=10-59', 'bytes=40-59']);
  });

  it('Range に答えない相手は、先頭のみ読める', async () => {
    vi.stubGlobal('fetch', async () => new Response(data.slice(), { status: 200 }));
    expect((await urlReader('u', 100).read(0, 10)).length).toBe(10);
    await expect(urlReader('u', 100).read(50, 10)).rejects.toThrow();
  });

  it('読む量に上限がある', async () => {
    await expect(urlReader('u', 2 ** 30).read(0, 2 ** 29)).rejects.toThrow('read limit');
  });
});
