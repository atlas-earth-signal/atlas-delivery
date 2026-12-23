import {describe, test} from 'node:test';

import {expect} from 'expect';
import {DISTRIBUTION_COLORS} from './quake-map.ts';
import {
  epicenterIconSvg,
  epicenterVariantOf,
  FLASH_IMAGE_KINDS,
  INTENSITY_COLORS,
  INTENSITY_MINI_COLORS,
  intensityIconSvg,
  intensityMiniIconSvg,
  KIND_ACCENT_COLORS,
  KIND_ENGLISH_LABELS,
  LONG_PERIOD_COLORS,
  longPeriodClassOf,
  longPeriodIconSvg,
  OUTAGE_COLORS,
  outageColorForHouseholds,
  outageStatusOf,
  parseOutageMunicipalities,
  primaryMetricOf,
  renderEventCardSvg,
  VOLCANO_LEVEL_COLORS,
  volcanoLevelIconSvg,
  type EventCardInput,
} from './image.ts';

/**
 * 🎨 参照デザイン取り込み（パレット・アイコン・停電カード・全種別）。
 */
describe('reference design', () => {
  test('palettes match the reference and distribution shares intensity', () => {
    expect(DISTRIBUTION_COLORS).toEqual(INTENSITY_COLORS);
    expect(INTENSITY_MINI_COLORS).toEqual({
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
    expect(LONG_PERIOD_COLORS).toEqual({
      '1': '#2080E0',
      '2': '#FFD000',
      '3': '#F03000',
      '4': '#900020',
    });
    expect(VOLCANO_LEVEL_COLORS).toEqual({
      '1': '#E0E0E0',
      '2': '#F0D020',
      '3': '#D09050',
      '4': '#E03020',
      '5': '#6010A0',
    });
    expect(outageColorForHouseholds(50)).toBe(OUTAGE_COLORS.under100);
    expect(outageColorForHouseholds(100)).toBe(OUTAGE_COLORS.over100);
    expect(outageColorForHouseholds(1000)).toBe(OUTAGE_COLORS.over1000);
    expect(outageColorForHouseholds(10000)).toBe(OUTAGE_COLORS.over10000);
    expect(outageColorForHouseholds(5000, true)).toBe(OUTAGE_COLORS.recovered);
  });

  test('icon helpers render reference colours and readable text', () => {
    const square4 = intensityIconSvg('4', {x: 0, y: 0, size: 40});
    expect(square4).toContain('fill="#FFFF60"');
    expect(square4).toContain('fill="#111111"');
    const mini7 = intensityMiniIconSvg('7', {x: 0, y: 0, size: 34});
    expect(mini7).toContain('fill="#111111"');
    expect(mini7).toContain('stroke="#E03030"');
    expect(mini7).toContain('fill="#FFE600"');
    expect(intensityIconSvg('不明', {x: 0, y: 0, size: 40})).toBe('');
    expect(epicenterIconSvg('epicenter', {x: 0, y: 0, size: 40})).toContain(
      '#FFF0B0',
    );
    expect(epicenterIconSvg('virtual', {x: 0, y: 0, size: 40})).toContain(
      '#FF9A9A',
    );
    expect(epicenterIconSvg('test', {x: 0, y: 0, size: 40})).toContain(
      '#60B0F0',
    );
    expect(epicenterVariantOf({kind: 'eew'})).toBe('destination');
    expect(epicenterVariantOf({kind: 'quake', title: 'テスト地震'})).toBe(
      'test',
    );
    expect(longPeriodIconSvg(3, {x: 0, y: 0, size: 40})).toContain(
      'fill="#F03000"',
    );
    expect(longPeriodIconSvg(9, {x: 0, y: 0, size: 40})).toBe('');
    const volcano1 = volcanoLevelIconSvg(1, {x: 0, y: 0, width: 160});
    expect(volcano1).toContain('fill="#E0E0E0"');
    expect(volcano1).toContain('fill="#111111"');
    expect(volcano1).toContain('噴火警戒レベル 1');
  });

  test('long period class comes from areaScales maximum', () => {
    expect(
      longPeriodClassOf({
        metadata: {
          areaScales: [
            {lgFrom: 1, lgTo: 2},
            {lgFrom: 2, lgTo: 3},
          ],
        },
      }),
    ).toBe(3);
    expect(longPeriodClassOf({metadata: {}})).toBeNull();
  });

  test('outage municipalities parse both metadata shapes and statuses', () => {
    const base: EventCardInput = {
      kind: 'power-outage',
      title: '停電情報 関西電力',
      severity: 'medium',
      occurredAt: '2026-12-14T07:15:00.000Z',
    };
    const entries = parseOutageMunicipalities({
      ...base,
      metadata: {
        outageMunicipalities: [
          {
            name: '舞鶴市',
            prefecture: '京都府',
            households: 4970,
            previousHouseholds: 43560,
          },
          {name: '福知山市', prefecture: '京都府', households: 0},
          {
            name: '綾部市',
            prefecture: '京都府',
            households: 3200,
            status: 'recovered',
          },
          {name: '宮津市', prefecture: '京都府', households: 950},
        ],
      },
    });
    expect(entries.map(e => e.status)).toEqual([
      'decreased',
      'recovered',
      'recovered',
      'new',
    ]);
    const scoped = parseOutageMunicipalities({
      ...base,
      metadata: {
        outageScope: {
          operator: '関西電力送配電株式会社',
          municipalities: [
            {name: '舞鶴市', prefecture: '京都府', households: 4970},
          ],
        },
      },
    });
    expect(scoped[0]?.name).toBe('舞鶴市');
    expect(outageStatusOf({households: 10, previousHouseholds: 5})).toBe(
      'increased',
    );
    expect(outageStatusOf({households: 10, previousHouseholds: 10})).toBe(
      'ongoing',
    );
  });

  test('outage card renders reference layout with total and badges', () => {
    const svg = renderEventCardSvg({
      kind: 'power-outage',
      title: '停電情報 関西電力送配電株式会社',
      severity: 'high',
      occurredAt: '2026-12-14T07:15:00.000Z',
      metadata: {
        operator: '関西電力送配電株式会社',
        outageMunicipalities: [
          {
            name: '舞鶴市',
            prefecture: '京都府',
            households: 4970,
            previousHouseholds: 43560,
          },
          {name: '福知山市', prefecture: '京都府', households: 0},
          {name: '綾部市', prefecture: '京都府', households: 0},
          {name: '宮津市', prefecture: '京都府', households: 0},
        ],
      },
    });
    expect(svg).toContain('関西電力管内 停電情報');
    expect(svg).toContain('関西電力送配電株式会社');
    expect(svg).toContain('4,970軒');
    expect(svg).toContain('Households');
    expect(svg).toContain('減少');
    expect(svg).toContain('復旧');
    expect(svg).toContain('atlas-outage-recovered');
    expect(svg).toContain('fill="#0a0a0c"');
  });

  test('all 34 kinds render with accent colour and English label', () => {
    const kinds = Object.keys(KIND_ENGLISH_LABELS);
    expect(kinds.length).toBe(34);
    expect(Object.keys(KIND_ACCENT_COLORS).length).toBe(34);
    for (const kind of kinds) {
      const svg = renderEventCardSvg({
        kind: kind as EventCardInput['kind'],
        title: `テスト ${kind}`,
        body: '今後の情報に注意してください。',
        region: '東京都',
        severity: 'medium',
        latitude: 35.68,
        longitude: 139.69,
        occurredAt: '2026-12-12T05:05:00.000Z',
        metadata: {level: 3, households: 100},
      });
      expect(svg).toContain('fill="#0a0a0c"');
      // 🎨 種別色アクセント（上帯・チップ）が入る。
      expect(svg).toContain(KIND_ACCENT_COLORS[kind as never]);
    }
    // 🖼️ 画像添付も全34種別が対象。
    expect([...FLASH_IMAGE_KINDS].sort()).toEqual([...kinds].sort());
  });

  test('primary metrics cover typhoon, heat, river and other kinds', () => {
    const metric = (event: EventCardInput) => primaryMetricOf(event);
    expect(
      metric({
        kind: 'typhoon',
        title: '台風',
        severity: 'high',
        metadata: {centralPressureHpa: 950},
      })?.value,
    ).toBe('950hPa');
    expect(
      metric({
        kind: 'heat',
        title: '熱中症',
        severity: 'medium',
        metadata: {maxWbgt: 33},
      })?.label,
    ).toContain('WBGT');
    expect(
      metric({
        kind: 'river',
        title: '河川',
        severity: 'medium',
        metadata: {levelM: 3.25},
      })?.value,
    ).toBe('3.25m');
    expect(
      metric({
        kind: 'wave',
        title: '波浪',
        severity: 'medium',
        metadata: {waveHeightM: 4.5},
      })?.value,
    ).toBe('4.5m');
    expect(
      metric({
        kind: 'volcano',
        title: '火山',
        severity: 'high',
        metadata: {level: 1},
      })?.color,
    ).toBe('#E0E0E0');
  });
});
