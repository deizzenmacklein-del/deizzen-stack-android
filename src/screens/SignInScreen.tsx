import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ApiError, claimPairing, startPairing } from '../api';
import {
  clearPendingPairing,
  loadPendingPairing,
  savePendingPairing,
  type PendingPairing,
} from '../auth/pendingPairing';
import { GlowCard } from '../components/GlowCard';
import { APP_VERSION, UPDATE_LABEL } from '../updates';
import { C, F } from '../theme';

const POLL_MS = 2000;
const DEFAULT_TTL_S = 300;

type Step = 'Start sign-in' | 'Open Telegram' | 'Bot approval' | 'Collect sign-in token' | 'Save sign-in on this phone';
type Failure = { step: Step; detail: string };
type Phase = 'idle' | 'starting' | 'waiting' | 'saving';

function describeError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 0) return 'The server did not answer. Check your connection.';
    if (err.status === 429) return 'Too many sign-in links. Wait one minute and try again.';
    return `The server answered with error ${err.status}.`;
  }
  return 'Check your connection and try again.';
}

export function SignInScreen({ onSignedIn }: { onSignedIn: (token: string) => Promise<void> }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [pairing, setPairing] = useState<PendingPairing | null>(null);
  const [left, setLeft] = useState(0);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [pollTicket, setPollTicket] = useState(0);

  const pairingRef = useRef<PendingPairing | null>(null);
  const finished = useRef(false); // claim done or failed for this link
  const expiredHandled = useRef(false);
  const submitting = useRef(false);
  const pendingToken = useRef<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const expire = useCallback(() => {
    if (expiredHandled.current) return;
    expiredHandled.current = true;
    finished.current = true;
    pairingRef.current = null;
    clearPendingPairing();
    if (mounted.current) {
      setPairing(null);
      setPhase('idle');
      setFailure({
        step: 'Bot approval',
        detail: 'The link expired after 5 minutes. Tap Sign in with Telegram to try again.',
      });
    }
  }, []);

  // Save the token on this phone, then enter the app. If saving fails, keep
  // the token and show the failed step. Never start a new sign-in by itself.
  const deliver = useCallback(
    async (token: string) => {
      if (submitting.current) return;
      submitting.current = true;
      pendingToken.current = token;
      setFailure(null);
      if (mounted.current) setPhase('saving');
      try {
        await onSignedIn(token);
        pendingToken.current = null;
        await clearPendingPairing();
      } catch {
        if (mounted.current) {
          setPhase('idle');
          setFailure({
            step: 'Save sign-in on this phone',
            detail: 'This phone could not save your sign-in. Tap Sign in with Telegram to retry.',
          });
        }
      } finally {
        submitting.current = false;
      }
    },
    [onSignedIn],
  );

  // Wait for the bot approval, then collect the token on this phone only.
  // One request at a time. A successful claim is never thrown away.
  useEffect(() => {
    const active = pairing;
    if (!active || finished.current) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const loop = async () => {
      if (stop || finished.current) return;
      if (Date.now() >= active.expiresAt) {
        expire();
        return;
      }
      try {
        const res = await claimPairing(active.pairingId);
        const token = res && typeof res.token === 'string' ? res.token : '';
        if (finished.current) return;
        if (!token) {
          finished.current = true;
          if (mounted.current) {
            setPhase('idle');
            setFailure({
              step: 'Collect sign-in token',
              detail: 'The server did not send a sign-in token. Tap Sign in with Telegram to try again.',
            });
          }
          return;
        }
        finished.current = true;
        pairingRef.current = null;
        clearPendingPairing();
        if (mounted.current) setPairing(null);
        await deliver(token);
        return;
      } catch (err) {
        if (finished.current) return;
        // 409 = the bot has not confirmed yet. Network errors also retry.
        if (err instanceof ApiError && err.status !== 409 && err.status !== 0 && err.status < 500) {
          finished.current = true;
          if (mounted.current) {
            setPhase('idle');
            setFailure({
              step: 'Collect sign-in token',
              detail: `The server refused the sign-in (error ${err.status}). Tap Sign in with Telegram to try again.`,
            });
          }
          return;
        }
      }
      if (!stop && !finished.current) timer = setTimeout(loop, POLL_MS);
    };
    loop();
    return () => {
      stop = true;
      if (timer) clearTimeout(timer);
    };
  }, [pairing, pollTicket, deliver, expire]);

  // Countdown for the 5-minute link. It never restarts or cancels the claim poll.
  useEffect(() => {
    if (!pairing) {
      setLeft(0);
      return;
    }
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((pairing.expiresAt - Date.now()) / 1000));
      setLeft(remaining);
      if (remaining <= 0) expire();
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [pairing, expire]);

  // On return to the app (or after an app kill), poll the claim at once.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active' && pairingRef.current && !finished.current) {
        setPollTicket((n) => n + 1);
      }
    });
    return () => sub.remove();
  }, []);

  // Resume a saved sign-in link after the app was closed or killed.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const saved = await loadPendingPairing();
      if (cancelled) return;
      if (saved && saved.expiresAt > Date.now()) {
        pairingRef.current = saved;
        finished.current = false;
        expiredHandled.current = false;
        setPairing(saved);
        setPhase('waiting');
      } else if (saved) {
        clearPendingPairing();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const openTelegram = useCallback(async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      if (mounted.current) {
        setFailure({
          step: 'Open Telegram',
          detail: 'Could not open Telegram. Install Telegram and try again.',
        });
      }
    }
  }, []);

  const start = useCallback(async () => {
    setFailure(null);
    setPhase('starting');
    expiredHandled.current = false;
    try {
      const p = await startPairing();
      const botUrl = p && typeof p.bot_url === 'string' ? p.bot_url : '';
      if (!p || typeof p.pairing_id !== 'string' || !p.pairing_id || !botUrl || !botUrl.includes('?start=')) {
        if (mounted.current) {
          setPhase('idle');
          setFailure({
            step: 'Start sign-in',
            detail: 'The server did not send a Telegram start link. Tap Sign in with Telegram to try again.',
          });
        }
        return;
      }
      const ttl = Number(p.expires_in);
      const saved: PendingPairing = {
        pairingId: p.pairing_id,
        botUrl,
        expiresAt: Date.now() + (ttl > 0 ? ttl : DEFAULT_TTL_S) * 1000,
      };
      await savePendingPairing(saved);
      if (!mounted.current) return;
      finished.current = false;
      pairingRef.current = saved;
      setPairing(saved);
      setPhase('waiting');
      await openTelegram(saved.botUrl);
    } catch (err) {
      if (!mounted.current) return;
      setPhase('idle');
      setFailure({ step: 'Start sign-in', detail: describeError(err) });
    }
  }, [openTelegram]);

  const onPress = useCallback(() => {
    if (phase === 'starting' || phase === 'saving') return;
    if (pendingToken.current) {
      deliver(pendingToken.current);
      return;
    }
    const active = pairingRef.current;
    if (active && active.expiresAt > Date.now()) {
      if (failure && failure.step === 'Collect sign-in token') {
        finished.current = false;
        setFailure(null);
        setPhase('waiting');
        setPollTicket((n) => n + 1);
        return;
      }
      // Reopen the same single-use link. Never make a new one while it lives.
      openTelegram(active.botUrl);
      return;
    }
    start();
  }, [phase, failure, deliver, openTelegram, start]);

  const busy = phase === 'starting' || phase === 'saving';
  const waiting = phase === 'waiting' && pairing !== null && left > 0;

  return (
    <View style={styles.screen}>
      <GlowCard radius={26} style={styles.card} contentStyle={styles.cardContent}>
        <View style={styles.iconRing}>
          <MaterialCommunityIcons name="send" size={42} color="#5CB6FF" />
        </View>
        <Text style={styles.title}>Sign in with Telegram</Text>
        <Text style={styles.sub}>
          Tap the button. Telegram opens the Deizzen bot. Approve “Link this phone?” with YES, then return here.
          The app signs in by itself.
        </Text>

        <Pressable
          onPress={onPress}
          disabled={busy}
          style={[styles.btn, busy && styles.btnOff]}
          accessibilityRole="button"
          accessibilityLabel="Sign in with Telegram"
        >
          {busy ? (
            <ActivityIndicator color={C.white} />
          ) : (
            <MaterialCommunityIcons name="send" size={22} color={C.white} />
          )}
          <Text style={styles.btnText}>Sign in with Telegram</Text>
        </Pressable>

        {waiting ? (
          <Text style={styles.meta}>
            Waiting for approval in Telegram… {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')} left
          </Text>
        ) : null}
        {phase === 'starting' ? <Text style={styles.meta}>Starting sign-in…</Text> : null}
        {phase === 'saving' ? <Text style={styles.meta}>Saving sign-in on this phone…</Text> : null}

        {failure ? (
          <Text style={styles.error}>
            Sign-in failed at: {failure.step}. {failure.detail}
          </Text>
        ) : null}

        <Text style={styles.version}>
          Version {APP_VERSION} · Update {UPDATE_LABEL}
        </Text>
      </GlowCard>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', paddingHorizontal: 16 },
  card: { width: '100%' },
  cardContent: { alignItems: 'center', padding: 24 },
  iconRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(31,107,255,0.22)',
    borderWidth: 1.4,
    borderColor: 'rgba(110,190,255,0.55)',
    marginBottom: 16,
  },
  title: { fontFamily: F.s, fontSize: 21, color: C.white },
  sub: { fontFamily: F.r, fontSize: 13.5, lineHeight: 20, color: C.textDim, textAlign: 'center', marginTop: 8 },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    borderRadius: 14,
    marginTop: 20,
    alignSelf: 'stretch',
    borderWidth: 1.4,
    borderColor: '#A9E1FF',
    backgroundColor: '#1F6BFF',
  },
  btnOff: { opacity: 0.4 },
  btnText: { fontFamily: F.s, fontSize: 14.5, color: C.white, marginLeft: 8 },
  meta: { fontFamily: F.r, fontSize: 12.5, color: C.textMute, marginTop: 12, textAlign: 'center' },
  error: { fontFamily: F.r, fontSize: 13, lineHeight: 19, color: '#FFB454', marginTop: 12, textAlign: 'center' },
  version: { fontFamily: F.r, fontSize: 11.5, color: C.textMute, marginTop: 18 },
});
