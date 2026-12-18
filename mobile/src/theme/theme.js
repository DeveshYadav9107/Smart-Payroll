export const COLORS = {
  // Primary Royal Navy
  navy: '#0A2240',
  navyDeep: '#081A33',
  navyLight: '#13345E',

  // Restrained Antique Gold
  gold: '#C89B3C',
  goldLight: '#E5C370',
  goldBright: '#DFB963',
  goldDark: '#8C6A22',
  goldTint: 'rgba(200, 155, 60, 0.14)',
  cream: '#FBF6EA',
  goldSoft: '#F4E3BC',
  goldBorder: '#E6D5A9',

  // Surfaces & Hairline Borders (Modern Prestige)
  canvas: '#FAF9F6',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  border: '#E6E8EC',
  borderInput: '#DCE1E8',
  borderHairline: '#F1F3F6',
  divider: '#EEF0F4',

  // Text Hierarchy
  textPrimary: '#0A2240',
  textSecondary: '#334155',
  textMuted: '#64748B',
  textSubtle: '#94A3B8',
  white: '#FFFFFF',

  // Semantic Status Colors
  successBg: '#ECFDF5',
  successText: '#047857',
  successBorder: '#A7F3D0',

  dangerBg: '#FEF2F2',
  dangerText: '#B91C1C',
  dangerBorder: '#FECACA',

  warningBg: '#FFFBEB',
  warningText: '#B45309',
  warningBorder: '#FDE68A',

  infoBg: '#EFF6FF',
  infoText: '#1D4ED8',
  infoBorder: '#BFDBFE',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
};

// Custom fonts loaded in App.js (NEVER pair with fontWeight on Android)
export const FONTS = {
  headingMedium: 'PlusJakartaSans_500Medium',
  headingSemi: 'PlusJakartaSans_600SemiBold',
  headingBold: 'PlusJakartaSans_700Bold',
  headingExtra: 'PlusJakartaSans_800ExtraBold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
  mono: 'JetBrainsMono_500Medium',
  monoSemi: 'JetBrainsMono_600SemiBold',
};

export const TYPOGRAPHY = {
  h1: {
    fontFamily: FONTS.headingBold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    color: COLORS.textPrimary,
  },
  h2: {
    fontFamily: FONTS.headingBold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.3,
    color: COLORS.textPrimary,
  },
  cardTitle: {
    fontFamily: FONTS.headingSemi,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.2,
    color: COLORS.textPrimary,
  },
  body: {
    fontFamily: FONTS.body,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  bodyMedium: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  bodySemi: {
    fontFamily: FONTS.bodySemi,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textPrimary,
  },
  label: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    lineHeight: 16,
    color: COLORS.textSecondary,
  },
  caption: {
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 16,
    color: COLORS.textMuted,
  },
  tabular: {
    fontFamily: FONTS.mono,
    fontVariant: ['tabular-nums'],
  },
  tabularSemi: {
    fontFamily: FONTS.monoSemi,
    fontVariant: ['tabular-nums'],
  },
};

export const SHADOWS = {
  card: {
    shadowColor: '#0A2240',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  soft: {
    shadowColor: '#0A2240',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 2,
  },
};

export const STATUS_TONES = {
  success: {
    bg: COLORS.successBg,
    text: COLORS.successText,
    border: COLORS.successBorder,
  },
  danger: {
    bg: COLORS.dangerBg,
    text: COLORS.dangerText,
    border: COLORS.dangerBorder,
  },
  warning: {
    bg: COLORS.warningBg,
    text: COLORS.warningText,
    border: COLORS.warningBorder,
  },
  info: {
    bg: COLORS.infoBg,
    text: COLORS.infoText,
    border: COLORS.infoBorder,
  },
  navy: {
    bg: '#EEF2F7',
    text: COLORS.navy,
    border: '#CBD5E1',
  },
  gold: {
    bg: COLORS.cream,
    text: COLORS.goldDark,
    border: COLORS.goldBorder,
  },
  neutral: {
    bg: '#F8FAFC',
    text: '#475569',
    border: '#E2E8F0',
  },
};
