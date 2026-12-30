import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { GlowCard } from './GlowCard';
import { C, F } from '../theme';

/** Same glass card style as the rest of the app, for sign-up, log-in and setup. */
export function AuthCard({
  title,
  subtitle,
  onBack,
  children,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  children: React.ReactNode;
}) {
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.wrap}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <GlowCard radius={26} style={styles.card} contentStyle={styles.cardContent}>
        {onBack ? (
          <Pressable onPress={onBack} style={styles.back} hitSlop={8} accessibilityRole="button" accessibilityLabel="Back">
            <MaterialCommunityIcons name="arrow-left" size={20} color={C.textDim} />
            <Text style={styles.backText}>Back</Text>
          </Pressable>
        ) : null}
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
        <View style={styles.body}>{children}</View>
      </GlowCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  wrap: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 24 },
  card: { width: '100%' },
  cardContent: { alignItems: 'center', padding: 24 },
  back: { position: 'absolute', top: 14, left: 14, flexDirection: 'row', alignItems: 'center', zIndex: 2, padding: 4 },
  backText: { fontFamily: F.m, fontSize: 13, color: C.textDim, marginLeft: 3 },
  title: { fontFamily: F.s, fontSize: 21, color: C.white, textAlign: 'center', marginTop: 4 },
  sub: { fontFamily: F.r, fontSize: 13.5, lineHeight: 20, color: C.textDim, textAlign: 'center', marginTop: 8 },
  body: { alignSelf: 'stretch', marginTop: 6 },
});
