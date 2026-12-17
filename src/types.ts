export type UserRole = 'user' | 'admin';

export interface UpiChannelConfig {
  id: 'channel1' | 'channel2' | 'channel3';
  label: string;
  upiId: string;
  displayName: string;
  mobileNumber?: string;
  scannerUrl?: string;
}

export interface SiteSettings {
  upiId: string;
  upiMerchantName: string;
  upiChannels?: UpiChannelConfig[];
  appName?: string;
  appLogoUrl?: string;
  heroBannerUrl?: string;
  walletBannerUrl?: string;
  teamBannerUrl?: string;
  plansBannerUrl?: string;
  userPanelBg?: string;
  userPanelBgImage?: string;
  adminUsername?: string;
  adminPassword?: string;
  supportWhatsapp: string;
  telegramSupport: string;
  telegramChannel: string;
  withdrawalFeePercent: number;
  withdrawalTime?: string;
  withdrawalStartTime?: string;
  withdrawalEndTime?: string;
  withdrawalHoursStrict?: boolean;
  minWithdrawal: number;
  welcomeBonus: number;
  announcementText: string;
  announcementNotices?: string[];
  levelBPercent: number;
  levelCPercent: number;
  levelDPercent: number;
  dailyCheckInReward: number;
  weeklySalaryAmount: number;
  weeklySalaryTarget: number;
  monthlySalaryAmount: number;
  monthlySalaryTarget: number;
  nextWeeklySalaryDate: string;
  nextWeeklySalaryAmount: number;
  nextMonthlySalaryDate: string;
  nextMonthlySalaryAmount: number;
  pdfGuideNote: string;
  customPlanPdfDataUrl?: string;
  customPlanPdfName?: string;
  maintenanceMode: boolean;
  requireKycForWithdraw: boolean;
  showDailyCheckIn?: boolean;
  showWelcomeOffer?: boolean;
  showGiftCode?: boolean;
  showDownloadPdf?: boolean;
  showSupport?: boolean;
  showPlanReferralRewards?: boolean;
  showFlashOffer?: boolean;
  flashOfferBadge?: string;
  flashOfferTitle?: string;
  flashOfferSubtitle?: string;
  flashOfferButtonText?: string;
  showPromoPopup?: boolean;
  promoPopupTitle?: string;
  promoPopupMessage?: string;
  showUrgentAlert?: boolean;
  urgentAlertText?: string;
  showEventBanner?: boolean;
  eventBannerTitle?: string;
  eventBannerSubtitle?: string;
  showCommunityCard?: boolean;
  showRechargeBonus?: boolean;
  rechargeBonusPercent?: number;
  userPanelTheme?: 'light' | 'dark';
  withdrawalsPaused?: boolean;
  maxWithdrawal?: number;
  dailyWithdrawalLimit?: number;
  dailyWithdrawalMaxAmount?: number;
  showLeaderboard?: boolean;
  showPayoutFeed?: boolean;
  showSupportTickets?: boolean;
  showVipSystem?: boolean;
  vipLevels?: VipLevelConfig[];
  showLuckySpin?: boolean;
  luckySpinRewards?: number[];
  showCustomNotifications?: boolean;
  inviteLinkDomain?: string;
  requirePlanForWithdraw?: boolean;
  autoApproveDeposits?: boolean;
  pausePlanPurchases?: boolean;
  zeroWithdrawalTax?: boolean;
  doubleCheckInBonus?: boolean;
}

export interface VipLevelConfig {
  level: 1 | 2 | 3;
  name: string;
  minDeposit: number;
  extraYieldPercent: number;
  taxDiscountPercent: number;
}

export interface SupportTicketMessage {
  id: string;
  sender: 'user' | 'admin';
  text: string;
  timestamp: string;
}

export interface SupportTicket {
  id: string;
  ownerUid?: string;
  userId: string;
  subject: string;
  referenceCode?: string;
  status: 'open' | 'replied' | 'resolved';
  messages: SupportTicketMessage[];
  createdAt: string;
  updatedAt: string;
}

export type KycStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export interface BankAccount {
  id: string;
  ownerUid?: string;
  userId: string;
  bankName: string;
  holderName: string;
  accountNumber: string;
  ifscCode: string;
}

export interface UserAccount {
  id: string;
  ownerUid?: string;
  userCode: string;
  name: string;
  displayName: string;
  phone: string;
  password?: string;
  avatarUrl?: string;
  city: string;
  inviteCode: string;
  referredBy?: string;
  rechargeBalance: number;
  withdrawableBalance: number;
  todayIncome: number;
  todayIncomeDate?: string;
  teamIncome: number;
  totalIncome: number;
  totalDeposits: number;
  totalBankPayouts: number;
  weeklySalaryEarned?: number;
  monthlySalaryEarned?: number;
  lastWeeklySalaryDate?: string;
  lastMonthlySalaryDate?: string;
  weeklySalaryUnlocked?: boolean;
  monthlySalaryUnlocked?: boolean;
  firstPlanBonusClaimed: boolean;
  pushNotifications: boolean;
  smsNotifications: boolean;
  language: 'English' | 'Hindi';
  role: UserRole;
  isBlocked?: boolean;
  kycStatus?: KycStatus;
  kycFullName?: string;
  kycDocumentId?: string;
  lastCheckInDate?: string;
  lastLuckySpinDate?: string;
  luckySpinCredits?: number;
  createdAt: string;
}

export type PlanTier = 'popular' | 'sweet' | 'premium' | 'plants' | 'fixed';

export interface FruitPlan {
  id: string;
  name: string;
  price: number;
  dailyIncome: number;
  durationDays: number;
  durationUnit?: 'days' | 'hours';
  tier: PlanTier;
  imageUrl?: string;
  svgKey: 'banana' | 'apple' | 'dragon' | 'rambutan' | 'pineapple';
  description: string;
  referralMilestones: [number, number, number];
  isActive: boolean;
  isSoldOut?: boolean;
  purchaseLimit?: number;
}

export interface UserInvestment {
  id: string;
  ownerUid?: string;
  userId: string;
  planId: string;
  planName: string;
  price: number;
  dailyIncome: number;
  durationDays: number;
  durationUnit?: 'days' | 'hours';
  isFixedPlan?: boolean;
  daysCredited: number;
  totalEarned: number;
  status: 'active' | 'completed';
  createdAt: string;
}

export type TxCategory = 'deposit' | 'withdrawal' | 'other_income';
export type TxStatus = 'pending' | 'approved' | 'success' | 'failed';

export interface WalletTransaction {
  id: string;
  ownerUid?: string;
  userId: string;
  category: TxCategory;
  title: string;
  amount: number;
  fee: number;
  netAmount: number;
  reference: string;
  bankDetails?: {
    bankName: string;
    holderName: string;
    accountNumber: string;
    ifscCode: string;
  };
  salaryPeriod?: 'weekly' | 'monthly';
  status: TxStatus;
  createdAt: string;
  createdDate?: string;
}

export interface GiftCodeItem {
  code: string;
  rewardAmount: number;
  distributionMode?: 'fixed' | 'random';
  minReward?: number;
  maxReward?: number;
  maxUses: number;
  usedBy: string[];
  isActive: boolean;
}

export interface GiftRedemption {
  id: string;
  ownerUid?: string;
  userId: string;
  code: string;
  amount: number;
  redeemedAt: string;
}

export interface AppNotification {
  id: string;
  ownerUid?: string;
  userId: string | 'all';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface TeamMember {
  id: string;
  userCode: string;
  name: string;
  level: 'B' | 'C' | 'D';
  joinedAt: string;
  isActive: boolean;
  invested: number;
  earned: number;
  commissionEarned?: number;
  planNames?: string[];
  phone: string;
}

export type WorkspaceMode = 'app' | 'admin' | 'php';

export type MainTab = 'home' | 'plans' | 'team' | 'wallet' | 'me';

export type AppSubPage =
  | 'main'
  | 'deposit'
  | 'checkout'
  | 'withdraw'
  | 'history'
  | 'my_investments'
  | 'gift_code'
  | 'notifications'
  | 'profile'
  | 'support'
  | 'team_levels'
  | 'auth_login'
  | 'auth_signup';

export interface PhpSourceFile {
  filename: string;
  category: 'Database' | 'Core & Security' | 'Authentication' | 'User App' | 'Admin Panel' | 'Guide';
  summary: string;
  language: 'sql' | 'php' | 'markdown';
  content: string;
}

export interface AdminActivityEntry {
  id: string;
  action: string;
  detail: string;
  timestamp: string;
}

