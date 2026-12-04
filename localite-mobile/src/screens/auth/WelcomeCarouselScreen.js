import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Action, ui, palette } from '../../components/ui/Screen';
import { colors } from '../../theme';

const features = [
  ['compass-outline', 'Find your kind of plans', 'Explore gatherings around the things you love.'],
  ['people-outline', 'A few more familiar faces', 'Meet neighbors with something in common.'],
  ['calendar-outline', 'Bring your people together', 'Make a plan, invite your circle and keep in touch.'],
];

export default function WelcomeCarouselScreen({ navigation }) {
  return <SafeAreaView style={ui.screen}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      <View style={styles.brand}><View style={styles.mark}><Ionicons accessible={false} name="location" size={26} color="#fff" /></View>
        <Text style={styles.wordmark}>Localite</Text></View>
      <View style={styles.hero}>
        <Text accessibilityRole="header" style={styles.title}>Good company.{'\n'}Closer to home.</Text>
        <Text style={styles.subtitle}>A little more connection. A lot more to look forward to.</Text>
      </View>
      <View style={styles.features}>{features.map(([icon, title, detail]) => <View key={title} style={styles.feature}>
        <View style={styles.featureIcon}><Ionicons accessible={false} name={icon} size={24} color={palette.green} /></View>
        <View style={{ flex: 1, gap: 5 }}><Text style={styles.featureTitle}>{title}</Text><Text style={ui.muted}>{detail}</Text></View>
      </View>)}</View>
      <View style={styles.actions}>
        <Action title="Get started" icon="arrow-forward" onPress={() => navigation.navigate('Signup')} />
        <Action secondary title="I already have an account" onPress={() => navigation.navigate('Login')} />
      </View>
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: 26, paddingTop: 30, width: '100%', maxWidth: 620, alignSelf: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  mark: { width: 46, height: 46, borderRadius: 15, backgroundColor: palette.green, alignItems: 'center', justifyContent: 'center' },
  wordmark: { fontSize: 24, fontWeight: '700', letterSpacing: -0.9, color: palette.ink },
  hero: { paddingTop: 44, paddingBottom: 30, gap: 17 },
  title: { color: palette.ink, fontSize: 42, lineHeight: 46, fontWeight: '700', letterSpacing: -1.7 },
  subtitle: { color: palette.muted, fontSize: 18, lineHeight: 27, maxWidth: 330 },
  features: { gap: 23, paddingVertical: 12 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  featureIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accentSubtle },
  featureTitle: { fontSize: 16, lineHeight: 22, fontWeight: '600', letterSpacing: -0.25, color: palette.ink },
  actions: { marginTop: 'auto', paddingTop: 32 },
});
