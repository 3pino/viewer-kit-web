import { describe, expect, it } from 'vitest';
import { isOpaqueName, isTextCandidate, isTextName } from './textKinds';

describe('text by name or type', () => {
  it('knows text by a text type or a text extension', () => {
    expect(isTextName('a.txt')).toBe(true);
    expect(isTextName('a.bin', 'text/plain')).toBe(true);
    expect(isTextName('a', 'application/json')).toBe(true);
    expect(isTextName('a', 'application/ld+json')).toBe(true);
    expect(isTextName('a.png', 'image/png')).toBe(false);
  });

  it('uses the extension when the type is generic', () => {
    expect(isTextName('a.md', 'application/octet-stream')).toBe(true);
    expect(isTextName('a.zip', 'application/octet-stream')).toBe(false);
  });
});

describe('binary by name or type', () => {
  it('knows archives, documents, images, audio and video', () => {
    for (const n of ['a.zip', 'a.docx', 'a.exe', 'a.png', 'a.mp3', 'a.mkv', 'a.pdf', 'A.JPG']) expect(isOpaqueName(n), n).toBe(true);
    expect(isOpaqueName('a', 'video/mp4')).toBe(true);
    expect(isOpaqueName('a', 'application/pdf')).toBe(true);
    expect(isOpaqueName('a.txt')).toBe(false);
  });
});

describe('text candidates', () => {
  it('an unknown extension may be text (the viewer reads the head and decides)', () => {
    expect(isTextCandidate('script.ahk', null)).toBe(true);
    expect(isTextCandidate('data.xyz', 'application/octet-stream')).toBe(true);
    expect(isTextCandidate('noext')).toBe(true);
  });

  it('a known binary is not a candidate', () => {
    expect(isTextCandidate('a.zip')).toBe(false);
    expect(isTextCandidate('a', 'image/png')).toBe(false);
  });

  it('a known text is a candidate', () => {
    expect(isTextCandidate('a.rs')).toBe(true);
    expect(isTextCandidate('a', 'text/css')).toBe(true);
  });
});
