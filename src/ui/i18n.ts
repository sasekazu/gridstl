export type Lang = 'ja' | 'kids' | 'en';

const ja = {
  'app.title': 'GridSTL',
  'app.subtitle': '格子点で作る 3Dプリント用STLメーカー',

  // header / file
  'file.open': 'プロジェクトを開く (JSON)',
  'file.save': 'プロジェクトを保存 (JSON)',
  'file.stl': 'STL出力',
  'edit.undo': '元に戻す (Ctrl+Z)',
  'edit.redo': 'やり直す (Ctrl+Y)',
  'help.title': '使い方',

  // 2D pane
  'pane2d.title': '2D断面',
  'mode.edit': '編集',
  'mode.drawOuter': '外周を描く',
  'mode.drawHole': '穴を描く',
  'mode.label': 'モード',
  'tip.mode.edit': '編集モード: 頂点のドラッグ、辺のダブルクリックで頂点追加、右クリックで頂点削除',
  'tip.mode.drawOuter': '外周を描く: 格子点を順にクリック。始点をクリックで閉じる (Escでキャンセル)',
  'tip.mode.drawHole': '穴を描く: 外周の内側に格子点を順にクリック。始点で閉じる (Escでキャンセル/終了)',
  'tip.deleteVertex': '選択した頂点を削除 (Delete)',
  'tip.deleteHole': '選択した穴を削除 (Shift+Delete)',
  'tip.clearAll': '全ての輪郭を消去 (確認あり・元に戻せます)',
  'btn.clearAll': '全消去',
  'tip.fit2d': '全体表示',
  'grid.spacing': 'グリッド間隔',
  'grid.snap': 'グリッドに吸着',
  'tip.snap': 'オン: 格子点にそろえて配置 / オフ: 自由な位置に配置 (0.01 mm 単位)',
  'grid.unit': 'mm',
  'grid.effective': '実際の間隔: {v} mm (ズームに合わせて自動調整)',
  'disp.tri2d': '三角形分割線',
  'disp.vnum2d': '頂点番号',
  'disp.tnum2d': '三角形番号',
  'disp.coord2d': '頂点座標',
  'disp.edges3d': '三角形エッジ',
  'disp.vtx3d': '頂点',
  'disp.vnum3d': '頂点番号',
  'disp.tnum3d': '三角形番号',
  'ring.outer': '外周',
  'ring.hole': '穴{n}',
  'ring.deleteHole': '{name}を削除',
  'status.cursor': '座標',
  'stats.vertices': '頂点数',
  'stats.triangles': '三角形数',
  'stats.area': '断面積',
  'stats.volume': '体積',
  'stats.size': '寸法',
  'stats.watertight': '水密',
  'stats.watertightOk': '閉じたメッシュ',
  'stats.notWatertight': '穴あり',
  'confirm.clear': '全ての輪郭を消去します。よろしいですか？ (元に戻すで復元できます)',
  'confirm.open': '現在の編集内容は破棄されます (元に戻すで復元できます)。ファイルを開きますか？',

  // messages
  'msg.drawOuterFirst': '最初に外周を描いてください',
  'msg.addHoleNeedsOuter': '穴を描くには、先に外周を閉じてください',
  'msg.dupPoint': 'この格子点は既に使われています',
  'msg.needThree': '閉じるには3点以上必要です',
  'msg.minVertices': '頂点は3つ未満にできません。穴ごと削除するには「穴を削除」を使います',
  'msg.minVerticesOuter': '外周の頂点は3つ未満にできません',
  'msg.invalidHeight': '押し出し高さは0より大きい数値にしてください',
  'msg.invalidSpacing': 'グリッド間隔は0より大きい数値にしてください',
  'msg.triFailed': '三角形分割に失敗しました。形状を見直してください',
  'msg.noOutline': '外周を描くと3Dモデルが表示されます',
  'msg.invalidShape': '不正な形状のため、メッシュ生成とSTL出力は無効です',
  'msg.exportDisabled': '不正な形状、または断面が未完成のため出力できません',
  'msg.loaded': 'プロジェクトを読み込みました',
  'msg.loadError': '読み込みエラー: {e}',
  'msg.saved': 'プロジェクトを保存しました',
  'msg.exported': '{name} を出力しました',
  'msg.invalidHint': '修正するまで3Dモデルは更新されません',

  // issues
  'issue.selfIntersection': '{ring}: 辺が自己交差しています',
  'issue.duplicateVertex': '{ring}: 重複した頂点があります',
  'issue.zeroArea': '{ring}: 面積がゼロです',
  'issue.holeOutside': '{ring}が外周の外側にあります',
  'issue.holeTouchesOuter': '{ring}が外周と接触または交差しています',
  'issue.holeOverlap': '{a}と{b}が接触または重複しています',
  'issue.holeContained': '{b}が{a}の内側にあります (穴同士の包含)',

  // 3D pane
  'pane3d.title': '3Dプレビュー',
  'height.label': '押し出し高さ',
  'view.reset': '視点をリセット',
  'view.front': '正面',
  'view.top': '上面',
  'view.iso': '斜め',
  'tip.view.front': '正面から見る',
  'tip.view.top': '上面から見る',
  'tip.view.iso': '斜め上から見る',
  'tip.solid': 'ソリッド表示',

  // data panel
  'data.title': 'データ',
  'data.toggle': 'データ一覧の開閉',
  'data.section': '2D断面',
  'data.model': '3Dモデル',
  'data.vertices': '頂点座標',
  'data.triangles': '三角形の頂点インデックス',
  'data.index': '番号',
  'data.kind.top': '上面',
  'data.kind.bottom': '底面',
  'data.kind.side': '側面',
  'data.empty': 'データなし',
  'data.note': '番号は1始まり',

  'help.body':
    '<h3>基本の流れ</h3><ol><li>「外周を描く」で格子点を順にクリックし、始点をクリックして閉じます。</li><li>「穴を描く」で外周の内側に穴を追加できます。</li><li>右側に押し出した3Dモデルが表示されます。高さは数値で変更できます。</li><li>STL / JSON で保存します。</li></ol>' +
    '<h3>2D操作</h3><ul><li>ホイール: ズーム / 右ドラッグ・中ドラッグ・空白ドラッグ: パン</li><li>描画中: Esc でキャンセル、Backspace で1点戻る</li><li>編集モード: 頂点ドラッグで移動、辺をダブルクリックで頂点追加、頂点を選ぶと近くに出る赤い「×」ボタン (または右クリック / Delete) で削除、Shift+Delete で穴ごと削除</li><li>頂点・三角形をクリックすると選択され、データ一覧と3D表示でも強調されます</li><li>不正な形状は赤で表示され、出力が無効になります</li></ul>' +
    '<h3>3D操作</h3><ul><li>左ドラッグ: 回転 / ホイール: ズーム / 右ドラッグ: パン</li><li>視点は編集しても保持されます</li></ul>' +
    '<p>右上の「こども」を選ぶと、ひらがなのやさしい表示になります。</p>',
  'help.close': '閉じる',
};

type HintKey = 'hint.drawOuter0' | 'hint.drawOuterN' | 'hint.drawHole0' | 'hint.drawHoleN' | 'hint.edit';
type Dict = Record<keyof typeof ja, string> & Record<HintKey, string>;

/** Kids mode: hiragana-centred Japanese for around 4th graders, with a step-by-step hint bar. */
const kids: Dict = {
  'app.title': 'GridSTL',
  'app.subtitle': 'ます目に かたちを かいて、3Dプリンターで つくろう',

  // header / file
  'file.open': 'ファイルを ひらく (JSON)',
  'file.save': 'ほぞんする (JSON)',
  'file.stl': '3Dプリンター用ファイル (STL) を つくる',
  'edit.undo': 'ひとつ もどす (Ctrl+Z)',
  'edit.redo': 'もういちど やる (Ctrl+Y)',
  'help.title': 'つかいかた',

  // 2D pane
  'pane2d.title': '2D（ひらたい かたち）',
  'mode.edit': 'なおす',
  'mode.drawOuter': 'かたちを かく',
  'mode.drawHole': 'あなを かく',
  'mode.label': 'いまの モード',
  'tip.mode.edit': 'なおす: かどを ドラッグして うごかす。せんを ダブルクリックすると かどが ふえる。かどを 右クリックすると きえる',
  'tip.mode.drawOuter': 'かたちを かく: ます目の 交点を じゅんばんに クリック。さいしょの点を クリックすると とじる (Esc で やめる)',
  'tip.mode.drawHole': 'あなを かく: かたちの 中で 交点を じゅんばんに クリック。さいしょの点で とじる (Esc で やめる)',
  'tip.deleteVertex': 'えらんだ かどを けす (Delete)',
  'tip.deleteHole': 'えらんだ あなを まるごと けす (Shift+Delete)',
  'tip.clearAll': 'かいたものを ぜんぶ けす (きかれるよ。もとに もどせるよ)',
  'btn.clearAll': 'ぜんぶ けす',
  'tip.fit2d': 'かたちを ちょうど よい 大きさで 見る',
  'grid.spacing': 'ます目の はば',
  'grid.snap': 'ます目に ぴったり',
  'tip.snap': 'ON: ます目の 交点に ぴったり あわせる / OFF: すきな ところに おける (0.01 mm きざみ)',
  'grid.unit': 'mm',
  'grid.effective': 'いまの ます目の はば: {v} mm (ズームすると じどうで かわるよ)',
  'disp.tri2d': 'さんかくに わける 線',
  'disp.vnum2d': 'かどの 番号',
  'disp.tnum2d': 'さんかくの 番号',
  'disp.coord2d': 'かどの 場所 (x, y)',
  'disp.edges3d': 'さんかくの 線',
  'disp.vtx3d': 'かど',
  'disp.vnum3d': 'かどの 番号',
  'disp.tnum3d': 'さんかくの 番号',
  'ring.outer': 'まわり',
  'ring.hole': 'あな{n}',
  'ring.deleteHole': '{name}を けす',
  'status.cursor': '場所',
  'stats.vertices': 'かどの 数',
  'stats.triangles': 'さんかくの 数',
  'stats.area': 'めんせき',
  'stats.volume': 'たいせき',
  'stats.size': '大きさ',
  'stats.watertight': 'すきま',
  'stats.watertightOk': 'なし (ぴったり とじているよ)',
  'stats.notWatertight': 'あり (だめだよ)',
  'confirm.clear': 'かいたものを ぜんぶ けします。いいですか？ (「ひとつ もどす」で もとに もどせます)',
  'confirm.open': 'いま かいている ものは きえます (「ひとつ もどす」で もどせます)。ファイルを ひらきますか？',

  // hints (what to do next)
  'hint.drawOuter0': 'ステップ1: ます目の 交点を クリックして、かたちの かどを きめよう。',
  'hint.drawOuterN': 'つぎの かどを クリック。さいしょの点を もういちど クリックすると、かたちが とじるよ。(まちがえたら Backspace)',
  'hint.drawHole0': 'あなの かどを クリックしよう。かたちの 中に かいてね。',
  'hint.drawHoleN': 'つぎの かどを クリック。さいしょの点を クリックすると とじるよ。(Esc で やめる)',
  'hint.edit': 'できたよ！ かどを ドラッグすると かたちが かわるよ。「あなを かく」で あなも あけられるよ。右の 立体は ぐるぐる まわせるよ。',

  // messages
  'msg.drawOuterFirst': 'さいしょに かたちを かいてね',
  'msg.addHoleNeedsOuter': 'あなを かくには、さきに かたちを とじてね',
  'msg.dupPoint': 'そこは もう つかっているよ',
  'msg.needThree': 'とじるには、かどが 3つ いるよ',
  'msg.minVertices': 'かどは 3つより すくなくできないよ。あなを まるごと けすときは「あなを けす」を つかってね',
  'msg.minVerticesOuter': 'かたちの かどは 3つより すくなくできないよ',
  'msg.invalidHeight': 'たかさは 0より 大きい 数に してね',
  'msg.invalidSpacing': 'ます目の はばは 0より 大きい 数に してね',
  'msg.triFailed': 'さんかくに わけられなかったよ。かたちを 見なおしてね',
  'msg.noOutline': 'かたちを かくと、ここに 立体 (3D) が でるよ',
  'msg.invalidShape': 'かたちが おかしいので、立体と STL は まだ つくれないよ',
  'msg.exportDisabled': 'かたちが おかしいか、まだ できていないので つくれないよ',
  'msg.loaded': 'ファイルを ひらいたよ',
  'msg.loadError': 'ひらけなかったよ: {e}',
  'msg.saved': 'ほぞんしたよ',
  'msg.exported': '{name} を つくったよ',
  'msg.invalidHint': 'なおすまで 立体は かわらないよ',

  // issues
  'issue.selfIntersection': '{ring}: 線が じぶんと ぶつかって (バッテンに) なっているよ',
  'issue.duplicateVertex': '{ring}: おなじ 場所に かどが 2つ あるよ',
  'issue.zeroArea': '{ring}: ひろさが 0 だよ (まっすぐな 線に なっているよ)',
  'issue.holeOutside': '{ring}が まわりの 外に でているよ',
  'issue.holeTouchesOuter': '{ring}が まわりに ふれたり、つきぬけたり しているよ',
  'issue.holeOverlap': '{a}と{b}が ふれたり かさなったり しているよ',
  'issue.holeContained': '{b}が {a}の 中に はいっているよ',

  // 3D pane
  'pane3d.title': '3D（立体）',
  'height.label': 'たかさ',
  'view.reset': 'さいしょの 見え方に もどす',
  'view.front': 'まえから 見る',
  'tip.view.front': 'まえから 見る',
  'tip.view.top': 'うえから 見る',
  'tip.view.iso': 'ななめから 見る',
  'view.top': 'うえから 見る',
  'view.iso': 'ななめから 見る',
  'tip.solid': '立体',

  // data panel
  'data.title': 'データを 見る',
  'data.toggle': 'データを ひらく / とじる',
  'data.section': '2D (ひらたい かたち)',
  'data.model': '3D (立体)',
  'data.vertices': 'かどの 場所 (x, y, z)',
  'data.triangles': 'さんかくを つくる かどの 番号',
  'data.index': '番号',
  'data.kind.top': 'うえ',
  'data.kind.bottom': 'した',
  'data.kind.side': 'よこ',
  'data.empty': 'まだ ないよ',
  'data.note': '番号は 1から はじまるよ',

  'help.body':
    '<h3>つくりかた</h3><ol>' +
    '<li>「かたちを かく」を おして、ます目の 交点を じゅんばんに クリック。さいしょの点を もういちど クリックすると、かたちが とじるよ。</li>' +
    '<li>あなを あけたいときは「あなを かく」を おして、かたちの 中に かくよ。</li>' +
    '<li>右に 立体が でるよ。「たかさ」の 数を かえると、高く したり ひくく したり できるよ。</li>' +
    '<li>上の「STL」ボタンで、3Dプリンターで つかう ファイルが できるよ。「ほぞんする」を おすと、あとで つづきから できるよ。</li></ol>' +
    '<h3>べんりな つかいかた</h3><ul>' +
    '<li>かどを ドラッグ: うごかす / せんを ダブルクリック: かどを ふやす / かどを クリックすると 出てくる 赤い「×」を おす (または 右クリック / Delete): けす</li>' +
    '<li>ホイール: ひろげる・ちぢめる / 右ドラッグ: かたちを ずらして 見る</li>' +
    '<li>かどや さんかくを クリックすると、下の データと 3Dでも 色が つくよ</li>' +
    '<li>3D: 左ドラッグで ぐるぐる まわす。かたちを なおしても 見え方は そのままだよ</li>' +
    '<li>かたちが おかしいと 赤く なって、STLは つくれないよ。赤いところを なおそう</li></ul>' +
    '<h3>ことば</h3><ul>' +
    '<li><b>かど (頂点・ちょうてん)</b>: かたちの かどの 点</li>' +
    '<li><b>さんかく (三角形)</b>: コンピューターは、かたちを たくさんの さんかくに わけて おぼえるよ</li>' +
    '<li><b>めんせき</b>: かたちの ひろさ (mm²)</li>' +
    '<li><b>たいせき</b>: 立体の 大きさ (mm³)</li>' +
    '<li><b>すきま</b>: 立体に あなが あいていないか を しらべているよ。「なし」が 3Dプリントに ひつようだよ</li></ul>',
  'help.close': 'とじる',
};


const en: typeof ja = {
  'app.title': 'GridSTL',
  'app.subtitle': 'Grid-based STL maker for 3D printing',

  'file.open': 'Open project (JSON)',
  'file.save': 'Save project (JSON)',
  'file.stl': 'Export STL',
  'edit.undo': 'Undo (Ctrl+Z)',
  'edit.redo': 'Redo (Ctrl+Y)',
  'help.title': 'Help',

  'pane2d.title': '2D section',
  'mode.edit': 'Edit',
  'mode.drawOuter': 'Draw outline',
  'mode.drawHole': 'Draw hole',
  'mode.label': 'Mode',
  'tip.mode.edit': 'Edit mode: drag vertices, double-click an edge to add a vertex, right-click a vertex to delete it',
  'tip.mode.drawOuter': 'Draw outline: click grid points in order; click the first point to close (Esc cancels)',
  'tip.mode.drawHole': 'Draw hole: click grid points inside the outline; click the first point to close (Esc cancels / exits)',
  'tip.deleteVertex': 'Delete selected vertex (Delete)',
  'tip.deleteHole': 'Delete selected hole (Shift+Delete)',
  'tip.clearAll': 'Delete every outline (asks first; Undo restores)',
  'btn.clearAll': 'Clear all',
  'tip.fit2d': 'Zoom to fit',
  'grid.spacing': 'Grid spacing',
  'grid.snap': 'Snap to grid',
  'tip.snap': 'On: place points on grid intersections / Off: place points freely (0.01 mm resolution)',
  'grid.unit': 'mm',
  'grid.effective': 'Effective spacing: {v} mm (adjusted automatically with zoom)',
  'disp.tri2d': 'Triangulation',
  'disp.vnum2d': 'Vertex no.',
  'disp.tnum2d': 'Triangle no.',
  'disp.coord2d': 'Coordinates',
  'disp.edges3d': 'Triangle edges',
  'disp.vtx3d': 'Vertices',
  'disp.vnum3d': 'Vertex no.',
  'disp.tnum3d': 'Triangle no.',
  'ring.outer': 'Outline',
  'ring.hole': 'Hole {n}',
  'ring.deleteHole': 'Delete {name}',
  'status.cursor': 'Cursor',
  'stats.vertices': 'Vertices',
  'stats.triangles': 'Triangles',
  'stats.area': 'Area',
  'stats.volume': 'Volume',
  'stats.size': 'Size',
  'stats.watertight': 'Watertight',
  'stats.watertightOk': 'closed mesh',
  'stats.notWatertight': 'has gaps',
  'confirm.clear': 'Delete all outlines? (You can restore them with Undo.)',
  'confirm.open': 'The current work will be replaced (Undo can restore it). Open the file?',

  'msg.drawOuterFirst': 'Draw the outline first',
  'msg.addHoleNeedsOuter': 'Close the outline before adding holes',
  'msg.dupPoint': 'That grid point is already used',
  'msg.needThree': 'At least 3 points are needed to close',
  'msg.minVertices': 'A ring needs at least 3 vertices. Use "Delete hole" to remove the whole hole',
  'msg.minVerticesOuter': 'The outline needs at least 3 vertices',
  'msg.invalidHeight': 'Extrusion height must be a number greater than 0',
  'msg.invalidSpacing': 'Grid spacing must be a number greater than 0',
  'msg.triFailed': 'Triangulation failed. Please check the shape',
  'msg.noOutline': 'Draw an outline to see the 3D model',
  'msg.invalidShape': 'Invalid shape: mesh generation and STL export are disabled',
  'msg.exportDisabled': 'Cannot export: the shape is invalid or incomplete',
  'msg.loaded': 'Project loaded',
  'msg.loadError': 'Load error: {e}',
  'msg.saved': 'Project saved',
  'msg.exported': 'Exported {name}',
  'msg.invalidHint': 'The 3D model is not updated until this is fixed',

  'issue.selfIntersection': '{ring}: edges intersect themselves',
  'issue.duplicateVertex': '{ring}: duplicate vertices',
  'issue.zeroArea': '{ring}: area is zero',
  'issue.holeOutside': '{ring} lies outside the outline',
  'issue.holeTouchesOuter': '{ring} touches or crosses the outline',
  'issue.holeOverlap': '{a} and {b} touch or overlap',
  'issue.holeContained': '{b} is inside {a} (nested holes)',

  'pane3d.title': '3D preview',
  'height.label': 'Extrusion height',
  'view.reset': 'Reset view',
  'view.front': 'Front',
  'tip.view.front': 'Front view',
  'tip.view.top': 'Top view',
  'tip.view.iso': 'Isometric view',
  'view.top': 'Top',
  'view.iso': 'Iso',
  'tip.solid': 'Solid',

  'data.title': 'Data',
  'data.toggle': 'Show / hide data tables',
  'data.section': '2D section',
  'data.model': '3D model',
  'data.vertices': 'Vertex coordinates',
  'data.triangles': 'Triangle vertex indices',
  'data.index': 'No.',
  'data.kind.top': 'top',
  'data.kind.bottom': 'bottom',
  'data.kind.side': 'side',
  'data.empty': 'No data',
  'data.note': 'Indices start at 1',

  'help.body':
    '<h3>Workflow</h3><ol><li>Choose "Draw outline", click grid points in order and click the first point to close the loop.</li><li>Use "Draw hole" to add holes inside the outline.</li><li>The extruded 3D model appears on the right; change its height numerically.</li><li>Save as STL / JSON.</li></ol>' +
    '<h3>2D controls</h3><ul><li>Wheel: zoom / right-drag, middle-drag or drag on empty space: pan</li><li>While drawing: Esc cancels, Backspace removes the last point</li><li>Edit mode: drag a vertex to move it, double-click an edge to add a vertex, select a vertex and press the red × button next to it (or right-click / Delete) to remove it, Shift+Delete removes the whole hole</li><li>Click a vertex or triangle to select it; it is highlighted in the data tables and in 3D</li><li>Invalid shapes are drawn in red and disable export</li></ul>' +
    '<h3>3D controls</h3><ul><li>Left-drag: rotate / wheel: zoom / right-drag: pan</li><li>The camera is kept while you edit</li></ul>',
  'help.close': 'Close',
};

const dict: Record<Lang, Record<string, string>> = { ja, kids, en };
export type MsgKey = keyof typeof ja | HintKey;

/** Saved choice first (日本語 / こども / English); otherwise the browser's preferred languages (Japanese -> ja, everything else -> en). */
export function detectLang(): Lang {
  try {
    const saved = localStorage.getItem('gridstl.lang');
    if (saved === 'ja' || saved === 'kids' || saved === 'en') return saved;
  } catch {
    /* storage unavailable */
  }
  const prefs = typeof navigator !== 'undefined' ? (navigator.languages?.length ? navigator.languages : [navigator.language]) : [];
  for (const p of prefs) {
    const code = (p ?? '').toLowerCase();
    if (code.startsWith('ja')) return 'ja';
    if (code.startsWith('en')) return 'en';
  }
  const tz = typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : '';
  return tz === 'Asia/Tokyo' ? 'ja' : 'en';
}

let current: Lang = detectLang();

export const getLang = (): Lang => current;

export function setLang(l: Lang): void {
  current = l;
  try {
    localStorage.setItem('gridstl.lang', l);
  } catch {
    /* ignore */
  }
  document.documentElement.lang = l === 'en' ? 'en' : 'ja';
}

export function t(key: MsgKey, params?: Record<string, string | number>): string {
  let s = dict[current][key] ?? key;
  if (params) for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

/** Applies translations to every element with data-i18n (text/html) / data-i18n-title (tooltip + aria-label). */
export function applyStaticTranslations(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n as MsgKey);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-html]').forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml as MsgKey);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => {
    const s = t(el.dataset.i18nTitle as MsgKey);
    el.title = s;
    el.setAttribute('aria-label', s);
  });
}
