# GridSTL

格子点をクリックして断面（外周と穴）を描くだけで、3Dプリント用の STL ファイルを作れる Web アプリです。
[ExcelSTL](https://github.com/sasekazu/excelstl)（Excel に書いた頂点と三角形から STL を作るアプリ）の GUI 版にあたり、
頂点・三角形のデータ構造を学ぶ教育用途も想定しています。すべての処理はブラウザ内で完結し、サーバーは不要です。

*Click grid points to draw a cross-section (outline + holes); GridSTL triangulates it, extrudes it and exports an STL.
A GUI counterpart of ExcelSTL, also meant for learning how vertices and triangles describe a 3D model. Runs entirely in the browser.*

- **公開先 (GitHub Pages)**: <https://sasekazu.github.io/gridstl/>
  （リポジトリ名・アカウント名が異なる場合は `https://<ユーザー名>.github.io/<リポジトリ名>/` に読み替えてください）
- 参考: [ExcelSTL](https://github.com/sasekazu/excelstl) / [2.5D-Mesher](https://github.com/sasekazu/2.5D-Mesher)

## 画面構成

| 領域 | 内容 |
| --- | --- |
| 上部 | タイトル、プロジェクト(JSON)の開く/保存、STL/Excel 出力、元に戻す/やり直す、言語切替(日本語/English)、ヘルプ |
| 左 | **2D断面編集**: グリッド、輪郭の描画と編集、三角形分割・頂点番号・三角形番号・頂点座標の表示切替、不正形状の表示 |
| 右 | **3Dプレビュー** (Three.js): 回転・拡大縮小・パン、視点(正面/上面/斜め/リセット)、押し出し高さ、エッジ/頂点/番号の表示切替 |
| 下 | **データ一覧**(折りたたみ式): 2D断面/3Dモデルの頂点座標と三角形インデックス。選択は2D・3D・一覧で連動 |

## 使い方

1. **外周を描く**: 「外周を描く」モードで格子点を順にクリックし、始点をクリックして閉じます。頂点は常に格子点にスナップします（単位は mm）。
2. **穴を描く**: 外周を閉じたら「穴を描く」で外周の内側に閉曲線を追加します（複数可）。外周は青、穴は紫で表示されます。
3. 断面が有効なら自動で三角形分割され、右側に押し出した 3D モデルが表示されます。高さは数値入力で変更できます（Z=0 から Z=高さまで）。
4. **STL 出力** / **Excel 出力** / **JSON 保存** で書き出します。

### 2D 操作

| 操作 | 方法 |
| --- | --- |
| ズーム / パン | ホイール / 右ドラッグ・中ドラッグ・空白部分のドラッグ |
| 描画の取り消し | `Esc`（描画中の輪郭を破棄。何も描いていなければ穴モードを終了）、`Backspace` で1点戻る |
| 頂点の移動 | 編集モードで頂点をドラッグ（格子点にスナップ） |
| 頂点の追加 | 編集モードで辺をダブルクリック |
| 頂点の削除 | 頂点を選択して `Delete`、または頂点を右クリック（各輪郭は3頂点以上を保つ） |
| 穴ごと削除 | 穴の頂点を選択して `Shift+Delete` / ツールバーのボタン / 右上の「穴N ×」 |
| 全消去 | ゴミ箱ボタン（確認ダイアログ付き。元に戻すで復元可） |
| 元に戻す / やり直す | `Ctrl+Z` / `Ctrl+Y`（`Ctrl+Shift+Z`） |
| 要素の選択 | 頂点・三角形をクリック → 一覧と3Dで強調表示。一覧の行や3D上の面/頂点をクリックしても逆方向に連動 |

### 不正形状の検出

次の状態を検出して該当箇所を赤で示し、メッシュ生成・STL/Excel 出力を無効にします。

自己交差 / 重複頂点 / 面積ゼロの多角形 / 外周からはみ出した穴 / 外周と穴の接触・交差 / 穴同士の接触・重複・包含

### 3D 操作

左ドラッグ: 回転、ホイール: ズーム、右ドラッグ: パン。カメラは断面を編集しても保持されます（最初のモデル表示時と「視点をリセット」でのみ自動調整）。
面の向き（法線）の統一は、裏向きの面が抜けて見えること（片面表示）でも確認できます。

## ファイル形式

### STL
バイナリ STL（ASCII も選択可）。単位は mm。プレビュー用のグリッドや軸は含みません。

### Excel（ExcelSTL 互換）
[ExcelSTL](https://github.com/sasekazu/excelstl) の仕様に合わせた `.xlsx` を出力します。

- `Sheet1`: 頂点座標（1行1頂点、ヘッダー無し）
- `Sheet2`: 三角形の頂点インデックス（3列、ヘッダー無し、**インデックスは1始まり**: Sheet1 の1行目が頂点1）

| モード | Sheet1 | Sheet2 |
| --- | --- | --- |
| 2D（断面） | x, y（2列） | 断面の三角形。ExcelSTL の 2D モード（押し出し）にそのまま読み込める |
| 3D（モデル） | x, y, z（3列） | 押し出し後の全三角形（反時計回り）。ExcelSTL の 3D モードで読み込める |

座標は mm なので、ExcelSTL では単位に「mm」を選んでください（2D モードの押し出し厚さは ExcelSTL 側の設定になります）。
GridSTL の画面上の頂点番号・三角形番号も ExcelSTL に合わせて 1 始まりです。

### プロジェクト (JSON)
```jsonc
{
  "format": "gridstl-project",
  "version": 1,                       // ファイル形式のバージョン
  "outer": [[0,0],[60,0], ...],       // 外周の頂点 [x, y] (mm)。未作成なら null
  "holes": [[[10,10],[10,20], ...]],  // 穴ごとの頂点
  "grid": { "spacing": 10 },          // グリッド間隔 (mm)
  "extrudeHeight": 10,                // 押し出し高さ (mm)
  "display": { "tri2d": true, ... }   // 表示設定
}
```
新しいバージョンのファイルは読み込み時にエラーとして通知します。

## 内部の仕組み（教育向けメモ）

- 外周は**反時計回り**、穴は**時計回り**に内部で正規化されます。頂点番号は「外周 → 穴1 → 穴2 …」の順です（描いた順序が逆回りなら並びが反転します）。
- 三角形分割には [earcut](https://github.com/mapbox/earcut) を使い、**ユーザーが指定した頂点だけ**を使います（内部に頂点を追加しません）。
  辺上に並んだ頂点（共線頂点）で T 字接合が生じないよう、頂点を通る三角形は分割して水密性を保ちます。
- 押し出しでは、頂点 `0..n-1` が底面（Z=0）、`n..2n-1` が上面（Z=高さ）です。上面は +Z、底面は −Z、側面は各輪郭辺の四角形を2三角形に分けます。
- 体積はメッシュから符号付き四面体体積の総和で計算し（断面積×高さと一致）、水密性は「全ての辺がちょうど2回、逆向きに使われる」ことで検査します。

## 開発

```powershell
npm install
npm run dev        # 開発サーバー (http://localhost:5173)
npm test           # 自動テスト (Vitest)
npm run build      # 型チェック + 本番ビルド (dist/)
```

### ディレクトリ構成

```
src/
  core/       # UI非依存のロジック (Three.js/DOM に依存しない)
    types.ts geometry.ts   # 2D形状データ・幾何プリミティブ
    validate.ts            # 形状検証 (不正形状の検出)
    triangulate.ts         # 正規化 + earcut による三角形分割
    mesh.ts                # 押し出し・体積・水密性/法線の検査
    stl.ts excel.ts project.ts history.ts
  state/store.ts           # アプリ状態 (編集操作・Undo/Redo・選択の連動)
  ui/                      # Canvas 2Dエディタ / Three.js プレビュー / データ一覧 / i18n
  main.ts                  # 画面の組み立て
tests/                     # 凸/凹多角形・複数の穴・不正形状・水密性・法線・体積・ファイル入出力・状態管理
```

### テスト

`npm test` で次を検証します: 凸・凹多角形、複数の穴、共線頂点、ランダム多角形(ファジング)の分割精度と
水密性、法線方向（上面 +Z・底面 −Z・側面は外向き）、体積＝断面積×高さ、オイラー標数、全ての不正形状の検出、
STL/Excel/JSON の入出力、Undo/Redo と 2D/3D の選択連動。

## GitHub Pages への公開

`.github/workflows/deploy.yml` が `main` への push でテスト → ビルド → 公開を行います。
リポジトリの **Settings → Pages → Source** を **GitHub Actions** にしてください。
`vite.config.ts` は `base: './'` なので、リポジトリ名が違っても動作します。

## ライセンス・クレジット

[earcut](https://github.com/mapbox/earcut) (ISC), [three.js](https://threejs.org/) (MIT), [fflate](https://github.com/101arrowz/fflate) (MIT)。
