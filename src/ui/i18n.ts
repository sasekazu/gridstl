export type Lang = 'ja' | 'en';

const ja = {
  'app.title': 'GridSTL',
  'app.subtitle': 'ます目に かたちを かいて、3Dプリンターで つくろう',

  // header / file
  'file.open': 'ファイルを ひらく (JSON)',
  'file.save': 'ほぞんする (JSON)',
  'file.stl': '3Dプリンター用ファイル (STL) を つくる',
  'file.stlBinary': 'STL（ふつうの かたち）',
  'file.stlAscii': 'STL（文字で よめる かたち）',
  'edit.undo': 'ひとつ もどす (Ctrl+Z)',
  'edit.redo': 'もういちど やる (Ctrl+Y)',
  'lang.toggle': 'English',
  'lang.tip': 'Switch to English',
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
    '<li>かどを ドラッグ: うごかす / せんを ダブルクリック: かどを ふやす / かどを 右クリック か Delete: けす</li>' +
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
  'file.stlBinary': 'STL (binary)',
  'file.stlAscii': 'STL (ASCII)',
  'edit.undo': 'Undo (Ctrl+Z)',
  'edit.redo': 'Redo (Ctrl+Y)',
  'lang.toggle': '日本語',
  'lang.tip': '日本語に切り替え',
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
  'view.front': 'Front view',
  'view.top': 'Top view',
  'view.iso': 'Isometric view',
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
    '<h3>2D controls</h3><ul><li>Wheel: zoom / right-drag, middle-drag or drag on empty space: pan</li><li>While drawing: Esc cancels, Backspace removes the last point</li><li>Edit mode: drag a vertex to move it, double-click an edge to add a vertex, right-click a vertex or press Delete to remove it, Shift+Delete removes the whole hole</li><li>Click a vertex or triangle to select it; it is highlighted in the data tables and in 3D</li><li>Invalid shapes are drawn in red and disable export</li></ul>' +
    '<h3>3D controls</h3><ul><li>Left-drag: rotate / wheel: zoom / right-drag: pan</li><li>The camera is kept while you edit</li></ul>',
  'help.close': 'Close',
  'hint.drawOuter0': 'Step 1: Click grid points to place the corners of your shape.',
  'hint.drawOuterN': 'Click the next corner. Click the first point again to close the shape. (Backspace undoes a point)',
  'hint.drawHole0': 'Click the corners of the hole. Draw it inside the shape.',
  'hint.drawHoleN': 'Click the next corner. Click the first point to close it. (Esc cancels)',
  'hint.edit': 'Done! Drag a corner to change the shape. Use "Draw hole" to make holes. Spin the 3D model on the right.',
};

const dict: Record<Lang, Record<string, string>> = { ja, en };
export type MsgKey = keyof typeof ja;

/** Saved choice first; otherwise the browser's preferred languages (Japanese -> ja, everything else -> en). */
export function detectLang(): Lang {
  try {
    const saved = localStorage.getItem('gridstl.lang');
    if (saved === 'ja' || saved === 'en') return saved;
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
  document.documentElement.lang = l;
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
