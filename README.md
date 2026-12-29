# @3pino/viewer-kit-web

最終更新: v0.2.13

3pino のアプリの拡大表示（写真・PDF・テキスト・動画・ライブ映像の全画面）の部品。前後の移動・左右のスワイプ・ピンチ・ダウンロード機能（保存処理の差し替えを含む）を持つ。Svelte 5 / TypeScript のソースのまま配る（ビルド済みの JS は出さない）。

- `@3pino/viewer-kit-web/viewers`: 部品 `LightboxView`・`ImageViewer`・`PdfViewer`・`TextViewer`・`VideoViewer`・`VideoPlayer`（動画のプレイヤー）・`setVideoSound`・`watchVideoSound`（プレイヤーのミュートと音量）・`PdfThumb`・`VideoThumb`・`CodeBlock`（色付きのテキストの箱。エクスプローラーのプレビューの欄も使う）と、既定の種類の表 `defaultViewers`。
- `@3pino/viewer-kit-web/viewers/types`: 型（`LightboxItem`・`ViewerKind`・`ViewerProps`・`ViewerRegistry`・`TapMode`・`PlayableSource`・`VideoSource`）と `adjacentItem`。
- `@3pino/viewer-kit-web/viewers/<名前>`: `lightboxSwipe`・`pdfZoom`・`pdfjs`・`pdfThumb`・`videoThumb`・`urlReader`（URL を Range で読む）・`textDecode`（文字の判定とデコード）・`highlight`（色付け）・`textKinds`（名前から文字かを見分ける）・`smallImage`（小さい画像の拡大率）・`wheelPan`（ホイールでの移動）・`videoSound`（動画のミュートと音量）を個別に。

使い方と、アプリとの境界は [development/viewers.md](development/viewers.md)。

## 依存

- 必須: `svelte` ^5.57、`@3pino/app-kit-web`（`core/zoom`・`core/zoomGesture`）、`@3pino/ui-kit-web`（`IconButton`・`Button`・`Loader`）、`@3pino/design-system`（見た目のトークン）、`@lucide/svelte`、`highlight.js` ^11.12（テキストの色付け。言語は、見るときに 1 つずつ読み込む）。
- 任意: `pdfjs-dist`（PDF を開くときだけ。写真だけのアプリは入れなくてよい）。

## 配り方

取り込むアプリの `vite.config.ts` の `optimizeDeps.exclude` に入れる（事前バンドルは JS だけを想定するため）。試験で `vi.mock` を効かせるなら `server.deps.inline` にも入れる。

`highlight.js` は、このパッケージの中から読まれるので、開発サーバーの事前バンドルに入らない（このパッケージは `exclude` しているため、中の import を探さない）。`optimizeDeps.include: ['highlight.js/lib/core', 'highlight.js/lib/languages/*']` も書く（書かないと、開発サーバーでは色が付かない。ビルドでは要らない）。

## 開発

```sh
npm install
git config core.hooksPath .githooks   # 一度だけ。commit の前に誤字、push の前に CI の検査（コンパイルの要らないもの）を動かす
npm run check   # svelte-check
npm test        # vitest（jsdom）
```

依存の `@3pino/app-kit-web`・`@3pino/ui-kit-web`・`@3pino/design-system` は、`devDependencies` で GitHub のタグに固定している。

## ライセンス

MIT（[LICENSE](LICENSE)）。
