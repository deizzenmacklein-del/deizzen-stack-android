import React, { useCallback, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { GlowCard } from '../components/GlowCard';
import { Avatar } from '../components/Avatar';
import {
  APP_VERSION,
  CHANNEL,
  RELEASES_URL,
  RUNTIME_VERSION,
  UPDATE_LABEL,
  checkForUpdates,
  UpdateOutcome,
} from '../updates';
import { C, F } from '../theme';
import type { MeData } from '../auth/types';

type Status =
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'downloading' }
  | { state: 'done'; outcome: UpdateOutcome };

function outcomeText(outcome: UpdateOutcome): { text: string; tone: 'ok' | 'warn' | 'info' } {
  switch (outcome.kind) {
    case 'up-to-date':
      return { text: `You have the latest update. Version ${outcome.version}.`, tone: 'ok' };
    case 'updated':
      return { text: 'Update installed. The app is restarting…', tone: 'ok' };
    case 'incompatible':
      return {
        text: `The newest update needs a newer APK (native runtime ${outcome.requiredRuntime}). Your APK has runtime ${outcome.currentRuntime}. Install the new APK from GitHub Releases.`,
        tone: 'warn',
      };
    case 'unavailable':
      return {
        text: 'Updates work only in the installed APK. This is a development or Expo Go session.',
        tone: 'info',
      };
    case 'error':
      return { text: `Could not check for updates. Check your connection and try again. (${outcome.message})`, tone: 'warn' };
  }
}

const TONE_COLOR = { ok: C.green, warn: '#FFB454', info: C.textDim } as const;

export function ProfileScreen({
  topInset,
  me,
  photoUri,
  onSignOut,
  onConnectTelegram,
}: {
  topInset: number;
  me: MeData | null;
  photoUri: string | null;
  onSignOut: () => void;
  onConnectTelegram: () => void;
}) {
  const [status, setStatus] = useState<Status>({ state: 'idle' });
  const busy = status.state === 'checking' || status.state === 'downloading';

  const onCheck = useCallback(async () => {
    if (busy) return;
    setStatus({ state: 'checking' });
    const outcome = await checkForUpdates((stage) => {
      setStatus({ state: stage === 'downloading' ? 'downloading' : 'checking' });
    });
    setStatus({ state: 'done', outcome });
  }, [busy]);

  const outcome = status.state === 'done' ? status.outcome : null;
  const text = outcome ? outcomeText(outcome) : null;
  const name = me ? me.first_name || me.username || 'Not available' : 'Not available';
  const premium = me ? me.tier === 'premium' || me.tier === 'owner' : false;
  const meta = me
    ? [premium ? 'Premium' : 'Free', me.plan, `${me.days_left} days left`].filter(Boolean).join(' · ')
    : 'Not available';

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.content, { paddingTop: topInset + 6 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Profile</Text>

      <GlowCard radius={22} style={styles.card} contentStyle={styles.profileCard}>
        <View style={styles.avatarRing}>
          <Avatar size={62} uri={photoUri} />
        </View>
        <View style={styles.profileText}>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <Text style={styles.meta}>{meta}</Text>
        </View>
      </GlowCard>

      <GlowCard radius={22} style={styles.card} contentStyle={styles.updatesCard}>
        <Text style={styles.sectionTitle}>Telegram bot</Text>
        {me?.linked ? (
          <Text style={styles.botText}>
            Connected. Your plan, days left and accounts come from your Telegram bot account.
          </Text>
        ) : (
          <>
            <Text style={styles.botText}>
              {me?.status === 'pending'
                ? 'Waiting for approval. After approval you can create accounts.'
                : 'Connect your Telegram bot account to bring in your plan, days left and accounts.'}
            </Text>
            <Pressable onPress={onConnectTelegram} accessibilityRole="button" accessibilityLabel="Connect Telegram bot">
              <LinearGradient
                colors={['#4FB4FF', '#1F6BFF', '#0F3FD8']}
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 1 }}
                style={styles.button}
              >
                <MaterialCommunityIcons name="link-variant" size={20} color={C.white} />
                <Text style={styles.buttonText}>Connect Telegram bot</Text>
              </LinearGradient>
            </Pressable>
          </>
        )}
      </GlowCard>

      <GlowCard radius={22} style={styles.card} contentStyle={styles.updatesCard}>
        <Text style={styles.sectionTitle}>App updates</Text>

        <View style={styles.row}>
          <Text style={styles.rowLabel}>Version</Text>
          <Text style={styles.rowValue}>{APP_VERSION}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Update ID</Text>
          <Text style={styles.rowValue}>{UPDATE_LABEL}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Native runtime</Text>
          <Text style={styles.rowValue}>{RUNTIME_VERSION}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Channel</Text>
          <Text style={styles.rowValue}>{CHANNEL}</Text>
        </View>

        <Pressable onPress={onCheck} disabled={busy} accessibilityRole="button" accessibilityLabel="Check for updates">
          <LinearGradient
            colors={busy ? ['#2B4C8E', '#1B3160'] : ['#4FB4FF', '#1F6BFF', '#0F3FD8']}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={styles.button}
          >
            <MaterialCommunityIcons name="cloud-refresh" size={20} color={C.white} />
            <Text style={styles.buttonText}>
              {status.state === 'checking'
                ? 'Checking for updates…'
                : status.state === 'downloading'
                  ? 'Downloading update…'
                  : 'Check for updates'}
            </Text>
          </LinearGradient>
        </Pressable>

        {text ? <Text style={[styles.status, { color: TONE_COLOR[text.tone] }]}>{text.text}</Text> : null}

        {outcome?.kind === 'incompatible' ? (
          <Pressable
            onPress={() => Linking.openURL(RELEASES_URL)}
            style={styles.releaseBtn}
            accessibilityRole="link"
            accessibilityLabel="Open GitHub Releases"
          >
            <MaterialCommunityIcons name="download" size={18} color={C.cyan} />
            <Text style={styles.releaseText}>Open GitHub Releases</Text>
          </Pressable>
        ) : null}

        {!outcome && !busy ? (
          <Text style={styles.hint}>
            Checks for a new over-the-air update. If one is ready, the app downloads it and restarts.
          </Text>
        ) : null}
      </GlowCard>

      <Pressable onPress={onSignOut} style={styles.signOutBtn} accessibilityRole="button" accessibilityLabel="Sign out of this phone">
        <MaterialCommunityIcons name="logout" size={20} color={C.red} />
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 112 },
  title: { fontFamily: F.s, fontSize: 22, color: C.white, marginTop: 8, marginBottom: 14 },
  card: { marginBottom: 12 },
  profileCard: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  avatarRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: '#5CBCFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileText: { marginLeft: 12, flex: 1 },
  name: { fontFamily: F.s, fontSize: 18, color: C.white },
  meta: { fontFamily: F.r, fontSize: 13, color: C.textDim, marginTop: 2 },
  updatesCard: { padding: 16 },
  sectionTitle: { fontFamily: F.s, fontSize: 17, color: C.white, marginBottom: 8 },
  botText: { fontFamily: F.r, fontSize: 13, lineHeight: 19, color: C.textDim },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(120,170,255,0.22)',
  },
  rowLabel: { fontFamily: F.r, fontSize: 13.5, color: C.textDim },
  rowValue: { fontFamily: F.s, fontSize: 13.5, color: C.white },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    borderRadius: 14,
    marginTop: 16,
    borderWidth: 1.4,
    borderColor: '#A9E1FF',
  },
  buttonText: { fontFamily: F.s, fontSize: 14.5, color: C.white, marginLeft: 8 },
  status: { fontFamily: F.r, fontSize: 13, lineHeight: 19, marginTop: 12 },
  hint: { fontFamily: F.r, fontSize: 12.5, lineHeight: 18, color: C.textMute, marginTop: 12 },
  releaseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 42,
    borderRadius: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: 'rgba(80,170,255,0.6)',
    backgroundColor: 'rgba(31,107,255,0.18)',
  },
  releaseText: { fontFamily: F.s, fontSize: 13.5, color: C.cyan, marginLeft: 6 },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    borderRadius: 16,
    marginTop: 2,
    borderWidth: 1.2,
    borderColor: 'rgba(255,59,78,0.55)',
    backgroundColor: 'rgba(255,59,78,0.12)',
  },
  signOutText: { fontFamily: F.s, fontSize: 14.5, color: C.red, marginLeft: 8 },
});
