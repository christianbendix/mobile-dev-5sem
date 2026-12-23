/**
 * In-memory stand-in for the car and booking queries, satisfying the same
 * contract as src/api/backend, for demoing or developing without the server
 * (DATA_SOURCE = 'fixtures'). It holds no auth: login always hits the backend.
 *
 * Bookings created here live for the session only.
 */
import type { Booking, BookingsApi, Car, CarsApi, LocationsApi } from '../contract';
import { ApiError, CAR_TAKEN } from '../errors';
import { filterOptionsFor } from '../filterOptions';
import { sortByDistance } from '../geo';
import { matchesFilters } from '../matchesFilters';
import { rentalDays } from '../pricing';
import { FIXTURE_CARS, FIXTURE_LOCATIONS } from './data';

/** mirrors the backend's `sort: 'daily_price'`, so ordering is consistent */
function byPrice(cars: Car[]): Car[] {
  return [...cars].sort((a, b) => a.pricePerDay - b.pricePerDay);
}

/** Both days count, as in the backend: times are not stored, so a same-day handover could clash. */
function isBooked(carId: string, startDate: string, endDate: string): boolean {
  return created.some((b) => b.carId === carId && b.startDate <= endDate && b.endDate >= startDate);
}

export const fixtureCars: CarsApi = {
  async listAll() {
    return byPrice(FIXTURE_CARS);
  },

  async listHighlighted(limit = 3) {
    return byPrice(FIXTURE_CARS).slice(0, limit);
  },

  async search(filters) {
    const { period } = filters;
    const cars = byPrice(
      FIXTURE_CARS.filter(
        (car) =>
          matchesFilters(car, filters) &&
          !(period && isBooked(car.id, period.startDate, period.endDate)),
      ),
    );
    return filters.near ? sortByDistance(cars, filters.near) : cars;
  },

  async filterOptions() {
    return filterOptionsFor(FIXTURE_CARS);
  },

  async getById(id) {
    const car = FIXTURE_CARS.find((candidate) => candidate.id === id);
    if (!car) {
      throw new ApiError('not-found', 'That car no longer exists.', 404);
    }
    // fixtures carry no specs or uploaded files, so only the basics are filled
    return { ...car, provider: { name: car.vendorName } };
  },
};

export const fixtureLocations: LocationsApi = {
  async list() {
    return [...FIXTURE_LOCATIONS];
  },
};

const created: Booking[] = [];

/** For tests: every car is free again. */
export function resetFixtureBookings() {
  created.length = 0;
}

export const fixtureBookings: BookingsApi = {
  async listForUser() {
    return [...created];
  },

  async create(input) {
    const car = FIXTURE_CARS.find((candidate) => candidate.id === input.carId);
    if (!car) {
      throw new ApiError('not-found', 'That car no longer exists.', 404);
    }
    if (isBooked(car.id, input.startDate, input.endDate)) {
      throw new ApiError('conflict', CAR_TAKEN, 409);
    }

    const booking: Booking = {
      id: input.id ?? `fixture-booking-${created.length + 1}`,
      carId: car.id,
      carName: car.name,
      vendorName: car.vendorName,
      startDate: input.startDate,
      endDate: input.endDate,
      totalPrice: car.pricePerDay * rentalDays(input.startDate, input.endDate),
      status: 'active',
      car,
    };
    created.push(booking);
    return booking;
  },

  async forget() {},
};
