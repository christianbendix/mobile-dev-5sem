import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BookingNotice } from './src/components/BookingNotice/BookingNotice';
import { AuthProvider } from './src/context/AuthContext';
import { BookingQueueProvider } from './src/context/BookingQueueContext';
import { NetworkProvider } from './src/context/NetworkContext';
import { SearchProvider } from './src/context/SearchContext';
import { RootNavigator } from './src/navigation/RootNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <NetworkProvider>
        <AuthProvider>
          <BookingQueueProvider>
            <SearchProvider>
              <RootNavigator />
              <BookingNotice />
              <StatusBar style="auto" />
            </SearchProvider>
          </BookingQueueProvider>
        </AuthProvider>
      </NetworkProvider>
    </SafeAreaProvider>
  );
}
