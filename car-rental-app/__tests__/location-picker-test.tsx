import NetInfo from '@react-native-community/netinfo';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { LocationPicker } from '../src/components/LocationPicker/LocationPicker';
import { OnlineStatusHeader } from '../src/components/OnlineStatusHeader';
import { NetworkProvider } from '../src/context/NetworkContext';
import type { SearchOrigin } from '../src/types/search';

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: { addEventListener: jest.fn(() => jest.fn()) },
}));

const ADDRESS = {
  id: 'a1',
  label: 'Vestergade 10, 5000 Odense',
  coordinates: { lat: 55.4, lon: 10.38 },
};
const mockSuggest = jest.fn();

jest.mock('../src/api', () => {
  const actual = jest.requireActual('../src/api');
  const fixtures = jest.requireActual('../src/api/fixtures');
  return {
    ...actual,
    api: {
      ...actual.api,
      locations: fixtures.fixtureLocations,
      // read lazily: this factory runs before `mockSuggest` is initialised
      addresses: { suggest: (text: string) => mockSuggest(text) },
    },
  };
});

const onSelect = jest.fn();

async function openPicker(selected: SearchOrigin | null) {
  await render(
    <LocationPicker
      visible
      title="Pick-up location"
      selected={selected}
      onSelect={onSelect}
      onClose={jest.fn()}
    />,
  );
}

beforeEach(() => {
  onSelect.mockReset();
  mockSuggest.mockReset();
  mockSuggest.mockResolvedValue([ADDRESS]);
});

describe('LocationPicker', () => {
  it('marks the current location when it is the one chosen', async () => {
    await openPicker({ kind: 'current' });

    expect(
      screen.getByRole('button', { name: 'Use my current location', selected: true }),
    ).toBeTruthy();
    expect(await screen.findByText('Aalborg Airport')).toBeTruthy();
    expect(screen.getAllByRole('button', { selected: true })).toHaveLength(1);
  });

  it('marks the chosen address among the suggestions, and can choose it again', async () => {
    const { label, coordinates } = ADDRESS;
    await openPicker({ kind: 'address', label, coordinates });
    await fireEvent.changeText(
      screen.getByPlaceholderText('Address, city, station or airport'),
      'vestergade 10',
    );

    await fireEvent.press(await screen.findByRole('button', { name: label, selected: true }));

    expect(onSelect).toHaveBeenCalledWith({ kind: 'address', label, coordinates });
  });
});

describe('OnlineStatusHeader', () => {
  it('makes offline stand out from online', async () => {
    await render(
      <NetworkProvider>
        <OnlineStatusHeader />
      </NetworkProvider>,
    );
    const onlineStyle = screen.getByText('Online').props.style;

    const listener = jest.mocked(NetInfo.addEventListener).mock.calls.at(-1)![0];
    await act(async () => listener({ isConnected: false } as Parameters<typeof listener>[0]));

    expect(screen.getByText('Offline').props.style).not.toEqual(onlineStyle);
  });
});
