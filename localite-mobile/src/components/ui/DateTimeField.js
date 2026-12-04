import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Action, Field, IconButton, ui, palette } from './Screen';
import { Touch, useReducedMotion } from './Touch';

const pad = value => String(value).padStart(2, '0');
export default function DateTimeField({ label, value, onChange }) {
  const [visible, setVisible] = useState(false);
  const [selected, setSelected] = useState(new Date());
  const [month, setMonth] = useState(new Date());
  const [hour, setHour] = useState('');
  const [minute, setMinute] = useState('');
  const [error, setError] = useState('');
  const reduced = useReducedMotion();
  const parsed = value ? new Date(value) : null;
  const valid = parsed && !Number.isNaN(parsed.getTime());
  const open = () => {
    const date = valid ? parsed : new Date(Date.now() + 60 * 60 * 1000);
    setSelected(date); setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    setHour(pad(date.getHours())); setMinute(pad(date.getMinutes())); setError(''); setVisible(true);
  };
  const save = () => {
    if (!/^\d{1,2}$/.test(hour) || !/^\d{1,2}$/.test(minute) || Number(hour) > 23 || Number(minute) > 59) {
      setError('Use an hour from 00 to 23 and minutes from 00 to 59.'); return;
    }
    onChange(selected.getFullYear() + '-' + pad(selected.getMonth() + 1) + '-' + pad(selected.getDate()) + 'T' + pad(Number(hour)) + ':' + pad(Number(minute)));
    setVisible(false);
  };
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const dayCount = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  return <View style={ui.field}>
    <Text style={ui.label}>{label}</Text>
    <Touch onPress={open} accessibilityLabel={label + (valid ? ', ' + parsed.toLocaleString() : ', choose a date and time')} style={styles.trigger}>
      <Ionicons accessible={false} name="calendar-outline" size={21} color={palette.green} />
      <Text style={[styles.triggerText, !valid && { color: palette.muted }]}>{valid ? parsed.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'Choose a date & time'}</Text>
      <Ionicons accessible={false} name="chevron-down" size={18} color={palette.muted} />
    </Touch>
    <Modal visible={visible} transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={() => setVisible(false)}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss date picker" onPress={() => setVisible(false)} style={StyleSheet.absoluteFill} />
        <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.sheet} accessibilityViewIsModal>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20 }} showsVerticalScrollIndicator={false}>
            <View style={ui.between}><Text accessibilityRole="header" style={ui.heading}>{label}</Text>
              <IconButton label="Close date picker" icon="close" onPress={() => setVisible(false)} /></View>
            <View style={[ui.between, { marginVertical: 12 }]}>
              <IconButton icon="chevron-back" label="Previous month" onPress={() => setMonth(date => new Date(date.getFullYear(), date.getMonth() - 1, 1))} />
              <Text style={styles.month}>{month.toLocaleDateString([], { month: 'long', year: 'numeric' })}</Text>
              <IconButton icon="chevron-forward" label="Next month" onPress={() => setMonth(date => new Date(date.getFullYear(), date.getMonth() + 1, 1))} />
            </View>
            <View style={styles.calendar}>{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => <View key={index} style={styles.day}>
              <Text style={ui.caption}>{day}</Text></View>)}
              {Array.from({ length: firstDay + dayCount }, (_, index) => {
                const day = index - firstDay + 1;
                const chosen = day > 0 && selected.getDate() === day && selected.getMonth() === month.getMonth() && selected.getFullYear() === month.getFullYear();
                return day < 1 ? <View key={index} style={styles.day} /> : <Touch key={index} style={styles.day}
                  accessibilityLabel={new Date(month.getFullYear(), month.getMonth(), day).toLocaleDateString([], { dateStyle: 'full' })}
                  accessibilityState={{ selected: chosen }} onPress={() => setSelected(new Date(month.getFullYear(), month.getMonth(), day))}>
                  <View style={[styles.dayCircle, chosen && { backgroundColor: palette.green }]}>
                    <Text style={[styles.dayText, chosen && { color: '#fff', fontWeight: '700' }]}>{day}</Text>
                  </View>
                </Touch>;
              })}
            </View>
            <Text style={[ui.caption, { marginVertical: 14 }]}>Time · 24-hour clock</Text>
            <View style={ui.row}><View style={{ flex: 1 }}><Field label="Hour" value={hour} onChangeText={setHour} maxLength={2} keyboardType="number-pad" placeholder="00" /></View>
              <View style={{ flex: 1 }}><Field label="Minute" value={minute} onChangeText={setMinute} maxLength={2} keyboardType="number-pad" placeholder="00" /></View></View>
            {error ? <Text accessibilityRole="alert" style={ui.error}>{error}</Text> : null}
            <Action title="Set date & time" onPress={save} />
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  </View>;
}
const styles = StyleSheet.create({
  trigger: { minHeight: 56, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: palette.line, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 12 },
  triggerText: { fontSize: 16, lineHeight: 22, color: palette.ink, flex: 1 },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(14, 28, 21, 0.36)', paddingTop: 56 },
  sheet: { backgroundColor: palette.bg, maxHeight: '100%', width: '100%', maxWidth: 600, alignSelf: 'center', borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden' },
  month: { flex: 1, textAlign: 'center', color: palette.ink, fontSize: 17, fontWeight: '600' },
  calendar: { flexDirection: 'row', flexWrap: 'wrap' },
  day: { width: '14.285714%', minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  dayCircle: { width: 40, minHeight: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  dayText: { color: palette.ink, fontSize: 16 },
});
