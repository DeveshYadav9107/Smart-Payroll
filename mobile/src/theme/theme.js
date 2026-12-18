export const COLORS = {
  // Primary Royal Navy
  navy: '#0A2240',
  navyDeep: '#081A33',
  navyLight: '#13345E',

  // Antique Gold
  gold: '#C89B3C',
  goldLight: '#E5C370',
  goldBright: '#DFB963',
  goldDark: '#8C6A22',
  cream: '#FBF6EA',
  goldSoft: '#F4E3BC',
  goldBorder: '#E6D5A9',

  // Surfaces & Borders
  canvas: '#FAF9F6',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  border: '#E6E8EC',
  divider: '#EEF0F4',

  // Text
  textPrimary: '#0A2240',
  textSecondary: '#334155',
  textMuted: '#64748B',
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
  full: 9999,
};

export const SHADOWS = {
  card: {
    shadowColor: '#0A2240',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  soft: {
    shadowColor: '#0A2240',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
};

export const TYPOGRAPHY = {
  tabular: {
    fontVariant: ['tabular-nums'],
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
