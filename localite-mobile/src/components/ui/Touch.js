import { createContext, useContext, useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

const MotionContext = createContext(true);
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function MotionProvider({ children }) {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let active = true;
    let changed = false;
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (active && !changed) setReduced(value);
    }).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      changed = true;
      setReduced(value);
    });
    return () => { active = false; subscription.remove(); };
  }, []);
  return <MotionContext.Provider value={reduced}>{children}</MotionContext.Provider>;
}

export function useReducedMotion() { return useContext(MotionContext); }

// Retargeting a spring preserves its current position and velocity on a quick re-press.
export function Touch({ children, style, disabled, onPressIn, onPressOut, scale = 0.975, ...props }) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({
    opacity: progress.value < 1 ? 0.78 : 1,
    transform: [{ scale: reduced ? 1 : progress.value }],
  }));
  const settle = value => {
    progress.value = withSpring(value, {
      stiffness: 560, damping: 48, mass: 1,
      reduceMotion: reduced ? ReduceMotion.Always : ReduceMotion.System,
    });
  };
  useEffect(() => { if (disabled) progress.value = 1; }, [disabled, progress]);
  return <AnimatedPressable {...props} accessibilityRole={props.accessibilityRole || 'button'} disabled={disabled}
    style={[style, animated, disabled && { opacity: 0.45 }]}
    onPressIn={event => { settle(scale); onPressIn?.(event); }}
    onPressOut={event => { settle(1); onPressOut?.(event); }}>
    {children}
  </AnimatedPressable>;
}
