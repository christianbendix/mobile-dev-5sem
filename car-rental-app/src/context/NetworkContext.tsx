/* ___ NetworkContext _________________________________
    Whether the app can reach the server: the phone has
    a network, and the server answered last time. While
    it does not answer, we ask again now and then.
   ____________________________________________________*/

import NetInfo from '@react-native-community/netinfo';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { api, onServerReachable } from '../api';

const CHECK_AGAIN_MS = 15_000;

const NetworkContext = createContext(true);

export function NetworkProvider({ children }: { children: ReactNode }) {
  const [hasNetwork, setHasNetwork] = useState(true);
  const [serverAnswers, setServerAnswers] = useState(true);

  useEffect(() => {
    // fires once with the current state, then on every change
    return NetInfo.addEventListener((state) => {
      setHasNetwork(state.isConnected === true && state.isInternetReachable !== false);
    });
  }, []);

  // In Chrome, NetInfo misses going offline, so listen to the browser as well
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const goOnline = () => setHasNetwork(true);
    const goOffline = () => setHasNetwork(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  useEffect(() => onServerReachable(setServerAnswers), []);

  useEffect(() => {
    if (serverAnswers || !hasNetwork) return;
    const timer = setInterval(() => void api.isReachable(), CHECK_AGAIN_MS);
    return () => clearInterval(timer);
  }, [serverAnswers, hasNetwork]);

  return (
    <NetworkContext.Provider value={hasNetwork && serverAnswers}>
      {children}
    </NetworkContext.Provider>
  );
}

export function useIsOnline(): boolean {
  return useContext(NetworkContext);
}
