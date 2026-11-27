/** Shared visual tokens for the WHITE HOUSE mobile app. */
export const colors = {
  primary: '#B9FF4A',
  deep: '#F2F7F4',
  cream: '#080D0F',
  ivory: '#080D0F',
  softCream: '#11191C',
  terracotta: '#FF936D',
  sage: '#A6C78A',
  charcoal: '#11191C',
  white: '#F8FCF9',
  text: '#F2F7F4',
  muted: '#A4B1B0',
  gold: '#48E2C3',
  success: '#A9F57A',
  error: '#FF7889',
  warning: '#FFD166',
  border: '#283438',
  divider: '#202B2E',
  surface: '#11191C',
  surfaceSubtle: '#0D1416',
  creamTint: '#151F22',
  primaryTint: '#1C2B15',
  deepTint: '#151F22',
  goldTint: '#102622',
  successTint: '#17291C',
  errorTint: '#2A171B',
  warningTint: '#292313',
  imagePlaceholder: '#151F22',
  skeleton: '#182226',
  skeletonHighlight: '#263337',
  scrim: 'rgba(0, 0, 0, 0.72)',
} as const;

export const fonts = {
  heading: 'PlayfairDisplay_700Bold',
  body: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semibold: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
} as const;

export const typography = {
  display: { fontFamily: fonts.heading, fontSize: 32, lineHeight: 40 },
  h1: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 38 },
  h2: { fontFamily: fonts.semibold, fontSize: 19, lineHeight: 26 },
  h3: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 23 },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21 },
  bodySmall: { fontFamily: fonts.body, fontSize: 12, lineHeight: 18 },
  label: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  button: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
  price: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 },
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  screen: 20,
  screenWide: 24,
  xxl: 24,
  section: 28,
  sectionLarge: 32,
} as const;

export const radius = {
  xs: 8,
  sm: 10,
  input: 12,
  button: 14,
  card: 18,
  panel: 20,
  pill: 999,
  round: 999,
} as const;

export const shadows = {
  card: {
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  raised: {
    shadowColor: '#000000',
    shadowOpacity: 0.42,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
} as const;

export const animation = {
  fast: 150,
  normal: 250,
  smooth: 400,
  slow: 600,
  shimmer: 1600,
  stagger: 40,
  pressScale: 0.97,
  pressSpring: { damping: 18, stiffness: 320, mass: 0.6 },
} as const;

export const zIndex = {
  base: 0,
  sticky: 10,
  dropdown: 20,
  sheet: 100,
  toast: 120,
} as const;

export const buttonSizes = {
  compact: 44,
  regular: 52,
  large: 56,
  icon: 48,
} as const;

export const inputSizes = {
  compact: 44,
  regular: 52,
  multiline: 112,
} as const;

export const componentDimensions = {
  productImageRatio: 4 / 3,
  productCardMinWidth: 156,
  avatarSmall: 36,
  avatarRegular: 48,
  avatarLarge: 88,
  iconButton: 44,
  bottomSheetHandleWidth: 40,
  bottomSheetHandleHeight: 4,
} as const;

export const ORDER_STEPS = ['PENDING', 'ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY', 'DELIVERED'] as const;
export const STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pending', ACCEPTED: 'Accepted', PREPARING: 'Preparing', READY_FOR_PICKUP: 'Ready for Pickup',
  OUT_FOR_DELIVERY: 'Out for Delivery', DELIVERED: 'Delivered', REJECTED: 'Rejected', CANCELLED: 'Cancelled',
};
