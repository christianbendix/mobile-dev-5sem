/* ___ Record ids _____________________________________
    PocketBase accepts an id made by the client: 15
    lowercase letters and digits. Making it on the
    phone means a booking that is sent twice is still
    one booking, because the second one is refused.
   ____________________________________________________*/

import * as Crypto from 'expo-crypto';

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

export function newRecordId(): string {
  return Array.from(Crypto.getRandomBytes(15), (byte) => ALPHABET[byte % ALPHABET.length]).join('');
}
