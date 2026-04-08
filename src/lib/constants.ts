export const Colors = {
  // Primary palette
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  primaryLight: '#3B82F6',
  primaryBg: '#EFF6FF',

  // Status colors
  pending: '#F59E0B',
  pendingBg: '#FEF3C7',
  assigned: '#3B82F6',
  assignedBg: '#DBEAFE',
  inTransit: '#F97316',
  inTransitBg: '#FFF7ED',
  delivered: '#10B981',
  deliveredBg: '#D1FAE5',
  failed: '#EF4444',
  failedBg: '#FEE2E2',

  // Neutrals
  white: '#FFFFFF',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  text: '#0F172A',
  textSecondary: '#64748B',
  textTertiary: '#94A3B8',
  placeholder: '#CBD5E1',

  // Feedback
  error: '#EF4444',
  errorBg: '#FEF2F2',
  success: '#10B981',
  successBg: '#F0FDF4',
  warning: '#F59E0B',
  warningBg: '#FFFBEB',

  // Map
  routeLine: '#2563EB',
  driverDot: '#3B82F6',
  markerDefault: '#EF4444',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const BorderRadius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 9999,
} as const;

export const FontSize = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const FontWeight = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
} as const;

export const STATUS_CONFIG = {
  pending: { label: 'Pending', color: Colors.pending, bg: Colors.pendingBg },
  assigned: { label: 'Assigned', color: Colors.assigned, bg: Colors.assignedBg },
  in_transit: { label: 'In Transit', color: Colors.inTransit, bg: Colors.inTransitBg },
  delivered: { label: 'Delivered', color: Colors.delivered, bg: Colors.deliveredBg },
  failed: { label: 'Failed', color: Colors.failed, bg: Colors.failedBg },
} as const;
