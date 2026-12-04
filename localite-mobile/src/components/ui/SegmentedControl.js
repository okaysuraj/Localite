import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Touch, useReducedMotion } from './Touch';
import { colors, typography } from '../../theme';

export default function SegmentedControl({ options, value, onChange, label }) {
  const [width, setWidth] = useState(0);
  const reduced = useReducedMotion();
  const index = options.findIndex(option => option.value === value);
  const offset = useSharedValue(0);
  const segmentWidth = options.length ? (width - 8) / options.length : 0;
  useEffect(() => {
    offset.value = withSpring(Math.max(0, index) * segmentWidth, { stiffness: 500, damping: 45, reduceMotion: reduced ? ReduceMotion.Always : ReduceMotion.System });
  }, [index, segmentWidth, reduced, offset]);
  const animated = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));
  return <View accessibilityLabel={label} onLayout={event => setWidth(event.nativeEvent.layout.width)} style={styles.track}>
    {width > 8 && index >= 0 ? <Animated.View pointerEvents="none" style={[styles.selection, { width: segmentWidth }, animated]} /> : null}
    {options.map(option => <Touch key={option.value} accessibilityRole="tab" accessibilityLabel={option.label}
      accessibilityState={{ selected: option.value === value }} scale={0.98} onPress={() => onChange(option.value)} style={styles.segment}>
      <Text style={[styles.label, option.value === value && styles.selected]}>{option.label}</Text>
    </Touch>)}
  </View>;
}

const styles = StyleSheet.create({
  track: { backgroundColor: '#E3E9E5', padding: 4, borderRadius: 16, flexDirection: 'row', marginBottom: 20 },
  selection: { position: 'absolute', left: 4, top: 4, bottom: 4, backgroundColor: '#fff', borderRadius: 12 },
  segment: { flex: 1, minHeight: 44, paddingHorizontal: 6, paddingVertical: 11, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: typography.fontFamily, fontWeight: '500', fontSize: 14, color: colors.fgMuted, textAlign: 'center' },
  selected: { fontWeight: '600', color: colors.fg },
});
