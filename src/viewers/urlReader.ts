// URL の中身の、要る部分のみを Range で読む（動画のサムネイルと、アプリのファイルの詳細の読み取りが使う）。

export type Reader = {
  size: number;
  /** offset から length バイト（終わりを超える分は短く返す） */
  read(offset: number, length: number): Promise<Uint8Array>;
};

/** 1 つのファイルで読む量の上限 */
const BUDGET = 16 * 1024 * 1024;

/** URL を Range で読む。Range に答えない相手は、先頭のみ読める */
export function urlReader(url: string, size: number, signal?: AbortSignal): Reader {
  let spent = 0;
  return {
    size,
    async read(offset, length) {
      const want = Math.max(0, Math.min(length, size - offset));
      if (want === 0 || offset < 0) return new Uint8Array(0);
      spent += want;
      if (spent > BUDGET) throw new Error('read limit');
      const out = new Uint8Array(want);
      let got = 0;
      // 1 回の応答が短い相手（Tauri の asset は 1 MB ずつ）は、続きを頼む
      while (got < want) {
        const res = await fetch(url, { headers: { Range: `bytes=${offset + got}-${offset + want - 1}` }, signal });
        if (res.status === 206) {
          const part = new Uint8Array(await res.arrayBuffer()).subarray(0, want - got);
          if (part.length === 0) break;
          out.set(part, got);
          got += part.length;
          continue;
        }
        if (!res.ok || !res.body || offset + got > 0) {
          void res.body?.cancel();
          throw new Error(`cannot read: ${res.status}`);
        }
        const stream = res.body.getReader();
        while (got < want) {
          const { value, done } = await stream.read();
          if (done) break;
          const part = value.subarray(0, want - got);
          out.set(part, got);
          got += part.length;
        }
        void stream.cancel();
        break;
      }
      return out.subarray(0, got);
    },
  };
}
