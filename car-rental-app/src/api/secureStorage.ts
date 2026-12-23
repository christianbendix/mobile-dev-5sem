/* ___ Secure storage _________________________________
    The phone's keychain/keystore, for tokens and the
    guest password (NFR-4). Browsers have nothing like
    it, so on web the values only live in memory: the
    preview works, and no secret is written to disk.
   ____________________________________________________*/

import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const memory = new Map<string, string>();
const isWeb = Platform.OS === 'web';

export const secureStorage = {
  async get(key: string): Promise<string | null> {
    return isWeb ? (memory.get(key) ?? null) : SecureStore.getItemAsync(key);
  },
  async set(key: string, value: string): Promise<void> {
    if (isWeb) memory.set(key, value);
    else await SecureStore.setItemAsync(key, value);
  },
  async remove(key: string): Promise<void> {
    if (isWeb) memory.delete(key);
    else await SecureStore.deleteItemAsync(key);
  },
};
