import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useReducedMotion } from './Touch';
import { palette } from '../../theme';

export default function StepProgress({ steps, step }) {
  const reduced = useReducedMotion();
  const progress = useSharedValue((step + 1) / steps.length);
  useEffect(() => {
    progress.value = withSpring((step + 1) / steps.length, {
      stiffness: 500, damping: 45, reduceMotion: reduced ? ReduceMotion.Always : ReduceMotion.System,
    });
  }, [step, steps.length, reduced, progress]);
  const animated = useAnimatedStyle(() => ({ transform: [{ scaleX: progress.value }] }));
  return <View accessibilityRole="progressbar" accessibilityLabel="Event details" accessibilityValue={{ min: 1, max: steps.length, now: step + 1, text: steps[step] }} style={styles.container}>
    <View style={styles.track}><Animated.View style={[styles.progress, animated]} /></View>
    <View style={styles.labels}>{steps.map((label, index) => <Text key={label} style={[styles.label, index === step && styles.current]}>{label}</Text>)}</View>
  </View>;
}
const styles = StyleSheet.create({
  container: { marginBottom: 26, gap: 12 },
  track: { height: 4, borderRadius: 2, backgroundColor: palette.line, overflow: 'hidden' },
  progress: { height: 4, width: '100%', backgroundColor: palette.green, transformOrigin: 'left' },
  labels: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  label: { flex: 1, fontSize: 11, lineHeight: 16, color: palette.muted },
  current: { color: palette.green, fontWeight: '700' },
});
