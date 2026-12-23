import {
  INTENSITY_COLORS,
  INTENSITY_MINI_COLORS,
  INTENSITY_MINI_TEXT_COLORS,
  INTENSITY_TEXT_COLORS,
  LONG_PERIOD_COLORS,
  LONG_PERIOD_TEXT_COLORS,
  normalizeIntensity,
  VOLCANO_LEVEL_COLORS,
  VOLCANO_LEVEL_TEXT_COLORS,
} from './intensity.ts';
import {escapeXml} from './text.ts';

/**
 * 🎨 参照デザインのアイコン描画ヘルパー（SVG断片生成）。
 * 震度・震源・長周期・噴火警戒レベルの見た目をここに集約し、
 * 速報カード・地図凡例・分布図バッジで同じ形を使う。
 */

// 💡 座標・寸法の丸め（SVG容量と決定的出力を保つ）。
function n(value: number): string {
  return Number.isFinite(value) ? value.toFixed(1).replace(/\.0$/, '') : '0';
}

// 💡 アイコン寸法の検証（有限・正の範囲へ収める）。
function sizeOf(value: number, fallback: number): number {
  return Number.isFinite(value) && value > 0
    ? Math.min(512, Math.max(8, value))
    : fallback;
}

// 💡 1〜上限の整数レベルだけを通す。
function levelOf(value: unknown, max: number): number | null {
  const num =
    typeof value === 'number'
      ? value
      : typeof value === 'string'
        ? Number(value)
        : Number.NaN;
  return Number.isInteger(num) && num >= 1 && num <= max ? num : null;
}

/**
 * 🌋 震度アイコンの配置指定。
 */
export interface IntensityIconOptions {
  x: number;
  y: number;
  size: number;
  /**
   * 🖼️ 横幅だけ変えたい凡例セル用（省略時はsize）。
   */
  width?: number;
  /**
   * 🖼️ 高さだけ変えたい凡例セル用（省略時はsize）。
   */
  height?: number;
  variant?: 'square' | 'mini';
}

/**
 * 🌋 震度アイコン（四角／丸mini）。不正な震度は空文字。
 */
export function intensityIconSvg(
  scale: string | number | null | undefined,
  opts: IntensityIconOptions,
): string {
  const key = normalizeIntensity(scale);
  if (!key) return '';
  const w = sizeOf(opts.width ?? opts.size, 36);
  const h = sizeOf(opts.height ?? opts.size, 36);
  const x = Number.isFinite(opts.x) ? opts.x : 0;
  const y = Number.isFinite(opts.y) ? opts.y : 0;
  const mini = opts.variant === 'mini';
  const color = mini ? INTENSITY_MINI_COLORS[key]! : INTENSITY_COLORS[key]!;
  const fg = mini
    ? INTENSITY_MINI_TEXT_COLORS[key]!
    : INTENSITY_TEXT_COLORS[key]!;
  // 🖼️ 小さいアイコンでも文字は16px未満にしない（サムネイル可読性）。
  const font = Math.max(16, Math.round(Math.min(w, h) * 0.46));
  const shape = mini
    ? `<circle cx="${n(x + w / 2)}" cy="${n(y + h / 2)}" ` +
      `r="${n(Math.min(w, h) / 2 - 1)}" fill="${color}"` +
      (key === '7' ? ' stroke="#E03030" stroke-width="3"' : '') +
      '/>'
    : `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" ` +
      `rx="${n(Math.min(10, h * 0.22))}" fill="${color}" ` +
      'stroke="#0a0a0c" stroke-width="1"/>';
  return (
    shape +
    `<text x="${n(x + w / 2)}" y="${n(y + h / 2)}" font-size="${font}" ` +
    'font-weight="bold" text-anchor="middle" dominant-baseline="central" ' +
    `fill="${fg}">${escapeXml(key)}</text>`
  );
}

/**
 * 🌋 丸型mini震度アイコン。
 */
export function intensityMiniIconSvg(
  scale: string | number | null | undefined,
  opts: Omit<IntensityIconOptions, 'variant'>,
): string {
  return intensityIconSvg(scale, {...opts, variant: 'mini'});
}

/**
 * 🌋 震源マーカーの種類（通常／発光／仮想／テスト）。
 */
export type EpicenterIconVariant =
  'epicenter' | 'destination' | 'virtual' | 'test';

/**
 * 🌋 震源アイコン（赤×淡黄縁／発光／ピンク輪／青輪）。
 */
export function epicenterIconSvg(
  variant: EpicenterIconVariant,
  opts: {x: number; y: number; size: number},
): string {
  const size = sizeOf(opts.size, 36);
  const cx = (Number.isFinite(opts.x) ? opts.x : 0) + size / 2;
  const cy = (Number.isFinite(opts.y) ? opts.y : 0) + size / 2;
  if (variant === 'virtual' || variant === 'test') {
    const color = variant === 'virtual' ? '#FF9A9A' : '#60B0F0';
    const glow = variant === 'virtual' ? '#FFD0D0' : '#BFE2FF';
    return (
      `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(size * 0.34)}" fill="none" ` +
      `stroke="${glow}" stroke-width="${n(size * 0.2)}" stroke-opacity="0.55"/>` +
      `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(size * 0.34)}" fill="none" ` +
      `stroke="${color}" stroke-width="${n(Math.max(3, size * 0.09))}"/>`
    );
  }
  const half = size * 0.32;
  const cross = (width: number, color: string, opacity = 1) =>
    `<g stroke="${color}" stroke-width="${n(width)}" ` +
    `stroke-linecap="round" stroke-opacity="${opacity}">` +
    `<line x1="${n(cx - half)}" y1="${n(cy - half)}" x2="${n(cx + half)}" y2="${n(cy + half)}"/>` +
    `<line x1="${n(cx - half)}" y1="${n(cy + half)}" x2="${n(cx + half)}" y2="${n(cy - half)}"/></g>`;
  if (variant === 'destination') {
    return (
      cross(size * 0.34, '#FFD0D0', 0.65) +
      cross(size * 0.17, '#FFF0B0') +
      cross(size * 0.12, '#E02020')
    );
  }
  return cross(size * 0.24, '#FFF0B0') + cross(size * 0.14, '#E02020');
}

/**
 * 🌋 長周期地震動階級アイコン（1〜4）。範囲外は空文字。
 */
export function longPeriodIconSvg(
  level: number | string | null | undefined,
  opts: {x: number; y: number; size: number},
): string {
  const lv = levelOf(level, 4);
  if (lv === null) return '';
  const size = sizeOf(opts.size, 36);
  const x = Number.isFinite(opts.x) ? opts.x : 0;
  const y = Number.isFinite(opts.y) ? opts.y : 0;
  const color = LONG_PERIOD_COLORS[String(lv)]!;
  const fg = LONG_PERIOD_TEXT_COLORS[String(lv)]!;
  const font = Math.max(16, Math.round(size * 0.5));
  return (
    `<rect x="${n(x)}" y="${n(y)}" width="${n(size)}" height="${n(size)}" ` +
    `rx="${n(Math.min(10, size * 0.22))}" fill="${color}" ` +
    'stroke="#0a0a0c" stroke-width="1"/>' +
    `<text x="${n(x + size / 2)}" y="${n(y + size / 2)}" font-size="${font}" ` +
    'font-weight="bold" text-anchor="middle" dominant-baseline="central" ' +
    `fill="${fg}">${lv}</text>`
  );
}

/**
 * 🌋 火山ピクトグラム（噴煙＋火口の山影）。白素材の代替として
 * pill内へ数字と並べて描く。
 */
export function volcanoPictogramSvg(
  cx: number,
  cy: number,
  width: number,
  fill: string,
): string {
  const s = width / 100;
  const px = (vx: number) => n(cx + (vx - 50) * s);
  const py = (vy: number) => n(cy + (vy - 50) * s);
  const circle = (vx: number, vy: number, r: number) =>
    `<circle cx="${px(vx)}" cy="${py(vy)}" r="${n(r * s)}" fill="${fill}"/>`;
  const mountain =
    `M${px(8)} ${py(88)} L${px(38)} ${py(40)} L${px(46)} ${py(50)} ` +
    `L${px(54)} ${py(50)} L${px(62)} ${py(40)} L${px(92)} ${py(88)} Z`;
  return (
    circle(50, 18, 11) +
    circle(36, 27, 7.5) +
    circle(64, 27, 7.5) +
    `<path d="${mountain}" fill="${fill}"/>`
  );
}

/**
 * 🌋 噴火警戒レベルpill（背景色＋ピクトグラム＋数字、
 * 幅があればラベル付き）。
 */
export function volcanoLevelIconSvg(
  level: number | string | null | undefined,
  opts: {x: number; y: number; width: number; height?: number},
): string {
  const lv = levelOf(level, 5);
  if (lv === null) return '';
  const w = sizeOf(opts.width, 120);
  const h = sizeOf(opts.height ?? Math.max(32, w * 0.36), 40);
  const x = Number.isFinite(opts.x) ? opts.x : 0;
  const y = Number.isFinite(opts.y) ? opts.y : 0;
  const color = VOLCANO_LEVEL_COLORS[String(lv)]!;
  const fg = VOLCANO_LEVEL_TEXT_COLORS[String(lv)]!;
  const wide = w >= 150;
  const label = wide ? `噴火警戒レベル ${lv}` : String(lv);
  const font = Math.max(16, Math.round(h * (wide ? 0.42 : 0.58)));
  const iconW = h * 0.92;
  const textX = wide ? x + w / 2 + iconW * 0.42 : x + w / 2 + iconW * 0.34;
  const iconX = wide ? x + iconW * 0.72 : x + w / 2 - iconW * 0.52;
  return (
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" ` +
    `rx="${n(Math.min(12, h * 0.3))}" fill="${color}" ` +
    'stroke="#0a0a0c" stroke-width="1"/>' +
    volcanoPictogramSvg(iconX, y + h / 2, iconW, fg) +
    `<text x="${n(textX)}" y="${n(y + h / 2)}" font-size="${font}" ` +
    'font-weight="bold" text-anchor="middle" dominant-baseline="central" ' +
    `fill="${fg}">${escapeXml(label)}</text>`
  );
}

/**
 * 🌋 イベントから震源アイコンの種類を決める。テスト・仮想震源の
 * 明示指定を優先し、EEWは発光するdestination、それ以外は通常。
 */
export function epicenterVariantOf(event: {
  kind?: string;
  title?: string | null;
  metadata?: Record<string, unknown>;
}): EpicenterIconVariant {
  const m = event.metadata ?? {};
  if (
    m.test === true ||
    m.isTest === true ||
    (typeof event.title === 'string' && event.title.includes('テスト'))
  ) {
    return 'test';
  }
  if (
    m.virtual === true ||
    m.isVirtual === true ||
    m.virtualEpicenter === true ||
    m.epicenterType === 'virtual'
  ) {
    return 'virtual';
  }
  if (event.kind === 'eew') return 'destination';
  return 'epicenter';
}
