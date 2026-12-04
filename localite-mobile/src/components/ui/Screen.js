import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import Animated, { interpolate, Extrapolation, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import Ionicons from '@expo/vector-icons/Ionicons';
import ProfileButton from '../ProfileButton';
import { MediaImage } from '../MediaImage';
import { Touch } from './Touch';
import { colors, palette, typography } from '../../theme';

export { palette };
export { default as PersonAvatar } from './Avatar';

export function IconButton({ icon, label, onPress, disabled, color = palette.ink, style }) {
  return <Touch accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[ui.icon, style]}>
    <Ionicons accessible={false} name={icon} size={23} color={color} />
  </Touch>;
}

export function Page({ title, subtitle, eyebrow, children, actions, refresh, loading = false, scroll = true, contentStyle }) {
  const navigation = useNavigation();
  const route = useRoute();
  const tab = ['Hubs', 'Events', 'Organize', 'Social'].includes(route.name);
  const offset = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(event => { offset.value = event.contentOffset.y; });
  const compact = useAnimatedStyle(() => ({ opacity: scroll ? interpolate(offset.value, [20, 58], [0, 1], Extrapolation.CLAMP) : 1 }));
  return <SafeAreaView edges={tab ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']} style={ui.screen}>
    <View style={ui.header}>
      {!tab && navigation.canGoBack() ? <IconButton icon="chevron-back" label="Go back" onPress={() => navigation.goBack()} /> : null}
      <Animated.Text accessible={!scroll} accessibilityElementsHidden={scroll} importantForAccessibility={scroll ? 'no-hide-descendants' : 'auto'}
        accessibilityRole="header" numberOfLines={1} style={[ui.navTitle, compact]}>{title}</Animated.Text>
      <View style={ui.toolbarActions}>{actions}{tab ? <ProfileButton /> : null}</View>
    </View>
    {scroll ? <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false} contentContainerStyle={[ui.content, contentStyle]}
        refreshControl={refresh ? <RefreshControl refreshing={loading} onRefresh={refresh} tintColor={palette.green} colors={[palette.green]} /> : undefined}>
        <View style={ui.pageIntro}>
          {eyebrow ? <Text style={ui.eyebrow}>{eyebrow}</Text> : null}
          <Text accessibilityRole="header" style={ui.title}>{title}</Text>
          {subtitle ? <Text style={ui.subtitle}>{subtitle}</Text> : null}
        </View>
        {children}
      </Animated.ScrollView>
    </KeyboardAvoidingView> : <View style={{ flex: 1 }}>{subtitle ? <Text style={[ui.subtitle, { paddingHorizontal: 20 }]}>{subtitle}</Text> : null}{children}</View>}
  </SafeAreaView>;
}

export function Heading({ children, style }) { return <Text accessibilityRole="header" style={[ui.heading, style]}>{children}</Text>; }
export function SectionHeader({ title, action, onPress }) {
  return <View style={[ui.between, { marginTop: 22, marginBottom: 14 }]}>
    <Heading style={{ marginVertical: 0, flex: 1 }}>{title}</Heading>
    {action && onPress ? <Touch onPress={onPress} accessibilityLabel={action} style={{ minHeight: 44, justifyContent: 'center' }}>
      <Text style={ui.link}>{action}</Text>
    </Touch> : null}
  </View>;
}
export function Card({ children, style }) { return <View style={[ui.card, style]}>{children}</View>; }
export function Action({ title, onPress, busy, disabled, secondary, danger, icon, style }) {
  const foreground = danger && secondary ? palette.red : secondary ? palette.green : '#fff';
  return <Touch accessibilityLabel={title} accessibilityState={{ disabled: !!(disabled || busy), busy: !!busy }}
    disabled={disabled || busy} onPress={onPress}
    style={[ui.action, secondary && ui.secondary, danger && { backgroundColor: secondary ? colors.errorSubtle : palette.red }, style]}>
    {busy ? <ActivityIndicator color={foreground} /> : icon ? <Ionicons accessible={false} name={icon} size={20} color={foreground} /> : null}
    <Text style={[ui.actionText, { color: foreground }]}>{title}</Text>
  </Touch>;
}

export function Field({ label, hint, style, onFocus, onBlur, accessory, ...props }) {
  const [focused, setFocused] = useState(false);
  return <View style={ui.field}>
    <Text style={ui.label}>{label}</Text>
    <View style={[ui.inputShell, focused && { borderColor: palette.green, borderWidth: 1.5 }]}>
      <TextInput {...props} accessibilityLabel={label} selectionColor={palette.green} placeholderTextColor={colors.fgFaint}
        onFocus={event => { setFocused(true); onFocus?.(event); }} onBlur={event => { setFocused(false); onBlur?.(event); }}
        style={[ui.fieldInput, props.multiline && { minHeight: 100, textAlignVertical: 'top' }, style]} />
      {accessory}
    </View>
    {hint ? <Text style={ui.caption}>{hint}</Text> : null}
  </View>;
}
export function SearchField({ value, onChangeText, placeholder = 'Search', label = placeholder, autoFocus = false }) {
  return <View style={ui.search}>
    <Ionicons accessible={false} name="search" size={20} color={palette.muted} />
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} placeholder={placeholder} autoFocus={autoFocus}
      autoCapitalize="none" autoCorrect={false} returnKeyType="search" selectionColor={palette.green} placeholderTextColor={colors.fgFaint}
      style={[ui.fieldInput, { minHeight: 48, paddingHorizontal: 0 }]} />
    {value ? <IconButton icon="close-circle" color={palette.muted} label="Clear search" onPress={() => onChangeText('')} /> : null}
  </View>;
}
export function Empty({ title = 'Nothing here yet', detail, icon = 'leaf-outline', action, onPress }) {
  return <View style={ui.empty}>
    <View style={ui.emptyIcon}><Ionicons accessible={false} name={icon} size={28} color={palette.green} /></View>
    <Text style={[ui.heading, { textAlign: 'center' }]}>{title}</Text>
    {detail ? <Text style={[ui.muted, { textAlign: 'center', maxWidth: 290 }]}>{detail}</Text> : null}
    {action && onPress ? <Action secondary title={action} onPress={onPress} /> : null}
  </View>;
}
export function ResourceState({ resource, empty, children }) {
  if (resource.loading && resource.data == null) return <View style={ui.empty}><ActivityIndicator size="large" color={palette.green} /><Text style={ui.caption}>Loading</Text></View>;
  if (resource.error) return <Card><Text accessibilityRole="alert" style={ui.error}>{resource.error}</Text><Action secondary title="Try again" icon="refresh-outline" onPress={resource.reload} /></Card>;
  if (empty) return <Empty {...empty} />;
  return children;
}

export function EventCard({ event, onPress }) {
  const date = event.date ? new Date(event.date) : null;
  const validDate = date && !Number.isNaN(date.getTime());
  return <Touch accessibilityLabel={event.title} onPress={onPress} scale={0.987} style={ui.eventCard}>
    {event.imageUrl ? <MediaImage uri={event.imageUrl} style={ui.eventCover} resizeMode="cover" /> :
      <View style={ui.coverEmpty}><Ionicons accessible={false} name="calendar-outline" size={36} color={palette.green} /></View>}
    <View style={{ padding: 18, gap: 13 }}>
      <View style={ui.between}>
        <Text style={ui.eyebrow}>{event.category || 'Gathering'}</Text>
        <Text style={ui.eventPrice}>{Number(event.cost) > 0 ? 'Paid event' : 'Free'}</Text>
      </View>
      <View style={[ui.row, { alignItems: 'flex-start' }]}>
        {validDate ? <View style={ui.dateTile}>
          <Text style={ui.dateMonth}>{date.toLocaleDateString([], { month: 'short' }).toLocaleUpperCase()}</Text>
          <Text style={ui.dateDay}>{date.getDate()}</Text>
        </View> : null}
        <View style={{ flex: 1, gap: 5 }}>
          <Text style={ui.eventTitle}>{event.title}</Text>
          <Text style={ui.caption}>{formatDate(event.date)}</Text>
        </View>
      </View>
      <View style={ui.row}><Ionicons accessible={false} name="location-outline" size={16} color={palette.muted} />
        <Text numberOfLines={2} style={[ui.muted, { flex: 1 }]}>{event.location || 'Location unavailable'}</Text>
      </View>
      <View style={[ui.between, ui.eventFooter, { flexWrap: 'wrap' }]}>
        <View style={ui.row}><Ionicons accessible={false} name="people-outline" size={16} color={palette.muted} />
          <Text style={ui.caption}>{event.attendees ?? 0} attending</Text>
        </View>
        <Text style={Number(event.cost) > 0 ? ui.caption : ui.link}>{Number(event.cost) > 0 ? 'Booking unavailable' : 'View gathering'}</Text>
      </View>
    </View>
  </Touch>;
}
export function formatDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingHorizontal: 12, gap: 4 },
  toolbarActions: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  navTitle: { flex: 1, fontFamily: typography.fontFamily, fontSize: 17, fontWeight: '600', color: palette.ink, marginHorizontal: 6 },
  pageIntro: { gap: 8, marginBottom: 24 },
  title: { fontFamily: typography.fontFamily, fontSize: 34, lineHeight: 40, letterSpacing: -1.1, fontWeight: '700', color: palette.ink },
  subtitle: { fontFamily: typography.fontFamily, color: palette.muted, fontSize: 16, lineHeight: 24 },
  content: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32, width: '100%', maxWidth: 680, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  icon: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  card: { backgroundColor: palette.card, borderRadius: 24, borderCurve: 'continuous', padding: 20, marginBottom: 14, gap: 12 },
  heading: { fontFamily: typography.fontFamily, fontWeight: '700', fontSize: 20, lineHeight: 27, letterSpacing: -0.45, color: palette.ink, marginVertical: 4 },
  muted: { fontFamily: typography.fontFamily, fontSize: 15, color: palette.muted, lineHeight: 22 },
  caption: { fontFamily: typography.fontFamily, fontSize: 13, color: palette.muted, lineHeight: 18 },
  eyebrow: { fontFamily: typography.fontFamily, fontWeight: '600', color: palette.green, fontSize: 12, letterSpacing: 0.45 },
  link: { fontFamily: typography.fontFamily, fontWeight: '600', color: palette.green, fontSize: 14 },
  action: { minHeight: 52, paddingVertical: 14, paddingHorizontal: 20, borderRadius: 16, borderCurve: 'continuous', backgroundColor: palette.green, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center', marginVertical: 5 },
  actionText: { fontFamily: typography.fontFamily, fontWeight: '600', fontSize: 16, lineHeight: 22, textAlign: 'center', flexShrink: 1 },
  secondary: { backgroundColor: colors.accentSubtle },
  field: { marginBottom: 20, gap: 8 },
  label: { color: palette.ink, fontFamily: typography.fontFamily, fontWeight: '600', fontSize: 14, lineHeight: 20 },
  inputShell: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderColor: palette.line, borderWidth: 1.5, borderRadius: 16 },
  fieldInput: { flex: 1, minHeight: 54, paddingHorizontal: 16, paddingVertical: 14, fontFamily: typography.fontFamily, fontSize: 16, lineHeight: 23, color: palette.ink },
  input: { backgroundColor: '#fff', borderColor: palette.line, borderWidth: 1, borderRadius: 18, minHeight: 50, paddingHorizontal: 16, paddingVertical: 13, fontFamily: typography.fontFamily, fontSize: 16, color: palette.ink },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: 16, paddingLeft: 15, paddingRight: 4, marginBottom: 20 },
  empty: { paddingVertical: 32, paddingHorizontal: 20, alignItems: 'center', gap: 12 },
  emptyIcon: { width: 64, height: 64, borderRadius: 22, backgroundColor: colors.accentSubtle, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  error: { color: palette.red, fontSize: 15, lineHeight: 22 },
  cover: { height: 200, width: '100%', borderRadius: 18 },
  coverEmpty: { height: 148, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E5ECE7' },
  chip: { minHeight: 44, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 22, backgroundColor: '#fff' },
  eventCard: { backgroundColor: '#fff', borderRadius: 26, borderCurve: 'continuous', overflow: 'hidden', marginBottom: 20 },
  eventCover: { width: '100%', height: 190 },
  eventTitle: { fontFamily: typography.fontFamily, fontWeight: '700', fontSize: 21, lineHeight: 27, letterSpacing: -0.5, color: palette.ink },
  eventPrice: { fontWeight: '600', fontSize: 12, color: palette.green, backgroundColor: colors.accentSubtle, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, overflow: 'hidden' },
  dateTile: { alignItems: 'center', minWidth: 52, borderRadius: 14, padding: 8, backgroundColor: palette.bg, gap: 1 },
  dateMonth: { color: palette.green, fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
  dateDay: { color: palette.ink, fontSize: 23, fontWeight: '600', letterSpacing: -0.7 },
  eventFooter: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.line, paddingTop: 12 },
});
