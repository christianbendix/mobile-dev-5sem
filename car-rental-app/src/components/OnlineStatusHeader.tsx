/* ___ OnlineStatusHeader component ___________________
    Shows on every screen whether the phone is online,
    so the user knows why something will not load.
   ____________________________________________________*/

import { Text, View } from 'react-native';

import { useIsOnline } from '../context/NetworkContext';
import { styles } from './OnlineStatusHeader.styles';

export function OnlineStatusHeader() {
  const isOnline = useIsOnline();

  return (
    <View style={styles.header}>
      <View style={[styles.pill, !isOnline && styles.pillOffline]}>
        <View style={[styles.dot, !isOnline && styles.dotOffline]} />
        <Text style={[styles.label, !isOnline && styles.labelOffline]}>
          {isOnline ? 'Online' : 'Offline'}
        </Text>
      </View>
    </View>
  );
}
