/**
 * The API layer's public contract: the domain models the app consumes, and the
 * query surface it is allowed to call. Screens and contexts depend on these
 * types only — never on PocketBase records or the pocketbase SDK.
 */

export type Coordinates = { lat: number; lon: number };

export type Transmission = 'automatic' | 'manual';

export type Car = {
  id: string;
  name: string;
  /** the car brand, fx "Toyota" (the rental company is the vendor) */
  make: string;
  vendorName: string;
  /** the car type (category), fx "Economy" or "SUV" */
  type: string;
  /** missing when the vehicle does not say */
  transmission?: Transmission;
  pricePerDay: number;
  location: string;
  /** the provider's minimum driver age; missing when the provider sets none */
  minDriverAge?: number;
  /** where the car is picked up; missing when the location is not viewable */
  coordinates?: Coordinates;
  /** absolute URL of the vehicle photo; missing when no file is uploaded */
  imageUrl?: string;
  /** absolute URL of the rental company's logo; missing when none is uploaded */
  vendorLogoUrl?: string;
  seats?: number;
};

/**
 * Everything the details screen shows about one listing: the car itself, the
 * vehicle's specs, the provider (rental company) and the pickup location.
 * Image URLs are absolute and missing when no file is uploaded.
 */
export type CarDetails = Car & {
  doors?: number;
  automatic?: boolean;
  airconditioning?: boolean;
  provider: {
    name: string;
    description?: string;
    logoUrl?: string;
    rating?: number;
    minDriverAge?: number;
  };
  address?: string;
};

/** A place where cars can be picked up (a row in `locations`). */
export type RentalLocation = {
  id: string;
  name: string;
  city: string;
  coordinates: Coordinates;
};

/** An address the user can search from. */
export type AddressSuggestion = {
  id: string;
  label: string;
  coordinates: Coordinates;
};

/** `pending` and `failed` are bookings on this phone that the server has not confirmed. */
export type BookingStatus = 'active' | 'completed' | 'pending' | 'failed';

export type Booking = {
  id: string;
  carId: string;
  carName: string;
  vendorName: string;
  startDate: string;
  endDate: string;
  totalPrice: number;
  status: BookingStatus;
  /** the booked listing, fx for its photo, pickup location or booking again; missing when not viewable */
  car?: Car;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
};

/**
 * Criteria for a car search. Every field is optional: {} means "everything".
 * A list matches any of its values; an empty list does not restrict.
 */
export type CarFilters = {
  /** free-text match against car name, vendor and type */
  query?: string;
  /** car brands, fx ["Toyota", "BMW"] */
  brands?: string[];
  /** rental companies, by name */
  vendors?: string[];
  /** car types (categories), fx ["Economy", "SUV"] */
  carTypes?: string[];
  transmission?: Transmission;
  minPricePerDay?: number;
  maxPricePerDay?: number;
  /** only cars whose provider accepts a driver of this age */
  driverAge?: number;
  /** sort results nearest-first from this point (cars without coordinates last) */
  near?: Coordinates;
  /** only cars that are free from the first to the last day (YYYY-MM-DD, both included) */
  period?: { startDate: string; endDate: string };
  /** with `near`, also drop cars further away than this; no cut-off when unset */
  radiusKm?: number;
};

export type NewBooking = {
  /** made on the phone, so sending the same booking twice still gives one booking */
  id?: string;
  /** who it is for; refused when somebody else is logged in by the time it is sent */
  userId?: string;
  carId: string;
  /** ISO date, YYYY-MM-DD */
  startDate: string;
  /** ISO date, YYYY-MM-DD */
  endDate: string;
  fullName: string;
  phone: string;
};

/** What the search filters can offer: the values that occur in the listings. */
export type FilterOptions = {
  brands: string[];
  vendors: string[];
  carTypes: string[];
  transmissions: Transmission[];
  /** cheapest and dearest daily price; null when there are no listings */
  priceRange: { min: number; max: number } | null;
};

export type AuthApi = {
  /** Throws ApiError('unauthorized') when the credentials are refused. */
  login(identity: string, password: string): Promise<AuthUser>;
  /** Creates an account and logs it in. Throws ApiError('invalid') with a displayable message. */
  signUp(name: string, email: string, password: string): Promise<AuthUser>;
  /**
   * The account a guest books under. bookings.user_id is required, so a guest
   * who books gets an account behind the scenes, made from name and email and
   * remembered on this phone. Offline, the account is made when the booking is sent. Throws ApiError('invalid') when the email
   * already belongs to a real account.
   */
  guest(name: string, email: string): Promise<AuthUser>;
  /** The session kept in secure storage, or null when there is none or it has expired. */
  restoreSession(): Promise<AuthUser | null>;
  /** The guest account remembered on this phone, or null. Works offline too. */
  restoreGuest(): Promise<AuthUser | null>;
  logout(): void;
  /** The session restored from the token store, if any. */
  currentUser(): AuthUser | null;
};

export type CarsApi = {
  /** Every car, cheapest first; kept on the phone for offline searches. */
  listAll(): Promise<Car[]>;
  listHighlighted(limit?: number): Promise<Car[]>;
  search(filters: CarFilters): Promise<Car[]>;
  /** Every brand, vendor, car type, transmission and the price range on offer. */
  filterOptions(): Promise<FilterOptions>;
  /** Throws ApiError('not-found') when the listing does not exist. */
  getById(id: string): Promise<CarDetails>;
};

export type LocationsApi = {
  /** Every rental location, sorted by city then name. */
  list(): Promise<RentalLocation[]>;
};

export type AddressesApi = {
  /** The Danish address best matching what the user has typed so far, or nothing. */
  suggest(text: string): Promise<AddressSuggestion[]>;
};

export type BookingsApi = {
  listForUser(userId: string): Promise<Booking[]>;
  /**
   * Resolves pricing itself, so callers pass only what the user chose. Throws
   * ApiError('conflict') when the car is taken in that period.
   */
  create(input: NewBooking): Promise<Booking>;
  /** Removes the user's saved bookings from this phone, fx at logout. */
  forget(userId: string): Promise<void>;
};

export type Api = {
  /** True when the backend answers its health check. */
  isReachable(): Promise<boolean>;
  auth: AuthApi;
  cars: CarsApi;
  locations: LocationsApi;
  addresses: AddressesApi;
  bookings: BookingsApi;
};
