import AsyncStorage from '@react-native-async-storage/async-storage';
import PocketBase, { AsyncAuthStore, type AuthRecord } from 'pocketbase';

import { POCKETBASE_URL } from './config';
import { secureStorage } from './secureStorage';

const SESSION_KEY = 'carbay.session';

// The token is only ever written to the phone's secure storage (NFR-4). It is
// read back at a cold start, so bookings can be shown without a connection.
const authStore = new AsyncAuthStore({
  save: (serialized) => secureStorage.set(SESSION_KEY, serialized),
  clear: () => secureStorage.remove(SESSION_KEY),
});

/**
 * The one PocketBase instance. Only modules inside src/api/backend/ should
 * import this — everything else goes through the `api` object in src/api.
 */
export const pb = new PocketBase(POCKETBASE_URL, authStore);

// older versions of the app kept the token in plain storage: remove it
void AsyncStorage.removeItem('pb_auth');

/** Puts the saved session back in the client. False when there is none, or it has expired. */
export async function restoreSession(): Promise<boolean> {
  try {
    const raw = await secureStorage.get(SESSION_KEY);
    if (!raw) return false;
    const { token, record } = JSON.parse(raw) as { token: string; record: AuthRecord };
    pb.authStore.save(token, record);
    if (pb.authStore.isValid && record) return true;
    pb.authStore.clear();
  } catch {
    // unreadable: the same as no session
  }
  return false;
}

export async function isReachable(): Promise<boolean> {
  try {
    // requestKey: null disables auto-cancellation
    const { code } = await pb.health.check({ requestKey: null });
    return code === 200;
  } catch {
    return false;
  }
}

export { POCKETBASE_URL };
