import { useCallback, useEffect, useState } from 'react';
import { revokeToken } from '../api';
import { clearToken, loadToken, saveToken } from './tokenStore';

export interface AuthState {
  loading: boolean;
  token: string | null;
}

// Absolute limit for the startup token read. loadToken has its own timeout;
// this is a second guard so the app always reaches sign-in or home.
const STARTUP_LIMIT_MS = 4500;

export function useAuth() {
  const [state, setState] = useState<AuthState>({ loading: true, token: null });

  useEffect(() => {
    let active = true;
    const limit = setTimeout(() => {
      if (active) setState((prev) => (prev.loading ? { loading: false, token: prev.token } : prev));
    }, STARTUP_LIMIT_MS);
    loadToken()
      .then((token) => {
        if (active) setState({ loading: false, token });
      })
      .catch(() => {
        if (active) setState({ loading: false, token: null });
      });
    return () => {
      active = false;
      clearTimeout(limit);
    };
  }, []);

  const signIn = useCallback(async (token: string) => {
    try {
      await saveToken(token);
    } catch {
      // The session still works for this run; the token is saved next time.
    }
    setState({ loading: false, token });
  }, []);

  const signOut = useCallback(async () => {
    const current = state.token;
    setState({ loading: false, token: null });
    await clearToken();
    if (current) {
      try {
        await revokeToken(current);
      } catch {
        // token is already gone from this phone
      }
    }
  }, [state.token]);

  return { state, signIn, signOut };
}
