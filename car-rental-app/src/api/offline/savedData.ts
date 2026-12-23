/* ___ Saved data _____________________________________
    Wraps the car, location and booking queries so that
    what has been fetched is kept on the phone and used
    when there is no connection (NFR-K1, US10). Online
    answers always win; saved ones are only a fallback.
    Nothing secret is stored here, see secureStorage.
   ____________________________________________________*/

import AsyncStorage from '@react-native-async-storage/async-storage';

import { bookingStatus } from '../bookingStatus';
import type {
  Booking,
  BookingsApi,
  Car,
  CarDetails,
  CarsApi,
  FilterOptions,
  LocationsApi,
} from '../contract';
import { matchesFilters } from '../matchesFilters';
import { sortByDistance } from '../geo';
import { isOffline, track } from './connection';

const PREFIX = 'carbay.saved.';
const CATALOG_MAX_AGE_MS = 5 * 60 * 1000;

async function read<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

/** Saving is a bonus: a full disk must not break the request it belongs to. */
async function write(key: string, value: unknown): Promise<void> {
  await AsyncStorage.setItem(PREFIX + key, JSON.stringify(value)).catch(() => undefined);
}

async function withFallback<T>(
  request: Promise<T>,
  save: (result: T) => Promise<void>,
  load: () => Promise<T | null>,
): Promise<T> {
  try {
    const result = await track(request);
    await save(result);
    return result;
  } catch (cause) {
    if (!isOffline(cause)) throw cause;
    const saved = await load();
    if (saved === null) throw cause;
    return saved;
  }
}

export function savedCars(remote: CarsApi): CarsApi {
  let catalogSavedAt = 0;

  // Every car, so an offline search works for other places and filters too
  async function saveCatalog() {
    if (Date.now() - catalogSavedAt < CATALOG_MAX_AGE_MS) return;
    catalogSavedAt = Date.now();
    try {
      await write('catalog', await remote.listAll());
    } catch {
      catalogSavedAt = 0;
    }
  }

  return {
    listAll: () => remote.listAll(),
    listHighlighted: (limit) => remote.listHighlighted(limit),

    search: (filters) =>
      withFallback(
        remote.search(filters),
        async () => void saveCatalog(),
        async () => {
          const catalog = await read<Car[]>('catalog');
          if (!catalog) return null;
          const cars = catalog
            .filter((car) => matchesFilters(car, filters))
            .sort((a, b) => a.pricePerDay - b.pricePerDay);
          return filters.near ? sortByDistance(cars, filters.near) : cars;
        },
      ),

    filterOptions: () =>
      withFallback<FilterOptions>(
        remote.filterOptions(),
        (options) => write('filter-options', options),
        () => read('filter-options'),
      ),

    getById: (id) =>
      withFallback<CarDetails>(
        remote.getById(id),
        (details) => write(`car.${id}`, details),
        async () => {
          const details = await read<CarDetails>(`car.${id}`);
          if (details) return details;
          const car = (await read<Car[]>('catalog'))?.find((candidate) => candidate.id === id);
          return car ? { ...car, provider: { name: car.vendorName } } : null;
        },
      ),
  };
}

export function savedLocations(remote: LocationsApi): LocationsApi {
  return {
    list: () =>
      withFallback(
        remote.list(),
        (locations) => write('locations', locations),
        () => read('locations'),
      ),
  };
}

export function savedBookings(remote: BookingsApi): BookingsApi {
  const key = (userId: string) => `bookings.${userId}`;

  return {
    listForUser: (userId) =>
      withFallback<Booking[]>(
        remote.listForUser(userId),
        (bookings) => write(key(userId), bookings),
        async () => {
          const saved = await read<Booking[]>(key(userId));
          // a rental may have ended since it was saved
          return saved && saved.map((b) => ({ ...b, status: bookingStatus(b.endDate) }));
        },
      ),

    async create(input) {
      const booking = await track(remote.create(input));
      if (input.userId) {
        const saved = (await read<Booking[]>(key(input.userId))) ?? [];
        await write(key(input.userId), [booking, ...saved.filter((b) => b.id !== booking.id)]);
      }
      return booking;
    },

    async forget(userId) {
      await AsyncStorage.removeItem(PREFIX + key(userId)).catch(() => undefined);
      await remote.forget(userId);
    },
  };
}
