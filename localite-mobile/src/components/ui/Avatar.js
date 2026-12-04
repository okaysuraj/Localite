import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { MediaImage } from '../MediaImage';
import { colors, typography } from '../../theme';

export default function Avatar({ user, size = 44 }) {
  const [failed, setFailed] = useState(null);
  const uri = [user?.profilePhotoUrl, user?.profileImageUrl].find(value => typeof value === 'string' && /^https?:\/\//i.test(value));
  const name = [user?.username, user?.displayName].find(value => typeof value === 'string' && value.trim()) || '';
  const initials = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(part => Array.from(part)[0]).join('').toLocaleUpperCase();
  return <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
    {uri && uri !== failed ? <MediaImage uri={uri} style={StyleSheet.absoluteFill} resizeMode="cover" accessible={false} onError={() => setFailed(uri)} /> :
      initials ? <Text accessible={false} style={[styles.initials, { fontSize: size * 0.34 }]}>{initials}</Text> :
        <Ionicons accessible={false} name="person" size={size * 0.45} color={colors.accent} />}
  </View>;
}

const styles = StyleSheet.create({
  avatar: { backgroundColor: colors.accentSubtle, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  initials: { fontFamily: typography.fontFamily, fontWeight: '600', color: colors.accent },
});
