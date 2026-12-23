/* ___ Booking status _________________________________
    The backend has no status field, so it is worked
    out from the dates. Used for fresh bookings and
    for saved ones, which may have ended since.
   ____________________________________________________*/

import type { BookingStatus } from './contract';

/** A booking is active until its return date has passed. */
export function bookingStatus(endDate: string, today = new Date()): BookingStatus {
  return endDate < today.toISOString().slice(0, 10) ? 'completed' : 'active';
}
