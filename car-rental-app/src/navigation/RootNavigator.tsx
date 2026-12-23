import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useAuth } from '../context/AuthContext';
import { ActualBookingScreen } from '../screens/ActualBookingScreen';
import { BookingConfirmationScreen } from '../screens/BookingConfirmationScreen';
import { LoginScreen } from '../screens/LoginScreen/LoginScreen';
import { PreviewBookingScreen } from '../screens/PreviewBookingScreen/PreviewBookingScreen';
import { MainTabs } from './MainTabs';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const { user, isRestoring } = useAuth();
  // a moment at start-up, while secure storage is read
  if (isRestoring) return null;

  return (
    <NavigationContainer>
      {/* only read once: logging in or out later is handled by the screens */}
      <Stack.Navigator initialRouteName={user ? 'MainTabs' : 'Login'}>
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
        <Stack.Screen
          name="PreviewBooking"
          component={PreviewBookingScreen}
          options={{ headerShown: false, presentation: 'fullScreenModal' }}
        />
        <Stack.Screen
          name="ActualBooking"
          component={ActualBookingScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="BookingConfirmation"
          component={BookingConfirmationScreen}
          options={{ headerShown: false, gestureEnabled: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
