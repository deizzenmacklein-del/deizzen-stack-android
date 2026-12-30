import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C, F } from '../theme';

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  secure = false,
  editable = true,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  secure?: boolean;
  editable?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={C.textMute}
        secureTextEntry={secure}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        editable={editable}
        selectionColor="#5CB6FF"
        style={styles.input}
        accessibilityLabel={label}
      />
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  busy = false,
  disabled = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const off = busy || disabled;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: off, busy }}
      style={[styles.primaryPress, off && styles.off]}
    >
      <LinearGradient
        colors={['#4FB4FF', '#1F6BFF', '#0F3FD8']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={styles.primary}
      >
        {busy ? <ActivityIndicator color={C.white} size="small" /> : null}
        <Text style={[styles.primaryText, busy && styles.primaryTextBusy]}>{busy ? 'Please wait…' : label}</Text>
      </LinearGradient>
    </Pressable>
  );
}

export function SecondaryButton({
  label,
  onPress,
  disabled = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={[styles.secondary, disabled && styles.off]}
    >
      <Text style={styles.secondaryText}>{label}</Text>
    </Pressable>
  );
}

export function TextLink({
  label,
  onPress,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} hitSlop={8}>
      <Text style={styles.link}>{label}</Text>
    </Pressable>
  );
}

export function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <Text style={styles.error} accessibilityLiveRegion="polite">
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  field: { alignSelf: 'stretch', marginTop: 14 },
  label: { fontFamily: F.m, fontSize: 12.5, color: C.textDim, marginBottom: 6 },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: 'rgba(110,190,255,0.4)',
    backgroundColor: 'rgba(5,18,46,0.65)',
    paddingHorizontal: 14,
    fontFamily: F.r,
    fontSize: 14.5,
    color: C.white,
  },
  primaryPress: { alignSelf: 'stretch', marginTop: 18, borderRadius: 14 },
  primary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    borderRadius: 14,
    borderWidth: 1.4,
    borderColor: '#A9E1FF',
  },
  primaryText: { fontFamily: F.s, fontSize: 14.5, color: C.white },
  primaryTextBusy: { marginLeft: 8 },
  secondary: {
    alignSelf: 'stretch',
    height: 46,
    borderRadius: 14,
    marginTop: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderColor: 'rgba(110,190,255,0.45)',
    backgroundColor: 'rgba(31,107,255,0.14)',
  },
  secondaryText: { fontFamily: F.s, fontSize: 14, color: C.white },
  link: { fontFamily: F.m, fontSize: 13.5, color: C.cyan, textAlign: 'center', marginTop: 16 },
  error: { fontFamily: F.r, fontSize: 13, lineHeight: 19, color: '#FFB454', marginTop: 12, alignSelf: 'stretch' },
  off: { opacity: 0.45 },
});
