import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  Text,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
} from 'react-native';
import { LineChart } from 'react-native-gifted-charts';

import { useAppTheme } from '@/theme/AppThemeProvider';

import { axisValue, chartGeometry, nearestPoint } from '../chartGeometry';
import { shortDate, yAxisBounds } from '../model';
import type { ChartWindow, MeasurementPoint } from '../types';

export function MeasurementChart({
  points,
  window,
  selectedIndex,
  onSelect,
  label,
  wholeNumbers = false,
  compact = false,
  interactive = true,
}: {
  points: MeasurementPoint[];
  window: ChartWindow;
  selectedIndex: number;
  onSelect: (index: number) => void;
  label: string;
  wholeNumbers?: boolean;
  compact?: boolean;
  interactive?: boolean;
}) {
  const { colors } = useAppTheme();
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const bounds = yAxisBounds(points, wholeNumbers);
  const axisWidth = Math.ceil(
    Math.max(
      40,
      Math.max(axisValue(bounds.min).length, axisValue(bounds.max).length) *
        7.5 +
        8,
    ) * fontScale,
  );
  const plotWidth = Math.max(24, width - axisWidth);
  const plotHeight = Math.max(compact ? 100 : 140, Math.ceil(fontScale * 56));
  const geometry = useMemo(
    () => chartGeometry(points, window, plotWidth),
    [points, window, plotWidth],
  );
  const touch = useRef({ x: 0, y: 0, dragged: false });
  const select = (event: GestureResponderEvent) => {
    if (points.length)
      onSelect(nearestPoint(geometry.x, event.nativeEvent.locationX));
  };
  const selectLatest = useRef(select);
  useLayoutEffect(() => {
    selectLatest.current = select;
  });
  // Retain the responder while each selected point updates the parent readout.
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > 6 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.2,
        onPanResponderGrant: (event) => {
          touch.current.dragged = true;
          selectLatest.current(event);
        },
        onPanResponderMove: (event) => selectLatest.current(event),
        onPanResponderRelease: (event) => selectLatest.current(event),
        onPanResponderTerminationRequest: () => true,
      }),
    [],
  );
  const data = points.map((point, index) => ({
    value: point.value,
    spacing: geometry.gaps[index],
    dataPointRadius: index === selectedIndex ? 5 : points.length > 60 ? 0 : 2,
    dataPointColor: colors.accent,
  }));

  return (
    <View
      testID={`${label.toLowerCase()}-chart-layout`}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ paddingTop: 12, paddingBottom: 8 }}
    >
      {width > 0 && (
        <View>
          <View
            pointerEvents="none"
            importantForAccessibility="no-hide-descendants"
          >
            <LineChart
              data={data}
              width={plotWidth}
              height={plotHeight}
              yAxisLabelWidth={axisWidth}
              yAxisOffset={bounds.min}
              maxValue={bounds.max - bounds.min}
              noOfSections={fontScale > 1.3 ? 2 : 4}
              roundToDigits={2}
              showFractionalValues
              formatYLabel={(value) => axisValue(Number(value))}
              yAxisTextStyle={{
                color: colors.muted,
                fontFamily: 'Inter_400Regular',
                fontSize: 12,
              }}
              allowFontScaling
              initialSpacing={geometry.initialSpacing}
              endSpacing={geometry.endSpacing}
              spacing={geometry.spacing}
              // Cubic smoothing can overshoot actual extrema across irregular gaps.
              curved={false}
              areaChart={points.length > 1}
              thickness={points.length > 1 ? 2 : 0}
              color={colors.accent}
              startFillColor={colors.accent}
              endFillColor={colors.accent}
              startOpacity={0.12}
              endOpacity={0.01}
              rulesColor={colors.border.default}
              rulesThickness={0.5}
              rulesLength={plotWidth}
              rulesType="solid"
              yAxisThickness={0}
              xAxisThickness={0}
              xAxisLength={plotWidth}
              xAxisLabelsHeight={0}
              yAxisExtraHeight={0}
              hideOrigin={false}
              dataPointsRadius={0}
              disableScroll
              isAnimated={false}
            />
          </View>
          {interactive && (
            <View
              testID={`${label.toLowerCase()}-chart-touch`}
              accessibilityLabel={`${label} chart. Tap or drag horizontally to inspect recorded measurements.`}
              accessible={false}
              style={{
                position: 'absolute',
                left: axisWidth,
                right: 0,
                top: 0,
                height: plotHeight + 10,
              }}
              onTouchStart={(event) => {
                touch.current = {
                  x: event.nativeEvent.locationX,
                  y: event.nativeEvent.locationY,
                  dragged: false,
                };
              }}
              onTouchEnd={(event) => {
                if (
                  !touch.current.dragged &&
                  Math.abs(event.nativeEvent.locationX - touch.current.x) < 8 &&
                  Math.abs(event.nativeEvent.locationY - touch.current.y) < 8
                )
                  select(event);
              }}
              {...pan.panHandlers}
            />
          )}
          <View
            style={{ marginLeft: axisWidth, marginTop: 12 }}
            className="flex-row flex-wrap justify-between gap-1"
          >
            <Text className="motion-colors font-body text-xs text-muted">
              {shortDate(window.start)}
            </Text>
            {window.start !== window.end && (
              <Text className="motion-colors font-body text-xs text-muted">
                {shortDate(window.end)}
              </Text>
            )}
          </View>
        </View>
      )}
    </View>
  );
}
