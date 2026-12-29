import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { buildLayers, buildMarkers, displayAmount, snapIndex, type ChartGroup } from './src/chartData';
import { Lists } from './src/components/Lists';
import { layerColor, ProjectionChart } from './src/components/ProjectionChart';
import { formatCurrency, formatMonth, toYearMonth } from './src/format';
import { project } from './src/projection';
import { samplePlan } from './src/sampleData';
import { ASSET_GROUP_STYLE, C, DEBT_GROUP_STYLE } from './src/theme';

const RANGES = [1, 5, 10, 30];
const GROUP_STYLE = { ...ASSET_GROUP_STYLE, ...DEBT_GROUP_STYLE };

export default function App() {
  const [start] = useState(() => toYearMonth(new Date()));
  const plan = useMemo(() => samplePlan(start), [start]);
  const projection = useMemo(() => project(plan, start, Math.max(...RANGES) * 12), [plan, start]);

  const [range, setRange] = useState(10);
  const [todaysDollars, setTodaysDollars] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);
  const [splitGroup, setSplitGroup] = useState<ChartGroup | null>(null);
  const { height } = useWindowDimensions();

  const points = useMemo(() => projection.points.slice(0, range * 12 + 1), [projection, range]);
  const layers = useMemo(() => buildLayers(plan, points, splitGroup, todaysDollars), [plan, points, splitGroup, todaysDollars]);
  const net = useMemo(() => points.map((p) => displayAmount(p.net, p, todaysDollars)), [points, todaysDollars]);
  const markers = useMemo(() => buildMarkers(plan, projection), [plan, projection]);

  const today = projection.points[0];
  const point = projection.points[selected ?? 0];
  const runsOut = projection.cashRunsOutIndex;
  const [startYear, startMonth] = start.split('-').map(Number);
  const events = selected === null ? [] : markers.filter((m) => m.index === selected);

  const pickRange = (years: number) => {
    setRange(years);
    if (selected !== null && selected > years * 12) setSelected(null);
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar style="light" />
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <View>
              <Text style={styles.caption}>Net position today</Text>
              <Text style={styles.today}>{formatCurrency(today.net)}</Text>
            </View>
            {selected !== null && (
              <View style={styles.projected}>
                <Text style={styles.projectedCaption}>Projected, {formatMonth(point.month)}</Text>
                <Text style={styles.projectedValue}>{formatCurrency(displayAmount(point.net, point, todaysDollars))}</Text>
                <Pressable onPress={() => setSelected(null)} accessibilityRole="button" hitSlop={12}>
                  <Text style={styles.link}>Back to today</Text>
                </Pressable>
              </View>
            )}
          </View>
          {runsOut !== null && (
            <Pressable onPress={() => { setRange(Math.max(...RANGES)); setSelected(runsOut); }}>
              <Text style={styles.warning}>Cash runs out in {formatMonth(projection.points[runsOut].month)}</Text>
            </Pressable>
          )}

          <ProjectionChart
            layers={layers}
            net={net}
            markers={markers}
            cashRunsOutIndex={runsOut}
            startYear={startYear}
            startMonth={startMonth}
            height={Math.max(260, Math.round(height * 0.48))}
            selected={selected}
            onScrub={(index) => setSelected(snapIndex(index, range) || null)}
            onPickMarker={(index) => setSelected(index)}
          />
          <Text style={styles.eventText}>{events.map((e) => e.label).join(' · ') || ' '}</Text>

          <View style={styles.controls}>
            <View style={styles.ranges}>
              {RANGES.map((years) => (
                <Pressable
                  key={years}
                  onPress={() => pickRange(years)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: years === range }}
                  style={[styles.range, years === range && styles.rangeActive]}
                >
                  <Text style={styles.rangeText}>{years}y</Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.switchRow}>
              <Text style={styles.caption}>Today’s dollars</Text>
              <Switch
                value={todaysDollars}
                onValueChange={setTodaysDollars}
                trackColor={{ false: C.border, true: C.projected }}
                thumbColor={C.text}
                accessibilityLabel="Today’s dollars"
              />
            </View>
          </View>

          <View style={styles.legend}>
            {layers.map((layer) => {
              const { color, opacity } = layerColor(layer);
              const group = layer.group;
              return (
                <Pressable
                  key={layer.key}
                  disabled={group === 'shortfall'}
                  onPress={() => group !== 'shortfall' && setSplitGroup(splitGroup === group ? null : group)}
                  accessibilityRole="button"
                  style={styles.chip}
                >
                  <View style={[styles.swatch, { backgroundColor: color, opacity }]} />
                  <Text style={styles.chipText}>
                    {layer.itemName ?? (group === 'shortfall' ? 'Shortfall' : GROUP_STYLE[group].label)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Lists plan={plan} projection={projection} point={point} todaysDollars={todaysDollars} />
          <Text style={styles.footnote}>Sample data. Entering your own figures comes next.</Text>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 16, paddingBottom: 48 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', minHeight: 76 },
  caption: { color: C.textMuted, fontSize: 13 },
  today: { color: C.text, fontSize: 22, fontWeight: '600' },
  projected: { alignItems: 'flex-end' },
  projectedCaption: { color: C.projected, fontSize: 13 },
  projectedValue: { color: C.projected, fontSize: 28, fontWeight: '700' },
  link: { color: C.textMuted, fontSize: 13, textDecorationLine: 'underline' },
  warning: { color: C.danger, fontSize: 15, fontWeight: '700', marginBottom: 8 },
  eventText: { color: C.projected, fontSize: 13, textAlign: 'center', marginTop: 4 },
  controls: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 4 },
  ranges: { flexDirection: 'row', backgroundColor: C.surface, borderRadius: 8, padding: 2 },
  range: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 6 },
  rangeActive: { backgroundColor: C.surfaceRaised },
  rangeText: { color: C.text, fontSize: 14 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.surface, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  chipText: { color: C.text, fontSize: 13 },
  footnote: { color: C.textMuted, fontSize: 12, textAlign: 'center', marginTop: 32 },
});
