import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GlowCard } from '../components/GlowCard';
import { CloudStackLogo } from '../components/Logo';
import { PrimaryButton, SecondaryButton, TextLink } from '../components/Form';
import { APP_VERSION, UPDATE_LABEL } from '../updates';
import { C, F } from '../theme';

export function AuthLandingScreen({
  onSignUp,
  onLogIn,
}: {
  onSignUp: () => void;
  onLogIn: () => void;
}) {
  return (
    <View style={styles.screen}>
      <GlowCard radius={26} style={styles.card} contentStyle={styles.cardContent}>
        <CloudStackLogo width={96} height={64} />
        <Text style={styles.title}>Deizzen Stack</Text>
        <Text style={styles.sub}>
          Fast, simple VPN accounts. Create an account on this phone, or log in with your username and password.
        </Text>
        <View style={styles.buttons}>
          <PrimaryButton label="Sign up" onPress={onSignUp} accessibilityLabel="Sign up" />
          <SecondaryButton label="Log in" onPress={onLogIn} accessibilityLabel="Log in" />
        </View>
        <Text style={styles.hint}>Log in on any phone with the same username and password.</Text>
        <TextLink label="Already use our Telegram bot? Log in, then connect it in Profile." onPress={onLogIn} accessibilityLabel="Open log in" />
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
  title: { fontFamily: F.s, fontSize: 23, color: C.white, marginTop: 10 },
  sub: { fontFamily: F.r, fontSize: 13.5, lineHeight: 20, color: C.textDim, textAlign: 'center', marginTop: 8 },
  buttons: { alignSelf: 'stretch', marginTop: 6 },
  hint: { fontFamily: F.r, fontSize: 12.5, color: C.textMute, textAlign: 'center', marginTop: 14 },
  version: { fontFamily: F.r, fontSize: 11.5, color: C.textMute, marginTop: 18 },
});
