import React from 'react';
import {
  Package,
  CheckCircle,
  BarChart3,
  Map,
  MapPin,
  FileText,
  Phone,
  Check,
  Compass,
  Truck,
  RefreshCw,
  Loader,
  Ruler,
  Timer,
  Navigation,
  Satellite,
  Smartphone,
  Lock,
  AlertTriangle,
  Eye,
  EyeOff,
  ArrowLeft,
  MailOpen,
  ClipboardList,
  PartyPopper,
  ChevronRight,
  User,
  ExternalLink,
  Edit3,
  AlertCircle,
  ClipboardCheck,
  type LucideProps,
} from 'lucide-react-native';

export type IconName =
  | 'package'
  | 'check-circle'
  | 'bar-chart'
  | 'map'
  | 'map-pin'
  | 'file-text'
  | 'phone'
  | 'check'
  | 'compass'
  | 'truck'
  | 'refresh-cw'
  | 'loader'
  | 'ruler'
  | 'timer'
  | 'navigation'
  | 'satellite'
  | 'smartphone'
  | 'lock'
  | 'alert-triangle'
  | 'eye'
  | 'eye-off'
  | 'arrow-left'
  | 'mail-open'
  | 'clipboard-list'
  | 'party-popper'
  | 'chevron-right'
  | 'user'
  | 'external-link'
  | 'edit-3'
  | 'alert-circle'
  | 'clipboard-check';

const ICON_MAP: Record<IconName, React.ComponentType<LucideProps>> = {
  'package': Package,
  'check-circle': CheckCircle,
  'bar-chart': BarChart3,
  'map': Map,
  'map-pin': MapPin,
  'file-text': FileText,
  'phone': Phone,
  'check': Check,
  'compass': Compass,
  'truck': Truck,
  'refresh-cw': RefreshCw,
  'loader': Loader,
  'ruler': Ruler,
  'timer': Timer,
  'navigation': Navigation,
  'satellite': Satellite,
  'smartphone': Smartphone,
  'lock': Lock,
  'alert-triangle': AlertTriangle,
  'eye': Eye,
  'eye-off': EyeOff,
  'arrow-left': ArrowLeft,
  'mail-open': MailOpen,
  'clipboard-list': ClipboardList,
  'party-popper': PartyPopper,
  'chevron-right': ChevronRight,
  'user': User,
  'external-link': ExternalLink,
  'edit-3': Edit3,
  'alert-circle': AlertCircle,
  'clipboard-check': ClipboardCheck,
};

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export function Icon({ name, size = 20, color = '#1F2937', strokeWidth = 2 }: IconProps) {
  const LucideIcon = ICON_MAP[name];
  return <LucideIcon size={size} color={color} strokeWidth={strokeWidth} />;
}
