import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Header } from '../components/Header';
import { ProfileCard } from '../components/ProfileCard';
import { StatRow } from '../components/StatRow';
import { ServerHealthCard } from '../components/ServerHealthCard';
import { Protocols, QuickActions } from '../components/TileRow';
import type { HomeScreenData } from '../data';

type Props = {
  topInset: number;
  data: HomeScreenData;
  photoUri: string | null;
  onPickPhoto: () => void;
  onOpenProfile: () => void;
};

export function HomeScreen({ topInset, data, photoUri, onPickPhoto, onOpenProfile }: Props) {
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.content, { paddingTop: topInset + 6 }]}
      showsVerticalScrollIndicator={false}
      bounces={false}
    >
      <View>
        <Header unread={data.unread} />
        <ProfileCard me={data.me} photoUri={photoUri} onPickPhoto={onPickPhoto} onOpenProfile={onOpenProfile} />
        <StatRow serverCount={data.stats?.server_count ?? null} onlineUsers={data.stats?.online_users ?? null} />
        <ServerHealthCard health={data.health} />
        <Protocols />
        <QuickActions />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 112 },
});
