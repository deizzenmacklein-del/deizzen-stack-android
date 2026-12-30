import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '../theme';

export type TabKey = 'home' | 'discover' | 'pulse' | 'messages' | 'mystack' | 'create' | 'profile' | 'admin' | 'servers' | 'users' | 'community' | 'chat' | 'plus' | 'accounts';

type Tab = { key: TabKey; label: string; icon: string };

const TABS: Tab[] = [
  { key: 'home', label: 'Home', icon: 'home-variant' },
  { key: 'discover', label: 'Discover', icon: 'compass' },
  { key: 'messages', label: 'Messages', icon: 'message-text' },
  { key: 'mystack', label: 'My Stack', icon: 'server-network' },
  { key: 'profile', label: 'Profile', icon: 'account' },
];

type Props = { active: TabKey; onChange: (key: TabKey) => void; chatUnread?: number };

function TabButton({ tab, active, onPress, badge }: { tab: Tab; active: boolean; onPress: () => void; badge?: number }) {
  const color = active ? C.electric : C.textDim;
  return (
    <Pressable style={styles.tab} onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={badge ? `${tab.label}, ${badge} unread` : tab.label}>
      <View>
        <MaterialCommunityIcons name={tab.icon as any} size={24} color={color} />
        {badge ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge > 99 ? '99+' : String(badge)}</Text>
          </View>
        ) : null}
      </View>
      <Text style={[styles.tabLabel, { color }]} numberOfLines={1}>{tab.label}</Text>
      {active ? <View style={styles.activeDot} /> : null}
    </Pressable>
  );
}

export function BottomBar({ active, onChange, chatUnread = 0 }: Props) {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 8);
  const norm = (k: TabKey): TabKey => {
    if (k === 'chat') return 'messages';
    if (k === 'users' || k === 'accounts' || k === 'servers') return 'mystack';
    if (k === 'community') return 'discover';
    if (k === 'plus') return 'create';
    return k;
  };
  const activeNorm = norm(active);

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <View style={[styles.bar, { paddingBottom: bottom }]}>
        {TABS.map((t) => (
          <TabButton
            key={t.key}
            tab={t}
            active={activeNorm === t.key}
            onPress={() => onChange(t.key)}
            badge={t.key === 'messages' ? chatUnread : 0}
          />
        ))}
      </View>
      <Pressable style={[styles.createFab, { bottom: bottom + 72 }]} onPress={() => onChange('create')} accessibilityRole="button" accessibilityLabel="Create">
        <LinearGradient colors={['#38BDF8', '#2563EB']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.createFabInner}>
          <MaterialCommunityIcons name="plus" size={24} color="#fff" />
        </LinearGradient>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(5,11,24,0.96)',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    borderColor: 'rgba(56,189,248,0.18)',
    paddingTop: 9,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 2, minHeight: 48 },
  tabLabel: { fontFamily: F.m, fontSize: 10, lineHeight: 14, marginTop: 2 },
  badge: { position: 'absolute', top: -4, right: -10, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 3, backgroundColor: '#EF4444', alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: F.b, fontSize: 9, color: '#fff', lineHeight: 12 },
  activeDot: { position: 'absolute', bottom: -7, width: 16, height: 2.5, borderRadius: 2, backgroundColor: C.electric },
  createFab: { position: 'absolute', right: 16, width: 48, height: 48, borderRadius: 24 },
  createFabInner: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(147,220,255,0.7)' },
});
