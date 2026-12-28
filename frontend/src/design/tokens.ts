export const COLORS = {
  // Arena backgrounds (dark obsidian depth)
  void: '#07090F',
  bg: '#0A0E18',
  surface: '#111827',
  surfaceRaised: '#162034',
  surfaceBorder: '#24324E',
  surfaceBorderBright: '#334870',

  // Flat high-contrast question surface (no glow bleed over text)
  questionPlate: '#0E1525',
  questionBorder: '#2A3B5E',
  textPrimary: '#F8FAFC',
  textSecondary: '#A8B6CE',
  textMuted: '#6B7D9E',

  // Neon Arena category accents
  cyan: '#22D3EE',
  cyanDark: '#0891B2',
  cyanBevel: '#0E5B73',
  cyanSoft: 'rgba(34, 211, 238, 0.14)',

  amber: '#FBBF24',
  amberDark: '#D97706',
  amberBevel: '#7C4507',
  amberSoft: 'rgba(251, 191, 36, 0.14)',

  violet: '#A78BFA',
  violetDark: '#7C3AED',
  violetBevel: '#4C1D95',
  violetSoft: 'rgba(167, 139, 250, 0.14)',

  emerald: '#34D399',
  emeraldDark: '#059669',
  emeraldBevel: '#065F46',
  emeraldSoft: 'rgba(52, 211, 153, 0.14)',

  rose: '#FB7185',
  roseDark: '#E11D48',
  roseBevel: '#881337',
  roseSoft: 'rgba(251, 113, 133, 0.14)',

  slateTop: '#1E2A42',
  slateBevel: '#0D1422',
} as const;

export const RADII = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  pill: 999,
} as const;

export const SPACING = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 22,
  xl: 30,
} as const;
