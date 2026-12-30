import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'deizzen_token';

// Secure store calls must settle quickly; a hung native call must not keep
// the app on a blank screen.
function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('secure store timeout')), ms);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

export async function saveToken(token: string): Promise<void> {
  await withTimeout(SecureStore.setItemAsync(TOKEN_KEY, token), 4000);
}

export async function loadToken(): Promise<string | null> {
  try {
    const token = await withTimeout(SecureStore.getItemAsync(TOKEN_KEY), 3000);
    return typeof token === 'string' && token.length > 0 ? token : null;
  } catch {
    return null;
  }
}

export async function clearToken(): Promise<void> {
  try {
    await withTimeout(SecureStore.deleteItemAsync(TOKEN_KEY), 3000);
  } catch {
    // nothing to clear
  }
}
