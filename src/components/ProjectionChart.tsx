import { useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import type { Layer, Marker } from '../chartData';
import { formatCompact } from '../format';
import { ASSET_GROUP_STYLE, C, DEBT_GROUP_STYLE, SPLIT_SHADES } from '../theme';

const PAD = { top: 10, right: 12, bottom: 34, left: 48 };
const MARKER_HIT = 14;
// SVG text on web falls back to a serif font unless told otherwise.
const AXIS_FONT = Platform.select({ web: 'system-ui, sans-serif', default: undefined });

export function layerColor(layer: Pick<Layer, 'group' | 'shade'>): { color: string; opacity: number } {
  const color =
    layer.group === 'shortfall'
      ? C.danger
      : { ...ASSET_GROUP_STYLE, ...DEBT_GROUP_STYLE }[layer.group].color;
  return { color, opacity: SPLIT_SHADES[layer.shade % SPLIT_SHADES.length] };
}

/** A round step that gives about four gridlines. */
function niceStep(span: number): number {
  const rough = span / 4 || 1;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  return ([1, 2, 2.5, 5, 10].find((m) => m * magnitude >= rough) ?? 10) * magnitude;
}

interface Props {
  layers: Layer[];
  net: number[];
  markers: Marker[];
  cashRunsOutIndex: number | null;
  startYear: number;
  startMonth: number;
  height: number;
  selected: number | null;
  onScrub: (index: number) => void;
  onPickMarker: (index: number) => void;
}

export function ProjectionChart(props: Props) {
  const { layers, net, markers, cashRunsOutIndex, height, selected } = props;
  const [width, setWidth] = useState(0);

  const last = net.length - 1;
  const plotWidth = Math.max(0, width - PAD.left - PAD.right);
  const plotHeight = height - PAD.top - PAD.bottom;

  const stacked = useMemo(() => {
    const totals = { asset: net.map(() => 0), debt: net.map(() => 0) };
    const bands = layers.map((layer) => {
      const sign = layer.side === 'asset' ? 1 : -1;
      const from = totals[layer.side].slice();
      const to = from.map((base, i) => base + sign * layer.values[i]);
      totals[layer.side] = to;
      return { layer, from, to };
    });
    return { bands, max: Math.max(0, ...totals.asset), min: Math.min(0, ...totals.debt, ...net) };
  }, [layers, net]);

  // A little headroom, without rounding the range out to whole gridlines.
  const headroom = (stacked.max - stacked.min) * 0.05;
  const top = stacked.max + headroom;
  const bottom = stacked.min - (stacked.min < 0 ? headroom : 0);
  const step = niceStep(top - bottom);

  const x = (index: number) => PAD.left + (index / last) * plotWidth;
  const y = (value: number) => PAD.top + ((top - value) / (top - bottom || 1)) * plotHeight;
  const line = (values: number[]) => values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);

  const gridValues: number[] = [];
  for (let v = Math.ceil(bottom / step) * step; v <= top; v += step) gridValues.push(v);

  const years = last / 12;
  const yearStep = years <= 5 ? 1 : years <= 10 ? 2 : 5;
  const yearTicks: { index: number; year: number }[] = [];
  for (let year = props.startYear + 1; ; year++) {
    const index = (year - props.startYear) * 12 - (props.startMonth - 1);
    if (index > last) break;
    if ((year - props.startYear - 1) % yearStep === 0) yearTicks.push({ index, year });
  }

  const visibleMarkers = markers.filter((m) => m.index <= last);

  // Kept in a ref so the responder is created once and never dropped mid-drag.
  const latest = useRef({ ...props, plotWidth, last, visibleMarkers });
  latest.current = { ...props, plotWidth, last, visibleMarkers };

  const responder = useMemo(() => {
    let startX = 0;
    let startY = 0;
    let scrubbing = false;
    const indexAt = (px: number) => {
      const { plotWidth: w, last: n } = latest.current;
      return Math.min(n, Math.max(0, ((px - PAD.left) / (w || 1)) * n));
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      // Let a vertical swipe scroll the page; keep a horizontal drag.
      onPanResponderTerminationRequest: () => !scrubbing,
      onPanResponderGrant: (event) => {
        startX = event.nativeEvent.locationX;
        startY = event.nativeEvent.locationY;
        scrubbing = false;
      },
      onPanResponderMove: (_, gesture) => {
        scrubbing ||= Math.abs(gesture.dx) > 6 && Math.abs(gesture.dx) > Math.abs(gesture.dy);
        if (scrubbing) latest.current.onScrub(indexAt(startX + gesture.dx));
      },
      onPanResponderRelease: (_, gesture) => {
        if (scrubbing || Math.abs(gesture.dx) > 6 || Math.abs(gesture.dy) > 6) return;
        const { height: h, visibleMarkers: shown, plotWidth: w, last: n } = latest.current;
        if (startY > h - PAD.bottom) {
          const px = (index: number) => PAD.left + (index / n) * w;
          const nearest = [...shown].sort((a, b) => Math.abs(px(a.index) - startX) - Math.abs(px(b.index) - startX))[0];
          if (nearest && Math.abs(px(nearest.index) - startX) <= MARKER_HIT) {
            latest.current.onPickMarker(nearest.index);
            return;
          }
        }
        latest.current.onScrub(indexAt(startX));
      },
    });
  }, []);

  return (
    <View style={{ height }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <Svg width={width} height={height}>
          {gridValues.map((v) => (
            <Line key={v} x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} stroke={C.border} strokeWidth={1} />
          ))}
          {stacked.bands.map(({ layer, from, to }) => {
            const { color, opacity } = layerColor(layer);
            const d = `M${line(to).join('L')}L${line(from).reverse().join('L')}Z`;
            return <Path key={layer.key} d={d} fill={color} fillOpacity={opacity} />;
          })}
          {cashRunsOutIndex !== null && cashRunsOutIndex <= last && (
            <Rect
              x={x(cashRunsOutIndex)}
              y={PAD.top}
              width={x(last) - x(cashRunsOutIndex)}
              height={plotHeight}
              fill={C.dangerBand}
            />
          )}
          <Line x1={PAD.left} x2={width - PAD.right} y1={y(0)} y2={y(0)} stroke={C.textMuted} strokeWidth={1} />
          <Path d={`M${line(net).join('L')}`} stroke={C.net} strokeWidth={2.5} fill="none" />
          {gridValues.map((v) => (
            <SvgText key={v} x={PAD.left - 6} y={y(v) + 4} fill={C.textMuted} fontSize={11} fontFamily={AXIS_FONT} textAnchor="end">
              {formatCompact(v)}
            </SvgText>
          ))}
          {yearTicks.map(({ index, year }) => (
            <SvgText key={year} x={x(index)} y={height - 4} fill={C.textMuted} fontSize={11} fontFamily={AXIS_FONT} textAnchor="middle">
              {year}
            </SvgText>
          ))}
          {visibleMarkers.map((m) => (
            <Circle
              key={`${m.label}-${m.index}`}
              cx={x(m.index)}
              cy={height - PAD.bottom + 10}
              r={4.5}
              fill={m.index === selected ? C.projected : C.textMuted}
            />
          ))}
          {selected !== null && selected <= last && (
            <>
              <Line x1={x(selected)} x2={x(selected)} y1={PAD.top} y2={height - PAD.bottom} stroke={C.projected} strokeWidth={1.5} />
              <Circle cx={x(selected)} cy={y(net[selected])} r={5} fill={C.projected} />
            </>
          )}
        </Svg>
      )}
      {/* A childless overlay, so touch positions are relative to the whole chart. */}
      <View style={[StyleSheet.absoluteFill, styles.touch]} {...responder.panHandlers} />
    </View>
  );
}

const styles = StyleSheet.create({
  touch: Platform.select({ web: { touchAction: 'pan-y', cursor: 'pointer' } as object, default: {} }),
});
