import { act, render, screen } from '@testing-library/react-native';
import { Platform, Text } from 'react-native';

import { NetworkProvider, useIsOnline } from '../src/context/NetworkContext';

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: { addEventListener: jest.fn(() => jest.fn()) },
}));

function Status() {
  return <Text>{useIsOnline() ? 'Online' : 'Offline'}</Text>;
}

it('follows the browser going offline and online on web', async () => {
  jest.replaceProperty(Platform, 'OS', 'web' as never);
  const listeners: Record<string, () => void> = {};
  Object.assign(window, {
    addEventListener: (type: string, listener: () => void) => (listeners[type] = listener),
    removeEventListener: jest.fn(),
  });
  await render(
    <NetworkProvider>
      <Status />
    </NetworkProvider>,
  );

  await act(async () => listeners.offline());
  expect(screen.getByText('Offline')).toBeTruthy();
  await act(async () => listeners.online());
  expect(screen.getByText('Online')).toBeTruthy();
});
