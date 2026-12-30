import React from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { GlowCard } from './GlowCard';
import { C, F } from '../theme';

export function Card({ children, style, contentStyle }: { children: React.ReactNode; style?: any; contentStyle?: any }) {
  return (
    <GlowCard radius={20} style={[{ marginBottom: 12 }, style]} contentStyle={[{ padding: 14 }, contentStyle]}>
      {children}
    </GlowCard>
  );
}

export function Title({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={k.titleRow}>
      <Text style={k.title}>{children}</Text>
      {right}
    </View>
  );
}

export function Screen({
  children,
  topInset,
  title,
  onBack,
  right,
}: {
  children: React.ReactNode;
  topInset: number;
  title?: string;
  onBack?: () => void;
  right?: React.ReactNode;
}) {
  return (
    <View style={k.screen}>
      {title ? (
        <View style={[k.head, { paddingTop: topInset + 6 }]}>
          {onBack ? (
            <Pressable onPress={onBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back" style={k.back}>
              <MaterialCommunityIcons name="chevron-left" size={28} color={C.white} />
            </Pressable>
          ) : null}
          <Text style={k.headTitle} numberOfLines={1}>
            {title}
          </Text>
          <View style={k.headRight}>{right}</View>
        </View>
      ) : null}
      <ScrollView
        style={k.scroll}
        contentContainerStyle={[k.content, { paddingTop: title ? 6 : topInset + 6 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function Row({
  label,
  value,
  mono,
  onPress,
  icon,
}: {
  label: string;
  value?: string;
  mono?: boolean;
  onPress?: () => void;
  icon?: string;
}) {
  const inner = (
    <View style={k.row}>
      {icon ? <MaterialCommunityIcons name={icon as any} size={17} color="#5CB6FF" style={{ marginRight: 8 }} /> : null}
      <Text style={k.rowLabel}>{label}</Text>
      {value !== undefined ? (
        <Text style={[k.rowValue, mono && k.mono]} numberOfLines={onPress ? 1 : 4} selectable>
          {value}
        </Text>
      ) : null}
      {onPress ? <MaterialCommunityIcons name="chevron-right" size={18} color={C.textMute} /> : null}
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      {inner}
    </Pressable>
  ) : (
    inner
  );
}

export function Btn({
  label,
  onPress,
  kind = 'primary',
  busy = false,
  disabled = false,
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'ghost' | 'danger' | 'small';
  busy?: boolean;
  disabled?: boolean;
  icon?: string;
  style?: any;
}) {
  const off = busy || disabled;
  const colors: Record<string, string> = {
    primary: '#1F6BFF',
    ghost: 'rgba(31,107,255,0.18)',
    danger: 'rgba(255,59,78,0.16)',
    small: 'rgba(31,107,255,0.22)',
  };
  const borders: Record<string, string> = {
    primary: '#A9E1FF',
    ghost: 'rgba(110,190,255,0.55)',
    danger: 'rgba(255,59,78,0.6)',
    small: 'rgba(110,190,255,0.5)',
  };
  const textColor = kind === 'danger' ? C.red : C.white;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        k.btn,
        { backgroundColor: colors[kind], borderColor: borders[kind] },
        kind === 'small' && k.btnSmall,
        off && { opacity: 0.5 },
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={C.white} />
      ) : icon ? (
        <MaterialCommunityIcons name={icon as any} size={kind === 'small' ? 15 : 18} color={textColor} style={{ marginRight: 6 }} />
      ) : null}
      <Text style={[k.btnText, kind === 'small' && { fontSize: 12.5 }, { color: textColor }]}>{label}</Text>
    </Pressable>
  );
}

export function BtnRow({ children }: { children: React.ReactNode }) {
  return <View style={k.btnRow}>{children}</View>;
}

export function Input({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  secure,
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric' | 'decimal-pad' | 'email-address';
  secure?: boolean;
  multiline?: boolean;
}) {
  return (
    <View style={{ marginBottom: 10 }}>
      <Text style={k.inputLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={C.textMute}
        keyboardType={keyboardType || 'default'}
        secureTextEntry={secure}
        multiline={multiline}
        autoCapitalize="none"
        autoCorrect={false}
        style={[k.input, multiline && { minHeight: 76, textAlignVertical: 'top', paddingTop: 10 }]}
        accessibilityLabel={label}
      />
    </View>
  );
}

export function Chips({ options, value, onChange }: { options: { key: string; label: string }[]; value: string; onChange: (k: string) => void }) {
  return (
    <View style={k.chips}>
      {options.map((o) => (
        <Pressable
          key={o.key}
          onPress={() => onChange(o.key)}
          style={[k.chip, value === o.key && k.chipOn]}
          accessibilityRole="button"
          accessibilityLabel={o.label}
          accessibilityState={{ selected: value === o.key }}
        >
          <Text style={[k.chipText, value === o.key && { color: C.white }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function ErrorLine({ message }: { message: string | null }) {
  if (!message) return null;
  return <Text style={k.error}>{message}</Text>;
}

export function Notice({ message, tone = 'info' }: { message: string | null; tone?: 'info' | 'ok' | 'warn' }) {
  if (!message) return null;
  const color = tone === 'ok' ? C.green : tone === 'warn' ? '#FFB454' : C.cyan;
  return <Text style={[k.notice, { color }]}>{message}</Text>;
}

export function Busy() {
  return (
    <View style={{ paddingVertical: 24, alignItems: 'center' }}>
      <ActivityIndicator color={C.cyan} />
    </View>
  );
}

export function Empty({ text }: { text: string }) {
  return <Text style={k.empty}>{text}</Text>;
}

export function confirm(title: string, message: string, onYes: () => void) {
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Yes, continue', style: 'destructive', onPress: onYes },
  ]);
}

export const k = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 130 },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 6 },
  back: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  headTitle: { fontFamily: F.s, fontSize: 20, color: C.white, flex: 1, marginLeft: 2 },
  headRight: { marginRight: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, marginTop: 4 },
  title: { fontFamily: F.s, fontSize: 17, color: C.white },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(120,170,255,0.22)',
  },
  rowLabel: { fontFamily: F.r, fontSize: 13.5, color: C.textDim, flexShrink: 0, marginRight: 8 },
  rowValue: { fontFamily: F.s, fontSize: 13.5, color: C.white, flex: 1, textAlign: 'right' },
  mono: { fontFamily: F.r, fontSize: 12, color: '#D8ECFF' },
  btn: {
    minHeight: 46,
    borderRadius: 13,
    borderWidth: 1.2,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  btnSmall: { minHeight: 34, paddingHorizontal: 10, borderRadius: 10, marginTop: 0 },
  btnText: { fontFamily: F.s, fontSize: 14 },
  btnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  inputLabel: { fontFamily: F.m, fontSize: 12.5, color: C.textDim, marginBottom: 5 },
  input: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: 'rgba(110,190,255,0.4)',
    backgroundColor: 'rgba(5,18,46,0.65)',
    paddingHorizontal: 12,
    fontFamily: F.r,
    fontSize: 14,
    color: C.white,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 10 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(110,190,255,0.4)',
    backgroundColor: 'rgba(9,28,64,0.6)',
  },
  chipOn: { backgroundColor: '#1F6BFF', borderColor: '#A9E1FF' },
  chipText: { fontFamily: F.m, fontSize: 12.5, color: C.textDim },
  error: { fontFamily: F.r, fontSize: 13, lineHeight: 19, color: '#FFB454', marginTop: 8, marginBottom: 4 },
  notice: { fontFamily: F.r, fontSize: 12.5, lineHeight: 18, marginTop: 8, marginBottom: 4 },
  empty: { fontFamily: F.r, fontSize: 13.5, color: C.textMute, textAlign: 'center', paddingVertical: 18 },
  bar: { height: 8, borderRadius: 4, backgroundColor: 'rgba(120,170,255,0.2)', overflow: 'hidden', marginTop: 5 },
  barFill: { height: 8, borderRadius: 4, backgroundColor: C.cyan },
});
