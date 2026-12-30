import * as SecureStore from 'expo-secure-store';

// The pending sign-in link is kept on the phone so an app kill while the user
// is in Telegram does not lose the sign-in. It holds no account token.
const KEY = 'deizzen_pending_pairing';
const TIMEOUT_MS = 4000;

export interface PendingPairing {
  pairingId: string;
  botUrl: string;
  expiresAt: number;
}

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

export async function savePendingPairing(value: PendingPairing): Promise<void> {
  try {
    await withTimeout(SecureStore.setItemAsync(KEY, JSON.stringify(value)), TIMEOUT_MS);
  } catch {
    // Not fatal: the button can still open Telegram and the app can poll.
  }
}

export async function loadPendingPairing(): Promise<PendingPairing | null> {
  let raw: string | null = null;
  try {
    raw = await withTimeout(SecureStore.getItemAsync(KEY), TIMEOUT_MS);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PendingPairing>;
    if (
      typeof parsed.pairingId === 'string' &&
      parsed.pairingId.length > 0 &&
      typeof parsed.botUrl === 'string' &&
      parsed.botUrl.length > 0 &&
      typeof parsed.expiresAt === 'number' &&
      Number.isFinite(parsed.expiresAt)
    ) {
      return { pairingId: parsed.pairingId, botUrl: parsed.botUrl, expiresAt: parsed.expiresAt };
    }
  } catch {
    // Corrupt value: treat as no pending sign-in.
  }
  return null;
}

export async function clearPendingPairing(): Promise<void> {
  try {
    await withTimeout(SecureStore.deleteItemAsync(KEY), TIMEOUT_MS);
  } catch {
    // Nothing to clear.
  }
}
