import * as Crypto from 'expo-crypto';

import { pb, restoreSession } from '../client';
import { COLLECTIONS } from '../config';
import type { AuthApi, AuthUser } from '../contract';
import { ApiError, toApiError } from '../errors';
import { newRecordId } from '../recordId';
import { secureStorage } from '../secureStorage';
import type { UserRecord } from './records';

function toAuthUser(record: UserRecord): AuthUser {
  return {
    id: record.id,
    name: record.name ?? '',
    email: record.email ?? '',
  };
}

const GUEST_KEY = 'carbay.guest-account';

type SavedGuest = {
  email: string;
  password: string;
  /** missing on guests saved by older versions of the app */
  id?: string;
  name?: string;
  /** false until the server has the account, fx when the guest booked offline */
  created?: boolean;
};

// The guest account's password never leaves the phone: it is made from the OS's
// secure random source and kept in the keystore/keychain (NFR-4), like a token.
function randomPassword(): string {
  return Array.from(Crypto.getRandomBytes(24), (b) => b.toString(16).padStart(2, '0')).join('');
}

async function savedGuest(): Promise<SavedGuest | null> {
  const raw = await secureStorage.get(GUEST_KEY);
  return raw ? (JSON.parse(raw) as SavedGuest) : null;
}

function saveGuest(guest: SavedGuest): Promise<void> {
  return secureStorage.set(GUEST_KEY, JSON.stringify(guest));
}

/** The guest as the app knows them, before the server has confirmed anything. */
function localGuest(guest: SavedGuest): AuthUser | null {
  return guest.id ? { id: guest.id, name: guest.name ?? '', email: guest.email } : null;
}

/** Creates the guest's account if the server does not have it yet, and logs in. */
async function logInGuest(guest: SavedGuest): Promise<AuthUser> {
  if (guest.created === false) {
    try {
      await pb.collection(COLLECTIONS.users).create({
        id: guest.id,
        name: guest.name,
        email: guest.email,
        password: guest.password,
        passwordConfirm: guest.password,
      });
    } catch (cause) {
      const normalised = toApiError(cause, 'Could not save your details.');
      if (normalised.kind !== 'invalid') throw normalised;
      // Either an earlier try got through without its answer reaching us, and
      // then the password works, or the email belongs to somebody's account.
      try {
        const user = await backendAuth.login(guest.email, guest.password);
        await saveGuest({ ...guest, id: user.id, created: true });
        return user;
      } catch (loginCause) {
        if (toApiError(loginCause, '').kind === 'offline') throw loginCause;
      }
      const fields = (cause as { response?: { data?: Record<string, unknown> } }).response?.data;
      throw new ApiError(
        'invalid',
        fields && 'email' in fields
          ? 'Use a valid email. If this email already has a CarBay account, log in to book.'
          : 'Check your name and email.',
        normalised.status,
        cause,
      );
    }
  }
  const user = await backendAuth.login(guest.email, guest.password);
  await saveGuest({ ...guest, id: user.id, name: user.name, created: true });
  return user;
}

/** Who the server sees us as. A guest without a session is logged in first. */
export async function signedInUserId(expected?: string): Promise<string> {
  const { record, isValid } = pb.authStore;
  if (record && isValid) return record.id;
  const guest = await savedGuest();
  if (!guest) throw new ApiError('unauthorized', 'You must be logged in to book.');
  // never book an account holder's car under the guest who once used this phone
  if (expected && guest.id && guest.id !== expected) {
    throw new ApiError('unauthorized', 'Log in again to finish this booking.');
  }
  return (await logInGuest(guest)).id;
}

/**
 * Real PocketBase auth. Unlike the car and booking queries this always runs
 * against the backend: the `users` collection works today.
 */
export const backendAuth: AuthApi = {
  async login(identity, password) {
    try {
      const { record } = await pb
        .collection(COLLECTIONS.users)
        .authWithPassword<UserRecord>(identity.trim(), password);
      return toAuthUser(record);
    } catch (cause) {
      // PocketBase answers 400 for both an unknown identity and a bad password,
      // so there is nothing more specific to tell the user than this
      const normalised = toApiError(cause, 'Could not log in.');
      if (normalised.kind === 'offline') throw normalised;
      throw new ApiError('unauthorized', 'Wrong email or password.', normalised.status, cause);
    }
  },

  async signUp(name, email, password) {
    try {
      await pb.collection(COLLECTIONS.users).create({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        passwordConfirm: password,
      });
    } catch (cause) {
      const normalised = toApiError(cause, 'Could not create the account.');
      if (normalised.kind === 'offline') throw normalised;
      const fields = (cause as { response?: { data?: Record<string, unknown> } }).response?.data;
      throw new ApiError(
        'invalid',
        fields && 'password' in fields
          ? 'Use a password with at least 8 characters.'
          : fields && 'email' in fields
            ? 'Use a valid email that has no account yet.'
            : 'Check your name, email and password.',
        normalised.status,
        cause,
      );
    }
    return backendAuth.login(email.trim().toLowerCase(), password);
  },

  async guest(name, email) {
    const address = email.trim().toLowerCase();
    const previous = await savedGuest();
    const guest: SavedGuest =
      previous?.email === address
        ? previous
        : {
            id: newRecordId(),
            name: name.trim(),
            email: address,
            password: randomPassword(),
            created: false,
          };
    // saved before it is sent, so the password is never lost if the answer is
    await saveGuest(guest);
    try {
      return await logInGuest(guest);
    } catch (cause) {
      const error = toApiError(cause, 'Could not save your details.');
      const local = localGuest(guest);
      if (error.kind === 'offline' && local) return local;
      if (previous) await saveGuest(previous);
      else await secureStorage.remove(GUEST_KEY);
      throw error;
    }
  },

  async restoreSession() {
    return (await restoreSession()) ? backendAuth.currentUser() : null;
  },

  async restoreGuest() {
    const guest = await savedGuest();
    if (!guest) return null;
    try {
      return await logInGuest(guest);
    } catch (cause) {
      // offline: still show the rentals saved on this phone
      return toApiError(cause, '').kind === 'offline' ? localGuest(guest) : null;
    }
  },

  logout() {
    pb.authStore.clear();
  },

  currentUser() {
    const record = pb.authStore.record;
    return record ? toAuthUser(record as UserRecord) : null;
  },
};
