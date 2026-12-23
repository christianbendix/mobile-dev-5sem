/* ___ useUserBookings hook ___________________________
    The logged-in user's bookings through the api
    layer (api.bookings.listForUser). Refetches each
    time the screen is focused, so a fresh booking
    shows up. Bookings that still wait for a connection
    come from the queue. Empty, and no request, for a
    guest.
   ____________________________________________________*/

import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';

import { api, type AuthUser, type Booking } from '../api';
import { useBookingQueue } from '../context/BookingQueueContext';
import { useIsOnline } from '../context/NetworkContext';

export function useUserBookings(user: AuthUser | null) {
  const { queued, confirmedCount } = useBookingQueue();
  const isOnline = useIsOnline();
  const [saved, setBookings] = useState<Booking[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      let isActive = true;

      setError(null);
      api.bookings
        .listForUser(user.id)
        .then((result) => {
          if (isActive) setBookings(result);
        })
        .catch((cause: unknown) => {
          if (isActive) {
            setError(cause instanceof Error ? cause.message : 'Could not load bookings.');
          }
        })
        .finally(() => {
          if (isActive) setIsLoading(false);
        });

      return () => {
        isActive = false;
      };
      // refetch when a queued booking is confirmed, or the connection is back
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user, confirmedCount, isOnline]),
  );

  const bookings = useMemo(() => {
    const waiting = queued.map((item) => item.booking);
    const ids = new Set(waiting.map((booking) => booking.id));
    return [...waiting, ...saved.filter((booking) => !ids.has(booking.id))];
  }, [queued, saved]);

  return { bookings, error, isLoading };
}
