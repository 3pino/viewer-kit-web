// Syntax colouring (highlight.js). A language is loaded when a file of it is first seen; the others are never loaded.
// The result is HTML (highlight.js escapes the text); the colours come from the CSS of the caller (.hljs-* classes: see CodeBlock.svelte).

import type { LanguageFn } from 'highlight.js';

type Loader = () => Promise<{ default: LanguageFn }>;

/** language → loader (the import strings are written out so that the bundler can find them) */
const LANGUAGES: Record<string, Loader> = {
  autohotkey: () => import('highlight.js/lib/languages/autohotkey'),
  bash: () => import('highlight.js/lib/languages/bash'),
  c: () => import('highlight.js/lib/languages/c'),
  clojure: () => import('highlight.js/lib/languages/clojure'),
  cmake: () => import('highlight.js/lib/languages/cmake'),
  cpp: () => import('highlight.js/lib/languages/cpp'),
  csharp: () => import('highlight.js/lib/languages/csharp'),
  css: () => import('highlight.js/lib/languages/css'),
  dart: () => import('highlight.js/lib/languages/dart'),
  diff: () => import('highlight.js/lib/languages/diff'),
  dockerfile: () => import('highlight.js/lib/languages/dockerfile'),
  dos: () => import('highlight.js/lib/languages/dos'),
  elixir: () => import('highlight.js/lib/languages/elixir'),
  fsharp: () => import('highlight.js/lib/languages/fsharp'),
  go: () => import('highlight.js/lib/languages/go'),
  gradle: () => import('highlight.js/lib/languages/gradle'),
  graphql: () => import('highlight.js/lib/languages/graphql'),
  groovy: () => import('highlight.js/lib/languages/groovy'),
  haskell: () => import('highlight.js/lib/languages/haskell'),
  ini: () => import('highlight.js/lib/languages/ini'),
  java: () => import('highlight.js/lib/languages/java'),
  javascript: () => import('highlight.js/lib/languages/javascript'),
  json: () => import('highlight.js/lib/languages/json'),
  julia: () => import('highlight.js/lib/languages/julia'),
  kotlin: () => import('highlight.js/lib/languages/kotlin'),
  latex: () => import('highlight.js/lib/languages/latex'),
  less: () => import('highlight.js/lib/languages/less'),
  lisp: () => import('highlight.js/lib/languages/lisp'),
  lua: () => import('highlight.js/lib/languages/lua'),
  makefile: () => import('highlight.js/lib/languages/makefile'),
  markdown: () => import('highlight.js/lib/languages/markdown'),
  nginx: () => import('highlight.js/lib/languages/nginx'),
  nix: () => import('highlight.js/lib/languages/nix'),
  objectivec: () => import('highlight.js/lib/languages/objectivec'),
  perl: () => import('highlight.js/lib/languages/perl'),
  php: () => import('highlight.js/lib/languages/php'),
  powershell: () => import('highlight.js/lib/languages/powershell'),
  protobuf: () => import('highlight.js/lib/languages/protobuf'),
  python: () => import('highlight.js/lib/languages/python'),
  r: () => import('highlight.js/lib/languages/r'),
  ruby: () => import('highlight.js/lib/languages/ruby'),
  rust: () => import('highlight.js/lib/languages/rust'),
  scala: () => import('highlight.js/lib/languages/scala'),
  scss: () => import('highlight.js/lib/languages/scss'),
  sql: () => import('highlight.js/lib/languages/sql'),
  swift: () => import('highlight.js/lib/languages/swift'),
  typescript: () => import('highlight.js/lib/languages/typescript'),
  vbnet: () => import('highlight.js/lib/languages/vbnet'),
  vbscript: () => import('highlight.js/lib/languages/vbscript'),
  vim: () => import('highlight.js/lib/languages/vim'),
  xml: () => import('highlight.js/lib/languages/xml'),
  yaml: () => import('highlight.js/lib/languages/yaml'),
};

const BY_EXT: Record<string, string> = {
  ahk: 'autohotkey', ah2: 'autohotkey',
  sh: 'bash', bash: 'bash', zsh: 'bash', env: 'bash',
  bat: 'dos', cmd: 'dos',
  c: 'c', h: 'c',
  clj: 'clojure', cljs: 'clojure', cljc: 'clojure', edn: 'clojure',
  cmake: 'cmake',
  cpp: 'cpp', cc: 'cpp', cxx: 'cpp', hpp: 'cpp', hh: 'cpp',
  cs: 'csharp',
  css: 'css',
  dart: 'dart',
  diff: 'diff', patch: 'diff',
  ex: 'elixir', exs: 'elixir',
  fs: 'fsharp', fsx: 'fsharp',
  go: 'go',
  gradle: 'gradle',
  graphql: 'graphql', gql: 'graphql',
  groovy: 'groovy',
  hs: 'haskell',
  ini: 'ini', toml: 'ini', conf: 'ini', cfg: 'ini', properties: 'ini',
  java: 'java',
  js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'javascript',
  json: 'json', jsonc: 'json', json5: 'json', webmanifest: 'json',
  jl: 'julia',
  kt: 'kotlin', kts: 'kotlin',
  tex: 'latex', sty: 'latex',
  less: 'less',
  lisp: 'lisp', el: 'lisp', scm: 'lisp',
  lua: 'lua',
  md: 'markdown', markdown: 'markdown', mdx: 'markdown', rmd: 'markdown',
  nix: 'nix',
  m: 'objectivec', mm: 'objectivec',
  pl: 'perl', pm: 'perl',
  php: 'php',
  ps1: 'powershell', psm1: 'powershell',
  proto: 'protobuf',
  py: 'python', pyi: 'python', pyx: 'python', pxd: 'python',
  r: 'r',
  rb: 'ruby',
  rs: 'rust',
  scala: 'scala', sc: 'scala',
  scss: 'scss', sass: 'scss',
  sql: 'sql',
  swift: 'swift',
  ts: 'typescript', tsx: 'typescript', mts: 'typescript', cts: 'typescript',
  vb: 'vbnet',
  vbs: 'vbscript',
  vim: 'vim',
  html: 'xml', htm: 'xml', xml: 'xml', svg: 'xml', vue: 'xml', svelte: 'xml', xhtml: 'xml', plist: 'xml', csproj: 'xml',
  yml: 'yaml', yaml: 'yaml',
};

const BY_NAME: Record<string, string> = {
  dockerfile: 'dockerfile',
  makefile: 'makefile',
  'cmakelists.txt': 'cmake',
  'nginx.conf': 'nginx',
  '.bashrc': 'bash',
  '.zshrc': 'bash',
  '.profile': 'bash',
  '.gitconfig': 'ini',
  '.editorconfig': 'ini',
  '.vimrc': 'vim',
};

/** The language of a file by its name (extension, or the whole name). Null when unknown. */
export function languageOf(name: string): string | null {
  const lower = name.toLowerCase();
  if (BY_NAME[lower]) return BY_NAME[lower];
  if (lower.startsWith('dockerfile.')) return 'dockerfile';
  const dot = lower.lastIndexOf('.');
  if (dot < 0) return null;
  return BY_EXT[lower.slice(dot + 1)] ?? null;
}

type Core = typeof import('highlight.js/lib/core').default;
let core: Promise<Core> | null = null;
const registered = new Set<string>();

/**
 * Coloured HTML for the text of a file named `name`. Null when the language is unknown or it fails (the caller shows the text
 * as it is). The text is escaped by highlight.js, so the result can be used as HTML.
 */
export async function highlightCode(text: string, name: string): Promise<string | null> {
  const lang = languageOf(name);
  if (!lang || !LANGUAGES[lang]) return null;
  try {
    core ??= import('highlight.js/lib/core').then((m) => m.default);
    const hljs = await core;
    if (!registered.has(lang)) {
      hljs.registerLanguage(lang, (await LANGUAGES[lang]()).default);
      registered.add(lang);
    }
    return hljs.highlight(text, { language: lang, ignoreIllegals: true }).value;
  } catch {
    return null;
  }
}
