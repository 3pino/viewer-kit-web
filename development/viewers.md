# viewers（拡大表示の部品と境界）

最終更新: v0.2.5

## 何を持つか

- `LightboxView`: 全画面の表示。前後の切り替え（←→ キー・前後のボタン・1 本指の横スワイプ。表示中のビューアーが等倍のときのみ）、ツールバー（ファイル名・ダウンロード・閉じる）、Escape で閉じる処理、デバイスの安全域。表示するものと一覧は props で受ける。
- ビューアー（種類ごとの部品）: `ImageViewer`（写真。ピンチ・ダブルタップ・Ctrl + ホイールで拡大し、ドラッグで移動）、`PdfViewer`（pdf.js で全ページを縦に並べる。ピンチ・ダブルタップ・ボタン・Ctrl + ホイールで拡大。拡大段階は `pdfZoom`）、`TextViewer`（種類 `text`。下の「テキスト」）、`VideoViewer`（種類 `video`。下の「動画」）。
- `PdfThumb`: PDF の 1 ページ目のサムネイル（`url` と、作り直しの判定に使う `key` を渡す。画面に入ってから作り、作るまでと作れない場合はファイルのアイコン）。大きさの判定はしないので、大きすぎる PDF（目安は `PDF_THUMB_MAX_BYTES`、50 MB）はアプリが除く。
- `types`: 型と前後の決まり（`adjacentItem`）。

## アプリが渡すもの（境界）

| prop | 誰が決めるか | 既定 |
|---|---|---|
| `item` | アプリ（今見ている 1 件。無ければ `null`） | 必須 |
| `gallery`・`onchange`・`onclose` | アプリ（前後の一覧を返す関数、切り替え・閉じるの処理） | 無し |
| `viewers` | アプリ。種類 → 部品の表（`defaultViewers` に足してよい） | 必須 |
| `ondownload(ev, item)` | アプリ。`true` を返すと（アプリが保存した）すぐ閉じる。`false` なら既定の保存の後に閉じる | 無し（`<a download>` で保存して閉じる） |
| `errorText(e)` | アプリ。`PdfViewer`・`TextViewer` が読めなかったときの文 | 「ファイルを読めませんでした」 |
| `openLabel` | アプリ。`VideoViewer` が再生できないときに出すボタンの名前（押すと `ondownload` と同じ） | 「ダウンロード」 |
| `download` | アプリ。ダウンロードのボタンを出すか | `true` |
| `tapMode`・`onmediatap` | アプリ（`'media'` なら、画像の上のタップは閉じずに `onmediatap` を呼ぶ。ライブ映像向け） | `'close'`・無し |
| `navigable`・`closeOnEscape`・`chrome` | アプリ（前後の切り替え、Escape、ツールバーと前後のボタン） | `true` |
| `open` | アプリ（`item` が無くても出す場合など） | `item` があるとき |
| `layer`・`class`・`tabIndex` | アプリ（`z-index`、追加のクラス、`tabindex`） | `100`・無し・無し |
| `title`・`actions`・`empty` | アプリ（snippet。ファイル名の代わりの表示、追加のボタン、`item` が無いときの中身） | 無し |
| `element` | 部品が全画面の要素を返す（`bind:element`） | `null` |

背景をタップして閉じる操作は `ImageViewer` と `VideoViewer` のもの。`PdfViewer`・`TextViewer` は閉じるボタンか Escape で閉じる。

## 種類（kind）

`ViewerKind` は文字列。`item.kind` が無ければ `image`。どのファイルがどの種類かは、アプリが決める（例: Disnans は `lib/viewers.ts` の `viewerKind`）。種類を足すには、`ViewerProps` を受ける部品を作り、`viewers` の表に入れる。

## テキスト

- `TextViewer`: 先頭の 1 MB まで読み（超えた場合は画面で知らせる）、**中身で文字かを決める**。拡張子が知られていないファイル（`.ahk` など）も、文字なら表示し、バイナリなら「テキストとして表示できません」と出す。UTF-8・UTF-16（BOM）・Shift-JIS・EUC-JP を読む。行は折り返す（横のスワイプは、前後の切り替えに使うため）。
- 色は、名前から決めた言語で付ける（`highlight`。言語は見るときに 1 つずつ読み込む）。色の明るさは、背景の明るさに合わせる（明るい背景は暗く、暗い背景は明るく）。
- `textKinds`: アプリが種類を決めるときの補助。`isTextName`（文字と分かる名前・型）、`isOpaqueName`（バイナリと分かる名前・型。文字として読まない）、`isTextCandidate`（どちらでもないものを含む、文字かもしれないもの）。
- `CodeBlock`: 色付きのテキストの箱（スクロールは持たない）。ビューアーと、エクスプローラーのプレビューの欄が使う。

## 動画

- `VideoViewer`（拡大表示）と `VideoPlayer`（プレイヤーのみ。エクスプローラーのプレビューの欄が使う）。操作（再生・位置・音量・全画面）は WebView の `<video controls>`。自動では再生しない。
- 読み込むのは、いま見ている 1 本のみ。前後に移った・閉じた・部品を外したときに、停止して `src` を外し、読み込みを手放す。画面が隠れたら一時停止する。
- 再生できないもの（対応していない形式・壊れたファイル・映像の無いもの）は、「再生できません」と開くボタンに替える。
- Space は再生と一時停止。←→ は前後のファイル（全画面の間はプレイヤー）。プレイヤーの下の 96 px から始まる横スワイプは、位置の移動に使う。アプリがキーを止めている場合は、動画のときに Space を通す。
- `src` をそのまま再生できないアプリは、`source`（`src` → `{ url, release }`）を渡すビューアーで包む。`release` は使い終わったときに呼ぶ。
- Android の全画面は、アプリの `WebChromeClient` が `onShowCustomView` を実装している必要がある（Tauri の既定は、全画面をすぐ終える）。

## 拡大中の画像の動かし方

- ドラッグ（1 本指・マウス）と、ホイール（マウスのホイール・トラックパッドの 2 本指のスクロール）で動かせる。Shift + ホイールは横。ホイールの移動量は `wheelPan`（`wheelDelta`・`panByWheel`）で計算し、画像の端を越えない。
- 等倍のときのホイールは何もしない（ページ側に任せる）。Ctrl + ホイール（トラックパッドのピンチ）は拡大・縮小。

## 小さい画像

- 128 px 以下（縦も横も）の画像は、ドット絵やアイコンと見て、ぼかさず（`image-rendering: pixelated`）に表示する。`ImageViewer` は、表示の領域の 8 割に収まる最大の整数倍（最大 16 倍）で出す。計算は `smallImage`（`isSmallImage`・`pixelScale`）。エクスプローラーのプレビューの欄も、同じ計算を使う。
- SVG は対象にしない（ピクセルを持たない）。`ImageViewer` は `alt`（ファイル名）の拡張子 `.svg` で判定する。

## 持たないもの（アプリの側に残す）

- URL の組み立て・認証・サーバー設定（`src` と `downloadUrl` はアプリが作る）。
- 保存の方法（Tauri の直接保存など。部品の既定は `<a download>`）。
- チャットの画像の一覧（どのメッセージの画像を前後にたどるか）。
- ファイルの種類の決定（MIME・拡張子。`textKinds` は補助）。
- 画像・PDF・テキスト・動画以外のビューアー（音声など）。
- 共有の画面の映像（ScreenShareViewer。拡大表示の部品を props で使う）。
