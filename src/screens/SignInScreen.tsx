import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { claimPairing, startPairing } from '../api';
import type { PairingStart } from '../auth/types';
import { GlowCard } from '../components/GlowCard';
import { C, F } from '../theme';

const NOT_AVAILABLE = 'Not available';
const CODE_EXPIRED = 'Code expired. Get a new code.';
const SAVE_ERROR = 'Could not save your sign-in on this phone. Tap Retry.';
const CLAIM_ERROR = 'Could not finish sign-in. Tap Retry.';
const POLL_MS = 2000;
const DEFAULT_TTL_S = 300;

export function SignInScreen({ onSignedIn }: { onSignedIn: (token: string) => Promise<void> }) {
  const [pairing, setPairing] = useState<PairingStart | null>(null);
  const [left, setLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [startError, setStartError] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [pollTicket, setPollTicket] = useState(0);
  const deadline = useRef(0);
  const finished = useRef(false); // claim done, or claim needs a manual Retry
  const submitting = useRef(false);
  const pendingToken = useRef<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const begin = useCallback(async () => {
    setStartError(false);
    setClaimError(null);
    setSaveError(false);
    pendingToken.current = null;
    finished.current = false;
    setPairing(null);
    setBusy(true);
    try {
      const p = await startPairing();
      if (!p || typeof p.pairing_id !== 'string' || !p.pairing_id || typeof p.code !== 'string' || !p.code) {
        throw new Error('bad pairing response');
      }
      const ttl = Number(p.expires_in);
      deadline.current = Date.now() + (ttl > 0 ? ttl : DEFAULT_TTL_S) * 1000;
      if (mounted.current) {
        setLeft(Math.ceil((deadline.current - Date.now()) / 1000));
        setPairing(p);
      }
    } catch {
      if (mounted.current) setStartError(true);
    } finally {
      if (mounted.current) setBusy(false);
    }
  }, []);

  // Start one pairing code on mount. A new code starts only on a button tap.
  useEffect(() => {
    begin();
  }, [begin]);

  // Countdown for the 5-minute code. It never restarts or cancels the claim poll.
  useEffect(() => {
    if (!pairing) return;
    const tick = () => setLeft(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [pairing]);

  // Save the token on this phone, then enter the app. If saving fails, keep
  // the token and show the error with Retry. Never request a new code.
  const deliver = useCallback(
    async (token: string) => {
      if (submitting.current) return;
      submitting.current = true;
      pendingToken.current = token;
      setSaveError(false);
      setClaimError(null);
      try {
        await onSignedIn(token);
        pendingToken.current = null;
      } catch {
        if (mounted.current) setSaveError(true);
      } finally {
        submitting.current = false;
      }
    },
    [onSignedIn],
  );

  // Wait for the bot to confirm, then claim the token on this phone only.
  // One request at a time. A successful claim is never thrown away.
  useEffect(() => {
    if (!pairing || finished.current) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const loop = async () => {
      if (stop || finished.current) return;
      if (Date.now() >= deadline.current) {
        if (mounted.current) setLeft(0);
        return;
      }
      try {
        const res = await claimPairing(pairing.pairing_id);
        if (stop) return;
        const token = res && typeof res.token === 'string' ? res.token : '';
        if (!token) {
          finished.current = true;
          if (mounted.current) setClaimError(CLAIM_ERROR);
          return;
        }
        finished.current = true;
        await deliver(token);
        return;
      } catch {
        // 409 = the bot has not confirmed yet. Network errors also retry.
      }
      if (!stop && !finished.current) timer = setTimeout(loop, POLL_MS);
    };
    timer = setTimeout(loop, POLL_MS);
    return () => {
      stop = true;
      if (timer) clearTimeout(timer);
    };
  }, [pairing, pollTicket, deliver]);

  const retrySave = useCallback(() => {
    const token = pendingToken.current;
    if (token) deliver(token);
  }, [deliver]);

  const retryClaim = useCallback(() => {
    finished.current = false;
    setClaimError(null);
    setPollTicket((n) => n + 1);
  }, []);

  const openBot = useCallback(async () => {
    if (!pairing) return;
    try {
      await Linking.openURL(pairing.bot_url || 'https://t.me/');
    } catch {
      setClaimError('Could not open Telegram. Install Telegram and try again.');
    }
  }, [pairing]);

  const expired = pairing !== null && left <= 0;
  const code = pairing ? pairing.code : '';
  const error = claimError ?? (saveError ? SAVE_ERROR : null);
  const needsRetry = saveError || !!claimError || startError;
  const blocked = busy || needsRetry || expired;

  const onLinkPress = saveError ? retrySave : claimError ? retryClaim : begin;
  const linkDisabled = busy || (!needsRetry && !!pairing && !expired);
  const linkLabel = busy
    ? 'Getting code…'
    : needsRetry
      ? 'Retry'
      : expired
        ? 'Get a new code'
        : 'New code';

  return (
    <View style={styles.screen}>
      <GlowCard radius={26} style={styles.card} contentStyle={styles.cardContent}>
        <View style={styles.iconRing}>
          <MaterialCommunityIcons name="send" size={42} color="#5CB6FF" />
        </View>
        <Text style={styles.title}>Link with Telegram</Text>
        <Text style={styles.sub}>
          Open the bot, send this one-time code, and approve “Link this phone?”. Never approve someone else's code.
        </Text>

        <View style={styles.codeBox}>
          {startError && !pairing ? (
            <Text style={styles.error}>{NOT_AVAILABLE}</Text>
          ) : pairing ? (
            <Text style={styles.code}>{code}</Text>
          ) : (
            <ActivityIndicator color={C.white} />
          )}
        </View>

        {pairing ? (
          <Text style={styles.meta}>
            {expired ? CODE_EXPIRED : `Expires in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`}
          </Text>
        ) : null}

        {error && pairing ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable
          onPress={openBot}
          disabled={!pairing || blocked}
          style={[styles.btn, (!pairing || blocked) && styles.btnOff]}
          accessibilityRole="button"
          accessibilityLabel="Open Telegram bot"
        >
          <MaterialCommunityIcons name="send" size={22} color={C.white} />
          <Text style={styles.btnText}>Open Telegram</Text>
        </Pressable>

        <Pressable
          onPress={onLinkPress}
          disabled={linkDisabled}
          style={styles.linkBtn}
          accessibilityRole="button"
          accessibilityLabel={linkLabel}
        >
          <Text style={styles.linkText}>{linkLabel}</Text>
        </Pressable>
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
  codeBox: {
    marginTop: 18,
    minHeight: 64,
    minWidth: 190,
    paddingHorizontal: 20,
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: 'rgba(110,190,255,0.55)',
    backgroundColor: 'rgba(8,22,52,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  code: { fontFamily: F.b, fontSize: 34, letterSpacing: 8, color: C.white },
  meta: { fontFamily: F.r, fontSize: 12.5, color: C.textMute, marginTop: 10 },
  error: { fontFamily: F.r, fontSize: 13, color: '#FFB454', marginTop: 10, textAlign: 'center' },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    borderRadius: 14,
    marginTop: 18,
    alignSelf: 'stretch',
    borderWidth: 1.4,
    borderColor: '#A9E1FF',
    backgroundColor: '#1F6BFF',
  },
  btnOff: { opacity: 0.4 },
  btnText: { fontFamily: F.s, fontSize: 14.5, color: C.white, marginLeft: 8 },
  linkBtn: { marginTop: 12, padding: 8 },
  linkText: { fontFamily: F.m, fontSize: 13.5, color: C.cyan },
});
