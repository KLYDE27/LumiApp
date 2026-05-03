// =============================================================================
// REWARD ICONS — central registry (pure TypeScript, no JSX)
//
// This file stays as .ts by avoiding JSX syntax. The RewardIcon wrapper uses
// React.createElement instead of <Icon />.
//
// Usage (same API as the .tsx version):
//   import { RewardIcon } from '@/lib/reward-icons';
//   <RewardIcon category={reward.category} width={64} height={64} />
// =============================================================================

import React from 'react';
import { SvgProps } from 'react-native-svg';
import type { RewardCategory } from '@/types';

// Import each SVG as a component
import PrinterIcon    from '@/assets/icons/rewards/Printer-icon.svg';
import MealIcon       from '@/assets/icons/rewards/Meal-icon.svg';
import StationeryIcon from '@/assets/icons/rewards/Stationery-icon.svg';
import InternetIcon   from '@/assets/icons/rewards/Internet-icon.svg';
import GiftIcon       from '@/assets/icons/rewards/Gift-icon.svg';
import ExchangeIcon   from '@/assets/icons/rewards/Exchange-icon.svg';

// Registry — each entry is a React component
const REWARD_ICONS: Record<RewardCategory, React.FC<SvgProps>> = {
  Printing:   PrinterIcon,
  Meal:       MealIcon,
  Stationery: StationeryIcon,
  Internet:   InternetIcon,
  Promo:      GiftIcon,
  Other:      ExchangeIcon,
};

const FallbackIcon: React.FC<SvgProps> = GiftIcon;

/**
 * Returns the SVG component for a reward category.
 */
export function getRewardIcon(category: string): React.FC<SvgProps> {
  return REWARD_ICONS[category as RewardCategory] ?? FallbackIcon;
}

/**
 * Convenience wrapper — renders the correct icon by category.
 * Uses React.createElement instead of JSX so this file can stay as .ts.
 *
 *   <RewardIcon category={reward.category} width={64} height={64} />
 */
type RewardIconProps = SvgProps & {
  category: string;
};

export function RewardIcon(props: RewardIconProps): React.ReactElement {
  const { category, ...svgProps } = props;
  const Icon = getRewardIcon(category);
  return React.createElement(Icon, svgProps);
}