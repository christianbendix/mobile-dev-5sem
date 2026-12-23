import NetInfo from '@react-native-community/netinfo';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import App from '../App';
import { ApiError } from '../src/api';
import { fixtureBookings, resetFixtureBookings } from '../src/api/fixtures';
import { FIXTURE_CARS } from '../src/api/fixtures/data';

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: { addEventListener: jest.fn(() => jest.fn()) },
}));

const mockCreate = jest.fn();
const mockUser = { id: 'user-1', name: 'Iben', email: 'iben@example.com' };

jest.mock('../src/api', () => {
  const actual = jest.requireActual('../src/api');
  const fixtures = jest.requireActual('../src/api/fixtures');
  return {
    ...actual,
    api: {
      ...actual.api,
      cars: fixtures.fixtureCars,
      locations: fixtures.fixtureLocations,
      bookings: {
        ...fixtures.fixtureBookings,
        create: (input: unknown) => mockCreate(input),
      },
      // already logged in from last time
      auth: { ...actual.api.auth, restoreSession: async () => mockUser },
    },
  };
});

const CAR = [...FIXTURE_CARS].sort((a, b) => a.pricePerDay - b.pricePerDay)[0];

async function setConnection(isConnected: boolean) {
  await act(async () => {
    jest
      .mocked(NetInfo.addEventListener)
      .mock.calls.forEach(([listener]) => listener({ isConnected } as never));
  });
}

async function bookOffline() {
  await render(<App />);
  // straight to Home: the session was restored
  await fireEvent.press(await screen.findByText('Where do you want to pick up?'));
  await fireEvent.changeText(
    screen.getByPlaceholderText('Address, city, station or airport'),
    'odense st',
  );
  await fireEvent.press(await screen.findByText('Odense Station'));
  await fireEvent.press(screen.getByText('Search cars'));
  await fireEvent.press(await screen.findByText(CAR.name));
  await fireEvent.press(await screen.findByText('Book'));
  await fireEvent.changeText(
    screen.getByPlaceholderText('So the provider can reach you'),
    '12345678',
  );
  await fireEvent.changeText(screen.getByPlaceholderText('Age of the driver'), '40');
  await setConnection(false);
  await fireEvent.press(screen.getByText('Confirm booking'));
}

beforeEach(() => {
  resetFixtureBookings();
  mockCreate.mockReset();
  mockCreate.mockImplementation(fixtureBookings.create);
});

it('says at once that the booking waits, and confirms it when the connection is back', async () => {
  await bookOffline();

  expect(await screen.findByText('Saved, not booked yet')).toBeTruthy();
  expect(mockCreate).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByText('See my rentals'));
  expect(await screen.findByText('Pending')).toBeTruthy();

  await setConnection(true);
  expect(await screen.findByText('Your booking is confirmed')).toBeTruthy();
  expect(screen.queryByText('Pending')).toBeNull();
  await fireEvent.press(screen.getByLabelText('Close message'));
  expect(screen.queryByText('Your booking is confirmed')).toBeNull();
});

it('says why when the car was taken in the meantime', async () => {
  mockCreate.mockRejectedValue(new ApiError('conflict', 'Taken by someone else.', 409));
  await bookOffline();
  await fireEvent.press(await screen.findByText('See my rentals'));
  await setConnection(true);

  expect(await screen.findByText('Your booking did not go through')).toBeTruthy();
  expect(screen.getByText('Taken by someone else.')).toBeTruthy();
  await fireEvent.press(screen.getByText('Remove'));
  expect(screen.queryByText('Taken by someone else.')).toBeNull();
});
