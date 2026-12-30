import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { claimPairing, startPairing } from '../api';
import type { PairingStart } from '../auth/types';
import { GlowCard } from '../components/GlowCard';
import { C, F } from '../theme';

const NOT_AVAILABLE = 'Not available';

export function SignInScreen({ onSignedIn }: { onSignedIn: (token: string) => void }) {
  const [pairing, setPairing] = useState<PairingStart | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const settled = useRef(false);

  const begin = useCallback(async () => {
    setError(null);
    setPairing(null);
    setBusy(true);
    try {
      const p = await startPairing();
      setPairing(p);
      setLeft(p.expires_in);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : NOT_AVAILABLE);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    begin();
  }, [begin]);

  // Countdown for the 5-minute code.
  useEffect(() => {
    if (!pairing || left <= 0) return;
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [pairing, left]);

  // Wait for the bot to confirm, then claim the token on this phone only.
  // One request at a time with a timeout, so polling can never pile up.
  useEffect(() => {
    if (!pairing || left <= 0 || settled.current) return;
    let stop = false;
    let id: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      try {
        const res = await claimPairing(pairing.pairing_id);
        if (!stop && !settled.current && res.token) {
          settled.current = true;
          onSignedIn(res.token);
          return;
        }
      } catch {
        // not confirmed yet
      }
      if (!stop && !settled.current) id = setTimeout(tick, 2000);
    };
    id = setTimeout(tick, 2000);
    return () => {
      stop = true;
      if (id) clearTimeout(id);
    };
  }, [pairing, left, onSignedIn]);

  const openBot = useCallback(async () => {
    if (!pairing) return;
    try {
      await Linking.openURL(pairing.bot_url || 'https://t.me/');
    } catch {
      setError('Could not open Telegram. Install Telegram and try again.');
    }
  }, [pairing]);

  const expired = pairing !== null && left <= 0;
  const code = pairing ? pairing.code : '';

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
          {error && !pairing ? (
            <Text style={styles.error}>{NOT_AVAILABLE}</Text>
          ) : pairing ? (
            <Text style={styles.code}>{code}</Text>
          ) : (
            <ActivityIndicator color={C.white} />
          )}
        </View>

        {pairing ? (
          <Text style={styles.meta}>
            {expired ? 'Code expired. Get a new code.' : `Expires in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`}
          </Text>
        ) : null}

        {error && pairing ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable onPress={openBot} disabled={!pairing || expired} style={[styles.btn, (!pairing || expired) && styles.btnOff]} accessibilityRole="button" accessibilityLabel="Open Telegram bot">
          <MaterialCommunityIcons name="send" size={22} color={C.white} />
          <Text style={styles.btnText}>Open Telegram</Text>
        </Pressable>

        <Pressable onPress={begin} disabled={busy || (!!pairing && !expired)} style={styles.linkBtn} accessibilityRole="button" accessibilityLabel="Get a new code">
          <Text style={styles.linkText}>{busy ? 'Getting code…' : expired ? 'Get a new code' : error && !pairing ? 'Retry' : 'New code'}</Text>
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
