import { describe, expect, it } from 'vitest';
import { highlightCode, languageOf } from './highlight';

describe('language of a file name', () => {
  it('uses the extension or the whole name', () => {
    expect(languageOf('main.rs')).toBe('rust');
    expect(languageOf('App.svelte')).toBe('xml');
    expect(languageOf('Dockerfile')).toBe('dockerfile');
    expect(languageOf('Dockerfile.dev')).toBe('dockerfile');
    expect(languageOf('.bashrc')).toBe('bash');
    expect(languageOf('a.TS')).toBe('typescript');
    expect(languageOf('memo.txt')).toBeNull();
    expect(languageOf('noext')).toBeNull();
  });

  it('knows AutoHotkey and other less common languages', () => {
    expect(languageOf('script.ahk')).toBe('autohotkey');
    expect(languageOf('init.lua')).toBe('lua');
    expect(languageOf('build.bat')).toBe('dos');
  });
});

describe('colouring', () => {
  it('returns coloured, escaped HTML for a known language, and null for an unknown one', async () => {
    const html = await highlightCode('const a = "<b>";', 'a.js');
    expect(html).toContain('hljs-keyword');
    expect(html).not.toContain('<b>');
    expect(html).toContain('&lt;b&gt;');
    expect(await highlightCode('hello', 'a.txt')).toBeNull();
  });

  it('loads every language it lists', async () => {
    const names = ['a.ahk', 'a.lua', 'a.pl', 'a.r', 'a.scala', 'a.dart', 'a.hs', 'a.ex', 'a.clj', 'a.vim', 'a.proto', 'a.gql', 'a.tex', 'a.bat', 'a.vbs', 'a.nix', 'a.jl', 'a.fs', 'a.m', 'a.gradle', 'a.groovy', 'a.lisp', 'a.vb', 'a.less', 'a.cmake'];
    for (const n of names) expect(await highlightCode('x', n), n).not.toBeNull();
  });
});
