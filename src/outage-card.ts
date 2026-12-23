import {countOf, isClosedEvent, type EventCardInput} from './card-content.ts';
import {OUTAGE_COLORS, outageColorForHouseholds} from './intensity.ts';
import {
  municipalities,
  prefectureBorderSegmentsIn,
  type DecodedMunicipality,
} from './municipality.ts';
import {
  cleanText,
  escapeXml,
  fitFont,
  FONT_STACK,
  jstParts,
  textEm,
} from './text.ts';

/**
 * ⚡ 停電カード専用レイアウト（参照デザイン形式）。
 * 左2/3に市区町村地図（暗色基盤＋戸数階級塗り＋復旧緑ハッチ）、
 * 右パネルに停電戸数合計と市区町村一覧・状態バッジを置く。
 */

/**
 * ⚡ 停電カードの任意指定。
 */
export interface OutageCardOptions {
  sourceName?: string | null;
  attribution?: string | null;
  width?: number;
  height?: number;
}

/**
 * ⚡ 市区町村ごとの停電状態。unknownは差分区分が不明な場合
 * （集約側のchange:'unknown'）で、戸数比較で新規等へ
 * 再判定しない。
 */
export type OutageStatus =
  'new' | 'increased' | 'decreased' | 'recovered' | 'ongoing' | 'unknown';

/**
 * ⚡ 停電カードに載せる市区町村1件分。
 */
export interface OutageMunicipality {
  name: string;
  prefecture: string | null;
  households: number | null;
  previousHouseholds: number | null;
  status: OutageStatus;
  lessThan: boolean;
}

const STATUS_LABEL: Record<OutageStatus, string> = {
  new: '新たに',
  increased: '増加',
  decreased: '減少',
  recovered: '復旧',
  ongoing: '継続',
  unknown: '不明',
};

const STATUS_BADGE: Record<OutageStatus, {fill: string; fg: string}> = {
  new: {fill: '#f5f5f5', fg: '#111111'},
  increased: {fill: '#f5f5f5', fg: '#111111'},
  decreased: {fill: '#9ca3af', fg: '#111111'},
  recovered: {fill: '#147a3d', fg: '#ffffff'},
  ongoing: {fill: '#3a3f47', fg: '#ffffff'},
  unknown: {fill: '#3a3f47', fg: '#ffffff'},
};

// ⚡ 市区町村一覧の上限。集約側（server）の上限500件と揃え、
// 「ほか○市区町村」が切り捨てで過少にならないようにする。
const MAX_OUTAGE_MUNICIPALITIES = 500;

interface OperatorInfo {
  short: string;
  full: string;
  aliases: string[];
  prefectures: string[];
}

// ⚡ 送配電事業者10社の管内（地図範囲と事業者名の正規化用）。
const OPERATORS: OperatorInfo[] = [
  {
    short: '北海道電力',
    full: '北海道電力ネットワーク株式会社',
    aliases: ['北海道電力ネットワーク', '北海道電力'],
    prefectures: ['北海道'],
  },
  {
    short: '東北電力',
    full: '東北電力ネットワーク株式会社',
    aliases: ['東北電力ネットワーク', '東北電力'],
    prefectures: [
      '青森県',
      '岩手県',
      '宮城県',
      '秋田県',
      '山形県',
      '福島県',
      '新潟県',
    ],
  },
  {
    short: '東京電力',
    full: '東京電力パワーグリッド株式会社',
    aliases: ['東京電力パワーグリッド', '東京電力'],
    prefectures: [
      '茨城県',
      '栃木県',
      '群馬県',
      '埼玉県',
      '千葉県',
      '東京都',
      '神奈川県',
      '山梨県',
      '静岡県',
    ],
  },
  {
    short: '中部電力',
    full: '中部電力パワーグリッド株式会社',
    aliases: ['中部電力パワーグリッド', '中部電力'],
    prefectures: ['長野県', '岐阜県', '静岡県', '愛知県', '三重県'],
  },
  {
    short: '北陸電力',
    full: '北陸電力送配電株式会社',
    aliases: ['北陸電力送配電', '北陸電力'],
    prefectures: ['富山県', '石川県', '福井県'],
  },
  {
    short: '関西電力',
    full: '関西電力送配電株式会社',
    aliases: ['関西電力送配電', '関西電力'],
    prefectures: [
      '福井県',
      '滋賀県',
      '京都府',
      '大阪府',
      '兵庫県',
      '奈良県',
      '和歌山県',
    ],
  },
  {
    short: '中国電力',
    full: '中国電力ネットワーク株式会社',
    aliases: ['中国電力ネットワーク', '中国電力'],
    prefectures: ['鳥取県', '島根県', '岡山県', '広島県', '山口県'],
  },
  {
    short: '四国電力',
    full: '四国電力送配電株式会社',
    aliases: ['四国電力送配電', '四国電力'],
    prefectures: ['徳島県', '香川県', '愛媛県', '高知県'],
  },
  {
    short: '九州電力',
    full: '九州電力送配電株式会社',
    aliases: ['九州電力送配電', '九州電力'],
    prefectures: [
      '福岡県',
      '佐賀県',
      '長崎県',
      '熊本県',
      '大分県',
      '宮崎県',
      '鹿児島県',
    ],
  },
  {
    short: '沖縄電力',
    full: '沖縄電力株式会社',
    aliases: ['沖縄電力'],
    prefectures: ['沖縄県'],
  },
];

// 💡 停電戸数の妥当性上限（日本の総世帯数を大きく超える値は誤り）。
const MAX_OUTAGE_HOUSEHOLDS = 60_000_000;

// 💡 戸数値の検証（数値・「約4,970軒」等の文字列の両方を受ける）。
function householdsOf(value: unknown): {
  households: number | null;
  lessThan: boolean;
} {
  if (typeof value === 'string') {
    const m = value.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
    if (!m) return {households: null, lessThan: false};
    const n = countOf(Number(m[1]));
    return {
      households: n !== null && n <= MAX_OUTAGE_HOUSEHOLDS ? n : null,
      lessThan: value.includes('未満'),
    };
  }
  const n = countOf(value);
  return {
    households: n !== null && n <= MAX_OUTAGE_HOUSEHOLDS ? n : null,
    lessThan: false,
  };
}

// 💡 状態表記（英語・日本語）の正規化。不明はnull。
function statusOf(value: unknown): OutageStatus | null {
  if (typeof value !== 'string') return null;
  const v = value.trim().toLowerCase();
  if (['new', 'newly', '新たに', '新規', '発生'].includes(v)) return 'new';
  if (['increased', 'increase', '増加', '拡大'].includes(v)) return 'increased';
  if (['decreased', 'decrease', '減少', '縮小'].includes(v)) return 'decreased';
  if (['recovered', 'restored', 'resolved', '復旧', '解除'].includes(v))
    return 'recovered';
  if (['ongoing', 'continuing', '継続'].includes(v)) return 'ongoing';
  if (['unknown', '不明'].includes(v)) return 'unknown';
  return null;
}

/**
 * ⚡ 市区町村1件の状態判定。集約側の差分区分changeを最優先し、
 * 次に明示status、無ければ前回戸数との比較、戸数0は復旧とする。
 * 集約側のstatusは継続／復旧（active/resolved）しか表さないため、
 * statusを先に読むとchange（増加・減少・新規・不明）が失われ
 * 戸数比較で再判定してしまう。
 */
export function outageStatusOf(entry: {
  households: number | null;
  previousHouseholds: number | null;
  status?: unknown;
  change?: unknown;
  closed?: boolean;
}): OutageStatus {
  if (entry.closed) return 'recovered';
  if (entry.households === 0) return 'recovered';
  const explicit = statusOf(entry.change) ?? statusOf(entry.status);
  if (explicit) return explicit;
  const prev = entry.previousHouseholds;
  const cur = entry.households;
  if (cur !== null && (prev === null || prev === 0)) return 'new';
  if (cur !== null && prev !== null && cur > prev) return 'increased';
  if (cur !== null && prev !== null && cur < prev) return 'decreased';
  return 'ongoing';
}

// 💡 metadata.outageScope（オブジェクト形式）を取り出す。
function scopeOf(event: EventCardInput): Record<string, unknown> {
  const raw = event.metadata?.outageScope;
  return raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
}

// 💡 文字列フィールドの安全な取り出し。
function textField(
  rec: Record<string, unknown>,
  keys: string[],
  max = 60,
): string {
  for (const key of keys) {
    if (typeof rec[key] === 'string') {
      const text = cleanText(rec[key] as string, max);
      if (text) return text;
    }
  }
  return '';
}

// 💡 都道府県名の接尾辞を落とした比較キー。
function prefKey(name: string): string {
  return name.replace(/[都府県]$/, '');
}

// 💡 地域・タイトル文字列から都道府県名を探す。
function prefectureInText(text: string): string | null {
  const prefs = [...new Set(municipalities().map(m => m.pref))];
  return prefs.find(pref => text.includes(pref)) ?? null;
}

/**
 * ⚡ metadataから市区町村一覧を取り出す。無ければ地域・タイトル・
 * 本文から1市区町村分を組み立てる。
 */
export function parseOutageMunicipalities(
  event: EventCardInput,
): OutageMunicipality[] {
  const closed = isClosedEvent(event);
  const scope = scopeOf(event);
  const rawList = Array.isArray(event.metadata?.outageMunicipalities)
    ? event.metadata.outageMunicipalities
    : Array.isArray(scope.municipalities)
      ? scope.municipalities
      : Array.isArray(event.metadata?.municipalities)
        ? event.metadata.municipalities
        : null;
  if (rawList) {
    const out: OutageMunicipality[] = [];
    for (const item of rawList.slice(0, MAX_OUTAGE_MUNICIPALITIES)) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const name = textField(rec, ['name', 'municipality', 'city'], 40);
      if (!name) continue;
      const prefecture = textField(rec, ['prefecture', 'pref'], 16) || null;
      const cur = householdsOf(
        rec.households ?? rec.count ?? rec.number ?? rec.outageHouseholds,
      );
      const prev = householdsOf(
        rec.previousHouseholds ?? rec.previous ?? rec.prevHouseholds,
      );
      out.push({
        name,
        prefecture,
        households: cur.households,
        previousHouseholds: prev.households,
        lessThan: cur.lessThan || rec.lessThan === true,
        status: outageStatusOf({
          households: cur.households,
          previousHouseholds: prev.households,
          // ⚡ change（差分区分）をstatus（継続／復旧）より優先する。
          change: rec.change,
          status: rec.status ?? rec.state,
          closed,
        }),
      });
    }
    if (out.length) return out;
  }
  // 💡 単独イベント：地域（例「和歌山県橋本市」）から1件分を作る。
  const region = cleanText(event.region, 80);
  const title = cleanText(event.title, 160);
  const prefecture = prefectureInText(region) ?? prefectureInText(title);
  let name = '';
  if (region) {
    const first = region.split(/[・、,／/]/)[0]!.trim();
    name =
      prefecture && first.startsWith(prefecture)
        ? first.slice(prefecture.length) || prefecture
        : first;
  }
  if (!name && prefecture) {
    const m = title.match(new RegExp(`${prefecture}([^\\s約]+?[市区町村])`));
    name = m?.[1] ?? prefecture;
  }
  if (!name) name = '対象地域';
  const m = event.metadata ?? {};
  let cur = householdsOf(
    m.households ?? m.outageHouseholds ?? m.affectedHouseholds,
  );
  if (cur.households === null) {
    const text = `${title} ${cleanText(event.body, 500)}`;
    const hit = text.match(/約?\s*([\d,]+)\s*(?:軒|戸)(未満)?/);
    if (hit) {
      cur = {
        households: householdsOf(hit[1]!.replace(/,/g, '')).households,
        lessThan: hit[2] === '未満' || m.lessThan === true,
      };
    }
  }
  const prev = householdsOf(m.previousHouseholds ?? m.previous);
  return [
    {
      name: cleanText(name, 40) || '対象地域',
      prefecture,
      households: cur.households,
      previousHouseholds: prev.households,
      lessThan: cur.lessThan || m.lessThan === true,
      status: outageStatusOf({
        households: cur.households,
        previousHouseholds: prev.households,
        change: m.change,
        status: m.outageStatus ?? m.status,
        closed,
      }),
    },
  ];
}

// 💡 事業者の特定（metadata・タイトル・出典名の順）。
function operatorOf(
  event: EventCardInput,
  opts: OutageCardOptions,
): OperatorInfo | null {
  const scope = scopeOf(event);
  const candidates = [
    // ⚡ 集約側は outageScope.companyName に事業者名を入れる。
    textField(scope, [
      'companyName',
      'operator',
      'operatorName',
      'provider',
      'company',
    ]),
    textField(event.metadata ?? {}, [
      'companyName',
      'operator',
      'operatorName',
      'provider',
      'company',
      'utility',
    ]),
    cleanText(event.title, 160),
    cleanText(opts.sourceName, 80),
    cleanText(opts.attribution, 120),
  ];
  for (const candidate of candidates) {
    if (!candidate) continue;
    const hit = OPERATORS.find(op =>
      op.aliases.some(alias => candidate.includes(alias)),
    );
    if (hit) return hit;
  }
  return null;
}

// 💡 市区町村エントリに対応するポリゴン（政令指定都市の区も含む）。
function shapesFor(
  entry: OutageMunicipality,
  event: EventCardInput,
): DecodedMunicipality[] {
  const all = municipalities();
  if (entry.prefecture && prefKey(entry.name) === prefKey(entry.prefecture)) {
    return all.filter(m => prefKey(m.pref) === prefKey(entry.prefecture!));
  }
  const matches = all.filter(m => {
    if (entry.prefecture && prefKey(m.pref) !== prefKey(entry.prefecture)) {
      return false;
    }
    return (
      m.name === entry.name ||
      `${m.name}${m.ward}` === entry.name ||
      (m.ward !== '' && m.ward === entry.name) ||
      entry.name.startsWith(`${m.name}${m.ward}`) ||
      entry.name.startsWith(m.name)
    );
  });
  if (!matches.length) return [];
  // 💡 前方一致の誤爆を避け、最長一致の市区町村だけを残す。
  const longest = Math.max(
    ...matches.map(m => Math.max(m.name.length, `${m.name}${m.ward}`.length)),
  );
  const best = matches.filter(
    m => Math.max(m.name.length, `${m.name}${m.ward}`.length) === longest,
  );
  if (entry.prefecture) return best;
  const prefs = [...new Set(best.map(m => m.pref))];
  if (prefs.length <= 1) return best;
  const hint = prefectureInText(
    `${cleanText(event.region, 80)} ${cleanText(event.title, 160)}`,
  );
  if (hint) return best.filter(m => m.pref === hint);
  const largest = [...best].sort((a, b) => b.area - a.area)[0]!;
  return best.filter(m => m.pref === largest.pref);
}

interface View {
  x: number;
  y: number;
  w: number;
  h: number;
  centerLon: number;
  centerLat: number;
  scale: number;
}

// 💡 経緯度からSVG座標への投影（中緯度cos補正）。
function project(view: View, lon: number, lat: number): [number, number] {
  const cosLat = Math.cos((view.centerLat * Math.PI) / 180);
  return [
    view.x + view.w / 2 + (lon - view.centerLon) * view.scale * cosLat,
    view.y + view.h / 2 - (lat - view.centerLat) * view.scale,
  ];
}

// 💡 リング列をパス文字列へ（サブピクセル間引き付き）。
function ringsPath(view: View, rings: [number, number][][]): string {
  let d = '';
  for (const ring of rings) {
    let lastX = -999;
    let lastY = -999;
    let started = false;
    for (let i = 0; i < ring.length; i++) {
      const [px, py] = project(view, ring[i]![0], ring[i]![1]);
      if (
        started &&
        i < ring.length - 1 &&
        Math.abs(px - lastX) < 2 &&
        Math.abs(py - lastY) < 2
      ) {
        continue;
      }
      d += `${started ? 'L' : 'M'}${Math.round(px)},${Math.round(py)}`;
      started = true;
      lastX = px;
      lastY = py;
    }
    if (started) d += 'Z';
  }
  return d;
}

/**
 * ⚡ 停電カードSVG（1200x675基準、他サイズは等比縮小）。
 */
export function renderOutageCardSvg(
  event: EventCardInput,
  opts: OutageCardOptions = {},
): string {
  const W =
    opts.width !== undefined && Number.isFinite(opts.width) && opts.width > 0
      ? Math.min(2400, Math.max(200, Math.round(opts.width)))
      : 1200;
  const H =
    opts.height !== undefined && Number.isFinite(opts.height) && opts.height > 0
      ? Math.min(2400, Math.max(200, Math.round(opts.height)))
      : 675;
  const entries = parseOutageMunicipalities(event);
  const closed = isClosedEvent(event);
  const operator = operatorOf(event, opts);
  const scope = scopeOf(event);
  const scopeLabelRaw = textField(
    scope,
    ['label', 'scopeLabel', 'areaName'],
    40,
  );
  const firstPref = entries.find(e => e.prefecture)?.prefecture ?? null;
  const scopeLabel = scopeLabelRaw
    ? scopeLabelRaw.endsWith('管内')
      ? scopeLabelRaw
      : `${scopeLabelRaw}管内`
    : operator
      ? `${operator.short}管内`
      : firstPref
        ? `${firstPref}管内`
        : '';
  const title = scopeLabel ? `${scopeLabel} 停電情報` : '停電情報';
  const operatorName =
    operator?.full ||
    textField(scope, ['companyName', 'operator', 'operatorName'], 60) ||
    textField(
      event.metadata ?? {},
      ['companyName', 'operator', 'operatorName'],
      60,
    ) ||
    cleanText(opts.sourceName, 60) ||
    '電力会社';
  // 🕐 集約側の報告時刻（outageScope.reportedAt）を優先する。
  // 読めない値の場合はイベント時刻へ落とす。
  const reportedAt =
    typeof scope.reportedAt === 'string'
      ? scope.reportedAt
      : typeof event.metadata?.reportedAt === 'string'
        ? event.metadata.reportedAt
        : null;
  const whenParts =
    jstParts(reportedAt) ??
    jstParts(event.updatedAt ?? event.occurredAt ?? event.firstSeenAt);
  const whenText = whenParts
    ? `${whenParts.date.replace(/\//g, '年').replace(/年(\d+)$/, '月$1日')} ${whenParts.time} 現在`
    : '日時不明';
  // 💡 合計戸数：明示値を優先し、無ければ停電中の市区町村の合計。
  const explicitTotal = householdsOf(
    scope.totalHouseholds ??
      scope.total ??
      event.metadata?.outageTotalHouseholds ??
      event.metadata?.totalOutageHouseholds ??
      event.metadata?.totalHouseholds,
  ).households;
  const activeEntries = entries.filter(e => e.status !== 'recovered');
  const summed = activeEntries.reduce((sum, e) => sum + (e.households ?? 0), 0);
  const total = closed
    ? 0
    : (explicitTotal ??
      (activeEntries.some(e => e.households !== null) ? summed : null));

  // 🗺️ 地図範囲：管内都道府県、無ければ対象市区町村の周辺。
  const entryShapes = entries.map(entry => ({
    entry,
    shapes: shapesFor(entry, event),
  }));
  const scopePrefs = Array.isArray(scope.prefectures)
    ? scope.prefectures.filter(
        (p): p is string => typeof p === 'string' && p.length <= 16,
      )
    : (operator?.prefectures ?? []);
  let minLon = 129;
  let maxLon = 146;
  let minLat = 31;
  let maxLat = 45.5;
  // 🗺️ 対象市区町村が特定できればその周辺へ寄せ、管内全体は
  // 特定できない場合の範囲として使う（参照画像の寄せ方）。
  const matchedShapes = entryShapes.flatMap(x => x.shapes);
  const bboxShapes = matchedShapes.length
    ? matchedShapes
    : scopePrefs.length
      ? municipalities().filter(m =>
          scopePrefs.some(p => prefKey(p) === prefKey(m.pref)),
        )
      : [];
  if (bboxShapes.length) {
    minLon = Math.min(...bboxShapes.map(m => m.bbox[0]));
    minLat = Math.min(...bboxShapes.map(m => m.bbox[1]));
    maxLon = Math.max(...bboxShapes.map(m => m.bbox[2]));
    maxLat = Math.max(...bboxShapes.map(m => m.bbox[3]));
    if (matchedShapes.length) {
      // 💡 対象周辺が見えるよう最低限の広さを確保する。
      const padLon = Math.max(0.65, (maxLon - minLon) * 0.9);
      const padLat = Math.max(0.5, (maxLat - minLat) * 0.9);
      minLon -= padLon;
      maxLon += padLon;
      minLat -= padLat;
      maxLat += padLat;
    } else {
      minLon -= 0.35;
      maxLon += 0.35;
      minLat -= 0.3;
      maxLat += 0.3;
    }
  }
  const mapW = 800;
  const mapH = 675;
  const centerLon = (minLon + maxLon) / 2;
  const centerLat = (minLat + maxLat) / 2;
  const cosLat = Math.cos((centerLat * Math.PI) / 180);
  const scale = Math.min(
    mapW / Math.max(0.5, (maxLon - minLon) * cosLat),
    mapH / Math.max(0.5, maxLat - minLat),
  );
  const view: View = {
    x: 0,
    y: 0,
    w: mapW,
    h: mapH,
    centerLon,
    centerLat,
    scale,
  };
  const viewLonHalf = mapW / 2 / (scale * cosLat);
  const viewLatHalf = mapH / 2 / scale;

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" ` +
      `viewBox="0 0 ${W} ${H}" font-family="${FONT_STACK}">`,
    `<rect width="${W}" height="${H}" fill="#0a0a0c"/>`,
    `<g transform="scale(${(W / 1200).toFixed(4)},${(H / 675).toFixed(4)})">`,
    '<defs><clipPath id="atlas-outage-map-clip">' +
      `<rect x="0" y="0" width="${mapW}" height="${mapH}"/></clipPath>` +
      '<pattern id="atlas-outage-recovered" width="9" height="9" ' +
      'patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<rect width="9" height="9" fill="#14251b"/>' +
      `<line x1="0" y1="0" x2="0" y2="9" stroke="${OUTAGE_COLORS.recovered}" stroke-width="3"/>` +
      '</pattern></defs>',
    `<rect x="0" y="0" width="${mapW}" height="${mapH}" fill="#0a0a0c"/>`,
    '<g clip-path="url(#atlas-outage-map-clip)">',
  ];
  // 🗺️ 暗色基盤：表示範囲内の全市区町村を濃灰で描く。
  const inView = municipalities().filter(
    m =>
      m.bbox[2] >= centerLon - viewLonHalf &&
      m.bbox[0] <= centerLon + viewLonHalf &&
      m.bbox[3] >= centerLat - viewLatHalf &&
      m.bbox[1] <= centerLat + viewLatHalf,
  );
  const basePath = ringsPath(
    view,
    inView.flatMap(m => m.rings),
  );
  if (basePath) {
    parts.push(
      `<path d="${basePath}" fill="#26282c" stroke="#3d4148" ` +
        'stroke-width="0.6" stroke-linejoin="round"/>',
    );
  }
  // ⚡ 対象市区町村の塗り（戸数階級／復旧ハッチ）。
  for (const {entry, shapes} of entryShapes) {
    if (!shapes.length) continue;
    const d = ringsPath(
      view,
      shapes.flatMap(m => m.rings),
    );
    if (!d) continue;
    if (entry.status === 'recovered') {
      parts.push(
        `<path d="${d}" fill="url(#atlas-outage-recovered)" ` +
          `stroke="${OUTAGE_COLORS.recovered}" stroke-width="1.4" ` +
          'stroke-linejoin="round"/>',
      );
    } else {
      const fill =
        entry.households === null
          ? '#6b7280'
          : outageColorForHouseholds(entry.households);
      parts.push(
        `<path d="${d}" fill="${fill}" stroke="#e5e7eb" ` +
          'stroke-width="1.2" stroke-linejoin="round"/>',
      );
    }
  }
  // 💡 都道府県境・海岸線（市区町村ポリゴン由来の導出辺）。
  let borderPath = '';
  for (const segment of prefectureBorderSegmentsIn(
    centerLon - viewLonHalf,
    centerLat - viewLatHalf,
    centerLon + viewLonHalf,
    centerLat + viewLatHalf,
  )) {
    const [x1, y1] = project(view, segment.from[0], segment.from[1]);
    const [x2, y2] = project(view, segment.to[0], segment.to[1]);
    if (Math.hypot(x2 - x1, y2 - y1) < 1.2) continue;
    borderPath +=
      `M${Math.round(x1)},${Math.round(y1)}` +
      `L${Math.round(x2)},${Math.round(y2)}`;
  }
  if (borderPath) {
    parts.push(
      `<path d="${borderPath}" fill="none" stroke="#565d66" ` +
        'stroke-width="1" stroke-linecap="round"/>',
    );
  }
  // 💡 対象市区町村名ラベル（タイトル帯・相互の重なりを避ける）。
  const placedLabels: {x: number; y: number; w: number; h: number}[] = [
    {x: 0, y: 0, w: 568, h: 140},
  ];
  const labelEntries = [...entryShapes]
    .filter(x => x.shapes.length)
    .sort((a, b) => (b.entry.households ?? 0) - (a.entry.households ?? 0))
    .slice(0, 6);
  for (const {entry, shapes} of labelEntries) {
    const shape = [...shapes].sort((a, b) => b.area - a.area)[0]!;
    const [cx, cy] = project(view, shape.centroid[0], shape.centroid[1]);
    const w = textEm(entry.name) * 17 + 12;
    const box = {x: cx - w / 2, y: cy - 13, w, h: 26};
    if (
      box.x < 4 ||
      box.y < 4 ||
      box.x + w > mapW - 4 ||
      box.y + 26 > mapH - 30
    ) {
      continue;
    }
    if (
      placedLabels.some(
        p =>
          box.x < p.x + p.w &&
          p.x < box.x + box.w &&
          box.y < p.y + p.h &&
          p.y < box.y + box.h,
      )
    ) {
      continue;
    }
    placedLabels.push(box);
    parts.push(
      `<text x="${cx.toFixed(1)}" y="${(cy + 6).toFixed(1)}" font-size="17" ` +
        'font-weight="bold" text-anchor="middle" fill="#ffffff" ' +
        'stroke="#0a0a0c" stroke-width="3.5" paint-order="stroke" ' +
        `stroke-linejoin="round">${escapeXml(entry.name)}</text>`,
    );
  }
  parts.push('</g>');

  // 🖼️ 左上タイトル帯。
  const titleFit = fitFont(title, 512, 38, 24);
  parts.push(
    '<rect x="0" y="0" width="560" height="132" fill="#0a0a0c" ' +
      'fill-opacity="0.88" stroke="#3a3f47"/>',
    `<text x="24" y="52" font-size="${titleFit.font}" font-weight="bold" ` +
      `fill="#ffffff">${escapeXml(titleFit.text)}</text>`,
    '<text x="24" y="86" font-size="20" font-weight="bold" fill="#d7dde6">' +
      `${escapeXml(fitFont(operatorName, 512, 20, 16).text)}</text>`,
    '<text x="24" y="116" font-size="20" font-weight="bold" fill="#ffffff">' +
      `${escapeXml(whenText)}</text>`,
  );
  if (closed) {
    parts.push(
      '<rect x="584" y="18" width="132" height="44" rx="4" fill="#147a3d"/>',
      '<text x="650" y="48" font-size="24" font-weight="bold" ' +
        'text-anchor="middle" fill="#ffffff">停電復旧</text>',
    );
  }

  // ⚡ 右パネル：合計・一覧・凡例。
  const panelX = mapW;
  parts.push(
    `<rect x="${panelX}" y="0" width="400" height="675" fill="#0a0a0c"/>`,
    `<line x1="${panelX}" y1="0" x2="${panelX}" y2="675" stroke="#3a3f47"/>`,
    `<rect x="${panelX}" y="28" width="6" height="64" fill="#FF8000"/>`,
    `<text x="${panelX + 32}" y="56" font-size="26" font-weight="bold" ` +
      'fill="#ffffff">停電戸数</text>',
    `<text x="${panelX + 32}" y="82" font-size="16" fill="#a7b0ba">Households</text>`,
  );
  const totalText =
    total === null ? '不明' : `${total.toLocaleString('ja-JP')}軒`;
  const totalFont = fitFont(totalText, 210, 54, 30).font;
  parts.push(
    `<text x="1176" y="84" font-size="${totalFont}" font-weight="bold" ` +
      `text-anchor="end" fill="#ffffff">${escapeXml(totalText)}</text>`,
    '<line x1="832" y1="108" x2="1176" y2="108" stroke="#3a3f47"/>',
  );
  const maxRows = 7;
  const shown = entries.slice(0, maxRows);
  shown.forEach((entry, i) => {
    const y = 124 + i * 54;
    const badge = STATUS_BADGE[entry.status];
    const value =
      entry.status === 'recovered'
        ? '復旧'
        : entry.households === null
          ? '不明'
          : `${entry.households.toLocaleString('ja-JP')}軒${entry.lessThan ? '未満' : ''}`;
    const valueW = textEm(value) * 24;
    const nameFit = fitFont(entry.name, 1176 - 920 - valueW - 18, 24, 16);
    parts.push(
      `<rect x="832" y="${y}" width="72" height="32" rx="4" fill="${badge.fill}"/>`,
      `<text x="868" y="${y + 23}" font-size="17" font-weight="bold" ` +
        `text-anchor="middle" fill="${badge.fg}">${STATUS_LABEL[entry.status]}</text>`,
      `<text x="920" y="${y + 26}" font-size="${nameFit.font}" ` +
        `font-weight="bold" fill="#ffffff">${escapeXml(nameFit.text)}</text>`,
      `<text x="1176" y="${y + 26}" font-size="24" font-weight="bold" ` +
        `text-anchor="end" fill="#ffffff">${escapeXml(value)}</text>`,
      `<line x1="832" y1="${y + 44}" x2="1176" y2="${y + 44}" stroke="#26282c"/>`,
    );
  });
  let noteY = 124 + shown.length * 54 + 18;
  // ⚡ 総市区町村数が別途渡されていればそれを正とし、一覧の
  // 切り捨てで「ほか○市区町村」が過少にならないようにする。
  const declaredTotal = countOf(
    scope.totalMunicipalities ?? scope.municipalityCount,
  );
  const totalMunicipalities = Math.max(entries.length, declaredTotal ?? 0);
  if (totalMunicipalities > maxRows) {
    parts.push(
      `<text x="832" y="${noteY}" font-size="19" font-weight="bold" ` +
        `fill="#d7dde6">ほか${totalMunicipalities - maxRows}市区町村</text>`,
    );
    noteY += 34;
  }
  const restoration =
    !closed && typeof event.metadata?.restorationEstimate === 'string'
      ? cleanText(event.metadata.restorationEstimate, 40)
      : '';
  const note = closed
    ? '停電は復旧しました。'
    : restoration
      ? `復旧見込み：${restoration}`
      : '電力会社の発表を確認してください。';
  if (noteY < 540) {
    const noteFit = fitFont(note, 344, 19, 16);
    parts.push(
      `<text x="832" y="${noteY}" font-size="${noteFit.font}" ` +
        `font-weight="bold" fill="${closed ? '#4ade80' : '#d7dde6'}">` +
        `${escapeXml(noteFit.text)}</text>`,
    );
  }
  // 💡 凡例（戸数階級＋復旧ハッチ）。
  const legend: {fill: string; label: string; hatch?: boolean}[] = [
    {fill: OUTAGE_COLORS.over10000, label: '1万軒以上'},
    {fill: OUTAGE_COLORS.over1000, label: '1,000軒以上'},
    {fill: OUTAGE_COLORS.over100, label: '100軒以上'},
    {fill: OUTAGE_COLORS.under100, label: '100軒未満'},
    {fill: 'url(#atlas-outage-recovered)', label: '復旧', hatch: true},
  ];
  legend.forEach((item, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 832 + col * 176;
    const y = 566 + row * 34;
    if (item.hatch) {
      parts.push(
        `<rect x="${x}" y="${y - 13}" width="22" height="16" ` +
          `fill="${item.fill}" stroke="${OUTAGE_COLORS.recovered}"/>`,
      );
    } else {
      parts.push(
        `<circle cx="${x + 8}" cy="${y - 5}" r="8" fill="${item.fill}"/>`,
      );
    }
    parts.push(
      `<text x="${x + 28}" y="${y}" font-size="17" font-weight="bold" ` +
        `fill="#ffffff">${escapeXml(item.label)}</text>`,
    );
  });

  // 📄 フッター：出典と生成時刻（イベント時刻）。
  // 💡 長い事業者名でも右下の時刻と重ならないよう切り詰める。
  let footerOperator = operatorName;
  const footerOf = (op: string) =>
    `© ATLAS / 停電データ：${op} / 地図データ：国土数値情報`;
  while (textEm(footerOf(footerOperator)) * 16 > 560 && footerOperator) {
    footerOperator = [...footerOperator].slice(0, -1).join('');
  }
  const footer = footerOf(footerOperator);
  const footerFit = fitFont(footer, 560, 16, 16);
  parts.push(
    '<text x="16" y="656" font-size="16" font-weight="bold" fill="#a7b0ba">' +
      `${escapeXml(footerFit.text)}</text>`,
  );
  if (whenParts) {
    const stamp = `${whenParts.date.replace(/\//g, '')} ${whenParts.full.slice(11)}.000`;
    parts.push(
      '<text x="784" y="656" font-size="16" text-anchor="end" ' +
        `fill="#a7b0ba">${escapeXml(stamp)}</text>`,
    );
  }
  parts.push('</g></svg>');
  return parts.join('\n');
}
