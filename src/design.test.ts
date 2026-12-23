import {describe, test} from 'node:test';

import {expect} from 'expect';
import {DISTRIBUTION_COLORS} from './quake-map.ts';
import {
  damDischargeLabelOf,
  epicenterIconSvg,
  epicenterVariantOf,
  factChips,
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

  test('outage change wins over active/resolved status', () => {
    // ⚡ 集約側は status:'active'|'resolved' と change（差分区分）を
    // 両方持つ。statusを先に読むとchangeが失われ戸数比較で
    // 再判定してしまう（不明が新規になる等）。
    const entries = parseOutageMunicipalities({
      kind: 'power-outage',
      title: '停電情報',
      severity: 'medium',
      metadata: {
        outageMunicipalities: [
          {
            name: '甲市',
            prefecture: '千葉県',
            households: 100,
            previousHouseholds: 50,
            status: 'active',
            change: 'decreased',
          },
          {
            name: '乙市',
            prefecture: '千葉県',
            households: 100,
            previousHouseholds: null,
            status: 'active',
            change: 'unknown',
          },
          {
            name: '丙市',
            prefecture: '千葉県',
            households: 100,
            previousHouseholds: 100,
            status: 'active',
            change: 'new',
          },
          {
            name: '丁市',
            prefecture: '千葉県',
            households: 0,
            previousHouseholds: 100,
            status: 'resolved',
            change: 'recovered',
          },
        ],
      },
    });
    expect(entries.map(e => e.status)).toEqual([
      'decreased',
      'unknown',
      'new',
      'recovered',
    ]);
    expect(
      outageStatusOf({
        households: 100,
        previousHouseholds: null,
        status: 'active',
        change: 'unknown',
      }),
    ).toBe('unknown');
  });

  test('outage card reads companyName/reportedAt and keeps 500 rows', () => {
    const municipalities = Array.from({length: 500}, (_, i) => ({
      name: `対象市${i + 1}`,
      prefecture: '千葉県',
      households: 500 - i,
      previousHouseholds: null,
      status: 'active',
      change: 'ongoing',
    }));
    const event: EventCardInput = {
      kind: 'power-outage',
      title: '停電情報',
      severity: 'high',
      occurredAt: '2026-12-14T00:00:00.000Z',
      metadata: {
        outageMunicipalities: municipalities,
        outageScope: {
          companyName: '東京電力パワーグリッド株式会社',
          totalHouseholds: 125250,
          reportedAt: '2026-12-14T07:15:00.000Z',
        },
      },
    };
    expect(parseOutageMunicipalities(event)).toHaveLength(500);
    const svg = renderEventCardSvg(event);
    expect(svg).toContain('東京電力管内 停電情報');
    expect(svg).toContain('東京電力パワーグリッド株式会社');
    // 🕐 reportedAt（07:15Z = 16:15 JST）を優先する。
    expect(svg).toContain('16:15 現在');
    // ⚡ 500件中7件表示なので「ほか493市区町村」。
    expect(svg).toContain('ほか493市区町村');
  });

  test('typhoon, river and dam metadata reach primary metric and chips', () => {
    const chipsOf = (event: EventCardInput, headline: string) =>
      factChips(event, headline, null, primaryMetricOf(event), true).map(
        c => `${c.label}:${c.value}`,
      );
    // 🌀 中心気圧が主指標でも最大風速・瞬間風速・名前はチップに出る。
    const typhoon: EventCardInput = {
      kind: 'typhoon',
      title: '台風第21号 沖縄県宮古島地方に接近',
      region: '沖縄県宮古島地方',
      severity: 'high',
      metadata: {
        typhoonName: 'モーラコット',
        typhoonNumber: 21,
        centralPressureHpa: 940,
        maxWindSpeedMs: 45,
        maxGustSpeedMs: 65,
      },
    };
    expect(primaryMetricOf(typhoon)?.value).toBe('940hPa');
    expect(chipsOf(typhoon, '台風第21号')).toEqual(
      expect.arrayContaining([
        '台風:モーラコット',
        '最大風速:45m/s',
        '最大瞬間風速:65m/s',
      ]),
    );
    expect(renderEventCardSvg(typhoon)).toContain('最大瞬間風速');
    // 🌊 観測所・河川名・氾濫危険水位がチップに出る。
    const river: EventCardInput = {
      kind: 'river',
      title: '氾濫注意情報 新潟県信濃川',
      region: '新潟県信濃川',
      severity: 'medium',
      metadata: {
        state: '氾濫注意水位超過',
        levelM: 4.82,
        stationName: '長岡',
        riverName: '信濃川',
        floodDangerLevelM: 5.24,
        evacuationJudgmentLevelM: 5.0,
      },
    };
    expect(chipsOf(river, '氾濫注意情報')).toEqual(
      expect.arrayContaining([
        '観測所:信濃川・長岡',
        '氾濫危険水位:5.24m',
        '避難判断水位:5.00m',
      ]),
    );
    // 💡 ダム名・河川名・放流量・貯水位・流入量がチップに出る。
    const dam: EventCardInput = {
      kind: 'dam',
      title: '放流通知 高知県早明浦ダム',
      region: '高知県早明浦ダム',
      severity: 'medium',
      metadata: {
        name: '早明浦ダム',
        stationName: '早明浦ダム',
        riverName: '吉野川',
        storageLevel: 325.4,
        storageRate: 82.5,
        inflow: 120.5,
        outflow: 100.2,
        discharging: true,
      },
    };
    expect(primaryMetricOf(dam)?.value).toBe('82.5%');
    expect(chipsOf(dam, '放流通知')).toEqual(
      expect.arrayContaining([
        'ダム:吉野川・早明浦',
        '放流量:100.2m³/s',
        '貯水位:325.4m',
        '流入量:120.5m³/s',
      ]),
    );
  });

  test('road restriction metadata reaches primary metric and chips', () => {
    const chipsOf = (event: EventCardInput, headline: string) =>
      factChips(event, headline, null, primaryMetricOf(event), true).map(
        c => `${c.label}:${c.value}`,
      );
    // 🚧 規制種別が主指標、残り7項目がチップ。延長は渋滞長と
    // 表示しない。互換キーより構造化キーを優先する。
    const road: EventCardInput = {
      kind: 'road-closure',
      title: '国道230号 通行止め 北海道札幌市',
      region: '北海道札幌市',
      severity: 'low',
      latitude: 43.06,
      longitude: 141.35,
      metadata: {
        prefecture: '北海道',
        roadName: '国道230号',
        roadSection: '札幌市〜定山渓',
        roadSectionStart: '札幌市',
        roadSectionEnd: '定山渓',
        roadCause: '土砂崩れ',
        roadDirection: '上下線',
        roadRestrictionType: '全面通行止め',
        roadCategory: '国道',
        roadSectionLengthKm: 12.3,
        restrictionStartedAt: '2026-12-12T09:00:00+09:00',
        restrictionScheduledEndAt: '2026-12-13T17:00:00+09:00',
        section: '互換区間',
        cause: '互換原因',
      },
    };
    expect(primaryMetricOf(road)).toMatchObject({
      label: '規制種別',
      value: '全面通行止め',
    });
    expect(chipsOf(road, '国道230号')).toEqual([
      '路線:国道230号',
      '区間:札幌市〜定山渓',
      '方向:上下線',
      '原因:土砂崩れ',
      '規制延長:12.3km',
      '開始:12月12日 09:00',
      '解除予定:12月13日 17:00',
    ]);
    const svg = renderEventCardSvg(road);
    for (const text of [
      '全面通行止め',
      '札幌市〜定山渓',
      '規制延長',
      '12.3km',
      '解除予定',
    ]) {
      expect(svg).toContain(text);
    }
    expect(svg).not.toContain('渋滞長');
    // 🚧 null項目はチップを作らず、区間は始点〜終点、原因は
    // 互換キーで補う。不正な日時・0の延長も出さない。
    const sparse: EventCardInput = {
      kind: 'traffic-anomaly',
      title: '交通異常 東名阪自動車道',
      region: '愛知県名古屋市',
      severity: 'low',
      metadata: {
        roadName: '東名阪自動車道',
        roadSection: null,
        roadSectionStart: '名古屋IC',
        roadSectionEnd: '蟹江IC',
        roadCause: null,
        cause: '事故',
        roadDirection: null,
        roadRestrictionType: '車線規制',
        roadSectionLengthKm: 0,
        restrictionStartedAt: 'not-a-date',
        restrictionScheduledEndAt: null,
      },
    };
    expect(primaryMetricOf(sparse)?.value).toBe('車線規制');
    expect(chipsOf(sparse, '交通異常')).toEqual([
      '路線:東名阪自動車道',
      '区間:名古屋IC〜蟹江IC',
      '原因:事故',
    ]);
    // 🚧 解除済みカードでは継続中の諸元チップを出さない。
    const closed: EventCardInput = {...road, status: 'resolved'};
    expect(primaryMetricOf(closed)?.value).toBe('解除');
    expect(chipsOf(closed, '規制解除')).toEqual(['地域:北海道札幌市']);
  });

  test('dam discharge unknown is not asserted as no discharge', () => {
    // 💡 取り込み側は放流量不明でも discharging:false を入れる。
    expect(damDischargeLabelOf({discharging: false, outflow: null})).toBe(
      '放流状況不明',
    );
    expect(damDischargeLabelOf({discharging: false})).toBe('放流状況不明');
    expect(damDischargeLabelOf({discharging: false, outflow: 0})).toBe(
      '放流なし',
    );
    expect(damDischargeLabelOf({discharging: true, outflow: null})).toBe(
      '放流中',
    );
    expect(damDischargeLabelOf({})).toBeNull();
    const unknown: EventCardInput = {
      kind: 'dam',
      title: 'ダム情報',
      severity: 'info',
      metadata: {discharging: false, outflow: null, storageRate: null},
    };
    expect(primaryMetricOf(unknown)).toMatchObject({
      label: '放流状況',
      value: '放流状況不明',
    });
    const svg = renderEventCardSvg({
      ...unknown,
      metadata: {
        name: '早明浦ダム',
        riverName: '吉野川',
        storageRate: 82.5,
        inflow: 120.5,
        outflow: null,
        discharging: false,
      },
    });
    expect(svg).toContain('放流状況不明');
    expect(svg).not.toContain('放流なし');
  });
});
