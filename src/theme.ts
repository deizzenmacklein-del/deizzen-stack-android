import { useColorScheme } from 'react-native';

// DEIZZEN design tokens. Dark is the signature experience; light is a complete
// intentional design, not an afterthought.
export const SP = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const R = { xs: 6, sm: 10, md: 14, lg: 18, xl: 24, pill: 999 };
export const SH = {
  sm: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.18, shadowRadius: 6, elevation: 3 },
  md: { shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.28, shadowRadius: 14, elevation: 6 },
  lg: { shadowColor: '#000', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.36, shadowRadius: 24, elevation: 10 },
};

export const F = {
  r: 'Poppins_400Regular',
  m: 'Poppins_500Medium',
  s: 'Poppins_600SemiBold',
  b: 'Poppins_700Bold',
};

export type Palette = {
  bgDeep: string; bgSurface: string; bgElevated: string;
  primary: string; electric: string; cyan: string;
  white: string; text: string; textDim: string; textMute: string;
  green: string; gold: string; red: string; blue: string;
  cardFill: readonly [string, string, string];
  cardBorder: readonly [string, string, string];
  isDark: boolean;
};

export const PaletteDark: Palette = {
  bgDeep: '#050B18',
  bgSurface: '#0B1426',
  bgElevated: '#111F36',
  primary: '#2563EB',
  electric: '#38BDF8',
  cyan: '#38BDF8',
  white: '#F8FAFC',
  text: '#E2E8F0',
  textDim: '#94A3B8',
  textMute: '#64748B',
  green: '#2BE38A',
  gold: '#F59E0B',
  red: '#EF4444',
  blue: '#1D4ED8',
  cardFill: ['#111F36', '#0B1426', '#050B18'] as const,
  cardBorder: ['#2563EB', '#1E3354', '#0B1426'] as const,
  isDark: true,
};

export const PaletteLight: Palette = {
  bgDeep: '#F1F5F9',
  bgSurface: '#FFFFFF',
  bgElevated: '#E2E8F0',
  primary: '#2563EB',
  electric: '#0EA5E9',
  cyan: '#06B6D4',
  white: '#0F172A',
  text: '#1E293B',
  textDim: '#475569',
  textMute: '#94A3B8',
  green: '#16A34A',
  gold: '#D97706',
  red: '#DC2626',
  blue: '#1D4ED8',
  cardFill: ['#FFFFFF', '#F1F5F9', '#E2E8F0'] as const,
  cardBorder: ['#2563EB', '#CBD5E1', '#E2E8F0'] as const,
  isDark: false,
};

// Backward-compatible default (dark) — existing screens keep using C.
export const C = {
  bgDeep: PaletteDark.bgDeep,
  bgSurface: PaletteDark.bgSurface,
  bgElevated: PaletteDark.bgElevated,
  primary: PaletteDark.primary,
  electric: PaletteDark.electric,
  white: PaletteDark.white,
  textDim: PaletteDark.textDim,
  textMute: PaletteDark.textMute,
  cyan: PaletteDark.cyan,
  green: PaletteDark.green,
  gold: PaletteDark.gold,
  red: PaletteDark.red,
  cardFill: PaletteDark.cardFill,
  cardBorder: PaletteDark.cardBorder,
};

export function useTheme(): Palette {
  const scheme = useColorScheme();
  return scheme === 'light' ? PaletteLight : PaletteDark;
}

export function useIsDark(): boolean {
  return useColorScheme() !== 'light';
}
