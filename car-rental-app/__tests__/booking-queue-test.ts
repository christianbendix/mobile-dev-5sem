import AsyncStorage from '@react-native-async-storage/async-storage';

import { ApiError, type Booking } from '../src/api';
import { BookingQueue, retryDelay, type QueuedBooking } from '../src/utils/bookingQueue';

const offline = () => new ApiError('offline', 'No connection to the server.');

function item(id: string, userId = 'u1'): QueuedBooking {
  const booking: Booking = {
    id,
    carId: 'car-1',
    carName: 'VW Up',
    vendorName: 'Sixt',
    startDate: '2026-12-28',
    endDate: '2026-12-30',
    totalPrice: 600,
    status: 'pending',
  };
  return { userId, booking, attempts: 0 };
}

function setUp(send: jest.Mock) {
  let items: QueuedBooking[] = [];
  const onResult = jest.fn();
  const queue = new BookingQueue(send, (next) => (items = next), onResult);
  queue.setUser('u1');
  return { queue, onResult, items: () => items };
}

beforeEach(async () => {
  jest.useFakeTimers();
  await AsyncStorage.clear();
});

afterEach(() => jest.useRealTimers());

it('waits 2, 4 and 8 seconds, and never more than a minute', () => {
  expect([0, 1, 2].map(retryDelay)).toEqual([2000, 4000, 8000]);
  expect(retryDelay(20)).toBe(60_000);
});

it('keeps trying with a growing pause until the server answers', async () => {
  const confirmed = { ...item('b1').booking, status: 'active' };
  const send = jest
    .fn()
    .mockRejectedValueOnce(offline())
    .mockRejectedValueOnce(offline())
    .mockResolvedValue(confirmed);
  const { queue, onResult, items } = setUp(send);
  await queue.add(item('b1'));

  await jest.advanceTimersByTimeAsync(2000);
  expect(send).toHaveBeenCalledTimes(1);
  await jest.advanceTimersByTimeAsync(3900);
  expect(send).toHaveBeenCalledTimes(1);
  await jest.advanceTimersByTimeAsync(100);
  expect(send).toHaveBeenCalledTimes(2);
  expect(items()[0].booking.status).toBe('pending');
  await jest.advanceTimersByTimeAsync(8000);

  expect(send).toHaveBeenCalledTimes(3);
  // the same id every time, so the server can tell it is one booking
  expect(send.mock.calls.map(([input]) => input.id)).toEqual(['b1', 'b1', 'b1']);
  expect(onResult).toHaveBeenCalledWith({ outcome: 'confirmed', booking: confirmed });
  expect(items()).toEqual([]);
  queue.stop();
});

it('stops when the server says no, and can be tried again or removed', async () => {
  const send = jest.fn().mockRejectedValue(new ApiError('conflict', 'Taken.', 409));
  const { queue, onResult, items } = setUp(send);
  await queue.add(item('b1'));
  await jest.advanceTimersByTimeAsync(60_000);

  expect(send).toHaveBeenCalledTimes(1);
  expect(items()[0]).toMatchObject({ error: 'Taken.', booking: { status: 'failed' } });
  expect(onResult).toHaveBeenCalledTimes(1);

  await queue.retry('b1');
  expect(send).toHaveBeenCalledTimes(2);
  await queue.remove('b1');
  expect(items()).toEqual([]);
  queue.stop();
});

it('survives a restart, and never sends somebody else’s booking', async () => {
  const first = setUp(jest.fn().mockRejectedValue(offline()));
  await first.queue.add(item('mine'));
  await first.queue.add(item('theirs', 'u2'));
  first.queue.stop();

  const send = jest.fn().mockResolvedValue({ ...item('mine').booking, status: 'active' });
  const second = setUp(send);
  await second.queue.load();
  await jest.advanceTimersByTimeAsync(2000);

  expect(send.mock.calls.map(([input]) => input.id)).toEqual(['mine']);
  expect(second.items().map((queued) => queued.booking.id)).toEqual(['theirs']);
  second.queue.stop();
});
