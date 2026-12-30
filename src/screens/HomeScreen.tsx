import React from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Header } from '../components/Header';
import { ProfileCard } from '../components/ProfileCard';
import { StatRow } from '../components/StatRow';
import { ServerHealthCard } from '../components/ServerHealthCard';
import { Protocols, QuickActions } from '../components/TileRow';
import { Card, ErrorLine, Notice, Row, Title } from '../components/Kit';
import { Screen } from '../components/Kit';
import type { HomeScreenData } from '../data';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, F } from '../theme';

type Props = {
  topInset: number;
  data: HomeScreenData;
  photoUri: string | null;
  onPickPhoto: () => void;
  onRefresh: () => void;
  onOpenProfile: () => void;
  onOpenAccounts: () => void;
  onOpenServers: () => void;
  onOpenNotifications: () => void;
  onOpenAdmin: () => void;
  onOpenChat: () => void;
  onCreate: (protocol?: string) => void;
};

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function HomeScreen({
  topInset,
  data,
  photoUri,
  onPickPhoto,
  onRefresh,
  onOpenProfile,
  onOpenAccounts,
  onOpenServers,
  onOpenNotifications,
  onOpenAdmin,
  onOpenChat,
  onCreate,
}: Props) {
  const theme = useTheme();
  const hd = data.data;
  const me = hd?.me || null;
  const ps = me?.plan_state || null;
  const name = me?.first_name || me?.username || 'there';
  const insets = useSafeAreaInsets();
  void insets;
  return (
    <Screen topInset={topInset}>
      <View>
        <Header unread={hd ? hd.unread : null} onBell={onOpenNotifications} />
        <Text style={[styles.greet, { color: theme.textDim }]}>
          {greeting()}, <Text style={{ fontFamily: F.s, color: theme.white }}>{name}</Text>
        </Text>
        {hd?.maintenance ? (
          <Card contentStyle={{ padding: 12 }}>
            <Text style={styles.maint}>Maintenance is on. Some services may be paused.</Text>
          </Card>
        ) : null}
        {hd?.server?.server_message ? (
          <Card contentStyle={{ padding: 12 }}>
            <Text style={[styles.serverMsg, { color: theme.textDim }]}>{hd.server.server_message}</Text>
          </Card>
        ) : null}
        {data.error ? <ErrorLine message={data.error} /> : null}
        <ProfileCard
          me={me}
          photoUri={photoUri}
          onPickPhoto={onPickPhoto}
          onOpenProfile={onOpenProfile}
        />
        {ps ? (
          <Card contentStyle={{ paddingHorizontal: 14, paddingVertical: 8 }}>
            <Row label="Plan" value={ps.mode === 'none' ? 'No active plan' : ps.plan_name} />
            <Row label="Days left" value={String(ps.days_left)} />
            <Row
              label="Accounts"
              value={`${ps.owned}${ps.mode === 'paid' || ps.mode === 'admin' ? ` of ${ps.limits.max_accounts}` : ''}`}
            />
            {ps.trial.granted && ps.mode === 'trial' ? (
              <Row label="Trial" value="1 SSH + 1 Trojan/VLESS/VMess for 2 days" />
            ) : null}
          </Card>
        ) : null}
        <StatRow serverCount={hd?.stats?.server_count ?? null} onlineUsers={hd?.stats?.online_users ?? null} />
        <ServerHealthCard health={hd?.health ?? null} />
        <Protocols onPick={(p) => onCreate(p)} />
        <QuickActions
          isAdmin={!!hd?.me?.is_admin}
          onAction={(key) => {
            if (key === 'create') onCreate('');
            else if (key === 'accounts') onOpenAccounts();
            else if (key === 'servers') onOpenServers();
            else if (key === 'admin') onOpenAdmin();
            else if (key === 'chat') onOpenChat();
            else onOpenProfile();
          }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  greet: { fontFamily: F.r, fontSize: 14, marginBottom: 10, marginTop: -4 },
  maint: { fontFamily: F.m, fontSize: 13, color: '#FFB454' },
  serverMsg: { fontFamily: F.r, fontSize: 13, lineHeight: 19 },
});
