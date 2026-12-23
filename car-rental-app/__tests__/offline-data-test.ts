import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

import { ApiError } from '../src/api';
import { pb, restoreSession } from '../src/api/client';
import { backendBookings } from '../src/api/backend/bookings';
import { backendCars } from '../src/api/backend/cars';
import { fixtureBookings, fixtureCars, resetFixtureBookings } from '../src/api/fixtures';
import { FIXTURE_CARS } from '../src/api/fixtures/data';
import { onServerReachable } from '../src/api/offline/connection';
import { savedBookings, savedCars } from '../src/api/offline/savedData';

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => void store.set(key, value)),
    deleteItemAsync: jest.fn(async (key: string) => void store.delete(key)),
  };
});

const goOffline = () => Promise.reject(new ApiError('offline', 'No connection to the server.'));
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
const DATES = { startDate: '2027-01-04', endDate: '2027-01-06' };

/** A token PocketBase accepts as valid until `exp` (seconds). */
const token = (exp: number) => `x.${btoa(JSON.stringify({ exp }))}.x`;
const inAnHour = () => Math.floor(Date.now() / 1000) + 3600;

beforeEach(async () => {
  resetFixtureBookings();
  await AsyncStorage.clear();
});

afterEach(() => jest.restoreAllMocks());

describe('saved data', () => {
  it('searches the saved cars offline, with other filters than were used online', async () => {
    const remote = { ...fixtureCars };
    const cars = savedCars(remote);
    await cars.search({});
    await settle();
    remote.search = goOffline;
    const type = FIXTURE_CARS[0].type;

    const found = await cars.search({ carTypes: [type] });

    expect(found.length).toBe(FIXTURE_CARS.filter((car) => car.type === type).length);
  });

  it('shows a loaded booking offline, and says that the server is out of reach', async () => {
    const remote = { ...fixtureBookings };
    const bookings = savedBookings(remote);
    await remote.create({ id: 'b1', carId: FIXTURE_CARS[0].id, ...DATES, fullName: '', phone: '' });
    await bookings.listForUser('u1');
    remote.listForUser = goOffline;
    const reachable = jest.fn();
    const stop = onServerReachable(reachable);

    const [booking] = await bookings.listForUser('u1');

    expect(booking).toMatchObject({ id: 'b1', car: { location: FIXTURE_CARS[0].location } });
    expect(reachable).toHaveBeenLastCalledWith(false);
    // another user never sees them, and logging out removes them
    await expect(bookings.listForUser('u2')).rejects.toMatchObject({ kind: 'offline' });
    await bookings.forget('u1');
    await expect(bookings.listForUser('u1')).rejects.toMatchObject({ kind: 'offline' });
    stop();
  });

  it('does not hide other errors behind saved data', async () => {
    const remote = { ...fixtureBookings };
    const bookings = savedBookings(remote);
    await bookings.listForUser('u1');
    remote.listForUser = () => Promise.reject(new ApiError('forbidden', 'No.', 403));

    await expect(bookings.listForUser('u1')).rejects.toMatchObject({ kind: 'forbidden' });
  });
});

describe('session', () => {
  it('keeps the token in secure storage only, and restores it', async () => {
    const plain = jest.mocked(AsyncStorage.setItem);
    plain.mockClear();
    pb.authStore.save(token(inAnHour()), { id: 'u1' } as never);
    await settle();
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'carbay.session',
      expect.stringContaining('u1'),
    );
    expect(plain).not.toHaveBeenCalled();

    await expect(restoreSession()).resolves.toBe(true);
    expect(pb.authStore.record?.id).toBe('u1');
  });

  it('drops an expired session', async () => {
    pb.authStore.save(token(1), { id: 'u1' } as never);
    await settle();

    await expect(restoreSession()).resolves.toBe(false);
    expect(pb.authStore.token).toBe('');
  });
});

describe('backend availability', () => {
  type Reply = { status?: number; body: unknown };

  /** Answers by collection, and records what was asked. */
  function serve(reply: (url: string, method: string) => Reply) {
    const calls: { url: string; method: string }[] = [];
    jest.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const call = { url: decodeURIComponent(String(input)), method: init?.method ?? 'GET' };
      calls.push(call);
      const { status = 200, body } = reply(call.url, call.method);
      return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    return calls;
  }
  const list = (items: unknown[]) => ({
    body: { page: 1, perPage: 1000, totalItems: items.length, totalPages: 1, items },
  });
  const saved = {
    id: 'booking00000001',
    user_id: 'u1',
    listing_id: 'car-1',
    start_date: '2027-01-04 00:00:00.000Z',
    end_date: '2027-01-06 00:00:00.000Z',
    total_price: 600,
  };
  const input = {
    id: saved.id,
    userId: 'u1',
    carId: 'car-1',
    ...DATES,
    fullName: '',
    phone: '',
  };

  beforeEach(() => pb.authStore.save(token(inAnHour()), { id: 'u1' } as never));

  it('leaves out cars that are booked in the period', async () => {
    const calls = serve((url) =>
      url.includes('/bookings/')
        ? list([{ listing_id: 'taken' }])
        : list([{ id: 'taken' }, { id: 'free' }]),
    );

    const cars = await backendCars.search({ period: DATES });

    expect(cars.map((car) => car.id)).toEqual(['free']);
    const asked = calls.find((call) => call.url.includes('/bookings/'))!.url;
    expect(asked).toContain('2027-01-06 23:59:59.999Z');
    expect(asked).toContain('2027-01-04 00:00:00.000Z');
  });

  it('refuses a car that was taken since the search, without creating anything', async () => {
    const calls = serve(() => list([{ id: 'someone-else' }]));

    await expect(backendBookings.create(input)).rejects.toMatchObject({ kind: 'conflict' });
    expect(calls.some((call) => call.method === 'POST')).toBe(false);
  });

  it('does not book twice when the first answer was lost', async () => {
    const calls = serve((url) =>
      url.includes(`/records/${saved.id}`) ? { body: saved } : list([{ id: saved.id }]),
    );

    await expect(backendBookings.create(input)).resolves.toMatchObject({ id: saved.id });
    expect(calls.some((call) => call.method === 'POST')).toBe(false);
  });
});
