import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import Avatar from './ui/Avatar';
import { Touch } from './ui/Touch';

export function AccountAvatar({ size = 36 }) {
  const { user } = useAuth();
  return <Avatar user={user} size={size} />;
}

export default function ProfileButton() {
  const navigation = useNavigation();
  return <Touch accessibilityLabel="Open your profile and settings" onPress={() => navigation.navigate('SettingsHome')}
    style={{ minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
    <AccountAvatar />
  </Touch>;
}
