/**
 * 🌋 震度クラス・津波区分・観測点別震度の共通定義。
 * 速報カード（image）と震度分布図（quake-map）と Embed（bot）で
 * 同じ正規化・同じ色を使うための唯一の置き場。
 */

/**
 * 🌋 参照デザインの震度色（アイコン一覧から実測）。速報カード・
 * 分布図・Embed・凡例で同じ色に統一する。
 */
export const INTENSITY_COLORS: Record<string, string> = Object.freeze({
  '1': '#406070',
  '2': '#2070E0',
  '3': '#00B8B8',
  '4': '#FFFF60',
  '5-': '#FFB000',
  '5+': '#FF8000',
  '6-': '#E00000',
  '6+': '#A00000',
  '7': '#900090',
});

/**
 * 🌋 震度色の上に置く文字色。震度3・4・5弱・5強は白文字だと
 * コントラストが足りないため黒文字にする。
 */
export const INTENSITY_TEXT_COLORS: Record<string, string> = Object.freeze({
  '1': '#ffffff',
  '2': '#ffffff',
  '3': '#111111',
  '4': '#111111',
  '5-': '#111111',
  '5+': '#111111',
  '6-': '#ffffff',
  '6+': '#ffffff',
  '7': '#ffffff',
});

/**
 * 🌋 丸型mini震度アイコンの色（参照デザイン実測）。
 */
export const INTENSITY_MINI_COLORS: Record<string, string> = Object.freeze({
  '1': '#3080C0',
  '2': '#10A060',
  '3': '#FFF040',
  '4': '#D06000',
  '5-': '#A00000',
  '5+': '#A00000',
  '6-': '#C01080',
  '6+': '#C01080',
  '7': '#111111',
});

/**
 * 🌋 mini震度アイコンの文字色。震度7は黒地に黄文字・赤縁。
 */
export const INTENSITY_MINI_TEXT_COLORS: Record<string, string> = Object.freeze(
  {
    '1': '#ffffff',
    '2': '#111111',
    '3': '#111111',
    '4': '#111111',
    '5-': '#ffffff',
    '5+': '#ffffff',
    '6-': '#ffffff',
    '6+': '#ffffff',
    '7': '#FFE600',
  },
);

/**
 * 🌋 長周期地震動階級1〜4の色（参照デザイン実測）。
 */
export const LONG_PERIOD_COLORS: Record<string, string> = Object.freeze({
  '1': '#2080E0',
  '2': '#FFD000',
  '3': '#F03000',
  '4': '#900020',
});

/**
 * 🌋 長周期地震動階級アイコンの文字色。
 */
export const LONG_PERIOD_TEXT_COLORS: Record<string, string> = Object.freeze({
  '1': '#ffffff',
  '2': '#111111',
  '3': '#ffffff',
  '4': '#ffffff',
});

/**
 * 🌋 噴火警戒レベル1〜5の背景色（参照デザイン実測）。
 */
export const VOLCANO_LEVEL_COLORS: Record<string, string> = Object.freeze({
  '1': '#E0E0E0',
  '2': '#F0D020',
  '3': '#D09050',
  '4': '#E03020',
  '5': '#6010A0',
});

/**
 * 🌋 噴火警戒レベル表示の文字色。淡い背景（1〜3）は黒文字。
 */
export const VOLCANO_LEVEL_TEXT_COLORS: Record<string, string> = Object.freeze({
  '1': '#111111',
  '2': '#111111',
  '3': '#111111',
  '4': '#ffffff',
  '5': '#ffffff',
});

/**
 * ⚡ 停電戸数の階級色と復旧色（参照デザイン）。
 */
export const OUTAGE_COLORS = Object.freeze({
  under100: '#F5E6B8',
  over100: '#FFD000',
  over1000: '#FF8000',
  over10000: '#E03020',
  recovered: '#1F9D55',
});

/**
 * ⚡ 停電戸数から階級色を決める。復旧は緑（ハッチ描画側で使う）。
 */
export function outageColorForHouseholds(
  households: number | null | undefined,
  recovered = false,
): string {
  if (recovered) return OUTAGE_COLORS.recovered;
  const n =
    typeof households === 'number' && Number.isFinite(households)
      ? households
      : 0;
  if (n >= 10000) return OUTAGE_COLORS.over10000;
  if (n >= 1000) return OUTAGE_COLORS.over1000;
  if (n >= 100) return OUTAGE_COLORS.over100;
  return OUTAGE_COLORS.under100;
}

/**
 * 🌋 震度クラスキーから表示ラベル（5-→5弱など）への対応。凍結済み。
 */
export const INTENSITY_LABELS: Record<string, string> = Object.freeze({
  '1': '1',
  '2': '2',
  '3': '3',
  '4': '4',
  '5-': '5弱',
  '5+': '5強',
  '6-': '6弱',
  '6+': '6強',
  '7': '7',
});

const INTENSITY_ALIASES: Record<string, string> = {
  '5弱': '5-',
  '5強': '5+',
  '6弱': '6-',
  '6強': '6+',
  // 💡 p2pアダプタのメタデータで使われるP2P maxScaleコード（10..70）。
  '10': '1',
  '20': '2',
  '30': '3',
  '40': '4',
  '45': '5-',
  '50': '5+',
  '55': '6-',
  '60': '6+',
  '70': '7',
};

/**
 * 🌋 震度値（"5弱" / "5-" / 50）をクラスキーへ正規化する。
 */
export function normalizeIntensity(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const v = String(value).trim();
  const key = Object.hasOwn(INTENSITY_ALIASES, v) ? INTENSITY_ALIASES[v]! : v;
  // 🌋 "constructor" 等を震度クラスと誤認しない。
  return Object.hasOwn(INTENSITY_LABELS, key) ? key : null;
}

/**
 * 🌋 メタデータからの最大震度抽出（ベストエフォート）。出典間で
 * キーが一致していない：p2pはmaxScale、wolfxはmaxIntensity、
 * dmdssはmax_intを使う。
 */
export function maxIntensityOf(event: {
  metadata?: Record<string, unknown>;
}): string | null {
  const m = event.metadata ?? {};
  for (const key of ['max_int', 'maxInt', 'maxIntensity', 'maxScale']) {
    const hit = normalizeIntensity(m[key]);
    if (hit) return hit;
  }
  return null;
}

/**
 * 🌋 震度クラスの弱い順。比較と凡例の並びの正本。
 */
export const INTENSITY_ORDER = [
  '1',
  '2',
  '3',
  '4',
  '5-',
  '5+',
  '6-',
  '6+',
  '7',
] as const;

/**
 * 🌋 分布図・Embedの震度色。参照デザインへ統一し、通常カードの
 * INTENSITY_COLORSと同値にする。
 */
export const DISTRIBUTION_COLORS: Record<string, string> = Object.freeze({
  ...INTENSITY_COLORS,
});

/**
 * 🌋 分布図用の震度ラベル。INTENSITY_LABELSと同内容を分布図側で持つ。
 */
export const SCALE_LABEL: Record<string, string> = Object.freeze({
  '1': '1',
  '2': '2',
  '3': '3',
  '4': '4',
  '5-': '5弱',
  '5+': '5強',
  '6-': '6弱',
  '6+': '6強',
  '7': '7',
});

const P2P_CODE_TO_SCALE: Record<number, string> = {
  10: '1',
  20: '2',
  30: '3',
  40: '4',
  45: '5-',
  50: '5+',
  55: '6-',
  60: '6+',
  70: '7',
};

/**
 * 🌊 津波区分（metadata.tsunamiStatus）の日本語表示。
 */
export const TSUNAMI_STATUS_LABEL_JA: Record<string, string> = Object.freeze({
  none: '心配なし',
  unknown: '不明',
  checking: '調査中',
  'non-effective': '若干の海面変動',
  watch: '津波注意報',
  warning: '津波警報',
});

/**
 * ✅ metadata.tsunamiStatusの検証済み区分キー。不正値はnull。
 */
export function tsunamiStatusOf(event: {
  metadata?: Record<string, unknown>;
}): string | null {
  const raw = event.metadata?.tsunamiStatus;
  return typeof raw === 'string' && Object.hasOwn(TSUNAMI_STATUS_LABEL_JA, raw)
    ? raw
    : null;
}

/**
 * 🌋 観測点・細分区域ごとの震度1件分（都道府県・名称・震度クラス）。
 */
export interface IntensityPoint {
  pref: string;
  addr: string;
  /**
   * 🌋 震度クラスキー（"1".."4","5-","5+","6-","6+","7"）。
   */
  scale: string;
  /**
   * 🌋 trueなら市区町村ではなく気象庁の震度観測地域名。
   */
  isArea: boolean;
}

/**
 * 🌋 メタデータから観測点別震度を検証付きで取り出す。
 */
export function intensityPointsOf(event: {
  metadata?: Record<string, unknown>;
}): IntensityPoint[] {
  const raw = event.metadata?.intensityPoints;
  if (!Array.isArray(raw)) return [];
  const out: IntensityPoint[] = [];
  for (const item of raw.slice(0, 2000)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    // 💡 都道府県名・住所は短い地名のはず。長大な文字列は対応付けの
    // 前方一致走査を重くするだけなので、ここで切り捨てる。
    const pref =
      typeof rec.pref === 'string' && rec.pref.length <= 16 ? rec.pref : null;
    const addr =
      typeof rec.addr === 'string' && rec.addr.length <= 64 ? rec.addr : null;
    const scale =
      typeof rec.scale === 'number'
        ? (P2P_CODE_TO_SCALE[rec.scale] ?? null)
        : typeof rec.scale === 'string' && Object.hasOwn(SCALE_LABEL, rec.scale)
          ? rec.scale
          : null;
    if (!pref || !addr || !scale) continue;
    out.push({pref, addr, scale, isArea: rec.isArea === true});
  }
  return out;
}

/**
 * 🌋 震度別観測地点数（弱い順、0件の階級も含む範囲で返す）。
 */
export function intensityCounts(
  points: IntensityPoint[],
): {scale: string; count: number}[] {
  const counts = new Map<string, number>();
  for (const point of points) {
    counts.set(point.scale, (counts.get(point.scale) ?? 0) + 1);
  }
  const present = INTENSITY_ORDER.filter(s => counts.has(s));
  if (!present.length) return [];
  const maxIndex = INTENSITY_ORDER.indexOf(present[present.length - 1]!);
  return INTENSITY_ORDER.slice(0, maxIndex + 1).map(scale => ({
    scale,
    count: counts.get(scale) ?? 0,
  }));
}

/**
 * 🌋 各都道府県の最大震度（embedの「各地の最大震度」用）。
 */
export function maxIntensityByPrefecture(
  points: IntensityPoint[],
): {pref: string; scale: string}[] {
  const best = new Map<string, string>();
  for (const point of points) {
    const current = best.get(point.pref);
    if (
      !current ||
      INTENSITY_ORDER.indexOf(point.scale as (typeof INTENSITY_ORDER)[number]) >
        INTENSITY_ORDER.indexOf(current as (typeof INTENSITY_ORDER)[number])
    ) {
      best.set(point.pref, point.scale);
    }
  }
  return (
    [...best.entries()]
      .map(([pref, scale]) => ({pref, scale}))
      // 🌋 同震度は都道府県名順に固定し、観測点の到着順で Embed の
      // 並びが変わらないようにする（決定的な出力）。
      .sort(
        (a, b) =>
          INTENSITY_ORDER.indexOf(b.scale as (typeof INTENSITY_ORDER)[number]) -
            INTENSITY_ORDER.indexOf(
              a.scale as (typeof INTENSITY_ORDER)[number],
            ) || a.pref.localeCompare(b.pref, 'ja'),
      )
  );
}

/**
 * 🌋 長周期地震動階級（1〜4）の抽出。直接キーと、EEWの
 * areaScales（細分区域ごとのlgFrom/lgTo）の最大値を見る。
 */
export function longPeriodClassOf(event: {
  metadata?: Record<string, unknown>;
}): number | null {
  const m = event.metadata ?? {};
  const direct = [
    m.longPeriodClass,
    m.longPeriodLevel,
    m.lgClass,
    m.maxLgInt,
    m.maxLongPeriodClass,
  ];
  let best: number | null = null;
  const consider = (value: unknown) => {
    const n =
      typeof value === 'number'
        ? value
        : typeof value === 'string'
          ? Number(value)
          : Number.NaN;
    if (Number.isInteger(n) && n >= 1 && n <= 4) {
      best = best === null ? n : Math.max(best, n);
    }
  };
  direct.forEach(consider);
  if (Array.isArray(m.areaScales)) {
    for (const item of m.areaScales.slice(0, 500)) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      consider(rec.lgTo);
      consider(rec.lgFrom);
    }
  }
  return best;
}
