import { useCallback, useEffect, useState } from 'react';
import { revokeToken } from '../api';
import { clearToken, loadToken, saveToken } from './tokenStore';

export interface AuthState {
  loading: boolean;
  token: string | null;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({ loading: true, token: null });

  useEffect(() => {
    let active = true;
    loadToken().then((token) => {
      if (active) setState({ loading: false, token });
    });
    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (token: string) => {
    await saveToken(token);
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
