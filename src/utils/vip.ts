import { INITIAL_SETTINGS } from '../data/initialData';
import { SiteSettings, UserAccount, VipLevelConfig } from '../types';

export interface UserVipStatus {
  level: 0 | 1 | 2 | 3;
  name: string;
  extraYieldPercent: number;
  taxDiscountPercent: number;
  nextTier: VipLevelConfig | null;
  progressPercent: number;
  remainingDeposit: number;
}

export function getVipTiers(settings?: SiteSettings): VipLevelConfig[] {
  const raw =
    settings?.vipLevels && settings.vipLevels.length === 3
      ? settings.vipLevels
      : INITIAL_SETTINGS.vipLevels ?? [];
  return [...raw].sort((a, b) => a.level - b.level);
}

export function getUserVipStatus(
  user: UserAccount,
  settings?: SiteSettings
): UserVipStatus {
  const tiers = getVipTiers(settings);
  const depositTotal = Math.max(0, user.totalDeposits || 0);
  let activeTier: VipLevelConfig | null = null;

  for (const tier of tiers) {
    if (depositTotal >= tier.minDeposit) {
      activeTier = tier;
    }
  }

  const currentLevel = activeTier ? activeTier.level : 0;
  const nextTier = tiers.find((t) => t.level > currentLevel) ?? null;

  const progressPercent = nextTier
    ? Math.min(100, Math.round((depositTotal / Math.max(1, nextTier.minDeposit)) * 100))
    : 100;

  return {
    level: currentLevel,
    name: activeTier ? activeTier.name : 'VIP 0 · Starter',
    extraYieldPercent: activeTier ? activeTier.extraYieldPercent : 0,
    taxDiscountPercent: activeTier ? activeTier.taxDiscountPercent : 0,
    nextTier,
    progressPercent,
    remainingDeposit: nextTier ? Math.max(0, nextTier.minDeposit - depositTotal) : 0,
  };
}
