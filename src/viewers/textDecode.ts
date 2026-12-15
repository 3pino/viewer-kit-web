// Reading the head of a file as text: decoding (UTF-8, UTF-16 with BOM, Shift-JIS, EUC-JP), telling text from
// binary by the content, and reading only the first bytes (also over a network).

export const PREVIEW_MAX_BYTES = 64 * 1024;
export const PREVIEW_MAX_LINES = 100;

/** Whether the bytes are text: no NUL, and not mostly bytes UTF-8 cannot read (UTF-16 with BOM, Shift-JIS and EUC-JP are accepted). */
export function looksLikeText(bytes: Uint8Array): boolean {
  return decodeTextBytes(bytes) !== null;
}

function hasNullInSample(bytes: Uint8Array): boolean {
  const n = Math.min(bytes.length, 8192);
  for (let i = 0; i < n; i++) if (bytes[i] === 0) return true;
  return false;
}

function utf8LooksValid(bytes: Uint8Array, more: boolean): string | null {
  const n = Math.min(bytes.length, 8192);
  const sample = new TextDecoder('utf-8').decode(bytes.subarray(0, n));
  if (sample.length === 0) return '';
  let bad = 0;
  for (const ch of sample) if (ch === '\uFFFD') bad++;
  if (bad === 0 || (bytes.length <= 8192 && bad <= 1 && sample.endsWith('\uFFFD')) || bad / sample.length < 0.02) {
    let text = new TextDecoder('utf-8').decode(bytes);
    if (more) text = text.replace(/\uFFFD$/, '');
    return text;
  }
  return null;
}

/** Decodes bytes as UTF-8, UTF-16 (BOM), Shift-JIS or EUC-JP. Null for binary. `more`: the bytes are the head of a longer file (a cut-off last character is allowed). */
export function decodeTextBytes(bytes: Uint8Array, more = false): string | null {
  if (bytes.length === 0) return '';
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder('utf-16le').decode(bytes.subarray(2));
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder('utf-16be').decode(bytes.subarray(2));
  }
  if (hasNullInSample(bytes)) return null;
  const utf8 = utf8LooksValid(bytes, more);
  if (utf8 !== null) return utf8;
  // Fall back to the Japanese legacy encodings (also with the last byte cut, for a head)
  for (const enc of ['shift_jis', 'euc-jp'] as const) {
    for (const trim of more ? [0, 1] : [0]) {
      if (trim >= bytes.length) continue;
      try {
        return new TextDecoder(enc, { fatal: true }).decode(trim === 0 ? bytes : bytes.subarray(0, bytes.length - trim));
      } catch {
        // try the next one
      }
    }
  }
  return null;
}

/** The first `maxLines` lines (line breaks become \n). `truncated`: something was cut (by lines, or `bytesCut`). */
export function headOf(text: string, bytesCut: boolean, maxLines = PREVIEW_MAX_LINES): { text: string; truncated: boolean } {
  const lines = text.split(/\r\n|\n|\r/);
  if (lines.length <= maxLines) return { text: lines.join('\n'), truncated: bytesCut };
  return { text: lines.slice(0, maxLines).join('\n'), truncated: true };
}

export type HeadRead = { bytes: Uint8Array; more: boolean };

/** Reads the first `max` bytes of a URL, and stops the transfer there. `more`: there is more after them. */
export async function readHead(url: string, signal: AbortSignal, max = PREVIEW_MAX_BYTES, fetcher: typeof fetch = fetch): Promise<HeadRead> {
  const res = await fetcher(url, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (!res.body) {
    const all = new Uint8Array(await res.arrayBuffer());
    return { bytes: all.subarray(0, max), more: all.length > max };
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  let more = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.length;
    if (total >= max) {
      more = true;
      void reader.cancel().catch(() => {});
      break;
    }
  }
  const out = new Uint8Array(Math.min(total, max));
  let at = 0;
  for (const c of chunks) {
    const take = Math.min(c.length, out.length - at);
    if (take <= 0) break;
    out.set(c.subarray(0, take), at);
    at += take;
  }
  return { bytes: out, more: more || total > max };
}
