// 拡大表示（写真・PDF・テキスト・動画・ライブの映像の全画面）の部品と共通の処理。
// 個別に読むなら `@3pino/viewer-kit-web/viewers/<名前>`。既定の部品の一覧は defaultViewers。
export * from './types';
export { swipeOutcome, SLIDE_GAP, SWIPE_EDGE_RESISTANCE } from './lightboxSwipe';
export { default as LightboxView } from './LightboxView.svelte';
export { default as ImageViewer } from './ImageViewer.svelte';
export { default as PdfViewer } from './PdfViewer.svelte';
export { default as TextViewer } from './TextViewer.svelte';
export { default as VideoViewer } from './VideoViewer.svelte';
export { default as VideoPlayer } from './VideoPlayer.svelte';
export { setVideoSound, watchVideoSound, type VideoSound } from './videoSound';
export { default as CodeBlock } from './CodeBlock.svelte';
export { PREVIEW_MAX_BYTES, PREVIEW_MAX_LINES, decodeTextBytes, headOf, looksLikeText, readHead, type HeadRead } from './textDecode';
export { highlightCode, languageOf } from './highlight';
export { isOpaqueName, isTextCandidate, isTextName } from './textKinds';
export { panByWheel, wheelDelta } from './wheelPan';
export { MAX_PIXEL_SCALE, SMALL_IMAGE_EDGE, isSmallImage, pixelScale } from './smallImage';
export { default as PdfThumb } from './PdfThumb.svelte';
export { loadPdfjs } from './pdfjs';
export { pdfThumb, PDF_THUMB_MAX_BYTES } from './pdfThumb';
export { default as VideoThumb } from './VideoThumb.svelte';
export { videoThumb, VIDEO_THUMB_MOOV_MAX } from './videoThumb';
export { urlReader, type Reader } from './urlReader';
export { PDF_MIN_ZOOM, PDF_MAX_ZOOM, PDF_DOUBLE_TAP_ZOOM, clampZoom, stepZoom, anchoredScroll } from './pdfZoom';

import ImageViewer from './ImageViewer.svelte';
import PdfViewer from './PdfViewer.svelte';
import TextViewer from './TextViewer.svelte';
import VideoViewer from './VideoViewer.svelte';
import type { ViewerRegistry } from './types';

/** 既定の種類（image・pdf・text・video）の部品。アプリは、これに自分の種類を足して渡してよい */
export const defaultViewers: ViewerRegistry = { image: ImageViewer, pdf: PdfViewer, text: TextViewer, video: VideoViewer };
