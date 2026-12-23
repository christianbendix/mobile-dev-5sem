/* ___ BookingQueueContext ____________________________
    Books a car, now or as soon as there is a
    connection. `book` answers with a confirmed booking,
    or a pending one that is sent again in the
    background. `notice` tells the user how it ended
    (NFR-K3), wherever in the app they are by then.
   ____________________________________________________*/

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import { api, estimateTotal, newRecordId, type AuthUser, type Booking, type Car } from '../api';
import { BookingQueue, canRetry, type QueuedBooking, type SendResult } from '../utils/bookingQueue';
import { useAuth } from './AuthContext';
import { useIsOnline } from './NetworkContext';

type Details = { startDate: string; endDate: string; fullName: string; phone: string };

type BookingQueueValue = {
  /** the current user's unconfirmed bookings */
  queued: QueuedBooking[];
  /** Rejects with a displayable ApiError when the server says no. */
  book: (car: Car, details: Details, user: AuthUser) => Promise<Booking>;
  retry: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  /** the latest result of a background send, until dismissed */
  notice: SendResult | null;
  dismissNotice: () => void;
  /** goes up when a queued booking is confirmed, so lists know to refetch */
  confirmedCount: number;
};

const BookingQueueContext = createContext<BookingQueueValue | null>(null);

export function BookingQueueProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const isOnline = useIsOnline();
  const [items, setItems] = useState<QueuedBooking[]>([]);
  const [notice, setNotice] = useState<SendResult | null>(null);
  const [confirmedCount, setConfirmedCount] = useState(0);
  const userId = user?.id ?? null;

  const [queue] = useState(
    () =>
      new BookingQueue(
        (input) => api.bookings.create({ ...input, fullName: '', phone: '' }),
        setItems,
        (result) => {
          setNotice(result);
          if (result.outcome === 'confirmed') setConfirmedCount((count) => count + 1);
        },
      ),
  );

  useEffect(() => {
    void queue.load();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void queue.sendNow();
    });
    return () => {
      subscription.remove();
      queue.stop();
    };
  }, [queue]);

  useEffect(() => queue.setUser(userId), [queue, userId]);

  useEffect(() => {
    if (isOnline) void queue.sendNow();
  }, [queue, isOnline]);

  const book = useCallback(
    async (car: Car, details: Details, bookedBy: AuthUser): Promise<Booking> => {
      const { startDate, endDate } = details;
      const pending: Booking = {
        id: newRecordId(),
        carId: car.id,
        carName: car.name,
        vendorName: car.vendorName,
        startDate,
        endDate,
        totalPrice: estimateTotal(car, startDate, endDate),
        status: 'pending',
        car,
      };
      // known to be offline: say so right away instead of waiting for a timeout
      if (isOnline) {
        try {
          return await api.bookings.create({
            ...details,
            id: pending.id,
            userId: bookedBy.id,
            carId: car.id,
          });
        } catch (cause) {
          if (!canRetry(cause)) throw cause;
        }
      }
      await queue.add({ userId: bookedBy.id, booking: pending, attempts: isOnline ? 1 : 0 });
      return pending;
    },
    [queue, isOnline],
  );

  const value = useMemo<BookingQueueValue>(
    () => ({
      queued: items.filter((item) => item.userId === userId),
      book,
      retry: (id) => queue.retry(id),
      remove: (id) => queue.remove(id),
      notice,
      dismissNotice: () => setNotice(null),
      confirmedCount,
    }),
    [items, userId, book, queue, notice, confirmedCount],
  );

  return <BookingQueueContext.Provider value={value}>{children}</BookingQueueContext.Provider>;
}

export function useBookingQueue(): BookingQueueValue {
  const context = useContext(BookingQueueContext);
  if (!context) throw new Error('useBookingQueue must be used inside a BookingQueueProvider');
  return context;
}
