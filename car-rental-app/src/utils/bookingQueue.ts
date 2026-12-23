/* ___ Booking queue __________________________________
    Bookings the server has not confirmed yet. They are
    kept on the phone and sent again with a growing
    pause: 2 s, 4 s, 8 s and so on, up to a minute
    (NFR-K2, NFR-5). Only a lost connection or a server
    fault is tried again; a "no" from the server, fx a
    car that was just taken, ends as `failed`.
    Holds no names or phone numbers. No React in here,
    see BookingQueueContext for that part.
   ____________________________________________________*/

import AsyncStorage from '@react-native-async-storage/async-storage';

import { ApiError, type Booking } from '../api';

export type QueuedBooking = {
  userId: string;
  /** what My Rentals shows meanwhile; its status is `pending` or `failed` */
  booking: Booking;
  attempts: number;
  /** why it failed, ready to show */
  error?: string;
};

/** Exactly what is sent again; the driver's name and phone are not kept. */
export type QueuedInput = Pick<Booking, 'id' | 'carId' | 'startDate' | 'endDate'> & {
  userId: string;
};

export type SendResult =
  { outcome: 'confirmed'; booking: Booking } | { outcome: 'failed'; item: QueuedBooking };

const STORAGE_KEY = 'carbay.booking-queue';
const FIRST_DELAY_MS = 2000;
const MAX_DELAY_MS = 60_000;

export function retryDelay(round: number): number {
  return Math.min(FIRST_DELAY_MS * 2 ** round, MAX_DELAY_MS);
}

/** Worth sending again: nobody has said no. */
export function canRetry(cause: unknown): boolean {
  if (!(cause instanceof ApiError)) return false;
  return cause.kind === 'offline' || cause.status === 429 || cause.status >= 500;
}

export class BookingQueue {
  private items: QueuedBooking[] = [];
  private userId: string | null = null;
  private round = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private sending = false;
  private stopped = false;

  constructor(
    private send: (input: QueuedInput) => Promise<Booking>,
    private onChange: (items: QueuedBooking[]) => void,
    private onResult: (result: SendResult) => void,
  ) {}

  async load(): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const saved = raw ? (JSON.parse(raw) as QueuedBooking[]) : [];
      const known = new Set(this.items.map((item) => item.booking.id));
      this.items = [...saved.filter((item) => !known.has(item.booking.id)), ...this.items];
    } catch {
      // unreadable: start empty
    }
    if (this.stopped) return;
    this.onChange(this.items);
    void this.sendNow();
  }

  /** Only the current user's bookings are sent; the rest wait until they are back. */
  setUser(userId: string | null) {
    this.userId = userId;
    void this.sendNow();
  }

  async add(item: QueuedBooking): Promise<void> {
    await this.update([...this.items, item]);
    this.round = 0;
    this.schedule();
  }

  async remove(id: string): Promise<void> {
    await this.update(this.items.filter((item) => item.booking.id !== id));
  }

  /** Puts a failed booking back in line. */
  async retry(id: string): Promise<void> {
    await this.update(
      this.items.map((item) =>
        item.booking.id === id
          ? { ...item, error: undefined, booking: { ...item.booking, status: 'pending' } }
          : item,
      ),
    );
    await this.sendNow();
  }

  /** Skips the pause, fx when the connection is back. */
  async sendNow(): Promise<void> {
    this.round = 0;
    await this.sendAll();
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.timer);
  }

  private waiting(): QueuedBooking[] {
    return this.items.filter(
      (item) => item.userId === this.userId && item.booking.status === 'pending',
    );
  }

  private schedule() {
    clearTimeout(this.timer);
    if (this.stopped || !this.waiting().length) return;
    this.timer = setTimeout(() => {
      this.round += 1;
      void this.sendAll();
    }, retryDelay(this.round));
  }

  private async sendAll(): Promise<void> {
    if (this.sending || this.stopped) return;
    this.sending = true;
    clearTimeout(this.timer);
    try {
      for (const item of this.waiting()) {
        const { id, carId, startDate, endDate } = item.booking;
        try {
          const booking = await this.send({ id, carId, startDate, endDate, userId: item.userId });
          await this.remove(id);
          this.onResult({ outcome: 'confirmed', booking });
        } catch (cause) {
          const failed = !canRetry(cause);
          const next: QueuedBooking = {
            ...item,
            attempts: item.attempts + 1,
            ...(failed
              ? {
                  error: cause instanceof Error ? cause.message : 'Booking failed.',
                  booking: { ...item.booking, status: 'failed' as const },
                }
              : {}),
          };
          await this.update(this.items.map((i) => (i.booking.id === id ? next : i)));
          if (failed) this.onResult({ outcome: 'failed', item: next });
          // no connection for one means none for the rest
          else break;
        }
      }
    } finally {
      this.sending = false;
      this.schedule();
    }
  }

  private async update(items: QueuedBooking[]): Promise<void> {
    this.items = items;
    if (!this.stopped) this.onChange(items);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items)).catch(() => undefined);
  }
}
