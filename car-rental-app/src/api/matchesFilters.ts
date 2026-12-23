/* ___ Filter matching ________________________________
    The backend's search filter, done on the phone. The
    fixtures use it, and so does an offline search in
    the saved cars. It cannot see other people's
    bookings, so `period` is left to the backend.
   ____________________________________________________*/

import type { Car, CarFilters } from './contract';
import { distanceKm } from './geo';

export function matchesFilters(car: Car, filters: CarFilters): boolean {
  const query = filters.query?.trim().toLowerCase();
  if (query) {
    const haystack = `${car.name} ${car.vendorName} ${car.type}`.toLowerCase();
    if (!haystack.includes(query)) return false;
  }
  const inList = (list: string[] | undefined, value: string) =>
    !list?.length || list.includes(value);
  if (!inList(filters.brands, car.make)) return false;
  if (!inList(filters.vendors, car.vendorName)) return false;
  if (!inList(filters.carTypes, car.type)) return false;
  if (filters.transmission && car.transmission !== filters.transmission) return false;
  if (filters.minPricePerDay !== undefined && car.pricePerDay < filters.minPricePerDay) {
    return false;
  }
  if (filters.maxPricePerDay !== undefined && car.pricePerDay > filters.maxPricePerDay) {
    return false;
  }
  if (filters.driverAge !== undefined && (car.minDriverAge ?? 0) > filters.driverAge) {
    return false;
  }
  if (filters.near && filters.radiusKm !== undefined) {
    if (!car.coordinates) return false;
    if (distanceKm(car.coordinates, filters.near) >= filters.radiusKm) return false;
  }

  return true;
}
