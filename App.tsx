import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { Poppins_400Regular } from '@expo-google-fonts/poppins/400Regular';
import { Poppins_500Medium } from '@expo-google-fonts/poppins/500Medium';
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { Poppins_700Bold } from '@expo-google-fonts/poppins/700Bold';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Background } from './src/components/Background';
import { GlowCard } from './src/components/GlowCard';
import { BottomBar, TabKey } from './src/components/BottomBar';
import { HomeScreen } from './src/screens/HomeScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { ComingSoonScreen } from './src/screens/ComingSoonScreen';
import { SignInScreen } from './src/screens/SignInScreen';
import { ToastProvider, useToast } from './src/components/Toast';
import { useAuth, useProfilePhoto } from './src/auth';
import { useHomeData } from './src/data';
import { C, F } from './src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Never wait on fonts longer than this: the app shows with the system font.
const FONT_TIMEOUT_MS = 3500;

const SOON = {
  users: { title: 'Users', icon: 'account-group' },
  servers: { title: 'Servers', icon: 'server' },
  plus: { title: 'Quick Actions', icon: 'plus-circle' },
} as const;

function Root() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<TabKey>('home');
  const topInset = Math.max(insets.top, 4);
  const { state, signIn, signOut, retryRead } = useAuth();
  const { photoUri, pickPhoto, clearPhoto } = useProfilePhoto();
  const { show } = useToast();
  const data = useHomeData(state.token);

  const onPickPhoto = useCallback(() => {
    pickPhoto().then((err) => {
      if (err) show(err);
    });
  }, [pickPhoto, show]);

  const onSignOut = useCallback(async () => {
    await clearPhoto();
    await signOut();
  }, [clearPhoto, signOut]);

  if (state.loading) {
    return (
      <View style={styles.root}>
        <Background />
        <View style={styles.loading}>
          <ActivityIndicator color={C.white} />
        </View>
      </View>
    );
  }

  if (state.readError) {
    return (
      <ErrorScreen
        title="Saved sign-in not readable"
        text="The app could not read the sign-in saved on this phone. Tap Retry."
        onRetry={retryRead}
      />
    );
  }

  if (!state.token) {
    return (
      <View style={styles.root}>
        <Background />
        <View style={[styles.screen, { paddingTop: topInset, paddingBottom: Math.max(insets.bottom, 12) }]}>
          <SignInScreen onSignedIn={signIn} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <Background />
      <View style={styles.screen}>
        {tab === 'home' ? (
          <HomeScreen
            topInset={topInset}
            data={data}
            photoUri={photoUri}
            onPickPhoto={onPickPhoto}
            onOpenProfile={() => setTab('profile')}
          />
        ) : tab === 'profile' ? (
          <ProfileScreen topInset={topInset} me={data.me} photoUri={photoUri} onSignOut={onSignOut} />
        ) : (
          <ComingSoonScreen {...SOON[tab]} topInset={topInset} />
        )}
      </View>
      <BottomBar active={tab} onChange={setTab} />
    </View>
  );
}

function ErrorScreen({
  onRetry,
  title = 'Something went wrong',
  text = 'The app could not start. Tap Retry.',
}: {
  onRetry: () => void;
  title?: string;
  text?: string;
}) {
  return (
    <View style={styles.root}>
      <Background />
      <View style={styles.errorWrap}>
        <GlowCard radius={26} style={styles.errorCard} contentStyle={styles.errorCardContent}>
          <Text style={styles.errorTitle}>{title}</Text>
          <Text style={styles.errorText}>{text}</Text>
          <Pressable
            onPress={onRetry}
            style={styles.retryBtn}
            accessibilityRole="button"
            accessibilityLabel="Retry"
          >
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </GlowCard>
      </View>
    </View>
  );
}

type BoundaryState = { failed: boolean; key: number };

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, BoundaryState> {
  state: BoundaryState = { failed: false, key: 0 };

  static getDerivedStateFromError(): Partial<BoundaryState> {
    return { failed: true };
  }

  componentDidCatch() {
    // Error is already shown in ErrorScreen; nothing else to do.
  }

  retry = () => {
    this.setState((prev) => ({ failed: false, key: prev.key + 1 }));
  };

  render() {
    if (this.state.failed) {
      return <ErrorScreen onRetry={this.retry} />;
    }
    return <React.Fragment key={this.state.key}>{this.props.children}</React.Fragment>;
  }
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });
  const [fontTimedOut, setFontTimedOut] = useState(false);

  useEffect(() => {
    if (fontsLoaded || fontError) return;
    const timer = setTimeout(() => setFontTimedOut(true), FONT_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [fontsLoaded, fontError]);

  const ready = fontsLoaded || !!fontError || fontTimedOut;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  if (!ready) {
    return (
      <View style={styles.root}>
        <Background />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar hidden />
      <ErrorBoundary>
        <ToastProvider>
          <Root />
        </ToastProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bgDeep },
  screen: { flex: 1 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorWrap: { flex: 1, justifyContent: 'center', paddingHorizontal: 16 },
  errorCard: { width: '100%' },
  errorCardContent: { alignItems: 'center', padding: 24 },
  errorTitle: { fontFamily: F.s, fontSize: 20, color: C.white, textAlign: 'center' },
  errorText: { fontFamily: F.r, fontSize: 13.5, lineHeight: 20, color: C.textDim, textAlign: 'center', marginTop: 8 },
  retryBtn: {
    height: 48,
    borderRadius: 14,
    marginTop: 18,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.4,
    borderColor: '#A9E1FF',
    backgroundColor: '#1F6BFF',
  },
  retryText: { fontFamily: F.s, fontSize: 14.5, color: C.white },
});
