// Which files are shown as text. A name or a type can say "this is text" (isTextName) or "this is not" (isOpaqueName);
// a file that neither says (an unknown extension, like .ahk) is a candidate: the viewer reads the head and decides by the content.

/** Extensions known to be text (shown without reading the content first) */
const TEXT_EXT = /\.(txt|md|markdown|json|jsonc|ya?ml|toml|ini|cfg|conf|log|csv|tsv|xml|html?|css|scss|less|js|mjs|cjs|ts|mts|cts|jsx|tsx|svelte|vue|rs|py|rb|go|java|kt|c|h|cpp|hpp|cs|sh|bash|zsh|fish|ps1|bat|cmd|sql|gitignore|env|lock|ahk|lua|php|swift|dart|diff|patch)$/i;

/** Extensions known to be binary (archives, binary documents, executables, fonts, images, audio and video: never read as text) */
const OPAQUE_EXT = /\.(zip|7z|rar|gz|bz2|xz|zst|tar|tgz|iso|dmg|exe|msi|dll|so|dylib|bin|apk|jar|class|woff2?|ttf|otf|psd|docx?|xlsx?|pptx?|odt|ods|odp|pdf|png|jpe?g|gif|webp|bmp|avif|ico|heic|heif|tiff?|mp3|m4a|flac|wav|ogg|opus|aac|mp4|m4v|webm|mov|ogv|mkv|avi)$/i;

const isGeneric = (mime?: string | null): boolean => !mime || mime === 'application/octet-stream';

/** Whether the name or the type says the file is text */
export function isTextName(name: string, mime?: string | null): boolean {
  if (!isGeneric(mime)) {
    return mime!.startsWith('text/') || /^application\/(json|xml|javascript|x-yaml|yaml|toml)$/.test(mime!) || /\+(json|xml)$/.test(mime!);
  }
  return TEXT_EXT.test(name);
}

/** Whether the name or the type says the file is not text (so that its content is never read as text) */
export function isOpaqueName(name: string, mime?: string | null): boolean {
  if (!isGeneric(mime)) {
    return /^(image|audio|video|font)\//.test(mime!) || /^application\/(pdf|zip|x-7z-compressed|gzip|x-tar|vnd\.|x-msdownload|x-rar)/.test(mime!);
  }
  return OPAQUE_EXT.test(name);
}

/** Whether the file may be text: known as text, or neither known as text nor known as binary (an unknown extension) */
export function isTextCandidate(name: string, mime?: string | null): boolean {
  return isTextName(name, mime) || !isOpaqueName(name, mime);
}
