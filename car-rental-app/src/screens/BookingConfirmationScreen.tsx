/* ___ BookingConfirmationScreen ______________________
    "Did it go through?" answered at a glance: a big
    check, or a clock while the booking waits for a
    connection, then the reference, the details and
    the way to My Rentals.
   ____________________________________________________*/

import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CheckCircle2, CircleAlert, Clock } from 'lucide-react-native';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OnlineStatusHeader } from '../components/OnlineStatusHeader';
import { PrimaryButton } from '../components/PrimaryButton/PrimaryButton';
import { useBookingQueue } from '../context/BookingQueueContext';
import type { RootStackParamList } from '../navigation/types';
import { colors, monoFont } from '../theme';
import { formatDay } from '../utils/searchInput';
import { styles } from './ActualBookingScreen.styles';

type Props = NativeStackScreenProps<RootStackParamList, 'BookingConfirmation'>;

const STATES = {
  done: {
    icon: CheckCircle2,
    title: 'You are all set!',
    text: 'Your car is ready for you. Find the booking any time under My Rentals.',
  },
  pending: {
    icon: Clock,
    title: 'Saved, not booked yet',
    text: 'There is no connection. We keep trying while the app is open, and tell you when the car is yours.',
  },
  failed: { icon: CircleAlert, title: 'Not booked', text: 'Please choose another car.' },
};

export function BookingConfirmationScreen({ navigation, route }: Props) {
  const { booking } = route.params;
  const { queued } = useBookingQueue();

  // A pending booking leaves the queue when the server confirms it
  const waiting = queued.find((item) => item.booking.id === booking.id);
  const status = waiting?.booking.status === 'failed' ? 'failed' : waiting ? 'pending' : 'done';
  const { icon: Icon, title, text } = STATES[status];

  const rows: [string, string][] = [
    ['Car', booking.carName],
    ['Provider', booking.vendorName],
    ['From', formatDay(booking.startDate)],
    ['To', formatDay(booking.endDate)],
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <OnlineStatusHeader />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.success}>
          <Icon size={72} color={colors.primary} />
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.successText}>{waiting?.error ?? text}</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Reference</Text>
            <Text style={[styles.reference, { fontFamily: monoFont }]}>{booking.id}</Text>
          </View>
          <View style={styles.divider} />
          {rows.map(([label, value]) => (
            <View key={label} style={styles.row}>
              <Text style={styles.rowLabel}>{label}</Text>
              <Text style={styles.rowValue}>{value}</Text>
            </View>
          ))}
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Total</Text>
            <Text style={styles.total}>{booking.totalPrice} kr</Text>
          </View>
        </View>

        <PrimaryButton
          title="See my rentals"
          onPress={() => navigation.replace('MainTabs', { screen: 'Bookings' })}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
