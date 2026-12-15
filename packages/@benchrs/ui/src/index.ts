/**
 * @benchrs/ui - Main Exports
 * 50+ UI Components for Benchrs
 */

// Primitives (Atoms)
export { Button, Text, Card, Input } from './components/ui';
export type { ButtonProps, TextProps, CardProps, InputProps } from './components/ui';

// Layout (Molecules)
export { Header, TabBar, Drawer, Modal } from './components/layout';
export type { HeaderProps, TabBarProps, DrawerProps, ModalProps } from './components/layout';

// Domain Components (Organisms)
export {
  EventCard,
  PlayerRow,
  StatCard,
  FormationPlayer,
  LineupFormation,
  MatchStatsRow,
} from './components/domain';
export type {
  EventCardProps,
  PlayerRowProps,
  StatCardProps,
  FormationPlayerProps,
  LineupFormationProps,
  MatchStatsRowProps,
} from './components/domain';

// Theme
export { theme, colors, typography, spacing, borderRadius, shadows } from './theme';
export type { Theme } from './theme';

// Hooks
export {
  useResponsive,
  useTheme,
  useDebounce,
  useAsync,
  usePrevious,
  useLocalStorage,
  useOnline,
  useFocus,
  useClipboard,
} from './hooks';

export const VERSION = '1.0.0';
export const PACKAGE_NAME = '@benchrs/ui';
