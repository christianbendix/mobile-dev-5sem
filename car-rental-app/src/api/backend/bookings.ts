import { pb } from '../client';
import { COLLECTIONS } from '../config';
import type { BookingsApi } from '../contract';
import { ApiError, CAR_TAKEN, toApiError } from '../errors';
import { rentalDays } from '../pricing';
import { signedInUserId } from './auth';
import { overlapFilter } from './cars';
import { fileUrl } from './files';
import { BOOKING_EXPAND, toBooking, type BookingRecord, type ListingRecord } from './records';

export const backendBookings: BookingsApi = {
  async listForUser(userId) {
    try {
      const records = await pb.collection(COLLECTIONS.bookings).getFullList<BookingRecord>({
        filter: pb.filter('user_id = {:userId}', { userId }),
        expand: BOOKING_EXPAND,
        sort: '-start_date',
        requestKey: 'bookings-for-user',
      });
      return records.map((record) => toBooking(record, new Date(), fileUrl));
    } catch (cause) {
      throw toApiError(cause, 'Could not load bookings.');
    }
  },

  async create(input) {
    const userId = await signedInUserId(input.userId);
    if (input.userId && input.userId !== userId) {
      throw new ApiError('unauthorized', 'Log in again to finish this booking.');
    }
    const bookings = pb.collection(COLLECTIONS.bookings);

    try {
      // Someone may have booked it since the search. This narrows the gap but
      // does not close it: only a rule on the server can.
      const clashes = await bookings.getFullList<{ id: string }>({
        filter: `${pb.filter('listing_id = {:car}', { car: input.carId })} && ${overlapFilter(input.startDate, input.endDate)}`,
        fields: 'id',
        requestKey: null,
      });
      // our own id: an earlier try got through, but its answer never reached us
      if (input.id && clashes.some((clash) => clash.id === input.id)) {
        const saved = await bookings.getOne<BookingRecord>(input.id, {
          expand: BOOKING_EXPAND,
          requestKey: null,
        });
        return toBooking(saved, new Date(), fileUrl);
      }
      if (clashes.length) throw new ApiError('conflict', CAR_TAKEN, 409);

      // `total_price` is required by the schema and there is no server hook to
      // compute it, so price from the listing as stored rather than from the
      // Car the screen passed around. The schema has no fields for the driver's
      // name and phone, so those are not persisted.
      const listing = await pb
        .collection(COLLECTIONS.listings)
        .getOne<ListingRecord>(input.carId, { requestKey: null });
      const totalPrice = (listing.daily_price ?? 0) * rentalDays(input.startDate, input.endDate);

      const record = await bookings.create<BookingRecord>(
        {
          ...(input.id ? { id: input.id } : {}),
          user_id: userId,
          listing_id: input.carId,
          start_date: input.startDate,
          end_date: input.endDate,
          total_price: totalPrice,
        },
        { expand: BOOKING_EXPAND, requestKey: null },
      );
      return toBooking(record, new Date(), fileUrl);
    } catch (cause) {
      throw toApiError(cause, 'Could not create the booking.');
    }
  },

  // nothing is saved on the phone at this level, see offline/savedData.ts
  async forget() {},
};
