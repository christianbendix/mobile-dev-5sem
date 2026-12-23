/* ___ Server connection ______________________________
    Whether our server answered the last time we asked.
    The phone can have a network and still not reach
    it, so the header listens to this as well.
   ____________________________________________________*/

import { ApiError } from '../errors';

type Listener = (reachable: boolean) => void;

/** Longer than this counts as no connection. */
const TIMEOUT_MS = 8000;

let reachable = true;
const listeners = new Set<Listener>();

function setReachable(next: boolean) {
  if (next === reachable) return;
  reachable = next;
  listeners.forEach((listener) => listener(next));
}

export function onServerReachable(listener: Listener): () => void {
  listeners.add(listener);
  listener(reachable);
  return () => void listeners.delete(listener);
}

/** For the health check, which answers yes or no instead of throwing. */
export async function trackCheck(check: Promise<boolean>): Promise<boolean> {
  const answered = await check;
  setReachable(answered);
  return answered;
}

/** A newer request replaced this one; that says nothing about the connection. */
function wasReplaced(error: ApiError): boolean {
  return (error.cause as { isAbort?: boolean } | undefined)?.isAbort === true;
}

export function isOffline(cause: unknown): boolean {
  return cause instanceof ApiError && cause.kind === 'offline' && !wasReplaced(cause);
}

/** Runs a request with a time limit, and remembers whether the server answered. */
export async function track<T>(request: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new ApiError('offline', 'No connection to the server.')),
      TIMEOUT_MS,
    );
  });
  try {
    const result = await Promise.race([request, limit]);
    setReachable(true);
    return result;
  } catch (cause) {
    if (isOffline(cause)) setReachable(false);
    else if (cause instanceof ApiError && cause.kind !== 'offline') setReachable(true);
    throw cause;
  } finally {
    clearTimeout(timer);
  }
}
