import { Platform } from 'react-native';

// Opaque surfaces keep contrast predictable with reduced transparency enabled.
export const colors = {
  bg: '#F2F4F3', bgSubtle: '#E9EEEB', surface: '#FFFFFF',
  fg: '#19251F', fgMuted: '#637168', fgFaint: '#818C85', border: '#DAE2DC',
  accent: '#176B4B', accentHover: '#10543A', accentSubtle: '#E5F1E9',
  error: '#B83232', errorSubtle: '#FAEAEA',
  blue: '#3168A1', blueSubtle: '#EAF1F9',
  orange: '#A65B18', orangeSubtle: '#FAEEDF', live: '#A65B18',
};

export const typography = {
  fontFamily: Platform.select({ ios: 'System', android: 'sans-serif', default: 'system-ui' }),
};

export const palette = {
  bg: colors.bg, card: colors.surface, ink: colors.fg, muted: colors.fgMuted,
  green: colors.accent, line: colors.border, red: colors.error,
  soft: colors.accentSubtle, blue: colors.blue, orange: colors.orange,
};

export default { colors, typography };
