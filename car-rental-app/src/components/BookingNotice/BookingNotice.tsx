/* ___ BookingNotice component ________________________
    Tells the user when a booking that was waiting for
    a connection went through, or could not be made. It
    stays until closed, so it is not missed.
   ____________________________________________________*/

import { CheckCircle2, CircleAlert, X } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBookingQueue } from '../../context/BookingQueueContext';
import { colors, spacing } from '../../theme';
import { styles } from './BookingNotice.styles';

export function BookingNotice() {
  const { notice, dismissNotice } = useBookingQueue();
  const insets = useSafeAreaInsets();
  if (!notice) return null;

  const confirmed = notice.outcome === 'confirmed';
  const Icon = confirmed ? CheckCircle2 : CircleAlert;

  return (
    <View style={[styles.card, { top: insets.top + spacing.sm }]} accessibilityRole="alert">
      <Icon size={24} color={colors.primary} />
      <View style={styles.text}>
        <Text style={styles.title}>
          {confirmed ? 'Your booking is confirmed' : 'Your booking did not go through'}
        </Text>
        <Text style={styles.message}>
          {confirmed
            ? `${notice.booking.carName} is ready for you. See it under My Rentals.`
            : `${notice.item.booking.carName}: ${notice.item.error}`}
        </Text>
      </View>
      <Pressable
        onPress={dismissNotice}
        style={styles.close}
        accessibilityRole="button"
        accessibilityLabel="Close message"
      >
        <X size={20} color={colors.surface} />
      </Pressable>
    </View>
  );
}
