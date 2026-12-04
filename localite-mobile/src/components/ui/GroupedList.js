import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Touch } from './Touch';
import { colors, typography } from '../../theme';

export function GroupedList({ title, children, footer }) {
  return <View style={styles.section}>
    {title ? <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text> : null}
    <View style={styles.group}>{children}</View>
    {footer ? <Text style={styles.footer}>{footer}</Text> : null}
  </View>;
}

export function SettingRow({ title, detail, icon, color = colors.accent, tint = colors.accentSubtle, onPress, last = false, danger = false, trailing }) {
  const content = <View style={styles.row}>
    {icon ? <View style={[styles.icon, { backgroundColor: tint }]}><Ionicons accessible={false} name={icon} size={20} color={color} /></View> : null}
    <View style={[styles.body, !last && styles.separator]}>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[styles.title, danger && { color: colors.error }]}>{title}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {trailing || (onPress ? <Ionicons accessible={false} name="chevron-forward" size={17} color={colors.fgFaint} /> : null)}
    </View>
  </View>;
  return onPress ? <Touch accessibilityLabel={detail ? title + '. ' + detail : title} onPress={onPress} scale={0.99}>{content}</Touch> : content;
}

const styles = StyleSheet.create({
  section: { marginBottom: 26, gap: 9 },
  sectionTitle: { fontFamily: typography.fontFamily, fontSize: 12, fontWeight: '600', letterSpacing: 0.65, textTransform: 'uppercase', color: colors.fgMuted, marginLeft: 17 },
  group: { backgroundColor: colors.surface, borderRadius: 22, borderCurve: 'continuous', overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, gap: 13 },
  icon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  body: { minHeight: 62, paddingVertical: 15, paddingRight: 17, flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  separator: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  title: { fontFamily: typography.fontFamily, fontSize: 16, lineHeight: 22, color: colors.fg },
  detail: { fontFamily: typography.fontFamily, fontSize: 13, lineHeight: 18, color: colors.fgMuted },
  footer: { fontSize: 13, lineHeight: 19, color: colors.fgMuted, paddingHorizontal: 16 },
});
