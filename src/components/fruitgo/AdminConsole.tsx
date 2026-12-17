import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  Ban,
  BarChart3,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  Code2,
  Copy,
  Crown,
  Download,
  Eye,
  FileText,
  Flame,
  Gift,
  Image as ImageIcon,
  KeyRound,
  Landmark,
  Lock,
  LogOut,
  Megaphone,
  MessageCircle,
  MessageSquareText,
  Moon,
  Package,
  Palette,
  Pencil,
  Percent,
  Plus,
  Power,
  QrCode,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  TrendingUp,
  Trophy,
  Upload,
  UserPlus,
  Users,
  Wallet,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { INITIAL_SETTINGS } from '../../data/initialData';
import {
  AdminActivityEntry,
  BankAccount,
  FruitPlan,
  GiftCodeItem,
  GiftRedemption,
  PlanTier,
  SiteSettings,
  SupportTicket,
  TxCategory,
  TxStatus,
  UpiChannelConfig,
  UserAccount,
  UserInvestment,
  VipLevelConfig,
  WalletTransaction,
} from '../../types';
import { formatINR } from '../../utils/format';
import { checkWithdrawalTiming, format24To12 } from '../../utils/withdrawalTime';
import { readImageAsDataUrl } from '../../utils/imageUpload';
import { buildPdfBlob } from '../../utils/pdfExport';
import { getUserVipStatus, getVipTiers } from '../../utils/vip';
import { triggerDownload } from '../../utils/zipExport';
import { FruitArtwork } from '../FruitVisuals';

interface AdminConsoleProps {
  users: UserAccount[];
  plans: FruitPlan[];
  investments: UserInvestment[];
  transactions: WalletTransaction[];
  banks: BankAccount[];
  giftCodes: GiftCodeItem[];
  redemptions: GiftRedemption[];
  settings: SiteSettings;
  adminLogs: AdminActivityEntry[];
  supportTickets: SupportTicket[];
  onAdminReplyTicket: (ticketId: string, text: string) => void;
  onResolveTicket: (ticketId: string, resolved: boolean) => void;
  onClearAdminLogs: () => void;
  onApproveTx: (txId: string) => void;
  onMarkSuccessTx: (txId: string) => void;
  onFailTx: (txId: string) => void;
  onApproveAllWithdrawals: () => void;
  onMarkAllApprovedSuccess: () => void;
  onCreditDailyYield: (invId: string) => void;
  onCreditAllDailyYield: () => void;
  onAssignPlanToMember: (userId: string, planId: string, deductWallet: boolean) => void;
  onCompleteInvestment: (invId: string) => void;
  onRefundInvestment: (invId: string) => void;
  onAddPlan: (plan: Omit<FruitPlan, 'id' | 'isActive'>) => void;
  onUpdatePlan: (
    planId: string,
    updates: Partial<
      Pick<
        FruitPlan,
        | 'name'
        | 'price'
        | 'dailyIncome'
        | 'durationDays'
        | 'durationUnit'
        | 'tier'
        | 'imageUrl'
        | 'purchaseLimit'
      >
    >
  ) => void;
  onTogglePlan: (planId: string) => void;
  onTogglePlanSoldOut: (planId: string) => void;
  onDeletePlan: (planId: string) => void;
  onAddGiftCode: (
    code: string,
    rewardAmount: number,
    maxUses: number,
    distributionMode: 'fixed' | 'random',
    minReward: number,
    maxReward: number
  ) => void;
  onToggleGiftCode: (code: string) => void;
  onDeleteGiftCode: (code: string) => void;
  onBroadcastNotification: (title: string, message: string, targetUserId?: string) => void;
  onAdjustWallet: (
    userId: string,
    walletType: 'recharge' | 'withdrawable',
    mode: 'credit' | 'deduct',
    amount: number,
    note: string
  ) => void;
  onInternalReinvest: (userId: string, amount: number) => boolean;
  onUpdateSettings: (updates: SiteSettings) => void;
  onToggleBlockUser: (userId: string) => void;
  onApproveKyc: (userId: string) => void;
  onRejectKyc: (userId: string) => void;
  onPaySalary: (
    userId: string,
    period: 'weekly' | 'monthly',
    customAmount?: number,
    labelOverride?: string
  ) => void;
  onToggleSalaryUnlock: (userId: string, period: 'weekly' | 'monthly') => void;
  onToggleSalaryAll: (period: 'weekly' | 'monthly', show: boolean) => void;
  onOpenUserView: (userId: string) => void;
  onAdminLogout: () => void;
  onApproveAllDeposits: () => void;
  onEditMember: (
    userId: string,
    updates: {
      displayName?: string;
      phone?: string;
      city?: string;
      newPassword?: string;
      avatarUrl?: string;
    }
  ) => void;
  onCreateMember: (
    name: string,
    phone: string,
    referralCode?: string,
    initialRecharge?: number
  ) => void;
  onDeleteMember: (userId: string) => void;
  onBulkBonus: (target: 'all' | 'active', amount: number, note: string) => void;
  onGrantLuckySpin: (userId: string, count?: number) => void;
  onResetTodayIncome: () => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => void;
  onCopyAdminLink: () => void;
  onOpenPhpSource: () => void;
  onSwitchToUserApp: () => void;
  onResetDemo: () => void;
  cloudEmail?: string | null;
  isCloudAdmin?: boolean;
  onGoogleCloudSignIn?: () => Promise<boolean>;
  onSyncCloudCatalog?: () => Promise<void>;
}

export const AdminConsole: React.FC<AdminConsoleProps> = ({
  users,
  plans,
  investments,
  transactions,
  banks,
  giftCodes,
  redemptions,
  settings,
  adminLogs,
  supportTickets,
  onAdminReplyTicket,
  onResolveTicket,
  onClearAdminLogs,
  onApproveTx,
  onMarkSuccessTx,
  onFailTx,
  onApproveAllWithdrawals,
  onMarkAllApprovedSuccess,
  onCreditDailyYield,
  onCreditAllDailyYield,
  onAssignPlanToMember,
  onCompleteInvestment,
  onRefundInvestment,
  onAddPlan,
  onUpdatePlan,
  onTogglePlan,
  onTogglePlanSoldOut,
  onDeletePlan,
  onAddGiftCode,
  onToggleGiftCode,
  onDeleteGiftCode,
  onBroadcastNotification,
  onAdjustWallet,
  onInternalReinvest,
  onUpdateSettings,
  onToggleBlockUser,
  onApproveKyc,
  onRejectKyc,
  onPaySalary,
  onToggleSalaryUnlock,
  onToggleSalaryAll,
  onOpenUserView,
  onAdminLogout,
  onApproveAllDeposits,
  onEditMember,
  onCreateMember,
  onDeleteMember,
  onBulkBonus,
  onGrantLuckySpin,
  onResetTodayIncome,
  onExportBackup,
  onImportBackup,
  onCopyAdminLink,
  onOpenPhpSource,
  onSwitchToUserApp,
  onResetDemo,
  cloudEmail,
  isCloudAdmin,
  onGoogleCloudSignIn,
  onSyncCloudCatalog,
}) => {
  const [section, setSection] = useState<
    | 'queue'
    | 'withdrawals'
    | 'withdrawal_rules'
    | 'orders'
    | 'salary_invites'
    | 'analytics'
    | 'kyc_banks'
    | 'ledger'
    | 'wallet_adjust'
    | 'theme_mode'
    | 'setup'
    | 'support_tickets'
    | 'vip_levels'
    | 'settings'
    | 'plans'
    | 'gifts'
    | 'members'
    | 'activity'
  >('queue');
  const [withdrawalFilter, setWithdrawalFilter] = useState<'all' | TxStatus>('all');
  const [orderFilter, setOrderFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [assignMemberId, setAssignMemberId] = useState(users[0]?.id ?? '');
  const [assignPlanId, setAssignPlanId] = useState(plans[0]?.id ?? '');
  const [assignDeductWallet, setAssignDeductWallet] = useState(false);
  const [inspectMemberId, setInspectMemberId] = useState<string | null>(null);
  const [confirmDeleteMemberId, setConfirmDeleteMemberId] = useState<string | null>(null);
  const [activitySearch, setActivitySearch] = useState('');

  const [planName, setPlanName] = useState('');
  const [planPrice, setPlanPrice] = useState('1200');
  const [planDaily, setPlanDaily] = useState('58');
  const [planDays, setPlanDays] = useState('45');
  const [planDurationUnit, setPlanDurationUnit] = useState<'days' | 'hours'>('days');
  const [planTier, setPlanTier] = useState<PlanTier>('popular');
  const [planImageUrl, setPlanImageUrl] = useState('');
  const [planPurchaseLimit, setPlanPurchaseLimit] = useState('1');

  // Inline plan editor state
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [editPlanName, setEditPlanName] = useState('');
  const [editPlanPrice, setEditPlanPrice] = useState('');
  const [editPlanDaily, setEditPlanDaily] = useState('');
  const [editPlanDays, setEditPlanDays] = useState('');
  const [editPlanDurationUnit, setEditPlanDurationUnit] = useState<'days' | 'hours'>('days');
  const [editPlanTier, setEditPlanTier] = useState<PlanTier>('popular');
  const [editPlanImageUrl, setEditPlanImageUrl] = useState('');
  const [editPlanPurchaseLimit, setEditPlanPurchaseLimit] = useState('1');

  const [giftCodeInput, setGiftCodeInput] = useState('');
  const [giftMode, setGiftMode] = useState<'fixed' | 'random'>('random');
  const [giftAmountInput, setGiftAmountInput] = useState('75');
  const [giftMinRewardInput, setGiftMinRewardInput] = useState('1');
  const [giftMaxRewardInput, setGiftMaxRewardInput] = useState('9');
  const [giftMaxUsesInput, setGiftMaxUsesInput] = useState('100');
  const [giftRedemptionFilter, setGiftRedemptionFilter] = useState<string>('all');

  const [notifTitle, setNotifTitle] = useState('');
  const [notifMsg, setNotifMsg] = useState('');
  const [notifTargetUserId, setNotifTargetUserId] = useState<string>('all');

  // Member search, create, edit & password reset
  const [memberSearch, setMemberSearch] = useState('');
  const [showAddMember, setShowAddMember] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberPhone, setNewMemberPhone] = useState('');
  const [newMemberRef, setNewMemberRef] = useState('');
  const [newMemberBalance, setNewMemberBalance] = useState('0');

  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editMemberName, setEditMemberName] = useState('');
  const [editMemberPhone, setEditMemberPhone] = useState('');
  const [editMemberCity, setEditMemberCity] = useState('');
  const [editMemberPassword, setEditMemberPassword] = useState('');
  const [editMemberAvatar, setEditMemberAvatar] = useState('');

  const [confirmResetDemo, setConfirmResetDemo] = useState(false);
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerCategory, setLedgerCategory] = useState<'all' | TxCategory>('all');
  const [ledgerStatus, setLedgerStatus] = useState<'all' | TxStatus>('all');

  // Option 1: Wallet Credit/Deduct + Zero-Fee Internal Reinvestment state
  const [adjustUserId, setAdjustUserId] = useState(users[0]?.id ?? '');
  const [adjustWalletType, setAdjustWalletType] = useState<'recharge' | 'withdrawable'>('recharge');
  const [adjustMode, setAdjustMode] = useState<'credit' | 'deduct'>('credit');
  const [adjustAmount, setAdjustAmount] = useState('560');
  const [adjustNote, setAdjustNote] = useState('Admin manual adjustment');
  const [reinvestAmount, setReinvestAmount] = useState('');
  const [reinvestError, setReinvestError] = useState('');

  // Option 2: 3 UPI Channels, Branding & Platform Settings state
  const [upiChannels, setUpiChannels] = useState<UpiChannelConfig[]>(
    settings.upiChannels && settings.upiChannels.length > 0
      ? settings.upiChannels
      : INITIAL_SETTINGS.upiChannels ?? []
  );
  const [appName, setAppName] = useState(settings.appName || 'Global-Seafood-Alliance');
  const [appLogoUrl, setAppLogoUrl] = useState(settings.appLogoUrl || '');
  const [heroBannerUrl, setHeroBannerUrl] = useState(settings.heroBannerUrl || '');
  const [walletBannerUrl, setWalletBannerUrl] = useState(settings.walletBannerUrl || '');
  const [teamBannerUrl, setTeamBannerUrl] = useState(settings.teamBannerUrl || '');
  const [plansBannerUrl, setPlansBannerUrl] = useState(settings.plansBannerUrl || '');
  const [inviteLinkDomain, setInviteLinkDomain] = useState(
    settings.inviteLinkDomain || 'https://global-seafood-alliance.com'
  );
  const [userPanelBg, setUserPanelBg] = useState(settings.userPanelBg || '#f8f6f7');
  const [userPanelBgImage, setUserPanelBgImage] = useState(settings.userPanelBgImage || '');
  const [adminUsername, setAdminUsername] = useState(settings.adminUsername || 'admin');
  const [adminPassword, setAdminPassword] = useState(settings.adminPassword || 'fruitgo123');
  const [upiId, setUpiId] = useState(settings.upiId);
  const [upiMerchantName, setUpiMerchantName] = useState(settings.upiMerchantName);
  const [supportWhatsapp, setSupportWhatsapp] = useState(settings.supportWhatsapp);
  const [telegramSupport, setTelegramSupport] = useState(settings.telegramSupport);
  const [telegramChannel, setTelegramChannel] = useState(settings.telegramChannel);
  const [withdrawalFeePercent, setWithdrawalFeePercent] = useState(
    String(settings.withdrawalFeePercent)
  );
  const [withdrawalTime, setWithdrawalTime] = useState(
    settings.withdrawalTime || '10:00 AM – 06:00 PM'
  );
  const [withdrawalStartTime, setWithdrawalStartTime] = useState(
    settings.withdrawalStartTime || '10:00'
  );
  const [withdrawalEndTime, setWithdrawalEndTime] = useState(
    settings.withdrawalEndTime || '18:00'
  );
  const [withdrawalHoursStrict, setWithdrawalHoursStrict] = useState(
    settings.withdrawalHoursStrict ?? true
  );
  const [minWithdrawal, setMinWithdrawal] = useState(String(settings.minWithdrawal));
  const [maxWithdrawal, setMaxWithdrawal] = useState(String(settings.maxWithdrawal ?? 500000));
  const [dailyWithdrawalLimit, setDailyWithdrawalLimit] = useState(
    String(settings.dailyWithdrawalLimit ?? 1)
  );
  const [dailyWithdrawalMaxAmount, setDailyWithdrawalMaxAmount] = useState(
    String(settings.dailyWithdrawalMaxAmount ?? 0)
  );
  const [withdrawalsPaused, setWithdrawalsPaused] = useState(Boolean(settings.withdrawalsPaused));
  const [welcomeBonus, setWelcomeBonus] = useState(String(settings.welcomeBonus));
  const [announcementText, setAnnouncementText] = useState(settings.announcementText);
  const [announcementNotices, setAnnouncementNotices] = useState<string[]>(
    settings.announcementNotices && settings.announcementNotices.length > 0
      ? settings.announcementNotices
      : settings.announcementText
        ? [settings.announcementText]
        : []
  );
  const [newNoticeInput, setNewNoticeInput] = useState('');
  const [customPlanPdfDataUrl, setCustomPlanPdfDataUrl] = useState(
    settings.customPlanPdfDataUrl || ''
  );
  const [customPlanPdfName, setCustomPlanPdfName] = useState(settings.customPlanPdfName || '');
  const [pdfUploadMsg, setPdfUploadMsg] = useState('');
  const [levelBPercent, setLevelBPercent] = useState(String(settings.levelBPercent));
  const [levelCPercent, setLevelCPercent] = useState(String(settings.levelCPercent));
  const [levelDPercent, setLevelDPercent] = useState(String(settings.levelDPercent));
  const [dailyCheckInReward, setDailyCheckInReward] = useState(
    String(settings.dailyCheckInReward)
  );
  const [weeklySalaryAmount, setWeeklySalaryAmount] = useState(
    String(settings.weeklySalaryAmount)
  );
  const [weeklySalaryTarget, setWeeklySalaryTarget] = useState(
    String(settings.weeklySalaryTarget)
  );
  const [monthlySalaryAmount, setMonthlySalaryAmount] = useState(
    String(settings.monthlySalaryAmount)
  );
  const [monthlySalaryTarget, setMonthlySalaryTarget] = useState(
    String(settings.monthlySalaryTarget)
  );
  const [nextWeeklySalaryDate, setNextWeeklySalaryDate] = useState(
    settings.nextWeeklySalaryDate || '2026-12-21'
  );
  const [nextWeeklySalaryAmount, setNextWeeklySalaryAmount] = useState(
    String(settings.nextWeeklySalaryAmount ?? settings.weeklySalaryAmount)
  );
  const [nextMonthlySalaryDate, setNextMonthlySalaryDate] = useState(
    settings.nextMonthlySalaryDate || '2027-01-01'
  );
  const [nextMonthlySalaryAmount, setNextMonthlySalaryAmount] = useState(
    String(settings.nextMonthlySalaryAmount ?? settings.monthlySalaryAmount)
  );
  const [salaryAddUserId, setSalaryAddUserId] = useState(users[0]?.id ?? 'all');
  const [salaryAddType, setSalaryAddType] = useState<
    'weekly' | 'monthly' | 'next_weekly' | 'next_monthly'
  >('weekly');
  const [salaryAddAmount, setSalaryAddAmount] = useState(String(settings.weeklySalaryAmount));
  const [pdfGuideNote, setPdfGuideNote] = useState(settings.pdfGuideNote);
  const [maintenanceMode, setMaintenanceMode] = useState(settings.maintenanceMode);
  const [requireKycForWithdraw, setRequireKycForWithdraw] = useState(
    settings.requireKycForWithdraw
  );
  const [flashOfferBadge, setFlashOfferBadge] = useState(
    settings.flashOfferBadge || 'LIMITED TIME FLASH OFFER'
  );
  const [flashOfferTitle, setFlashOfferTitle] = useState(
    settings.flashOfferTitle || 'Special Orchard Bonus Active!'
  );
  const [flashOfferSubtitle, setFlashOfferSubtitle] = useState(
    settings.flashOfferSubtitle ||
      'Upgrade or invite today to unlock extra daily earnings and instant referral rewards.'
  );
  const [flashOfferButtonText, setFlashOfferButtonText] = useState(
    settings.flashOfferButtonText || 'View Plans'
  );
  const [promoPopupTitle, setPromoPopupTitle] = useState(
    settings.promoPopupTitle || 'Special Announcement'
  );
  const [promoPopupMessage, setPromoPopupMessage] = useState(
    settings.promoPopupMessage ||
      'Exclusive rewards & fast UPI recharge bonus live now. Check out today’s active plans!'
  );
  const [urgentAlertText, setUrgentAlertText] = useState(
    settings.urgentAlertText ||
      'Important Notice: Use verified UPI channels only and submit your 12-digit UTR immediately after payment.'
  );
  const [eventBannerTitle, setEventBannerTitle] = useState(
    settings.eventBannerTitle || 'Weekly Orchard Invite Contest Live!'
  );
  const [eventBannerSubtitle, setEventBannerSubtitle] = useState(
    settings.eventBannerSubtitle ||
      'Invite 5+ active members this week to unlock Weekly Salary & VIP Cash Rewards.'
  );
  const [rechargeBonusPercent, setRechargeBonusPercent] = useState(
    String(settings.rechargeBonusPercent ?? 5)
  );
  const [bulkBonusTarget, setBulkBonusTarget] = useState<'active' | 'all'>('active');
  const [bulkBonusAmount, setBulkBonusAmount] = useState('50');
  const [bulkBonusNote, setBulkBonusNote] = useState('Festival Special Bonus');
  const [spinSlots, setSpinSlots] = useState<string[]>(
    (settings.luckySpinRewards ?? [5, 10, 15, 25, 50, 100]).map((n) => String(n))
  );
  const [spinGrantUserId, setSpinGrantUserId] = useState(users[0]?.id ?? '');
  const [vipDrafts, setVipDrafts] = useState<VipLevelConfig[]>(() => getVipTiers(settings));
  const [ticketFilter, setTicketFilter] = useState<'all' | 'open' | 'replied' | 'resolved'>('all');
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});

  useEffect(() => {
    setUpiChannels(
      settings.upiChannels && settings.upiChannels.length > 0
        ? settings.upiChannels
        : INITIAL_SETTINGS.upiChannels ?? []
    );
    setAppName(settings.appName || 'Global-Seafood-Alliance');
    setAppLogoUrl(settings.appLogoUrl || '');
    setHeroBannerUrl(settings.heroBannerUrl || '');
    setWalletBannerUrl(settings.walletBannerUrl || '');
    setTeamBannerUrl(settings.teamBannerUrl || '');
    setPlansBannerUrl(settings.plansBannerUrl || '');
    setInviteLinkDomain(
      settings.inviteLinkDomain || 'https://global-seafood-alliance.com'
    );
    setUserPanelBg(settings.userPanelBg || '#f8f6f7');
    setUserPanelBgImage(settings.userPanelBgImage || '');
    setAdminUsername(settings.adminUsername || 'admin');
    setAdminPassword(settings.adminPassword || 'fruitgo123');
    setUpiId(settings.upiId);
    setUpiMerchantName(settings.upiMerchantName);
    setSupportWhatsapp(settings.supportWhatsapp);
    setTelegramSupport(settings.telegramSupport);
    setTelegramChannel(settings.telegramChannel);
    setWithdrawalFeePercent(String(settings.withdrawalFeePercent));
    setWithdrawalTime(settings.withdrawalTime || '10:00 AM – 06:00 PM');
    setWithdrawalStartTime(settings.withdrawalStartTime || '10:00');
    setWithdrawalEndTime(settings.withdrawalEndTime || '18:00');
    setWithdrawalHoursStrict(settings.withdrawalHoursStrict ?? true);
    setMinWithdrawal(String(settings.minWithdrawal));
    setMaxWithdrawal(String(settings.maxWithdrawal ?? 500000));
    setDailyWithdrawalLimit(String(settings.dailyWithdrawalLimit ?? 1));
    setDailyWithdrawalMaxAmount(String(settings.dailyWithdrawalMaxAmount ?? 0));
    setWithdrawalsPaused(Boolean(settings.withdrawalsPaused));
    setWelcomeBonus(String(settings.welcomeBonus));
    setAnnouncementText(settings.announcementText);
    setAnnouncementNotices(
      settings.announcementNotices && settings.announcementNotices.length > 0
        ? settings.announcementNotices
        : settings.announcementText
          ? [settings.announcementText]
          : []
    );
    setCustomPlanPdfDataUrl(settings.customPlanPdfDataUrl || '');
    setCustomPlanPdfName(settings.customPlanPdfName || '');
    setLevelBPercent(String(settings.levelBPercent));
    setLevelCPercent(String(settings.levelCPercent));
    setLevelDPercent(String(settings.levelDPercent));
    setDailyCheckInReward(String(settings.dailyCheckInReward));
    setWeeklySalaryAmount(String(settings.weeklySalaryAmount));
    setWeeklySalaryTarget(String(settings.weeklySalaryTarget));
    setMonthlySalaryAmount(String(settings.monthlySalaryAmount));
    setMonthlySalaryTarget(String(settings.monthlySalaryTarget));
    setNextWeeklySalaryDate(settings.nextWeeklySalaryDate || '2026-12-21');
    setNextWeeklySalaryAmount(
      String(settings.nextWeeklySalaryAmount ?? settings.weeklySalaryAmount)
    );
    setNextMonthlySalaryDate(settings.nextMonthlySalaryDate || '2027-01-01');
    setNextMonthlySalaryAmount(
      String(settings.nextMonthlySalaryAmount ?? settings.monthlySalaryAmount)
    );
    setSpinSlots((settings.luckySpinRewards ?? [5, 10, 15, 25, 50, 100]).map((n) => String(n)));
    setVipDrafts(getVipTiers(settings));
    setPdfGuideNote(settings.pdfGuideNote);
    setMaintenanceMode(settings.maintenanceMode);
    setRequireKycForWithdraw(settings.requireKycForWithdraw);
    setFlashOfferBadge(settings.flashOfferBadge || 'LIMITED TIME FLASH OFFER');
    setFlashOfferTitle(settings.flashOfferTitle || 'Special Orchard Bonus Active!');
    setFlashOfferSubtitle(
      settings.flashOfferSubtitle ||
        'Upgrade or invite today to unlock extra daily earnings and instant referral rewards.'
    );
    setFlashOfferButtonText(settings.flashOfferButtonText || 'View Plans');
    setPromoPopupTitle(settings.promoPopupTitle || 'Special Announcement');
    setPromoPopupMessage(
      settings.promoPopupMessage ||
        'Exclusive rewards & fast UPI recharge bonus live now. Check out today’s active plans!'
    );
    setUrgentAlertText(
      settings.urgentAlertText ||
        'Important Notice: Use verified UPI channels only and submit your 12-digit UTR immediately after payment.'
    );
    setEventBannerTitle(
      settings.eventBannerTitle || 'Weekly Orchard Invite Contest Live!'
    );
    setEventBannerSubtitle(
      settings.eventBannerSubtitle ||
        'Invite 5+ active members this week to unlock Weekly Salary & VIP Cash Rewards.'
    );
    setRechargeBonusPercent(String(settings.rechargeBonusPercent ?? 5));
  }, [settings]);

  const selectedAdjustUser = useMemo(
    () => users.find((u) => u.id === adjustUserId) ?? users[0],
    [users, adjustUserId]
  );

  const userMap = useMemo(() => {
    const map = new Map<string, UserAccount>();
    for (const u of users) map.set(u.id, u);
    return map;
  }, [users]);

  const inviteStatsMap = useMemo(() => {
    const matchesReferrer = (u: UserAccount, parent: UserAccount) =>
      u.id !== parent.id &&
      (u.referredBy === parent.id ||
        (!!u.referredBy &&
          (u.referredBy.toUpperCase() === parent.inviteCode.toUpperCase() ||
            u.referredBy.toUpperCase() === parent.userCode.toUpperCase())));

    const activeUserIds = new Set(
      investments.filter((inv) => inv.status === 'active').map((inv) => inv.userId)
    );
    const investedUserIds = new Set(investments.map((inv) => inv.userId));

    type InvitedPerson = {
      id: string;
      displayName: string;
      userCode: string;
      invested: boolean;
    };

    const map = new Map<
      string,
      {
        directInvites: number;
        activeDirectInvites: number;
        totalTeam: number;
        bCount: number;
        cCount: number;
        dCount: number;
        levelBList: InvitedPerson[];
        levelCList: InvitedPerson[];
        levelDList: InvitedPerson[];
        invitedNames: string[];
      }
    >();

    for (const parent of users) {
      const levelB = users.filter((u) => matchesReferrer(u, parent));
      const levelC = users.filter((u) => levelB.some((b) => matchesReferrer(u, b)));
      const levelD = users.filter((u) => levelC.some((c) => matchesReferrer(u, c)));
      const toPerson = (u: UserAccount): InvitedPerson => ({
        id: u.id,
        displayName: u.displayName,
        userCode: u.userCode,
        invested: investedUserIds.has(u.id),
      });
      map.set(parent.id, {
        directInvites: levelB.length,
        activeDirectInvites: levelB.filter((u) => activeUserIds.has(u.id)).length,
        totalTeam: levelB.length + levelC.length + levelD.length,
        bCount: levelB.length,
        cCount: levelC.length,
        dCount: levelD.length,
        levelBList: levelB.map(toPerson),
        levelCList: levelC.map(toPerson),
        levelDList: levelD.map(toPerson),
        invitedNames: levelB.map((u) => `${u.displayName} (${u.userCode})`),
      });
    }
    return map;
  }, [users, investments]);

  const totalDirectInvitesCount = useMemo(
    () =>
      Array.from(inviteStatsMap.values()).reduce(
        (sum, item) => sum + item.directInvites,
        0
      ),
    [inviteStatsMap]
  );

  const pendingTxs = useMemo(
    () => transactions.filter((t) => t.status === 'pending'),
    [transactions]
  );

  const pendingDeposits = useMemo(
    () => pendingTxs.filter((t) => t.category === 'deposit'),
    [pendingTxs]
  );

  const approvedDeposits = useMemo(
    () =>
      transactions.filter(
        (t) => t.category === 'deposit' && (t.status === 'approved' || t.status === 'success')
      ),
    [transactions]
  );

  const pendingSalaryRequests = useMemo(
    () => pendingTxs.filter((t) => !!t.salaryPeriod),
    [pendingTxs]
  );

  const actionableWithdrawals = useMemo(
    () =>
      transactions.filter(
        (t) =>
          t.category === 'withdrawal' &&
          (t.status === 'pending' || t.status === 'approved')
      ),
    [transactions]
  );

  const withdrawalStageCounts = useMemo(() => {
    const all = transactions.filter((t) => t.category === 'withdrawal');
    return {
      pending: all.filter((t) => t.status === 'pending').length,
      approved: all.filter((t) => t.status === 'approved').length,
      success: all.filter((t) => t.status === 'success').length,
    };
  }, [transactions]);

  const allWithdrawals = useMemo(() => {
    const list = transactions.filter((t) => t.category === 'withdrawal');
    if (withdrawalFilter === 'all') return list;
    return list.filter((t) => t.status === withdrawalFilter);
  }, [transactions, withdrawalFilter]);

  const resolveWithdrawalBank = (tx: WalletTransaction) => {
    if (tx.bankDetails) return tx.bankDetails;
    const userBanks = banks.filter((b) => b.userId === tx.userId);
    const matched =
      userBanks.find((b) => tx.reference.includes(b.accountNumber.slice(-4))) ?? userBanks[0];
    if (!matched) {
      return {
        bankName: tx.reference || '—',
        holderName: '—',
        accountNumber: '—',
        ifscCode: '—',
      };
    }
    return {
      bankName: matched.bankName,
      holderName: matched.holderName,
      accountNumber: matched.accountNumber,
      ifscCode: matched.ifscCode,
    };
  };

  const activeInvestments = useMemo(
    () => investments.filter((i) => i.status === 'active'),
    [investments]
  );

  const totalLiabilities = useMemo(
    () =>
      users.reduce(
        (sum, u) => sum + u.rechargeBalance + u.withdrawableBalance,
        0
      ),
    [users]
  );

  const pendingKycUsers = useMemo(
    () => users.filter((u) => u.kycStatus === 'pending'),
    [users]
  );

  const kycUsers = useMemo(
    () => users.filter((u) => u.kycStatus && u.kycStatus !== 'unverified'),
    [users]
  );

  const analytics = useMemo(() => {
    const approvedDeposits = transactions
      .filter((t) => t.category === 'deposit' && t.status === 'approved')
      .reduce((s, t) => s + t.amount, 0);
    const approvedWithdrawals = transactions
      .filter(
        (t) =>
          t.category === 'withdrawal' &&
          (t.status === 'approved' || t.status === 'success')
      )
      .reduce((s, t) => s + t.netAmount, 0);
    const otherIncomeTotal = transactions
      .filter((t) => t.category === 'other_income' && t.status === 'approved')
      .reduce((s, t) => s + t.amount, 0);
    const activeCapital = activeInvestments.reduce((s, inv) => s + inv.price, 0);

    const planMap = new Map<
      string,
      { name: string; activeCount: number; totalCount: number; volume: number; dailyLiability: number }
    >();
    for (const inv of investments) {
      const curr = planMap.get(inv.planName) ?? {
        name: inv.planName,
        activeCount: 0,
        totalCount: 0,
        volume: 0,
        dailyLiability: 0,
      };
      curr.totalCount += 1;
      curr.volume += inv.price;
      if (inv.status === 'active') {
        curr.activeCount += 1;
        curr.dailyLiability += inv.dailyIncome;
      }
      planMap.set(inv.planName, curr);
    }

    const categoryTotals = [
      {
        label: 'Approved Deposits',
        amount: approvedDeposits,
        barColor: 'bg-emerald-600',
      },
      {
        label: 'Approved Withdrawals',
        amount: approvedWithdrawals,
        barColor: 'bg-rose-600',
      },
      {
        label: 'Yield / Bonuses / Team',
        amount: otherIncomeTotal,
        barColor: 'bg-amber-500',
      },
    ];
    const maxCategory = Math.max(1, ...categoryTotals.map((c) => c.amount));

    return {
      approvedDeposits,
      approvedWithdrawals,
      netCashflow: approvedDeposits - approvedWithdrawals,
      activeCapital,
      otherIncomeTotal,
      categoryTotals,
      maxCategory,
      planBreakdown: Array.from(planMap.values()).sort((a, b) => b.volume - a.volume),
    };
  }, [transactions, investments, activeInvestments]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.userCode.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q)
    );
  }, [users, memberSearch]);

  const filteredLedger = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (ledgerCategory !== 'all' && tx.category !== ledgerCategory) return false;
      if (ledgerStatus !== 'all' && tx.status !== ledgerStatus) return false;
      if (!q) return true;
      const member = userMap.get(tx.userId);
      return (
        tx.id.toLowerCase().includes(q) ||
        tx.reference.toLowerCase().includes(q) ||
        tx.title.toLowerCase().includes(q) ||
        (member?.displayName.toLowerCase().includes(q) ?? false) ||
        (member?.userCode.toLowerCase().includes(q) ?? false)
      );
    });
  }, [transactions, ledgerCategory, ledgerStatus, ledgerSearch, userMap]);

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(planPrice);
    const dailyIncome = Number(planDaily);
    const durationDays = Number(planDays);
    const purchaseLimit = Math.max(1, Number(planPurchaseLimit) || 1);
    if (!planName.trim() || price <= 0 || dailyIncome <= 0 || durationDays <= 0) return;

    const unitWord = planDurationUnit === 'hours' ? 'hours' : 'days';
    const unitRate = planDurationUnit === 'hours' ? 'Hourly' : 'Daily';
    const totalMaturity = dailyIncome * durationDays;
    onAddPlan({
      name: planName.trim(),
      price,
      dailyIncome,
      durationDays,
      durationUnit: planDurationUnit,
      tier: planTier,
      imageUrl: planImageUrl.trim() || undefined,
      svgKey: 'apple',
      description:
        planTier === 'fixed'
          ? `${planName.trim().toUpperCase()} — Fixed Plan: Full maturity payout ₹${totalMaturity} credited after ${durationDays} ${unitWord} complete.`
          : `${planName.trim().toUpperCase()} — ${unitRate} reward ₹${dailyIncome} for ${durationDays} ${unitWord} credited automatically.`,
      referralMilestones: [
        Math.round(price * 0.15),
        Math.round(price * 0.2),
        Math.round(price * 0.25),
      ],
      purchaseLimit,
    });
    setPlanName('');
    setPlanImageUrl('');
    setPlanPurchaseLimit('1');
  };

  const handleCreateGift = (e: React.FormEvent) => {
    e.preventDefault();
    const code = giftCodeInput.trim().toUpperCase();
    const amt = Math.max(1, Number(giftAmountInput) || 1);
    const minR = Math.max(1, Math.floor(Number(giftMinRewardInput) || 1));
    const maxR = Math.max(minR, Math.floor(Number(giftMaxRewardInput) || 9));
    const maxUses = Math.max(1, Math.floor(Number(giftMaxUsesInput) || 100));
    if (!code) return;
    onAddGiftCode(code, amt, maxUses, giftMode, minR, maxR);
    setGiftCodeInput('');
  };

  const handleAddSalarySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(salaryAddAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    const isMonthly = salaryAddType === 'monthly' || salaryAddType === 'next_monthly';
    const period: 'weekly' | 'monthly' = isMonthly ? 'monthly' : 'weekly';
    const labelMap = {
      weekly: 'Weekly Salary',
      monthly: 'Monthly Salary',
      next_weekly: 'Next Weekly Salary',
      next_monthly: 'Next Monthly Salary',
    };
    const targets =
      salaryAddUserId === 'all'
        ? users.map((u) => u.id)
        : [salaryAddUserId || users[0]?.id].filter(Boolean);
    targets.forEach((uid) => {
      onPaySalary(uid, period, amt, labelMap[salaryAddType]);
    });
  };

  const handleSendNotification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifMsg.trim()) return;
    onBroadcastNotification(notifTitle.trim(), notifMsg.trim(), notifTargetUserId);
    setNotifTitle('');
    setNotifMsg('');
  };

  const handleCreateMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPhone = newMemberPhone.replace(/\D+/g, '');
    if (!newMemberName.trim() || cleanedPhone.length < 10) return;
    const initBal = Math.max(0, Number(newMemberBalance) || 0);
    onCreateMember(newMemberName.trim(), cleanedPhone, newMemberRef.trim(), initBal);
    setNewMemberName('');
    setNewMemberPhone('');
    setNewMemberRef('');
    setNewMemberBalance('0');
    setShowAddMember(false);
  };

  const startEditingMember = (u: UserAccount) => {
    setEditingMemberId(u.id);
    setEditMemberName(u.displayName);
    setEditMemberPhone(u.phone);
    setEditMemberCity(u.city || '');
    setEditMemberPassword('');
    setEditMemberAvatar(u.avatarUrl || '');
  };

  const handleSaveMemberEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMemberId) return;
    onEditMember(editingMemberId, {
      displayName: editMemberName.trim() || undefined,
      phone: editMemberPhone.replace(/\D+/g, '') || undefined,
      city: editMemberCity.trim(),
      newPassword: editMemberPassword.trim() || undefined,
      avatarUrl: editMemberAvatar.trim(),
    });
    setEditingMemberId(null);
    setEditMemberPassword('');
    setEditMemberAvatar('');
  };

  const handleAdjustSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(adjustAmount);
    const targetId = adjustUserId || users[0]?.id;
    if (!targetId || !Number.isFinite(amt) || amt <= 0) return;
    onAdjustWallet(
      targetId,
      adjustWalletType,
      adjustMode,
      amt,
      adjustNote.trim() || 'Admin balance adjustment'
    );
  };

  const handleInternalReinvestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setReinvestError('');
    if (!selectedAdjustUser) return;
    const amt = Number(reinvestAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setReinvestError('Enter a valid amount greater than ₹0.');
      return;
    }
    if (amt > selectedAdjustUser.withdrawableBalance) {
      setReinvestError('Amount exceeds Withdrawable Available balance.');
      return;
    }
    const ok = onInternalReinvest(selectedAdjustUser.id, amt);
    if (ok) {
      setReinvestAmount('');
    }
  };

  const handleChannelChange = (
    idx: number,
    field: keyof UpiChannelConfig,
    value: string
  ) => {
    setUpiChannels((prev) =>
      prev.map((ch, i) => (i === idx ? { ...ch, [field]: value } : ch))
    );
  };

  const handleUploadChannelScanner = async (idx: number, file?: File) => {
    if (!file) return;
    try {
      const dataUrl = await readImageAsDataUrl(file, 420);
      handleChannelChange(idx, 'scannerUrl', dataUrl);
    } catch {
      // ignore invalid file
    }
  };

  const handleUploadPlanImage = async (target: 'new' | 'edit', file?: File) => {
    if (!file) return;
    try {
      const dataUrl = await readImageAsDataUrl(file, 480);
      if (target === 'new') setPlanImageUrl(dataUrl);
      else setEditPlanImageUrl(dataUrl);
    } catch {
      // ignore invalid file
    }
  };

  const handleUploadBgImage = async (file?: File) => {
    if (!file) return;
    try {
      const dataUrl = await readImageAsDataUrl(file, 960);
      setUserPanelBgImage(dataUrl);
      onUpdateSettings({ ...settings, userPanelBgImage: dataUrl });
    } catch {
      // ignore invalid file
    }
  };

  const handleUploadUserPanelAsset = async (
    field: 'appLogoUrl' | 'heroBannerUrl' | 'walletBannerUrl' | 'teamBannerUrl' | 'plansBannerUrl',
    file?: File
  ) => {
    if (!file) return;
    try {
      const maxDim = field === 'appLogoUrl' ? 360 : 960;
      const dataUrl = await readImageAsDataUrl(file, maxDim);
      if (field === 'appLogoUrl') setAppLogoUrl(dataUrl);
      if (field === 'heroBannerUrl') setHeroBannerUrl(dataUrl);
      if (field === 'walletBannerUrl') setWalletBannerUrl(dataUrl);
      if (field === 'teamBannerUrl') setTeamBannerUrl(dataUrl);
      if (field === 'plansBannerUrl') setPlansBannerUrl(dataUrl);
      onUpdateSettings({ ...settings, [field]: dataUrl });
    } catch {
      // ignore invalid file
    }
  };

  const handleUploadMemberAvatar = async (file?: File) => {
    if (!file) return;
    try {
      const dataUrl = await readImageAsDataUrl(file, 360);
      setEditMemberAvatar(dataUrl);
    } catch {
      // ignore invalid file
    }
  };

  const handleUploadPdfFile = (file?: File) => {
    if (!file) return;
    setPdfUploadMsg('');
    if (file.size > 2 * 1024 * 1024) {
      setPdfUploadMsg('PDF file must be under 2 MB so it saves reliably.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        setPdfUploadMsg('Could not read the selected file.');
        return;
      }
      setCustomPlanPdfDataUrl(dataUrl);
      setCustomPlanPdfName(file.name);
      setPdfUploadMsg(`Uploaded & active: ${file.name}`);
      onUpdateSettings({
        ...settings,
        customPlanPdfDataUrl: dataUrl,
        customPlanPdfName: file.name,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleClearCustomPdf = () => {
    setCustomPlanPdfDataUrl('');
    setCustomPlanPdfName('');
    setPdfUploadMsg('Custom PDF removed. Auto-generated brochure PDF is now active.');
    onUpdateSettings({
      ...settings,
      customPlanPdfDataUrl: '',
      customPlanPdfName: '',
    });
  };

  const handlePublishNotice = () => {
    const trimmed = newNoticeInput.trim();
    if (!trimmed) return;
    const nextNotices = [trimmed, ...announcementNotices.filter((n) => n !== trimmed)];
    setAnnouncementNotices(nextNotices);
    setAnnouncementText(nextNotices[0] || '');
    setNewNoticeInput('');
    onUpdateSettings({
      ...settings,
      announcementNotices: nextNotices,
      announcementText: nextNotices[0] || '',
    });
  };

  const handleRemoveNotice = (idx: number) => {
    const nextNotices = announcementNotices.filter((_, i) => i !== idx);
    setAnnouncementNotices(nextNotices);
    setAnnouncementText(nextNotices[0] || '');
    onUpdateSettings({
      ...settings,
      announcementNotices: nextNotices,
      announcementText: nextNotices[0] || '',
    });
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const fee = Math.max(0, Math.min(50, Number(withdrawalFeePercent) || 0));
    const minW = Math.max(10, Number(minWithdrawal) || 110);
    const bonus = Math.max(0, Number(welcomeBonus) || 0);
    const lvlB = Math.max(0, Math.min(50, Number(levelBPercent) || 0));
    const lvlC = Math.max(0, Math.min(50, Number(levelCPercent) || 0));
    const lvlD = Math.max(0, Math.min(50, Number(levelDPercent) || 0));
    const checkIn = Math.max(0, Number(dailyCheckInReward) || 0);
    const weeklyAmt = Math.max(0, Number(weeklySalaryAmount) || 0);
    const weeklyTarget = Math.max(1, Number(weeklySalaryTarget) || 1);
    const monthlyAmt = Math.max(0, Number(monthlySalaryAmount) || 0);
    const monthlyTarget = Math.max(1, Number(monthlySalaryTarget) || 1);
    const nextWkAmt = Math.max(0, Number(nextWeeklySalaryAmount) || 0);
    const nextMoAmt = Math.max(0, Number(nextMonthlySalaryAmount) || 0);

    const cleanedChannels = upiChannels.map((ch, idx) => ({
      ...ch,
      upiId: ch.upiId.trim() || (idx === 0 ? upiId.trim() : settings.upiId),
      displayName: ch.displayName.trim() || `Global-Seafood-Alliance Pay ${idx + 1}`,
      mobileNumber: ch.mobileNumber?.trim() || '',
      scannerUrl: ch.scannerUrl?.trim() || '',
    }));
    const ch1 = cleanedChannels[0];
    const trimmedSingleNotice = announcementText.trim();
    const finalNotices =
      announcementNotices.length > 0
        ? announcementNotices
        : trimmedSingleNotice
          ? [trimmedSingleNotice]
          : [];

    onUpdateSettings({
      ...settings,
      upiId: ch1?.upiId || upiId.trim() || settings.upiId,
      upiMerchantName: ch1?.displayName || upiMerchantName.trim() || settings.upiMerchantName,
      upiChannels: cleanedChannels,
      appName: appName.trim() || 'Global-Seafood-Alliance',
      inviteLinkDomain:
        inviteLinkDomain.trim().replace(/\/+$/, '') || 'https://global-seafood-alliance.com',
      appLogoUrl: appLogoUrl.trim(),
      heroBannerUrl: heroBannerUrl.trim(),
      walletBannerUrl: walletBannerUrl.trim(),
      teamBannerUrl: teamBannerUrl.trim(),
      plansBannerUrl: plansBannerUrl.trim(),
      userPanelBg: userPanelBg.trim() || '#f8f6f7',
      userPanelBgImage: userPanelBgImage.trim(),
      adminUsername: adminUsername.trim() || 'admin',
      adminPassword: adminPassword.trim() || 'fruitgo123',
      supportWhatsapp: supportWhatsapp.trim() || settings.supportWhatsapp,
      telegramSupport: telegramSupport.trim() || settings.telegramSupport,
      telegramChannel: telegramChannel.trim() || settings.telegramChannel,
      withdrawalFeePercent: fee,
      withdrawalTime: withdrawalTime.trim() || `${format24To12(withdrawalStartTime)} – ${format24To12(withdrawalEndTime)}`,
      withdrawalStartTime: withdrawalStartTime.trim() || '10:00',
      withdrawalEndTime: withdrawalEndTime.trim() || '18:00',
      withdrawalHoursStrict,
      minWithdrawal: minW,
      maxWithdrawal: Math.max(minW, Number(maxWithdrawal) || 500000),
      dailyWithdrawalLimit: Math.max(0, Math.floor(Number(dailyWithdrawalLimit) || 0)),
      dailyWithdrawalMaxAmount: Math.max(0, Number(dailyWithdrawalMaxAmount) || 0),
      withdrawalsPaused,
      welcomeBonus: bonus,
      announcementText: trimmedSingleNotice || finalNotices[0] || '',
      announcementNotices: finalNotices,
      customPlanPdfDataUrl: customPlanPdfDataUrl.trim(),
      customPlanPdfName: customPlanPdfName.trim(),
      levelBPercent: lvlB,
      levelCPercent: lvlC,
      levelDPercent: lvlD,
      dailyCheckInReward: checkIn,
      weeklySalaryAmount: weeklyAmt,
      weeklySalaryTarget: weeklyTarget,
      monthlySalaryAmount: monthlyAmt,
      monthlySalaryTarget: monthlyTarget,
      nextWeeklySalaryDate: nextWeeklySalaryDate.trim() || settings.nextWeeklySalaryDate,
      nextWeeklySalaryAmount: nextWkAmt,
      nextMonthlySalaryDate: nextMonthlySalaryDate.trim() || settings.nextMonthlySalaryDate,
      nextMonthlySalaryAmount: nextMoAmt,
      pdfGuideNote: pdfGuideNote.trim(),
      maintenanceMode,
      requireKycForWithdraw,
      flashOfferBadge: flashOfferBadge.trim() || 'LIMITED TIME FLASH OFFER',
      flashOfferTitle: flashOfferTitle.trim() || 'Special Orchard Bonus Active!',
      flashOfferSubtitle: flashOfferSubtitle.trim(),
      flashOfferButtonText: flashOfferButtonText.trim() || 'View Plans',
      promoPopupTitle: promoPopupTitle.trim() || 'Special Announcement',
      promoPopupMessage: promoPopupMessage.trim(),
      urgentAlertText: urgentAlertText.trim(),
      eventBannerTitle: eventBannerTitle.trim() || 'Weekly Orchard Invite Contest Live!',
      eventBannerSubtitle: eventBannerSubtitle.trim(),
      rechargeBonusPercent: Math.max(0, Math.min(100, Number(rechargeBonusPercent) || 0)),
    });
  };

  const handleStartEditPlan = (p: FruitPlan) => {
    setEditingPlanId(p.id);
    setEditPlanName(p.name);
    setEditPlanPrice(String(p.price));
    setEditPlanDaily(String(p.dailyIncome));
    setEditPlanDays(String(p.durationDays));
    setEditPlanDurationUnit(p.durationUnit || 'days');
    setEditPlanTier(p.tier);
    setEditPlanImageUrl(p.imageUrl ?? '');
    setEditPlanPurchaseLimit(String(p.purchaseLimit ?? 1));
  };

  const handleSaveEditPlan = (planId: string) => {
    const price = Number(editPlanPrice);
    const dailyIncome = Number(editPlanDaily);
    const durationDays = Number(editPlanDays);
    const purchaseLimit = Math.max(1, Number(editPlanPurchaseLimit) || 1);
    if (!editPlanName.trim() || price <= 0 || dailyIncome <= 0 || durationDays <= 0) return;
    onUpdatePlan(planId, {
      name: editPlanName.trim(),
      price,
      dailyIncome,
      durationDays,
      durationUnit: editPlanDurationUnit,
      tier: editPlanTier,
      imageUrl: editPlanImageUrl.trim() || undefined,
      purchaseLimit,
    });
    setEditingPlanId(null);
  };

  const handleExportLedgerCsv = () => {
    const headers = [
      'TXN ID',
      'Member',
      'User Code',
      'Category',
      'Title',
      'Reference',
      'Amount',
      'Fee',
      'Net Amount',
      'Status',
      'Created At',
    ];
    const escapeCsv = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = filteredLedger.map((tx) => {
      const m = userMap.get(tx.userId);
      return [
        tx.id,
        m?.displayName ?? 'User',
        m?.userCode ?? '',
        tx.category,
        tx.title,
        tx.reference,
        tx.amount,
        tx.fee,
        tx.netAmount,
        tx.status,
        tx.createdAt,
      ]
        .map(escapeCsv)
        .join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    triggerDownload(blob, 'fruitgo-transactions-ledger.csv');
  };

  const handleDownloadAdminPdf = () => {
    if (settings.customPlanPdfDataUrl) {
      const a = document.createElement('a');
      a.href = settings.customPlanPdfDataUrl;
      a.download = settings.customPlanPdfName || `${settings.appName || 'Global-Seafood-Alliance'}-Plans.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }

    const visiblePlans = plans.filter((p) => p.isActive);
    const lines: string[] = [
      `${settings.appName || 'Global-Seafood-Alliance'} Investment Plans (${visiblePlans.length} Plans)`,
      '',
      ...(visiblePlans.length === 0
        ? ['No active plans available right now.']
        : visiblePlans.flatMap((p, idx) => {
            const totalReturn = p.dailyIncome * p.durationDays;
            const unitLabel = p.durationUnit === 'hours' ? 'hr' : 'day';
            const unitLong = p.durationUnit === 'hours' ? 'hours' : 'days';
            const statusText = p.isSoldOut ? 'SOLD OUT' : 'AVAILABLE';
            const fixedTag = p.tier === 'fixed' ? ' (FIXED END PAYOUT)' : '';
            return [
              `${idx + 1}. ${p.name} [${p.tier.toUpperCase()}${fixedTag}] - ${statusText}`,
              `   Price: Rs.${p.price} | Rate: Rs.${p.dailyIncome}/${unitLabel} | Term: ${p.durationDays} ${unitLong} | Total Return: Rs.${totalReturn}`,
              `   Referral Milestones: 1st = Rs.${p.referralMilestones[0]}, 2nd = Rs.${p.referralMilestones[1]}, 3rd = Rs.${p.referralMilestones[2]}`,
              '',
            ];
          })),
      settings.pdfGuideNote || 'Official Global-Seafood-Alliance Plan Brochure.',
    ];

    const blob = buildPdfBlob(`${settings.appName || 'Global-Seafood-Alliance'} - Investment Plans Guide`, lines);
    triggerDownload(blob, `${settings.appName || 'Global-Seafood-Alliance'}-Plans.pdf`);
  };

  const handleExportMembersCsv = () => {
    const headers = [
      'User ID',
      'Name',
      'Phone',
      'City',
      'Invite Code',
      'Recharge Balance',
      'Withdrawable Balance',
      'Today Income',
      'Team Income',
      'Total Income',
      'Total Deposits',
      'Direct Invites',
      'KYC Status',
      'Blocked',
      'Created At',
    ];
    const escapeCsv = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = filteredMembers.map((u) => {
      const stats = inviteStatsMap.get(u.id);
      return [
        u.userCode,
        u.displayName,
        u.phone,
        u.city || '',
        u.inviteCode,
        u.rechargeBalance,
        u.withdrawableBalance,
        u.todayIncome,
        u.teamIncome,
        u.totalIncome,
        u.totalDeposits,
        stats?.directInvites ?? 0,
        u.kycStatus || 'unverified',
        u.isBlocked ? 'Yes' : 'No',
        u.createdAt,
      ]
        .map(escapeCsv)
        .join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    triggerDownload(blob, 'fruitgo-members.csv');
  };

  const handleImportBackupFile = async (file?: File) => {
    if (!file) return;
    try {
      const text = await file.text();
      onImportBackup(text);
    } catch {
      // ignore invalid file
    }
  };

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return investments.filter((inv) => {
      if (orderFilter !== 'all' && inv.status !== orderFilter) return false;
      if (!q) return true;
      const m = userMap.get(inv.userId);
      return (
        inv.id.toLowerCase().includes(q) ||
        inv.planName.toLowerCase().includes(q) ||
        (m?.displayName.toLowerCase().includes(q) ?? false) ||
        (m?.userCode.toLowerCase().includes(q) ?? false)
      );
    });
  }, [investments, orderFilter, orderSearch, userMap]);

  const filteredAdminLogs = useMemo(() => {
    const q = activitySearch.trim().toLowerCase();
    if (!q) return adminLogs;
    return adminLogs.filter(
      (entry) =>
        entry.action.toLowerCase().includes(q) ||
        entry.detail.toLowerCase().includes(q)
    );
  }, [adminLogs, activitySearch]);

  const inspectedMember = useMemo(
    () => (inspectMemberId ? users.find((u) => u.id === inspectMemberId) ?? null : null),
    [inspectMemberId, users]
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-14">
      {/* Standalone Admin Console Header */}
      <div
        className="rounded-2xl px-5 py-4 text-white flex flex-wrap items-center justify-between gap-3 shadow-sm"
        style={{
          background: 'linear-gradient(135deg, #1e293b 0%, #7f0d20 55%, #4a0413 100%)',
        }}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold leading-tight">
              {settings.appName || 'Global-Seafood-Alliance'} — Separate Admin Panel
            </h1>
            <p className="text-xs text-white/80">
              Signed in as <strong className="font-mono text-amber-300">{settings.adminUsername || 'admin'}</strong> · Manage UPI Channels, Branding, Plans, Salary &amp; Gift Codes
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onGoogleCloudSignIn && !isCloudAdmin && (
            <button
              type="button"
              onClick={() => void onGoogleCloudSignIn()}
              className="h-9 px-3 rounded-full bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Cloud className="w-3.5 h-3.5" />
              {cloudEmail ? 'Switch to Admin Gmail' : 'Connect Admin Cloud'}
            </button>
          )}
          {isCloudAdmin && onSyncCloudCatalog && (
            <button
              type="button"
              onClick={() => void onSyncCloudCatalog()}
              className="h-9 px-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Cloud className="w-3.5 h-3.5" />
              Sync Cloud Defaults
            </button>
          )}
          <button
            type="button"
            onClick={onCopyAdminLink}
            className="h-9 px-3 rounded-full bg-amber-300 hover:bg-amber-200 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Admin URL
          </button>
          <button
            type="button"
            onClick={onResetTodayIncome}
            className="h-9 px-3 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            New Day
          </button>
          <button
            type="button"
            onClick={onExportBackup}
            className="h-9 px-3 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Backup JSON
          </button>
          <label className="h-9 px-3 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Restore JSON
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                void handleImportBackupFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          <button
            type="button"
            onClick={onOpenPhpSource}
            className="h-9 px-3 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5" />
            PHP Source
          </button>
          <button
            type="button"
            onClick={onSwitchToUserApp}
            className="h-9 px-3 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Smartphone className="w-3.5 h-3.5" />
            User App
          </button>
          <button
            type="button"
            onClick={handleDownloadAdminPdf}
            className="h-9 px-3 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            Plan PDF
          </button>
          {confirmResetDemo ? (
            <div className="inline-flex items-center gap-1 bg-rose-950/90 px-2 py-1 rounded-full border border-rose-400/50">
              <button
                type="button"
                onClick={() => {
                  setConfirmResetDemo(false);
                  onResetDemo();
                }}
                className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetDemo(false)}
                className="px-2 py-0.5 rounded-full text-white/80 text-[11px] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmResetDemo(true)}
              className="h-9 px-3 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo
            </button>
          )}
          <button
            type="button"
            onClick={onAdminLogout}
            className="h-9 px-3.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout Admin
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-2xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 overflow-hidden">
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Registered Members</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {users.length}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Pending Approvals</div>
          <div className="mt-1.5 text-2xl font-bold text-amber-700 font-mono tabular-nums">
            {pendingTxs.length}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Active Fruit Plans</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {activeInvestments.length}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Wallet Liabilities</div>
          <div className="mt-1.5 text-2xl font-bold text-rose-700 font-mono tabular-nums">
            {formatINR(totalLiabilities)}
          </div>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: 'queue', label: `Approvals & Daily Yield (${pendingDeposits.length + actionableWithdrawals.length + pendingSalaryRequests.length})` },
              { key: 'withdrawals', label: `Withdrawal Payouts (${actionableWithdrawals.length})` },
              { key: 'withdrawal_rules', label: 'Withdrawal Time & Tax' },
              { key: 'orders', label: `Plan Orders & ROI (${investments.length})` },
              { key: 'salary_invites', label: `Salary & Invites (${pendingSalaryRequests.length > 0 ? `${pendingSalaryRequests.length} Pending · ` : ''}${totalDirectInvitesCount})` },
              { key: 'analytics', label: 'Analytics & Revenue' },
              { key: 'kyc_banks', label: `KYC & Bank Audit (${pendingKycUsers.length})` },
              { key: 'ledger', label: `Transactions Ledger (${transactions.length})` },
              { key: 'wallet_adjust', label: 'Wallet Credit / Deduct' },
              {
                key: 'theme_mode',
                label: `User Theme (${settings.userPanelTheme === 'dark' ? 'Dark' : 'Light'})`,
              },
              { key: 'setup', label: 'Setup' },
              {
                key: 'support_tickets',
                label: `Support Tickets (${supportTickets.filter((t) => t.status !== 'resolved').length})`,
              },
              { key: 'vip_levels', label: 'VIP Levels' },
              { key: 'settings', label: 'UPI Channels, Branding & Settings' },
              { key: 'plans', label: `Fruit Plans (${plans.length})` },
              { key: 'gifts', label: `Gift Codes (${redemptions.length} Claims)` },
              { key: 'members', label: `Members (${users.length})` },
              { key: 'activity', label: `Activity Log & Access (${adminLogs.length})` },
            ] as const
          ).map((tab) => {
            const active = section === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSection(tab.key)}
                className={`h-10 px-4 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
                style={
                  active
                    ? { background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)' }
                    : undefined
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {section === 'theme_mode' && (
        <section className="space-y-6 max-w-4xl">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-rose-700">
                  <Palette className="w-3.5 h-3.5" />
                  Separate User Panel Theme Mode
                </div>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                  User Panel Light Mode / Dark Mode
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Click Light Mode or Dark Mode below — the entire User Panel switches immediately while keeping your Admin Panel clean and readable.
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  settings.userPanelTheme === 'dark'
                    ? 'bg-slate-900 text-amber-300'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                Active in User Panel: {settings.userPanelTheme === 'dark' ? 'Dark Mode' : 'Light Mode'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Light Mode Card */}
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    userPanelTheme: 'light',
                    userPanelBg:
                      userPanelBg === '#0b1120' ? '#f8f6f7' : userPanelBg || '#f8f6f7',
                  })
                }
                className={`p-5 rounded-2xl border-2 text-left transition-all cursor-pointer space-y-3 ${
                  settings.userPanelTheme !== 'dark'
                    ? 'border-rose-700 bg-rose-50/40 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                      <Sun className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">Light Mode</div>
                      <div className="text-xs text-slate-500">Bright pearl cards &amp; dark text</div>
                    </div>
                  </div>
                  {settings.userPanelTheme !== 'dark' && (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-700 text-white text-[10px] font-bold">
                      ACTIVE
                    </span>
                  )}
                </div>
                <div className="rounded-xl p-3 bg-[#f8f6f7] border border-slate-200 space-y-1.5">
                  <div className="h-2.5 w-24 rounded-full bg-rose-700" />
                  <div className="h-6 rounded-lg bg-white border border-slate-200 px-2 flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-slate-800">Wallet Card</span>
                    <span className="text-[10px] font-mono font-bold text-rose-700">₹560.00</span>
                  </div>
                </div>
              </button>

              {/* Dark Mode Card */}
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    userPanelTheme: 'dark',
                  })
                }
                className={`p-5 rounded-2xl border-2 text-left transition-all cursor-pointer space-y-3 ${
                  settings.userPanelTheme === 'dark'
                    ? 'border-rose-700 bg-slate-900/5 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 text-amber-300 flex items-center justify-center">
                      <Moon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">Dark Mode</div>
                      <div className="text-xs text-slate-500">Midnight slate cards &amp; crisp white text</div>
                    </div>
                  </div>
                  {settings.userPanelTheme === 'dark' && (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-700 text-white text-[10px] font-bold">
                      ACTIVE
                    </span>
                  )}
                </div>
                <div className="rounded-xl p-3 bg-[#0b1120] border border-slate-700 space-y-1.5">
                  <div className="h-2.5 w-24 rounded-full bg-amber-300" />
                  <div className="h-6 rounded-lg bg-slate-900 border border-slate-700 px-2 flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-slate-100">Wallet Card</span>
                    <span className="text-[10px] font-mono font-bold text-amber-300">₹560.00</span>
                  </div>
                </div>
              </button>
            </div>
          </div>

          <form
            onSubmit={handleSaveSettings}
            className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Custom User Panel Background &amp; Brand Name
                </h3>
                <p className="text-xs text-slate-500">
                  Change User Panel name, custom background color (for Light Mode), or background image.
                </p>
              </div>
              <button
                type="submit"
                className="h-9 px-4 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                style={{ background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)' }}
              >
                <Check className="w-3.5 h-3.5" />
                Apply Appearance
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  User Panel Name
                </label>
                <input
                  type="text"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  className="w-full h-10 px-3.5 text-sm border border-slate-300 rounded-xl bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Light Mode Background Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={userPanelBg.startsWith('#') && userPanelBg.length === 7 ? userPanelBg : '#f8f6f7'}
                    onChange={(e) => setUserPanelBg(e.target.value)}
                    className="h-10 w-12 rounded-xl border border-slate-300 p-1 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={userPanelBg}
                    onChange={(e) => setUserPanelBg(e.target.value)}
                    className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-xl bg-white"
                  />
                </div>
              </div>
            </div>
          </form>
        </section>
      )}

      {section === 'salary_invites' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-slate-500">Weekly Salary &amp; Next</div>
                <div className="mt-1 text-lg font-bold text-slate-900 font-mono tabular-nums">
                  {formatINR(settings.weeklySalaryAmount)}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Target: {settings.weeklySalaryTarget} invites · Next: {formatINR(settings.nextWeeklySalaryAmount)} ({settings.nextWeeklySalaryDate})
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-slate-500">Monthly Salary &amp; Next</div>
                <div className="mt-1 text-lg font-bold text-emerald-700 font-mono tabular-nums">
                  {formatINR(settings.monthlySalaryAmount)}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Target: {settings.monthlySalaryTarget} invites · Next: {formatINR(settings.nextMonthlySalaryAmount)} ({settings.nextMonthlySalaryDate})
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Award className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-slate-500">Total Direct Invites</div>
                <div className="mt-1 text-lg font-bold text-rose-700 font-mono tabular-nums">
                  {totalDirectInvitesCount}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Across {users.length} members
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={handleSaveSettings}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Weekly, Monthly &amp; Next Salary Schedule
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Set invite targets, rewards, Next Weekly Salary &amp; Next Monthly Salary.
                  </p>
                </div>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                  style={{
                    background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)',
                  }}
                >
                  <Check className="w-3.5 h-3.5" />
                  Save Schedule
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Weekly Salary (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={weeklySalaryAmount}
                    onChange={(e) => setWeeklySalaryAmount(e.target.value)}
                    required
                    className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Weekly Invites Needed
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={weeklySalaryTarget}
                    onChange={(e) => setWeeklySalaryTarget(e.target.value)}
                    required
                    className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Next Weekly Salary (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={nextWeeklySalaryAmount}
                    onChange={(e) => setNextWeeklySalaryAmount(e.target.value)}
                    required
                    className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Next Weekly Date
                  </label>
                  <input
                    type="date"
                    value={nextWeeklySalaryDate}
                    onChange={(e) => setNextWeeklySalaryDate(e.target.value)}
                    required
                    className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Monthly Salary (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={monthlySalaryAmount}
                    onChange={(e) => setMonthlySalaryAmount(e.target.value)}
                    required
                    className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Monthly Invites Needed
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={monthlySalaryTarget}
                    onChange={(e) => setMonthlySalaryTarget(e.target.value)}
                    required
                    className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Next Monthly Salary (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={nextMonthlySalaryAmount}
                    onChange={(e) => setNextMonthlySalaryAmount(e.target.value)}
                    required
                    className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Next Monthly Date
                  </label>
                  <input
                    type="date"
                    value={nextMonthlySalaryDate}
                    onChange={(e) => setNextMonthlySalaryDate(e.target.value)}
                    required
                    className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-xl"
                  />
                </div>
              </div>
            </form>

            <form
              onSubmit={handleAddSalarySubmit}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit"
            >
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Add Weekly / Monthly / Next Salary
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Directly add Weekly Salary, Next Weekly Salary, Monthly Salary, or Next Monthly Salary to any member or all members.
                </p>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Select Member
                  </label>
                  <select
                    value={salaryAddUserId}
                    onChange={(e) => setSalaryAddUserId(e.target.value)}
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="all">All Members ({users.length})</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.displayName} ({u.userCode})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Salary Type
                    </label>
                    <select
                      value={salaryAddType}
                      onChange={(e) => {
                        const val = e.target.value as
                          | 'weekly'
                          | 'monthly'
                          | 'next_weekly'
                          | 'next_monthly';
                        setSalaryAddType(val);
                        if (val === 'weekly') setSalaryAddAmount(String(settings.weeklySalaryAmount));
                        if (val === 'monthly') setSalaryAddAmount(String(settings.monthlySalaryAmount));
                        if (val === 'next_weekly')
                          setSalaryAddAmount(
                            String(settings.nextWeeklySalaryAmount ?? settings.weeklySalaryAmount)
                          );
                        if (val === 'next_monthly')
                          setSalaryAddAmount(
                            String(settings.nextMonthlySalaryAmount ?? settings.monthlySalaryAmount)
                          );
                      }}
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      <option value="weekly">Weekly Salary</option>
                      <option value="next_weekly">Next Weekly Salary</option>
                      <option value="monthly">Monthly Salary</option>
                      <option value="next_monthly">Next Monthly Salary</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Salary Amount (₹)
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={salaryAddAmount}
                      onChange={(e) => setSalaryAddAmount(e.target.value)}
                      required
                      className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-xl"
                    />
                  </div>
                </div>
              </div>
              <button
                type="submit"
                className="h-10 px-5 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                style={{
                  background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)',
                }}
              >
                <Plus className="w-4 h-4" />
                Add Salary Now
              </button>
            </form>
          </div>

          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Pending Weekly &amp; Monthly Salary Requests ({pendingSalaryRequests.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Weekly &amp; Monthly salary claims stay Pending until approved here. Click any member or &ldquo;Open User Panel&rdquo; to inspect their User App view.
                </p>
              </div>
            </div>
            {pendingSalaryRequests.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No pending Weekly or Monthly salary claims waiting right now.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                      <th className="py-3 px-6">Member</th>
                      <th className="py-3 px-4">Salary Type</th>
                      <th className="py-3 px-4">Invites</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-6 text-right">Decision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {pendingSalaryRequests.map((tx) => {
                      const member = userMap.get(tx.userId);
                      const stats = inviteStatsMap.get(tx.userId);
                      return (
                        <tr key={tx.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-6">
                            <button
                              type="button"
                              onClick={() => onOpenUserView(tx.userId)}
                              className="text-left font-semibold text-rose-700 hover:underline cursor-pointer"
                            >
                              {member?.displayName ?? 'User'}
                            </button>
                            <div className="text-[11px] font-mono text-slate-400">
                              {member?.userCode} · {tx.id}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-800 capitalize">
                            {tx.salaryPeriod} Salary
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-600">
                            {stats?.directInvites ?? 0} direct
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                            {formatINR(tx.amount)}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800">
                              Pending
                            </span>
                          </td>
                          <td className="py-3 px-6 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onApproveTx(tx.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => onFailTx(tx.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                Reject
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenUserView(tx.userId)}
                                className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
                              >
                                Open User Panel
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Member Invite Count &amp; Weekly / Monthly Salary Control
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Weekly &amp; Monthly Salary stay hidden in User Panel until you click to show them below.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-full sm:w-56">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      placeholder="Search member..."
                      className="w-full h-10 pl-9 pr-3 text-xs border border-slate-300 rounded-full"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadAdminPdf}
                    className="h-10 px-4 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Plan PDF
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onToggleSalaryAll('weekly', !users.every((u) => Boolean(u.weeklySalaryUnlocked)))
                  }
                  className={`h-9 px-4 rounded-full text-xs font-semibold cursor-pointer ${
                    users.every((u) => Boolean(u.weeklySalaryUnlocked))
                      ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                      : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                  }`}
                >
                  {users.every((u) => Boolean(u.weeklySalaryUnlocked))
                    ? 'Weekly Salary Visible (Click to Hide All)'
                    : 'Show Weekly Salary in User Panel (All)'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onToggleSalaryAll('monthly', !users.every((u) => Boolean(u.monthlySalaryUnlocked)))
                  }
                  className={`h-9 px-4 rounded-full text-xs font-semibold cursor-pointer ${
                    users.every((u) => Boolean(u.monthlySalaryUnlocked))
                      ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                      : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                  }`}
                >
                  {users.every((u) => Boolean(u.monthlySalaryUnlocked))
                    ? 'Monthly Salary Visible (Click to Hide All)'
                    : 'Show Monthly Salary in User Panel (All)'}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-6">Member</th>
                    <th className="py-3 px-4">Direct Invites</th>
                    <th className="py-3 px-4 text-right">Team (B+C+D)</th>
                    <th className="py-3 px-4">Weekly Salary</th>
                    <th className="py-3 px-4">Monthly Salary</th>
                    <th className="py-3 px-6 text-right">Actions &amp; User Panel</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredMembers.map((u) => {
                    const stats = inviteStatsMap.get(u.id) ?? {
                      directInvites: 0,
                      activeDirectInvites: 0,
                      totalTeam: 0,
                      bCount: 0,
                      cCount: 0,
                      dCount: 0,
                      levelBList: [],
                      levelCList: [],
                      levelDList: [],
                      invitedNames: [],
                    };
                    const hasPendingWk = pendingSalaryRequests.some(
                      (t) => t.userId === u.id && t.salaryPeriod === 'weekly'
                    );
                    const hasPendingMo = pendingSalaryRequests.some(
                      (t) => t.userId === u.id && t.salaryPeriod === 'monthly'
                    );
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-6">
                          <button
                            type="button"
                            onClick={() => onOpenUserView(u.id)}
                            className="font-semibold text-rose-700 hover:underline text-left cursor-pointer"
                          >
                            {u.displayName}
                          </button>
                          <div className="text-[11px] font-mono text-slate-500">
                            {u.userCode} · Code: {u.inviteCode}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold font-mono tabular-nums text-slate-900">
                            {stats.directInvites} Invited{' '}
                            <span className="text-xs font-normal text-emerald-700">
                              ({stats.activeDirectInvites} active)
                            </span>
                          </div>
                          {stats.levelBList.length > 0 && (
                            <div className="text-[11px] text-slate-500 max-w-[240px] truncate" title={stats.invitedNames.join(', ')}>
                              B: {stats.levelBList.map((p) => `${p.displayName} (${p.userCode})`).join(', ')}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700">
                          <div className="font-bold text-slate-900">{stats.totalTeam} total</div>
                          <div className="text-[11px] text-slate-500">
                            B:{stats.bCount} · C:{stats.cCount} · D:{stats.dCount}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900">
                              {formatINR(u.weeklySalaryEarned ?? 0)}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold ${
                                hasPendingWk
                                  ? 'bg-amber-100 text-amber-800'
                                  : u.weeklySalaryUnlocked
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {hasPendingWk
                                ? 'Claim Pending'
                                : u.weeklySalaryUnlocked
                                  ? 'Visible in User'
                                  : 'Hidden in User'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleSalaryUnlock(u.id, 'weekly')}
                            className="mt-1 text-[11px] font-sans font-semibold text-rose-700 hover:underline cursor-pointer"
                          >
                            {u.weeklySalaryUnlocked ? 'Hide from User Panel' : 'Show Weekly in User Panel'}
                          </button>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-emerald-700">
                              {formatINR(u.monthlySalaryEarned ?? 0)}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold ${
                                hasPendingMo
                                  ? 'bg-amber-100 text-amber-800'
                                  : u.monthlySalaryUnlocked
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {hasPendingMo
                                ? 'Claim Pending'
                                : u.monthlySalaryUnlocked
                                  ? 'Visible in User'
                                  : 'Hidden in User'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleSalaryUnlock(u.id, 'monthly')}
                            className="mt-1 text-[11px] font-sans font-semibold text-rose-700 hover:underline cursor-pointer"
                          >
                            {u.monthlySalaryUnlocked ? 'Hide from User Panel' : 'Show Monthly in User Panel'}
                          </button>
                        </td>
                        <td className="py-3 px-6 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenUserView(u.id)}
                              className="px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Open User Panel
                            </button>
                            <button
                              type="button"
                              onClick={() => onPaySalary(u.id, 'weekly')}
                              className="px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Pay Weekly ({formatINR(settings.weeklySalaryAmount)})
                            </button>
                            <button
                              type="button"
                              onClick={() => onPaySalary(u.id, 'monthly')}
                              className="px-3 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Pay Monthly ({formatINR(settings.monthlySalaryAmount)})
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {section === 'withdrawal_rules' && (
        <div className="space-y-5 max-w-4xl">
          <form
            onSubmit={handleSaveSettings}
            className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-rose-700">
                  <Clock className="w-3.5 h-3.5" />
                  Withdrawal Option Settings
                </div>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                  Withdrawal Time, Tax &amp; Min Limit
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Shown inside the User Panel Withdrawal Option. Changes update live for all members.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextPaused = !withdrawalsPaused;
                    setWithdrawalsPaused(nextPaused);
                    onUpdateSettings({
                      ...settings,
                      withdrawalsPaused: nextPaused,
                    });
                  }}
                  className={`h-9 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                    withdrawalsPaused
                      ? 'bg-rose-100 text-rose-800 border border-rose-300'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  {withdrawalsPaused ? 'Withdrawals PAUSED (Click to Open)' : 'Withdrawals OPEN'}
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                  style={{ background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)' }}
                >
                  <Check className="w-3.5 h-3.5" />
                  Save Withdrawal Rules
                </button>
              </div>
            </div>

            {/* Dedicated Withdrawal Operating Hours Configuration */}
            <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Withdrawal Operating Hours / Time Window</span>
                  </div>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Users attempting to withdraw outside these hours will be blocked and alerted with: &ldquo;Withdrawal time is {withdrawalTime}&rdquo;.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-slate-700 cursor-pointer flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                    <input
                      type="checkbox"
                      checked={withdrawalHoursStrict}
                      onChange={(e) => setWithdrawalHoursStrict(e.target.checked)}
                      className="rounded text-rose-600"
                    />
                    <span>Enforce Time Limits</span>
                  </label>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      checkWithdrawalTiming({
                        ...settings,
                        withdrawalStartTime,
                        withdrawalEndTime,
                        withdrawalTime,
                        withdrawalHoursStrict,
                      }).isOpen
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {checkWithdrawalTiming({
                      ...settings,
                      withdrawalStartTime,
                      withdrawalEndTime,
                      withdrawalTime,
                      withdrawalHoursStrict,
                    }).isOpen
                      ? '● Status: OPEN Now'
                      : '● Status: CLOSED Now'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Withdrawal Start Time
                  </label>
                  <input
                    type="time"
                    value={withdrawalStartTime}
                    onChange={(e) => {
                      const val = e.target.value;
                      setWithdrawalStartTime(val);
                      setWithdrawalTime(`${format24To12(val)} – ${format24To12(withdrawalEndTime)}`);
                    }}
                    required
                    className="w-full h-10 px-3 text-xs font-mono font-bold border border-slate-300 rounded-xl bg-white"
                  />
                  <span className="text-[10px] text-slate-500 font-medium">
                    Opens: {format24To12(withdrawalStartTime)}
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Withdrawal End Time
                  </label>
                  <input
                    type="time"
                    value={withdrawalEndTime}
                    onChange={(e) => {
                      const val = e.target.value;
                      setWithdrawalEndTime(val);
                      setWithdrawalTime(`${format24To12(withdrawalStartTime)} – ${format24To12(val)}`);
                    }}
                    required
                    className="w-full h-10 px-3 text-xs font-mono font-bold border border-slate-300 rounded-xl bg-white"
                  />
                  <span className="text-[10px] text-slate-500 font-medium">
                    Closes: {format24To12(withdrawalEndTime)}
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Notice Shown to Users
                  </label>
                  <input
                    type="text"
                    value={withdrawalTime}
                    onChange={(e) => setWithdrawalTime(e.target.value)}
                    placeholder="10:00 AM – 06:00 PM"
                    required
                    className="w-full h-10 px-3 text-xs font-semibold border border-slate-300 rounded-xl bg-white"
                  />
                  <span className="text-[10px] text-slate-500 font-medium">
                    Custom display text
                  </span>
                </div>
              </div>

              {/* Fast Presets */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-amber-200/60">
                <span className="text-[11px] font-semibold text-amber-900 mr-1">Time Presets:</span>
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawalStartTime('10:00');
                    setWithdrawalEndTime('18:00');
                    setWithdrawalTime('10:00 AM – 06:00 PM');
                    setWithdrawalHoursStrict(true);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 hover:bg-amber-100/70 text-[11px] font-semibold text-amber-950 cursor-pointer shadow-xs"
                >
                  10:00 AM – 06:00 PM (Standard)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawalStartTime('09:00');
                    setWithdrawalEndTime('20:00');
                    setWithdrawalTime('09:00 AM – 08:00 PM');
                    setWithdrawalHoursStrict(true);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 hover:bg-amber-100/70 text-[11px] font-semibold text-amber-950 cursor-pointer shadow-xs"
                >
                  09:00 AM – 08:00 PM
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawalStartTime('08:00');
                    setWithdrawalEndTime('22:00');
                    setWithdrawalTime('08:00 AM – 10:00 PM');
                    setWithdrawalHoursStrict(true);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 hover:bg-amber-100/70 text-[11px] font-semibold text-amber-950 cursor-pointer shadow-xs"
                >
                  08:00 AM – 10:00 PM
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawalStartTime('00:00');
                    setWithdrawalEndTime('23:59');
                    setWithdrawalTime('24×7 Instant Payout');
                    setWithdrawalHoursStrict(false);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 hover:bg-amber-100/70 text-[11px] font-semibold text-amber-950 cursor-pointer shadow-xs"
                >
                  24 Hours Open (No limit)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Withdrawal Tax (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  step="0.5"
                  value={withdrawalFeePercent}
                  onChange={(e) => setWithdrawalFeePercent(e.target.value)}
                  required
                  className="w-full h-10 px-3 text-xs font-mono border border-slate-300 rounded-xl bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Min (₹)
                  </label>
                  <input
                    type="number"
                    min="10"
                    step="1"
                    value={minWithdrawal}
                    onChange={(e) => setMinWithdrawal(e.target.value)}
                    required
                    className="w-full h-10 px-2.5 text-xs font-mono border border-slate-300 rounded-xl bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Max (₹)
                  </label>
                  <input
                    type="number"
                    min="100"
                    step="100"
                    value={maxWithdrawal}
                    onChange={(e) => setMaxWithdrawal(e.target.value)}
                    required
                    className="w-full h-10 px-2.5 text-xs font-mono border border-slate-300 rounded-xl bg-white"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  1 Day Withdrawal Limit (Times / Day · 0 = Unlimited)
                </label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  step="1"
                  value={dailyWithdrawalLimit}
                  onChange={(e) => setDailyWithdrawalLimit(e.target.value)}
                  required
                  className="w-full h-10 px-3 text-xs font-mono border border-slate-300 rounded-xl bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  1 Day Max Withdrawal Amount (₹/Day · 0 = No Cap)
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={dailyWithdrawalMaxAmount}
                  onChange={(e) => setDailyWithdrawalMaxAmount(e.target.value)}
                  required
                  className="w-full h-10 px-3 text-xs font-mono border border-slate-300 rounded-xl bg-white"
                />
              </div>
            </div>

            {/* Live Preview + 1-Click Presets */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-600">
                User Withdrawal Page Live Preview:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Withdrawal Time</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {withdrawalTime || '10:00 AM – 06:00 PM IST (Mon–Sat)'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                  <div className="text-slate-600">Withdrawal Tax &amp; Min</div>
                  <div className="font-bold text-rose-700 font-mono mt-0.5">
                    Tax {withdrawalFeePercent || 0}% · Min ₹{minWithdrawal || 110}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-slate-600">1-Day Withdrawal Limit</div>
                  <div className="font-bold text-emerald-800 font-mono mt-0.5">
                    {Number(dailyWithdrawalLimit) > 0
                      ? `${dailyWithdrawalLimit} / Day`
                      : 'Unlimited / Day'}
                    {Number(dailyWithdrawalMaxAmount) > 0
                      ? ` · Max ₹${Number(dailyWithdrawalMaxAmount).toLocaleString('en-IN')}/day`
                      : ''}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawalTime('10:00 AM – 06:00 PM IST (Mon–Sat)');
                    setWithdrawalFeePercent('7');
                    setMinWithdrawal('110');
                    onUpdateSettings({
                      ...settings,
                      withdrawalTime: '10:00 AM – 06:00 PM IST (Mon–Sat)',
                      withdrawalFeePercent: 7,
                      minWithdrawal: 110,
                    });
                  }}
                  className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold cursor-pointer"
                >
                  Standard (7% · ₹110)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDailyWithdrawalLimit('1');
                    onUpdateSettings({ ...settings, dailyWithdrawalLimit: 1 });
                  }}
                  className="px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-800 text-[11px] font-semibold cursor-pointer"
                >
                  1 Withdrawal / Day
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDailyWithdrawalLimit('2');
                    onUpdateSettings({ ...settings, dailyWithdrawalLimit: 2 });
                  }}
                  className="px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold cursor-pointer"
                >
                  2 Withdrawals / Day
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDailyWithdrawalLimit('0');
                    onUpdateSettings({ ...settings, dailyWithdrawalLimit: 0 });
                  }}
                  className="px-3 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
                >
                  Unlimited / Day
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawalFeePercent('0');
                    onUpdateSettings({
                      ...settings,
                      withdrawalFeePercent: 0,
                    });
                  }}
                  className="px-3 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
                >
                  Zero Tax Promo (0%)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawalTime('24×7 Instant UPI/Bank Payout');
                    onUpdateSettings({
                      ...settings,
                      withdrawalTime: '24×7 Instant UPI/Bank Payout',
                    });
                  }}
                  className="px-3 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-800 text-[11px] font-semibold cursor-pointer"
                >
                  24×7 Payouts
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {section === 'withdrawals' && (
        <div className="space-y-5">
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Withdrawal Payouts (Pending → Approval → Success)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Review Member, Bank Name, Holder Name, Account No., IFSC Code, and Amount through Pending, Approval, and Success stages.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {withdrawalStageCounts.pending > 0 && (
                  <button
                    type="button"
                    onClick={onApproveAllWithdrawals}
                    className="h-10 px-3.5 rounded-full bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve All Pending ({withdrawalStageCounts.pending})
                  </button>
                )}
                {withdrawalStageCounts.approved > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllApprovedSuccess}
                    className="h-10 px-3.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Mark All Success ({withdrawalStageCounts.approved})
                  </button>
                )}
                <select
                  value={withdrawalFilter}
                  onChange={(e) => setWithdrawalFilter(e.target.value as 'all' | TxStatus)}
                  className="h-10 px-3 text-xs border border-slate-300 rounded-full bg-white"
                >
                  <option value="all">All Withdrawals</option>
                  <option value="pending">Pending ({withdrawalStageCounts.pending})</option>
                  <option value="approved">Approved ({withdrawalStageCounts.approved})</option>
                  <option value="success">Success ({withdrawalStageCounts.success})</option>
                  <option value="failed">Failed / Refunded</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setWithdrawalFilter('pending')}
                className="p-3 rounded-xl border border-amber-200 bg-amber-50/70 text-left cursor-pointer"
              >
                <div className="text-[11px] font-semibold text-amber-800">1. Pending</div>
                <div className="text-lg font-bold font-mono tabular-nums text-amber-900">
                  {withdrawalStageCounts.pending}
                </div>
              </button>
              <button
                type="button"
                onClick={() => setWithdrawalFilter('approved')}
                className="p-3 rounded-xl border border-sky-200 bg-sky-50/70 text-left cursor-pointer"
              >
                <div className="text-[11px] font-semibold text-sky-800">2. Approval</div>
                <div className="text-lg font-bold font-mono tabular-nums text-sky-900">
                  {withdrawalStageCounts.approved}
                </div>
              </button>
              <button
                type="button"
                onClick={() => setWithdrawalFilter('success')}
                className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/70 text-left cursor-pointer"
              >
                <div className="text-[11px] font-semibold text-emerald-800">3. Success</div>
                <div className="text-lg font-bold font-mono tabular-nums text-emerald-900">
                  {withdrawalStageCounts.success}
                </div>
              </button>
            </div>
          </div>

          {allWithdrawals.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No withdrawal requests found for this status.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-6">Member</th>
                    <th className="py-3 px-4">Bank Name</th>
                    <th className="py-3 px-4">Holder Name</th>
                    <th className="py-3 px-4">Account No.</th>
                    <th className="py-3 px-4">IFSC Code</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6 text-right">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {allWithdrawals.map((tx) => {
                    const member = userMap.get(tx.userId);
                    const bankInfo = resolveWithdrawalBank(tx);
                    return (
                      <tr key={tx.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-6 font-medium text-slate-900">
                          <div>{member?.displayName ?? 'User'}</div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {member?.userCode} · {tx.id}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-800">{bankInfo.bankName}</td>
                        <td className="py-3 px-4 text-slate-800">{bankInfo.holderName}</td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-800">
                          {bankInfo.accountNumber}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-800">
                          {bankInfo.ifscCode}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          <div className="font-bold text-slate-900">{formatINR(tx.amount)}</div>
                          <div className="text-[11px] text-emerald-700">
                            Net {formatINR(tx.netAmount)}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                              tx.status === 'success'
                                ? 'bg-emerald-50 text-emerald-700'
                                : tx.status === 'approved'
                                  ? 'bg-sky-50 text-sky-700'
                                  : tx.status === 'pending'
                                    ? 'bg-amber-50 text-amber-800'
                                    : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {tx.status === 'success'
                              ? 'Success'
                              : tx.status === 'approved'
                                ? 'Approved'
                                : tx.status === 'pending'
                                  ? 'Pending'
                                  : 'Failed'}
                          </span>
                        </td>
                        <td className="py-3 px-6 text-right">
                          {tx.status === 'pending' ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onApproveTx(tx.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => onMarkSuccessTx(tx.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Success
                              </button>
                              <button
                                type="button"
                                onClick={() => onFailTx(tx.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                Failed
                              </button>
                            </div>
                          ) : tx.status === 'approved' ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onMarkSuccessTx(tx.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Mark Success
                              </button>
                              <button
                                type="button"
                                onClick={() => onFailTx(tx.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                Failed
                              </button>
                            </div>
                          ) : tx.status === 'success' ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onApproveTx(tx.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold cursor-pointer"
                                title="Move payout back to Approved queue"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Approval
                              </button>
                              <button
                                type="button"
                                onClick={() => onFailTx(tx.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                                title="Refund withdrawal amount back to member wallet"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                                Refund
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">{tx.createdAt}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          </section>
        </div>
      )}

      {section === 'orders' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="text-xs font-medium text-slate-500">Active Orders</div>
              <div className="mt-1.5 text-xl font-bold text-emerald-700 font-mono tabular-nums">
                {activeInvestments.length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="text-xs font-medium text-slate-500">Completed Orders</div>
              <div className="mt-1.5 text-xl font-bold text-slate-900 font-mono tabular-nums">
                {investments.filter((i) => i.status === 'completed').length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="text-xs font-medium text-slate-500">Active Plan Capital</div>
              <div className="mt-1.5 text-xl font-bold text-slate-900 font-mono tabular-nums">
                {formatINR(activeInvestments.reduce((s, i) => s + i.price, 0))}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="text-xs font-medium text-slate-500">Daily Yield Payout</div>
              <div className="mt-1.5 text-xl font-bold text-rose-700 font-mono tabular-nums">
                {formatINR(activeInvestments.reduce((s, i) => s + i.dailyIncome, 0))}/day
              </div>
            </div>
          </div>

          {/* Manually Assign Plan Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const targetUser = assignMemberId || users[0]?.id;
              const targetPlan = assignPlanId || plans[0]?.id;
              if (targetUser && targetPlan) {
                onAssignPlanToMember(targetUser, targetPlan, assignDeductWallet);
              }
            }}
            className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Package className="w-5 h-5 text-rose-700" />
              <h2>Assign Plan to Member (Promo Gift or Wallet Purchase)</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Member
                </label>
                <select
                  value={assignMemberId || users[0]?.id || ''}
                  onChange={(e) => setAssignMemberId(e.target.value)}
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-xl bg-white"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.displayName} ({u.userCode}) · Bal {formatINR(u.rechargeBalance + u.withdrawableBalance)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Fruit Plan
                </label>
                <select
                  value={assignPlanId || plans[0]?.id || ''}
                  onChange={(e) => setAssignPlanId(e.target.value)}
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-xl bg-white"
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {formatINR(p.price)} ({formatINR(p.dailyIncome)}/{p.durationUnit === 'hours' ? 'hr' : 'd'} × {p.durationDays}{p.durationUnit === 'hours' ? 'h' : 'd'}{p.tier === 'fixed' ? ' Fixed' : ''})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-2 px-3 h-10 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={assignDeductWallet}
                    onChange={(e) => setAssignDeductWallet(e.target.checked)}
                    className="h-4 w-4 accent-rose-700"
                  />
                  Deduct Member Wallet
                </label>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                  style={{ background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)' }}
                >
                  <Plus className="w-4 h-4" />
                  Assign Plan
                </button>
              </div>
            </div>
          </form>

          {/* All Plan Orders Table */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  All Member Plan Orders ({filteredOrders.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Credit daily/hourly ROI, complete orders early, or cancel &amp; refund plan capital back to Recharge Wallet. Fixed plans credit full profit at completion.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-48 sm:w-56">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search order, plan, member..."
                    className="w-full h-10 pl-9 pr-3 text-xs border border-slate-300 rounded-full"
                  />
                </div>
                <select
                  value={orderFilter}
                  onChange={(e) => setOrderFilter(e.target.value as 'all' | 'active' | 'completed')}
                  className="h-10 px-3 text-xs border border-slate-300 rounded-full bg-white"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active ({activeInvestments.length})</option>
                  <option value="completed">
                    Completed ({investments.filter((i) => i.status === 'completed').length})
                  </option>
                </select>
                {activeInvestments.length > 0 && (
                  <button
                    type="button"
                    onClick={onCreditAllDailyYield}
                    className="h-10 px-4 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    Credit +1 Step All
                  </button>
                )}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No plan orders match your filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                      <th className="py-3 px-6">Order / Plan</th>
                      <th className="py-3 px-4">Member</th>
                      <th className="py-3 px-4 text-right">Price</th>
                      <th className="py-3 px-4 text-right">Rate / Earned</th>
                      <th className="py-3 px-4">Progress</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-6 text-right">Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {filteredOrders.map((inv) => {
                      const member = userMap.get(inv.userId);
                      const isHourly = inv.durationUnit === 'hours';
                      const unitShort = isHourly ? 'hr' : 'd';
                      const unitWords = isHourly ? 'hrs' : 'days';
                      return (
                        <tr key={inv.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-6">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold text-slate-900">{inv.planName}</span>
                              {inv.isFixedPlan && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                                  Fixed Plan
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400">
                              {inv.id} · {inv.createdAt}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-900">
                              {member?.displayName ?? 'Member'}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400">
                              {member?.userCode ?? inv.userId}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                            {formatINR(inv.price)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            <div className="text-emerald-700 font-bold">
                              {inv.isFixedPlan
                                ? `Maturity ${formatINR(inv.dailyIncome * inv.durationDays)}`
                                : `${formatINR(inv.dailyIncome)}/${unitShort}`}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Earned {formatINR(inv.totalEarned)}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-700">
                            {inv.daysCredited} / {inv.durationDays} {unitWords}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                                inv.status === 'active'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {inv.status}
                            </span>
                          </td>
                          <td className="py-3 px-6 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              {inv.status === 'active' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => onCreditDailyYield(inv.id)}
                                    className="px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                                  >
                                    {isHourly ? '+1 Hr' : '+1 Day'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onCompleteInvestment(inv.id)}
                                    className="px-3 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
                                  >
                                    Complete
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => onRefundInvestment(inv.id)}
                                className="px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                              >
                                Cancel &amp; Refund
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {section === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="text-xs font-medium text-slate-500">Approved Deposits</div>
              <div className="mt-1.5 text-xl font-bold text-emerald-700 font-mono tabular-nums">
                {formatINR(analytics.approvedDeposits)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="text-xs font-medium text-slate-500">Approved Payouts</div>
              <div className="mt-1.5 text-xl font-bold text-rose-700 font-mono tabular-nums">
                {formatINR(analytics.approvedWithdrawals)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="text-xs font-medium text-slate-500">Net Cashflow</div>
              <div
                className={`mt-1.5 text-xl font-bold font-mono tabular-nums ${
                  analytics.netCashflow >= 0 ? 'text-slate-900' : 'text-rose-700'
                }`}
              >
                {formatINR(analytics.netCashflow)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="text-xs font-medium text-slate-500">Active Plan Volume</div>
              <div className="mt-1.5 text-xl font-bold text-slate-900 font-mono tabular-nums">
                {formatINR(analytics.activeCapital)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-base font-bold text-slate-900">
                <BarChart3 className="w-5 h-5 text-rose-700" />
                <h2>Cashflow Breakdown</h2>
              </div>
              <div className="space-y-4">
                {analytics.categoryTotals.map((item) => {
                  const pct = Math.max(
                    4,
                    Math.round((item.amount / analytics.maxCategory) * 100)
                  );
                  return (
                    <div key={item.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700">{item.label}</span>
                        <span className="font-mono tabular-nums font-bold text-slate-900">
                          {formatINR(item.amount)}
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${item.barColor}`}
                          style={{ width: `${item.amount === 0 ? 0 : pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-base font-bold text-slate-900">Plan Volume &amp; Daily Payout</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Investment distribution across active FruitGo orchard tiers.
                </p>
              </div>
              {analytics.planBreakdown.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No plan investments recorded yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                        <th className="py-3 px-6">Plan</th>
                        <th className="py-3 px-4 text-right">Active</th>
                        <th className="py-3 px-4 text-right">Volume</th>
                        <th className="py-3 px-6 text-right">Daily Liability</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {analytics.planBreakdown.map((row) => (
                        <tr key={row.name}>
                          <td className="py-3 px-6 font-semibold text-slate-900">{row.name}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                            {row.activeCount} / {row.totalCount}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                            {formatINR(row.volume)}
                          </td>
                          <td className="py-3 px-6 text-right font-mono tabular-nums text-emerald-700 font-bold">
                            {formatINR(row.dailyLiability)}/d
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {section === 'kyc_banks' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">Member KYC Verification Queue</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Verify Aadhaar/PAN submissions. Enable &ldquo;Require KYC for Withdrawals&rdquo; inside Settings when needed.
              </p>
            </div>
            {kycUsers.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No KYC submissions yet. Members can submit KYC from Profile &amp; Security.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                      <th className="py-3 px-6">Member</th>
                      <th className="py-3 px-4">KYC Full Name</th>
                      <th className="py-3 px-4">Document ID</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-6 text-right">Decision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {kycUsers.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 px-6 font-medium text-slate-900">
                          {u.displayName}{' '}
                          <span className="text-xs text-slate-400 font-mono">({u.userCode})</span>
                        </td>
                        <td className="py-3 px-4 text-slate-700">{u.kycFullName || u.displayName}</td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-600">
                          {u.kycDocumentId || '—'}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                              u.kycStatus === 'verified'
                                ? 'bg-emerald-50 text-emerald-700'
                                : u.kycStatus === 'pending'
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {u.kycStatus}
                          </span>
                        </td>
                        <td className="py-3 px-6 text-right">
                          <div className="inline-flex items-center gap-2">
                            {u.kycStatus !== 'verified' && (
                              <button
                                type="button"
                                onClick={() => onApproveKyc(u.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Verify
                              </button>
                            )}
                            {u.kycStatus !== 'rejected' && (
                              <button
                                type="button"
                                onClick={() => onRejectKyc(u.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Reject
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
              <Landmark className="w-5 h-5 text-rose-700" />
              <div>
                <h2 className="text-base font-bold text-slate-900">Linked Member Bank Accounts</h2>
                <p className="text-xs text-slate-500">
                  Audit bank details linked by investors for withdrawal payouts.
                </p>
              </div>
            </div>
            {banks.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No bank accounts linked yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                      <th className="py-3 px-6">Member</th>
                      <th className="py-3 px-4">Bank Name</th>
                      <th className="py-3 px-4">Holder Name</th>
                      <th className="py-3 px-4">Account No.</th>
                      <th className="py-3 px-6">IFSC Code</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {banks.map((b) => {
                      const member = userMap.get(b.userId);
                      return (
                        <tr key={b.id}>
                          <td className="py-3 px-6 font-medium text-slate-900">
                            {member?.displayName ?? 'User'}{' '}
                            <span className="text-xs text-slate-400 font-mono">
                              ({member?.userCode})
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-700">{b.bankName}</td>
                          <td className="py-3 px-4 text-slate-700">{b.holderName}</td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-700">
                            {b.accountNumber}
                          </td>
                          <td className="py-3 px-6 font-mono text-xs text-slate-700">
                            {b.ifscCode}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {section === 'queue' && (
        <div className="space-y-6">
          {/* Bank Withdrawals (Pending -> Approval -> Success) */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Bank Withdrawal Requests — Pending &amp; Approval ({actionableWithdrawals.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Flow: Pending → Approve → Mark Success. Marking failed refunds Withdrawable Balance automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSection('withdrawals')}
                className="px-3.5 py-1.5 rounded-full border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                View All Withdrawals
              </button>
            </div>

            {actionableWithdrawals.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No pending or approved withdrawal requests awaiting completion.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                      <th className="py-3 px-6">Member</th>
                      <th className="py-3 px-4">Bank Name</th>
                      <th className="py-3 px-4">Holder Name</th>
                      <th className="py-3 px-4">Account No.</th>
                      <th className="py-3 px-4">IFSC Code</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-6 text-right">Decision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {actionableWithdrawals.map((tx) => {
                      const member = userMap.get(tx.userId);
                      const bankInfo = resolveWithdrawalBank(tx);
                      return (
                        <tr key={tx.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-6 font-medium text-slate-900">
                            <div>{member?.displayName ?? 'User'}</div>
                            <div className="text-[11px] text-slate-400 font-mono">
                              {member?.userCode} · {tx.id}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-800">{bankInfo.bankName}</td>
                          <td className="py-3 px-4 text-slate-800">{bankInfo.holderName}</td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-800">
                            {bankInfo.accountNumber}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-800">
                            {bankInfo.ifscCode}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            <div className="font-bold text-slate-900">{formatINR(tx.amount)}</div>
                            <div className="text-[11px] text-emerald-700">
                              Net {formatINR(tx.netAmount)}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                                tx.status === 'approved'
                                  ? 'bg-sky-50 text-sky-700'
                                  : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              {tx.status === 'approved' ? 'Approved' : 'Pending'}
                            </span>
                          </td>
                          <td className="py-3 px-6 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {tx.status === 'pending' && (
                                <button
                                  type="button"
                                  onClick={() => onApproveTx(tx.id)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  Approve
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onMarkSuccessTx(tx.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {tx.status === 'approved' ? 'Mark Success' : 'Success'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onFailTx(tx.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                Failed
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Pending UTR Deposits */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Pending UTR Deposits ({pendingDeposits.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Approving deposits credits the member&apos;s Recharge Balance immediately.
                </p>
              </div>
              {pendingDeposits.length > 1 && (
                <button
                  type="button"
                  onClick={onApproveAllDeposits}
                  className="h-9 px-4 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Approve All ({pendingDeposits.length})
                </button>
              )}
            </div>

            {pendingDeposits.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No pending UTR deposits right now.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                      <th className="py-3 px-6">TXN ID</th>
                      <th className="py-3 px-4">Member</th>
                      <th className="py-3 px-4">UTR Reference</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-6 text-right">Decision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {pendingDeposits.map((tx) => {
                      const member = userMap.get(tx.userId);
                      return (
                        <tr key={tx.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-6 font-mono text-xs text-slate-600">{tx.id}</td>
                          <td className="py-3 px-4 font-medium text-slate-900">
                            {member?.displayName ?? 'User'}{' '}
                            <span className="text-xs text-slate-400 font-mono">
                              ({member?.userCode})
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-500 font-mono">
                            {tx.reference}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                            {formatINR(tx.amount)}
                          </td>
                          <td className="py-3 px-6 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onApproveTx(tx.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => onFailTx(tx.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                Mark Failed
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Approved Deposits - Can be Rejected / Reversed */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Approved Deposits ({approvedDeposits.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Deposits credited to member balances. If mistakenly approved or needed, you can reject &amp; reverse them anytime (deducts amount from member recharge balance).
                </p>
              </div>
            </div>

            {approvedDeposits.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No approved deposits yet.
              </div>
            ) : (
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                      <th className="py-3 px-6">TXN ID</th>
                      <th className="py-3 px-4">Member</th>
                      <th className="py-3 px-4">UTR Reference</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-6 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {approvedDeposits.map((tx) => {
                      const member = userMap.get(tx.userId);
                      return (
                        <tr key={tx.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-6 font-mono text-xs text-slate-600">{tx.id}</td>
                          <td className="py-3 px-4 font-medium text-slate-900">
                            {member?.displayName ?? 'User'}{' '}
                            <span className="text-xs text-slate-400 font-mono">
                              ({member?.userCode})
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-500 font-mono">
                            {tx.reference}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                            {formatINR(tx.amount)}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 capitalize">
                              {tx.status}
                            </span>
                          </td>
                          <td className="py-3 px-6 text-right">
                            <button
                              type="button"
                              onClick={() => onFailTx(tx.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer shadow-xs transition-colors"
                              title="Reject this approved deposit and reverse balance from user"
                            >
                              <X className="w-3.5 h-3.5" />
                              Reject / Reverse
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Pending Weekly & Monthly Salary Requests */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Pending Weekly &amp; Monthly Salary ({pendingSalaryRequests.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Approve pending salary claims or click Open User Panel to inspect &amp; unlock member salaries.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSection('salary_invites')}
                className="px-3.5 py-1.5 rounded-full border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Manage Salary &amp; Invites
              </button>
            </div>
            {pendingSalaryRequests.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No pending Weekly or Monthly salary requests right now.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                      <th className="py-3 px-6">Member</th>
                      <th className="py-3 px-4">Period</th>
                      <th className="py-3 px-4">Reference</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-6 text-right">Decision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {pendingSalaryRequests.map((tx) => {
                      const member = userMap.get(tx.userId);
                      return (
                        <tr key={tx.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-6">
                            <button
                              type="button"
                              onClick={() => onOpenUserView(tx.userId)}
                              className="font-semibold text-rose-700 hover:underline cursor-pointer"
                            >
                              {member?.displayName ?? 'User'}
                            </button>{' '}
                            <span className="text-xs text-slate-400 font-mono">
                              ({member?.userCode})
                            </span>
                          </td>
                          <td className="py-3 px-4 font-semibold capitalize text-slate-800">
                            {tx.salaryPeriod} Salary
                          </td>
                          <td className="py-3 px-4 text-xs font-mono text-slate-500">
                            {tx.reference}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                            {formatINR(tx.amount)}
                          </td>
                          <td className="py-3 px-6 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onApproveTx(tx.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => onFailTx(tx.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                Reject
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenUserView(tx.userId)}
                                className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
                              >
                                Open User Panel
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Active Investments Yield Credit */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Active Plan Investments (Daily / Hourly &amp; Fixed Plan Settlement)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Credit daily/hourly rewards to Withdrawable Wallet. Fixed Plans credit full return only when the final step completes.
                </p>
              </div>
              {activeInvestments.length > 0 && (
                <button
                  type="button"
                  onClick={onCreditAllDailyYield}
                  className="h-10 px-4 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Credit +1 Step to All ({activeInvestments.length})
                </button>
              )}
            </div>
            {activeInvestments.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No active fruit plans running yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                      <th className="py-3 px-6">Member</th>
                      <th className="py-3 px-4">Plan</th>
                      <th className="py-3 px-4">Progress</th>
                      <th className="py-3 px-4 text-right">Yield</th>
                      <th className="py-3 px-6 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {activeInvestments.map((inv) => {
                      const member = userMap.get(inv.userId);
                      const isHourly = inv.durationUnit === 'hours';
                      return (
                        <tr key={inv.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-6 font-medium text-slate-900">
                            {member?.displayName ?? 'User'}
                          </td>
                          <td className="py-3 px-4 text-slate-700">
                            <span>{inv.planName}</span>
                            {inv.isFixedPlan && (
                              <span className="ml-1.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                                Fixed
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600">
                            {inv.daysCredited} / {inv.durationDays} {isHourly ? 'hrs' : 'days'}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-700">
                            {inv.isFixedPlan
                              ? `Maturity ${formatINR(inv.dailyIncome * inv.durationDays)}`
                              : `${formatINR(inv.dailyIncome)}/${isHourly ? 'hr' : 'd'}`}
                          </td>
                          <td className="py-3 px-6 text-right">
                            <button
                              type="button"
                              onClick={() => onCreditDailyYield(inv.id)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                            >
                              <TrendingUp className="w-3.5 h-3.5" />
                              {isHourly ? 'Credit +1 Hr' : 'Credit +1 Day'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {section === 'plans' && (
        <div className="space-y-6">
          {/* Admin Download PDF Uploader */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  User Panel Download PDF File
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Upload any PDF file here — whenever a member taps &ldquo;Download PDF&rdquo; in User Panel, this exact PDF opens/downloads.
                </p>
                {customPlanPdfName && (
                  <div className="mt-1 text-xs font-mono text-emerald-700 font-semibold">
                    Active PDF: {customPlanPdfName}
                  </div>
                )}
                {pdfUploadMsg && (
                  <div className="mt-1 text-xs text-rose-700 font-medium">{pdfUploadMsg}</div>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="h-9 px-4 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {customPlanPdfDataUrl ? 'Replace PDF' : 'Upload PDF'}
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    handleUploadPdfFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
              <button
                type="button"
                onClick={handleDownloadAdminPdf}
                className="h-9 px-4 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Test Download
              </button>
              {customPlanPdfDataUrl && (
                <button
                  type="button"
                  onClick={handleClearCustomPdf}
                  className="h-9 px-3 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                >
                  Clear PDF
                </button>
              )}
            </div>
          </div>

          <form
            onSubmit={handleCreatePlan}
            className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">
              Add New Fruit Plan (Daily, Hourly &amp; Fixed Plan Supported)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-8 gap-3 items-end">
              <div className="lg:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Plan Name</label>
                <input
                  type="text"
                  value={planName}
                  onChange={(e) => setPlanName(e.target.value)}
                  placeholder="e.g. Alphonso Mango"
                  required
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Price (₹)</label>
                <input
                  type="number"
                  min="100"
                  value={planPrice}
                  onChange={(e) => setPlanPrice(e.target.value)}
                  required
                  className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {planDurationUnit === 'hours' ? 'Hourly (₹)' : 'Daily (₹)'}
                </label>
                <input
                  type="number"
                  min="1"
                  value={planDaily}
                  onChange={(e) => setPlanDaily(e.target.value)}
                  required
                  className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {planDurationUnit === 'hours' ? 'Hours' : 'Days'}
                </label>
                <input
                  type="number"
                  min="1"
                  value={planDays}
                  onChange={(e) => setPlanDays(e.target.value)}
                  required
                  className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Cycle Unit</label>
                <select
                  value={planDurationUnit}
                  onChange={(e) => setPlanDurationUnit(e.target.value as 'days' | 'hours')}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  <option value="days">Days</option>
                  <option value="hours">Hourly</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Limit/User</label>
                <input
                  type="number"
                  min="1"
                  value={planPurchaseLimit}
                  onChange={(e) => setPlanPurchaseLimit(e.target.value)}
                  required
                  className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tier</label>
                <select
                  value={planTier}
                  onChange={(e) => setPlanTier(e.target.value as PlanTier)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  <option value="popular">Popular</option>
                  <option value="sweet">Sweet</option>
                  <option value="premium">Premium</option>
                  <option value="plants">Plants</option>
                  <option value="fixed">Fixed Plan</option>
                </select>
              </div>
            </div>
            {planTier === 'fixed' && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
                Fixed Plan Mode: Investors do NOT receive daily/hourly payouts during the term. Total maturity return (
                {formatINR((Number(planDaily) || 0) * (Number(planDays) || 0))}) credits once all {planDays || '0'}{' '}
                {planDurationUnit === 'hours' ? 'hours' : 'days'} finish.
              </div>
            )}

            {/* Plan Image Upload / URL */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center gap-3">
              <div className="w-14 h-14 rounded-xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                {planImageUrl ? (
                  <img
                    src={planImageUrl}
                    alt="New plan preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImageIcon className="w-6 h-6 text-slate-400" />
                )}
              </div>
              <div className="flex-1 min-w-[200px]">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Plan Product Image URL (or Upload Photo — shown to users)
                </label>
                <input
                  type="text"
                  value={planImageUrl}
                  onChange={(e) => setPlanImageUrl(e.target.value)}
                  placeholder="Paste image URL or click Upload Image"
                  className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <label className="h-9 px-3.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload Image
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    void handleUploadPlanImage('new', e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
              {planImageUrl && (
                <button
                  type="button"
                  onClick={() => setPlanImageUrl('')}
                  className="h-9 px-3 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            <button
              type="submit"
              className="h-10 px-5 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
              style={{
                background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)',
              }}
            >
              <Plus className="w-4 h-4" />
              Publish Plan
            </button>
          </form>

          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-6">Image &amp; Plan</th>
                    <th className="py-3 px-4">Tier</th>
                    <th className="py-3 px-4 text-right">Price</th>
                    <th className="py-3 px-4 text-right">Rate</th>
                    <th className="py-3 px-4 text-right">Term / Unit</th>
                    <th className="py-3 px-4 text-right">Limit/User</th>
                    <th className="py-3 px-6 text-right">Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {plans.map((p) => {
                    const isEditing = editingPlanId === p.id;
                    const isHourly = p.durationUnit === 'hours';
                    return (
                      <tr key={p.id}>
                        <td className="py-3 px-6 font-semibold text-slate-900">
                          {isEditing ? (
                            <div className="space-y-2">
                              <input
                                type="text"
                                value={editPlanName}
                                onChange={(e) => setEditPlanName(e.target.value)}
                                className="w-44 h-9 px-2.5 text-xs border border-slate-300 rounded-lg"
                              />
                              <div className="flex items-center gap-2 flex-wrap">
                                {editPlanImageUrl && (
                                  <img
                                    src={editPlanImageUrl}
                                    alt={editPlanName}
                                    className="w-9 h-9 rounded-lg object-cover border border-slate-200"
                                  />
                                )}
                                <input
                                  type="text"
                                  value={editPlanImageUrl}
                                  onChange={(e) => setEditPlanImageUrl(e.target.value)}
                                  placeholder="Image URL"
                                  className="w-36 h-8 px-2 text-[11px] border border-slate-300 rounded-lg"
                                />
                                <label className="px-2.5 py-1 rounded-full bg-slate-900 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer">
                                  <Upload className="w-3 h-3" />
                                  Photo
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      void handleUploadPlanImage('edit', e.target.files?.[0]);
                                      e.target.value = '';
                                    }}
                                  />
                                </label>
                                {editPlanImageUrl && (
                                  <button
                                    type="button"
                                    onClick={() => setEditPlanImageUrl('')}
                                    className="text-[11px] text-rose-700 font-semibold cursor-pointer"
                                  >
                                    Clear
                                  </button>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2.5">
                              <div className="w-11 h-11 rounded-xl bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                                <FruitArtwork
                                  svgKey={p.svgKey}
                                  imageUrl={p.imageUrl}
                                  alt={p.name}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span>{p.name}</span>
                                {p.tier === 'fixed' && (
                                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                                    Fixed End Payout
                                  </span>
                                )}
                                {p.isSoldOut && (
                                  <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold uppercase tracking-wide">
                                    Sold Out
                                  </span>
                                )}
                                {!p.isActive && (
                                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                                    Paused
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 capitalize text-xs text-slate-600">
                          {isEditing ? (
                            <select
                              value={editPlanTier}
                              onChange={(e) => setEditPlanTier(e.target.value as PlanTier)}
                              className="h-9 px-2 text-xs border border-slate-300 rounded-lg bg-white"
                            >
                              <option value="popular">Popular</option>
                              <option value="sweet">Sweet</option>
                              <option value="premium">Premium</option>
                              <option value="plants">Plants</option>
                              <option value="fixed">Fixed Plan</option>
                            </select>
                          ) : p.tier === 'fixed' ? (
                            'Fixed Plan'
                          ) : (
                            p.tier
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {isEditing ? (
                            <input
                              type="number"
                              min="100"
                              value={editPlanPrice}
                              onChange={(e) => setEditPlanPrice(e.target.value)}
                              className="w-24 h-9 px-2 text-xs text-right font-mono border border-slate-300 rounded-lg"
                            />
                          ) : (
                            formatINR(p.price)
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                          {isEditing ? (
                            <input
                              type="number"
                              min="1"
                              value={editPlanDaily}
                              onChange={(e) => setEditPlanDaily(e.target.value)}
                              className="w-20 h-9 px-2 text-xs text-right font-mono border border-slate-300 rounded-lg"
                            />
                          ) : (
                            `${formatINR(p.dailyIncome)}/${isHourly ? 'hr' : 'd'}`
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {isEditing ? (
                            <div className="inline-flex items-center gap-1">
                              <input
                                type="number"
                                min="1"
                                value={editPlanDays}
                                onChange={(e) => setEditPlanDays(e.target.value)}
                                className="w-16 h-9 px-2 text-xs text-right font-mono border border-slate-300 rounded-lg"
                              />
                              <select
                                value={editPlanDurationUnit}
                                onChange={(e) =>
                                  setEditPlanDurationUnit(e.target.value as 'days' | 'hours')
                                }
                                className="h-9 px-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                              >
                                <option value="days">Days</option>
                                <option value="hours">Hrs</option>
                              </select>
                            </div>
                          ) : (
                            `${p.durationDays} ${isHourly ? 'hrs' : 'days'}`
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {isEditing ? (
                            <input
                              type="number"
                              min="1"
                              value={editPlanPurchaseLimit}
                              onChange={(e) => setEditPlanPurchaseLimit(e.target.value)}
                              className="w-16 h-9 px-2 text-xs text-right font-mono border border-slate-300 rounded-lg"
                            />
                          ) : (
                            p.purchaseLimit ?? 1
                          )}
                        </td>
                        <td className="py-3 px-6 text-right">
                          <div className="inline-flex items-center gap-2">
                            {isEditing ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleSaveEditPlan(p.id)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-xs font-semibold text-white cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingPlanId(null)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleStartEditPlan(p)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 text-xs font-medium text-amber-800 cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  Edit Image / Plan
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onTogglePlanSoldOut(p.id)}
                                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                                    p.isSoldOut
                                      ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                                      : 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                                  }`}
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                  {p.isSoldOut ? 'Restock' : 'Sold Out'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onTogglePlan(p.id)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
                                >
                                  <Power className="w-3.5 h-3.5" />
                                  {p.isActive ? 'Pause' : 'Activate'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeletePlan(p.id)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-xs font-medium text-rose-700 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Delete
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {section === 'gifts' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={handleCreateGift}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Gift className="w-5 h-5 text-rose-700" />
                  <span>Create Gift Code</span>
                </div>
                <div className="inline-flex rounded-full bg-slate-100 p-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setGiftMode('random')}
                    className={`px-3 py-1 rounded-full cursor-pointer ${
                      giftMode === 'random'
                        ? 'bg-white text-rose-700 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    Lucky Random (₹1–₹9)
                  </button>
                  <button
                    type="button"
                    onClick={() => setGiftMode('fixed')}
                    className={`px-3 py-1 rounded-full cursor-pointer ${
                      giftMode === 'fixed'
                        ? 'bg-white text-rose-700 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    Fixed (₹)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Gift Code
                  </label>
                  <input
                    type="text"
                    value={giftCodeInput}
                    onChange={(e) => setGiftCodeInput(e.target.value.toUpperCase())}
                    placeholder="E.G. LUCKY100"
                    required
                    className="w-full h-10 px-3 text-sm font-mono uppercase border border-slate-300 rounded-xl"
                  />
                </div>
                {giftMode === 'random' ? (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Min (₹)
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={giftMinRewardInput}
                        onChange={(e) => setGiftMinRewardInput(e.target.value)}
                        required
                        className="w-full h-10 px-2.5 text-sm font-mono border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Max (₹)
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={giftMaxRewardInput}
                        onChange={(e) => setGiftMaxRewardInput(e.target.value)}
                        required
                        className="w-full h-10 px-2.5 text-sm font-mono border border-slate-300 rounded-xl"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Reward per Member (₹)
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={giftAmountInput}
                      onChange={(e) => setGiftAmountInput(e.target.value)}
                      placeholder="Reward ₹"
                      required
                      className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-xl"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Max Members (100 / 200)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={giftMaxUsesInput}
                    onChange={(e) => setGiftMaxUsesInput(e.target.value)}
                    placeholder="100 or 200"
                    required
                    className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-xl"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>
                  {giftMode === 'random'
                    ? `Each of up to ${giftMaxUsesInput || '100'} members gets random ₹${giftMinRewardInput || '1'}–₹${giftMaxRewardInput || '9'} (e.g. 1, 5, 9, 2, 3, 4...).`
                    : `Each of up to ${giftMaxUsesInput || '100'} members gets ₹${giftAmountInput || '0'}.`}
                </span>
                <div className="inline-flex items-center gap-1.5">
                  {[50, 100, 200].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setGiftMaxUsesInput(String(cnt))}
                      className={`px-2.5 py-0.5 rounded-full font-mono font-semibold cursor-pointer ${
                        giftMaxUsesInput === String(cnt)
                          ? 'bg-rose-700 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {cnt} Members
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="submit"
                className="h-10 px-5 rounded-full text-xs font-semibold text-white cursor-pointer"
                style={{
                  background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)',
                }}
              >
                Publish Gift Code
              </button>
              <div className="pt-3 border-t border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-600">
                    Gift Codes ({giftCodes.length})
                  </div>
                  {giftCodes.some((g) => g.usedBy.length > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        giftCodes
                          .filter((g) => g.usedBy.length > 0)
                          .forEach((g) => onDeleteGiftCode(g.code));
                      }}
                      className="px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Remove All Used
                    </button>
                  )}
                </div>
                {giftCodes.length === 0 ? (
                  <div className="text-xs text-slate-400 py-2">No gift codes published yet.</div>
                ) : (
                  giftCodes.map((g) => {
                    const isFull = g.usedBy.length >= g.maxUses;
                    const rewardLabel =
                      g.distributionMode === 'random'
                        ? `Random ₹${g.minReward ?? 1}–₹${g.maxReward ?? 9}`
                        : formatINR(g.rewardAmount);
                    const codeClaims = redemptions.filter((r) => r.code === g.code);
                    return (
                      <div
                        key={g.code}
                        className="text-xs py-2 border-b border-slate-100 last:border-0 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-bold text-slate-900">{g.code}</span>
                            <span className="font-mono text-emerald-700 font-semibold">
                              {rewardLabel} · {g.usedBy.length}/{g.maxUses} members
                            </span>
                            {g.usedBy.length > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-semibold">
                                {isFull ? 'Limit Reached' : 'Used'}
                              </span>
                            )}
                          </div>
                          <div className="inline-flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onToggleGiftCode(g.code)}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                                g.isActive
                                  ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              {g.isActive ? 'Active' : 'Paused'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteGiftCode(g.code)}
                              className="px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                              title="Remove gift code"
                            >
                              <Trash2 className="w-3 h-3" />
                              Remove
                            </button>
                          </div>
                        </div>
                        {codeClaims.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pl-1">
                            {codeClaims.map((rc) => {
                              const m = userMap.get(rc.userId);
                              return (
                                <span
                                  key={rc.id}
                                  className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-medium"
                                >
                                  {m?.displayName ?? 'Member'} ({m?.userCode ?? rc.userId}):{' '}
                                  <strong className="font-mono">{formatINR(rc.amount)}</strong>
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </form>

            <form
              onSubmit={handleSendNotification}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Bell className="w-5 h-5 text-rose-700" />
                  <span>Send Notification / Member Alert</span>
                </div>
              </div>
              <select
                value={notifTargetUserId}
                onChange={(e) => setNotifTargetUserId(e.target.value)}
                className="w-full h-10 px-3 text-xs font-semibold border border-slate-300 rounded-xl bg-white"
              >
                <option value="all">Broadcast to All Members ({users.length})</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    Only: {u.displayName} ({u.userCode})
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={notifTitle}
                onChange={(e) => setNotifTitle(e.target.value)}
                placeholder="Notification title"
                required
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-xl"
              />
              <textarea
                value={notifMsg}
                onChange={(e) => setNotifMsg(e.target.value)}
                placeholder="Write announcement or personal member message..."
                rows={3}
                required
                className="w-full p-3 text-sm border border-slate-300 rounded-xl"
              />
              <button
                type="submit"
                className="h-10 px-5 rounded-full text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {notifTargetUserId === 'all' ? 'Send to All Members' : 'Send to Selected Member'}
              </button>
            </form>
          </div>

          {/* Gift Code Received Members Log */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Gift Code Received Members ({redemptions.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Track every member who claimed your gift codes and how much reward they received.
                </p>
              </div>
              <select
                value={giftRedemptionFilter}
                onChange={(e) => setGiftRedemptionFilter(e.target.value)}
                className="h-9 px-3 text-xs border border-slate-300 rounded-full bg-white font-mono"
              >
                <option value="all">All Gift Codes</option>
                {giftCodes.map((g) => (
                  <option key={g.code} value={g.code}>
                    {g.code} ({g.usedBy.length}/{g.maxUses})
                  </option>
                ))}
              </select>
            </div>
            {redemptions.filter(
              (r) => giftRedemptionFilter === 'all' || r.code === giftRedemptionFilter
            ).length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No member has redeemed a gift code yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                      <th className="py-3 px-6">Gift Code</th>
                      <th className="py-3 px-4">Member Name</th>
                      <th className="py-3 px-4">User ID</th>
                      <th className="py-3 px-4 text-right">Received Amount</th>
                      <th className="py-3 px-6 text-right">Redeemed Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {redemptions
                      .filter(
                        (r) => giftRedemptionFilter === 'all' || r.code === giftRedemptionFilter
                      )
                      .map((r) => {
                        const m = userMap.get(r.userId);
                        return (
                          <tr key={r.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-6 font-mono font-bold text-slate-900">
                              {r.code}
                            </td>
                            <td className="py-3 px-4 font-semibold text-slate-900">
                              {m?.displayName ?? 'Member'}
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-500">
                              {m?.userCode ?? r.userId}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-700">
                              {formatINR(r.amount)}
                            </td>
                            <td className="py-3 px-6 text-right text-xs text-slate-500">
                              {r.redeemedAt}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {section === 'members' && (
        <div className="space-y-4">
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Registered Members</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Create new members, edit profile/password, adjust wallets, or suspend/unblock accounts.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-60">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Search name, phone, or ID"
                    className="w-full h-10 pl-9 pr-3 text-xs border border-slate-300 rounded-full"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleExportMembersCsv}
                  className="h-10 px-4 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddMember(!showAddMember)}
                  className="h-10 px-4 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  style={{ background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)' }}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  {showAddMember ? 'Close Form' : 'Add Member'}
                </button>
              </div>
            </div>

            {inspectedMember && (
              <div className="p-5 bg-slate-50 border-b border-slate-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      Member 360° Details: {inspectedMember.displayName} ({inspectedMember.userCode})
                    </div>
                    <div className="text-xs text-slate-500 font-mono flex flex-wrap items-center gap-2 mt-0.5">
                      <span>+91 {inspectedMember.phone}</span>
                      <span>·</span>
                      <span>Invite Code: {inspectedMember.inviteCode}</span>
                      <span>·</span>
                      <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-semibold">
                        Password: {inspectedMember.password || 'demo1234'}
                      </span>
                      <span>·</span>
                      <span>Joined: {inspectedMember.createdAt}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEditingMember(inspectedMember)}
                      className="h-8 px-3 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-semibold cursor-pointer"
                    >
                      Change Password
                    </button>
                    <button
                      type="button"
                      onClick={() => setInspectMemberId(null)}
                      className="h-8 px-3 rounded-full border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      Close Details
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <div className="text-[11px] text-slate-500">Recharge Balance</div>
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-900">
                      {formatINR(inspectedMember.rechargeBalance)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <div className="text-[11px] text-slate-500">Withdrawable</div>
                    <div className="text-sm font-bold font-mono tabular-nums text-emerald-700">
                      {formatINR(inspectedMember.withdrawableBalance)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <div className="text-[11px] text-slate-500">Today / Team Income</div>
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-900">
                      {formatINR(inspectedMember.todayIncome)} / {formatINR(inspectedMember.teamIncome)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <div className="text-[11px] text-slate-500">Total Income / Deposits</div>
                    <div className="text-sm font-bold font-mono tabular-nums text-rose-700">
                      {formatINR(inspectedMember.totalIncome)} / {formatINR(inspectedMember.totalDeposits)}
                    </div>
                  </div>
                </div>

                {/* Invite Breakdown B / C / D */}
                {(() => {
                  const st = inviteStatsMap.get(inspectedMember.id);
                  return (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      {(
                        [
                          { label: 'Level B (Direct Invites)', list: st?.levelBList ?? [] },
                          { label: 'Level C Invites', list: st?.levelCList ?? [] },
                          { label: 'Level D Invites', list: st?.levelDList ?? [] },
                        ] as const
                      ).map((lvl) => (
                        <div key={lvl.label} className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5">
                          <div className="font-bold text-slate-800 flex items-center justify-between">
                            <span>{lvl.label}</span>
                            <span className="font-mono text-rose-700">{lvl.list.length}</span>
                          </div>
                          {lvl.list.length === 0 ? (
                            <div className="text-slate-400">No members in this level.</div>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {lvl.list.map((p) => (
                                <span
                                  key={p.id}
                                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                                    p.invested
                                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {p.displayName} ({p.userCode}) {p.invested ? '· Active' : ''}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })()}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5">
                    <div className="font-bold text-slate-800">Linked Banks ({banks.filter((b) => b.userId === inspectedMember.id).length})</div>
                    {banks.filter((b) => b.userId === inspectedMember.id).length === 0 ? (
                      <div className="text-slate-400">No bank accounts linked.</div>
                    ) : (
                      banks
                        .filter((b) => b.userId === inspectedMember.id)
                        .map((b) => (
                          <div key={b.id} className="font-mono text-[11px] text-slate-600">
                            {b.bankName} · {b.accountNumber} ({b.ifscCode})
                          </div>
                        ))
                    )}
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5">
                    <div className="font-bold text-slate-800">
                      Plan Orders ({investments.filter((i) => i.userId === inspectedMember.id).length})
                    </div>
                    {investments.filter((i) => i.userId === inspectedMember.id).length === 0 ? (
                      <div className="text-slate-400">No plans purchased yet.</div>
                    ) : (
                      investments
                        .filter((i) => i.userId === inspectedMember.id)
                        .slice(0, 4)
                        .map((i) => (
                          <div key={i.id} className="flex justify-between font-mono text-[11px] text-slate-700">
                            <span>
                              {i.planName} ({i.daysCredited}/{i.durationDays}
                              {i.durationUnit === 'hours' ? 'h' : 'd'})
                            </span>
                            <span className="font-bold">{formatINR(i.price)}</span>
                          </div>
                        ))
                    )}
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5">
                    <div className="font-bold text-slate-800">
                      Recent Transactions ({transactions.filter((t) => t.userId === inspectedMember.id).length})
                    </div>
                    {transactions.filter((t) => t.userId === inspectedMember.id).length === 0 ? (
                      <div className="text-slate-400">No transactions recorded yet.</div>
                    ) : (
                      transactions
                        .filter((t) => t.userId === inspectedMember.id)
                        .slice(0, 4)
                        .map((t) => (
                          <div key={t.id} className="flex justify-between font-mono text-[11px] text-slate-700">
                            <span className="truncate max-w-[160px]">{t.title}</span>
                            <span className="font-bold">{formatINR(t.amount)} ({t.status})</span>
                          </div>
                        ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {showAddMember && (
              <form
                onSubmit={handleCreateMemberSubmit}
                className="p-5 bg-rose-50/40 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
              >
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="Member name"
                    required
                    className="w-full h-9 px-3 text-xs border border-slate-300 rounded-xl bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Mobile (10 digits)</label>
                  <input
                    type="tel"
                    value={newMemberPhone}
                    onChange={(e) => setNewMemberPhone(e.target.value)}
                    placeholder="9876543210"
                    required
                    className="w-full h-9 px-3 text-xs font-mono border border-slate-300 rounded-xl bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Sponsor Invite Code</label>
                  <input
                    type="text"
                    value={newMemberRef}
                    onChange={(e) => setNewMemberRef(e.target.value)}
                    placeholder="Optional (e.g. FRUIT644)"
                    className="w-full h-9 px-3 text-xs font-mono uppercase border border-slate-300 rounded-xl bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Opening Recharge (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={newMemberBalance}
                    onChange={(e) => setNewMemberBalance(e.target.value)}
                    className="w-full h-9 px-3 text-xs font-mono border border-slate-300 rounded-xl bg-white"
                  />
                </div>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Create Member
                </button>
              </form>
            )}

            {editingMemberId && (
              <form
                onSubmit={handleSaveMemberEdit}
                className="p-5 bg-amber-50/50 border-b border-amber-200 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end"
              >
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Member Name</label>
                  <input
                    type="text"
                    value={editMemberName}
                    onChange={(e) => setEditMemberName(e.target.value)}
                    required
                    className="w-full h-9 px-3 text-xs border border-slate-300 rounded-xl bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={editMemberPhone}
                    onChange={(e) => setEditMemberPhone(e.target.value)}
                    required
                    className="w-full h-9 px-3 text-xs font-mono border border-slate-300 rounded-xl bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={editMemberCity}
                    onChange={(e) => setEditMemberCity(e.target.value)}
                    placeholder="City"
                    className="w-full h-9 px-3 text-xs border border-slate-300 rounded-xl bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Reset Password</label>
                  <input
                    type="text"
                    value={editMemberPassword}
                    onChange={(e) => setEditMemberPassword(e.target.value)}
                    placeholder="New password (optional)"
                    className="w-full h-9 px-3 text-xs font-mono border border-slate-300 rounded-xl bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Profile Photo</label>
                  <div className="flex items-center gap-1.5">
                    {editMemberAvatar && (
                      <img
                        src={editMemberAvatar}
                        alt="Avatar"
                        className="w-9 h-9 rounded-full object-cover border border-slate-300 shrink-0"
                      />
                    )}
                    <label className="h-9 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0">
                      <Upload className="w-3 h-3" />
                      Photo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          void handleUploadMemberAvatar(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {editMemberAvatar && (
                      <button
                        type="button"
                        onClick={() => setEditMemberAvatar('')}
                        className="h-9 px-2.5 rounded-xl bg-rose-50 text-rose-700 text-[11px] font-semibold cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="h-9 px-4 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingMemberId(null)}
                    className="h-9 px-3 rounded-full border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-6">User ID</th>
                    <th className="py-3 px-4">Member</th>
                    <th className="py-3 px-4">Phone &amp; Password</th>
                    <th className="py-3 px-4">Invites (B / C / D)</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Recharge</th>
                    <th className="py-3 px-4 text-right">Withdrawable</th>
                    <th className="py-3 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredMembers.map((u) => {
                    const stats = inviteStatsMap.get(u.id);
                    return (
                      <tr key={u.id} className={u.isBlocked ? 'bg-rose-50/30' : undefined}>
                        <td className="py-3 px-6 font-mono text-xs text-slate-600">{u.userCode}</td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{u.displayName}</div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            Invite: {u.inviteCode}
                            {u.city ? ` · ${u.city}` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-600">
                          <div>+91 {u.phone}</div>
                          <div className="mt-0.5 inline-block px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[11px]">
                            Pass: {u.password || 'demo1234'}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs">
                          <span className="font-bold text-slate-900">
                            B:{stats?.bCount ?? 0} · C:{stats?.cCount ?? 0} · D:{stats?.dCount ?? 0}
                          </span>
                          <div className="text-[11px] text-slate-500 max-w-[200px] truncate" title={stats?.invitedNames.join(', ')}>
                            {stats && stats.levelBList.length > 0
                              ? stats.levelBList.map((p) => p.displayName).join(', ')
                              : 'No invites yet'}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              u.isBlocked
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {u.isBlocked ? 'Blocked' : 'Active'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {formatINR(u.rechargeBalance)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                          {formatINR(u.withdrawableBalance)}
                        </td>
                        <td className="py-3 px-6 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setInspectMemberId(inspectMemberId === u.id ? null : u.id)
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              Inspect
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditingMember(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold cursor-pointer"
                            >
                              <KeyRound className="w-3 h-3" />
                              Edit / Pass
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAdjustUserId(u.id);
                                setSection('wallet_adjust');
                              }}
                              className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
                            >
                              Wallet
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleBlockUser(u.id)}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                                u.isBlocked
                                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                                  : 'bg-amber-50 hover:bg-amber-100 text-amber-800'
                              }`}
                            >
                              {u.isBlocked ? (
                                <>
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                  Unblock
                                </>
                              ) : (
                                <>
                                  <Ban className="w-3.5 h-3.5" />
                                  Block
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenUserView(u.id)}
                              className="px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                            >
                              Open User App
                            </button>
                            {users.length > 1 &&
                              (confirmDeleteMemberId === u.id ? (
                                <div className="inline-flex items-center gap-1 bg-rose-50 px-2 py-1 rounded-full border border-rose-200">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setConfirmDeleteMemberId(null);
                                      onDeleteMember(u.id);
                                    }}
                                    className="px-2 py-0.5 rounded-full bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                                  >
                                    Delete?
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteMemberId(null)}
                                    className="px-1.5 py-0.5 text-[11px] text-slate-600 cursor-pointer"
                                  >
                                    No
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteMemberId(u.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                                  title="Delete member"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {section === 'activity' && (
        <div className="space-y-6">
          {/* Separate Admin Access URL & Credentials Overview */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Private Admin Panel Access URL &amp; Login Guide
                  </h2>
                  <p className="text-xs text-slate-500">
                    Share or bookmark this URL to open your separate Admin Panel anytime. Regular users cannot see it in the User App.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCopyAdminLink}
                className="h-10 px-4 rounded-full bg-amber-300 hover:bg-amber-200 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Admin URL
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-slate-500 font-medium">Primary Admin Link</div>
                <div className="mt-1 font-mono font-semibold text-slate-900 break-all">
                  {typeof window !== 'undefined' ? `${window.location.origin}/?panel=admin` : '/?panel=admin'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-slate-500 font-medium">Alternate Hash Link</div>
                <div className="mt-1 font-mono font-semibold text-slate-900 break-all">
                  {typeof window !== 'undefined' ? `${window.location.origin}/#admin` : '/#admin'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-slate-500 font-medium">Active Admin Login</div>
                <div className="mt-1 font-mono font-semibold text-slate-900">
                  Username: {settings.adminUsername || 'admin'} · Change inside Settings
                </div>
              </div>
            </div>
          </section>

          {/* Admin Activity Log */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-rose-700" />
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Admin Activity Log ({filteredAdminLogs.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Audit trail of approvals, payouts, plan assignments, wallet edits, and settings updates.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-48 sm:w-56">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={activitySearch}
                    onChange={(e) => setActivitySearch(e.target.value)}
                    placeholder="Filter admin actions..."
                    className="w-full h-10 pl-9 pr-3 text-xs border border-slate-300 rounded-full"
                  />
                </div>
                {adminLogs.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearAdminLogs}
                    className="h-10 px-4 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                  >
                    Clear Log
                  </button>
                )}
              </div>
            </div>
            {filteredAdminLogs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No admin actions logged yet. Any approval, payout, plan change, or wallet edit will appear here.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                      <th className="py-3 px-6">Action</th>
                      <th className="py-3 px-4">Details</th>
                      <th className="py-3 px-6 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {filteredAdminLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-6 font-semibold text-slate-900 whitespace-nowrap">
                          {log.action}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">{log.detail}</td>
                        <td className="py-3 px-6 text-right text-xs font-mono text-slate-500 whitespace-nowrap">
                          {log.timestamp}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {section === 'ledger' && (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">All Transactions Ledger</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Complete audit trail across deposits, withdrawals, daily yields, and admin adjustments.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportLedgerCsv}
                className="h-10 px-4 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV ({filteredLedger.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={ledgerSearch}
                  onChange={(e) => setLedgerSearch(e.target.value)}
                  placeholder="Search TXN ID, UTR, member name..."
                  className="w-full h-10 pl-9 pr-3 text-xs border border-slate-300 rounded-full"
                />
              </div>
              <select
                value={ledgerCategory}
                onChange={(e) => setLedgerCategory(e.target.value as 'all' | TxCategory)}
                className="h-10 px-3 text-xs border border-slate-300 rounded-full bg-white"
              >
                <option value="all">All Categories</option>
                <option value="deposit">Deposits</option>
                <option value="withdrawal">Withdrawals</option>
                <option value="other_income">Yield / Bonuses / Admin</option>
              </select>
              <select
                value={ledgerStatus}
                onChange={(e) => setLedgerStatus(e.target.value as 'all' | TxStatus)}
                className="h-10 px-3 text-xs border border-slate-300 rounded-full bg-white"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="success">Success</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>

          {filteredLedger.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No transactions match your current filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-6">TXN ID</th>
                    <th className="py-3 px-4">Member</th>
                    <th className="py-3 px-4">Details</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4 text-right">Date</th>
                    <th className="py-3 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredLedger.map((tx) => {
                    const member = userMap.get(tx.userId);
                    return (
                      <tr key={tx.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-6 font-mono text-xs text-slate-600">{tx.id}</td>
                        <td className="py-3 px-4 font-medium text-slate-900">
                          {member?.displayName ?? 'User'}{' '}
                          <span className="text-xs text-slate-400 font-mono">
                            ({member?.userCode})
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-xs font-semibold text-slate-800">{tx.title}</div>
                          <div className="text-[11px] font-mono text-slate-500">{tx.reference}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                              tx.status === 'success'
                                ? 'bg-emerald-50 text-emerald-700'
                                : tx.status === 'approved'
                                  ? tx.category === 'withdrawal'
                                    ? 'bg-sky-50 text-sky-700'
                                    : 'bg-emerald-50 text-emerald-700'
                                  : tx.status === 'pending'
                                    ? 'bg-amber-50 text-amber-800'
                                    : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {tx.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                          {formatINR(tx.amount)}
                        </td>
                        <td className="py-3 px-4 text-right text-xs text-slate-500 whitespace-nowrap">
                          {tx.createdAt}
                        </td>
                        <td className="py-3 px-6 text-right">
                          {tx.category === 'deposit' && (tx.status === 'approved' || tx.status === 'success') ? (
                            <button
                              type="button"
                              onClick={() => onFailTx(tx.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer shadow-xs transition-colors"
                              title="Reject this approved deposit and reverse user balance"
                            >
                              <X className="w-3 h-3" />
                              Reject / Reverse
                            </button>
                          ) : tx.status === 'pending' ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onApproveTx(tx.id)}
                                className="px-2.5 py-1 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => onFailTx(tx.id)}
                                className="px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          ) : tx.category === 'withdrawal' && tx.status === 'approved' ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onMarkSuccessTx(tx.id)}
                                className="px-2.5 py-1 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                              >
                                Success
                              </button>
                              <button
                                type="button"
                                onClick={() => onFailTx(tx.id)}
                                className="px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          ) : tx.category === 'withdrawal' && tx.status === 'success' ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onApproveTx(tx.id)}
                                className="px-2.5 py-1 rounded-full bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold cursor-pointer"
                                title="Move back to Approval"
                              >
                                Approval
                              </button>
                              <button
                                type="button"
                                onClick={() => onFailTx(tx.id)}
                                className="px-2.5 py-1 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                                title="Refund amount back to user wallet"
                              >
                                Refund
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {section === 'wallet_adjust' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleAdjustSubmit}
              className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Member Wallet Credit / Deduct
                  </h2>
                  <p className="text-xs text-slate-500">
                    Directly credit or deduct any member&apos;s Recharge or Withdrawable wallet with transaction log.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Select Member
                  </label>
                  <select
                    value={selectedAdjustUser?.id ?? ''}
                    onChange={(e) => setAdjustUserId(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm border border-slate-300 rounded-xl bg-white"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.displayName} ({u.userCode}) · +91 {u.phone}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Target Wallet
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { key: 'recharge', label: 'Recharge' },
                        { key: 'withdrawable', label: 'Withdrawable' },
                      ] as const
                    ).map((w) => (
                      <button
                        key={w.key}
                        type="button"
                        onClick={() => setAdjustWalletType(w.key)}
                        className={`h-11 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                          adjustWalletType === w.key
                            ? 'border-rose-700 bg-rose-50 text-rose-700'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Action Type
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setAdjustMode('credit')}
                      className={`h-11 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        adjustMode === 'credit'
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      + Credit Balance
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdjustMode('deduct')}
                      className={`h-11 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        adjustMode === 'deduct'
                          ? 'border-rose-700 bg-rose-50 text-rose-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      - Deduct Balance
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    value={adjustAmount}
                    onChange={(e) => setAdjustAmount(e.target.value)}
                    required
                    className="w-full h-11 px-3.5 text-sm font-mono tabular-nums border border-slate-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Reason / Remark
                  </label>
                  <input
                    type="text"
                    value={adjustNote}
                    onChange={(e) => setAdjustNote(e.target.value)}
                    placeholder="e.g. Manual UTR bonus or correction"
                    className="w-full h-11 px-3.5 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="h-11 px-6 rounded-full text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
                style={{
                  background:
                    adjustMode === 'credit'
                      ? 'linear-gradient(90deg, #059669 0%, #065f46 100%)'
                      : 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)',
                }}
              >
                <Wallet className="w-4 h-4" />
                {adjustMode === 'credit' ? 'Apply Wallet Credit' : 'Apply Wallet Deduction'}
              </button>
            </form>

            {selectedAdjustUser && (
              <aside className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit">
                <div>
                  <div className="text-xs font-semibold text-slate-500">Selected Member Snapshot</div>
                  <div className="text-base font-bold text-slate-900 mt-1">
                    {selectedAdjustUser.displayName}
                  </div>
                  <div className="text-xs font-mono text-slate-500">
                    {selectedAdjustUser.userCode} · +91 {selectedAdjustUser.phone}
                  </div>
                </div>
                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <div className="p-3.5 rounded-xl bg-slate-50 flex items-center justify-between">
                    <span className="text-xs text-slate-600">Recharge Balance</span>
                    <span className="text-sm font-bold font-mono tabular-nums text-slate-900">
                      {formatINR(selectedAdjustUser.rechargeBalance)}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50/70 flex items-center justify-between">
                    <span className="text-xs text-emerald-800">Withdrawable Balance</span>
                    <span className="text-sm font-bold font-mono tabular-nums text-emerald-700">
                      {formatINR(selectedAdjustUser.withdrawableBalance)}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-rose-50/60 flex items-center justify-between">
                    <span className="text-xs text-rose-900">Total Income</span>
                    <span className="text-sm font-bold font-mono tabular-nums text-rose-700">
                      {formatINR(selectedAdjustUser.totalIncome)}
                    </span>
                  </div>
                </div>
              </aside>
            )}
          </div>

          {/* Zero-Fee Internal Reinvestment */}
          {selectedAdjustUser && (
            <form
              onSubmit={handleInternalReinvestSubmit}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 max-w-4xl"
            >
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-rose-700">
                    <RefreshCw className="w-3.5 h-3.5" />
                    Zero-Fee Internal Reinvestment
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mt-1">
                    Move earnings to Recharge Wallet
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-2xl">
                    Compound your orchard returns instantly by transferring funds from your withdrawable balance into your recharge wallet with zero fees.
                  </p>
                </div>
                <div className="text-xs font-mono text-slate-500">
                  Member: <strong className="text-slate-900">{selectedAdjustUser.displayName}</strong>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-xs font-semibold text-emerald-900">Withdrawable Available</div>
                  <div className="mt-1 text-xl font-bold font-mono tabular-nums text-emerald-700">
                    {formatINR(selectedAdjustUser.withdrawableBalance)}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-semibold text-slate-700">Current Recharge Balance</div>
                  <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
                    {formatINR(selectedAdjustUser.rechargeBalance)}
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Amount to Transfer (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    value={reinvestAmount}
                    onChange={(e) => {
                      setReinvestAmount(e.target.value);
                      if (reinvestError) setReinvestError('');
                    }}
                    placeholder="Enter amount"
                    className="w-full h-11 px-3.5 text-sm font-mono tabular-nums border border-slate-300 rounded-xl"
                  />
                </div>
                <button
                  type="submit"
                  className="h-11 px-6 rounded-full text-xs font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
                  style={{ background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)' }}
                >
                  <RefreshCw className="w-4 h-4" />
                  Transfer to Recharge Wallet
                </button>
              </div>
              {reinvestError && (
                <div className="text-xs font-medium text-rose-700">{reinvestError}</div>
              )}
            </form>
          )}
        </div>
      )}

      {section === 'setup' && (
        <div className="space-y-6 max-w-4xl">
          {/* Admin Click-to-Show User Panel Feature Switchboard */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-rose-700">
                  <Sparkles className="w-3.5 h-3.5" />
                  Admin Click-to-Show Controls
                </div>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">
                  User Panel Live Feature Switchboard
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Click any button below to instantly Show or Hide that section inside the User Panel.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleSalaryAll('weekly', true)}
                  className="h-8 px-3 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
                >
                  Show Weekly Salary (All)
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSalaryAll('monthly', true)}
                  className="h-8 px-3 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
                >
                  Show Monthly Salary (All)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleSalaryAll('weekly', false);
                    onToggleSalaryAll('monthly', false);
                  }}
                  className="h-8 px-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer"
                >
                  Hide Salaries
                </button>
              </div>
            </div>

            {/* Instant 1-Click Toggle Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(
                [
                  {
                    key: 'showFlashOffer',
                    label: 'Flash Offer Card (Home)',
                    desc: 'Special promo card (hidden until clicked)',
                    active: Boolean(settings.showFlashOffer),
                  },
                  {
                    key: 'showPromoPopup',
                    label: 'Live Popup Modal (Home)',
                    desc: 'Instant popup notice when users open app',
                    active: Boolean(settings.showPromoPopup),
                  },
                  {
                    key: 'showUrgentAlert',
                    label: 'Urgent Top Alert Strip',
                    desc: 'Bold top notice bar in User Home',
                    active: Boolean(settings.showUrgentAlert),
                  },
                  {
                    key: 'showEventBanner',
                    label: 'Invite Event / Contest Banner',
                    desc: 'Contest promo card linking to Team tab',
                    active: Boolean(settings.showEventBanner),
                  },
                  {
                    key: 'showCommunityCard',
                    label: 'Official Telegram & WhatsApp Card',
                    desc: 'Shows community group buttons on Home',
                    active: Boolean(settings.showCommunityCard),
                  },
                  {
                    key: 'showRechargeBonus',
                    label: 'Extra Deposit Bonus (+%)',
                    desc: 'Shows bonus on Home & Deposit + auto credits',
                    active: Boolean(settings.showRechargeBonus),
                  },
                  {
                    key: 'showLeaderboard',
                    label: 'Top Earners Leaderboard',
                    desc: 'Ranked top members card on User Home',
                    active: Boolean(settings.showLeaderboard),
                  },
                  {
                    key: 'showPayoutFeed',
                    label: 'Live Verified Payouts Feed',
                    desc: 'Shows recent paid withdrawals on User Home',
                    active: Boolean(settings.showPayoutFeed),
                  },
                  {
                    key: 'showDailyCheckIn',
                    label: 'Daily Check-In Bonus',
                    desc: 'Daily ₹ reward strip on Home',
                    active: settings.showDailyCheckIn !== false,
                  },
                  {
                    key: 'showWelcomeOffer',
                    label: 'Welcome Offer Banner',
                    desc: 'Green first-plan bonus card on Home',
                    active: settings.showWelcomeOffer !== false,
                  },
                  {
                    key: 'showGiftCode',
                    label: 'Gift Code Option',
                    desc: 'Redeem button on Home & Me tab',
                    active: settings.showGiftCode !== false,
                  },
                  {
                    key: 'showDownloadPdf',
                    label: 'Download PDF Option',
                    desc: 'Plan brochure button on Home & Me tab',
                    active: settings.showDownloadPdf !== false,
                  },
                  {
                    key: 'showPlanReferralRewards',
                    label: 'Plan Referral Milestones',
                    desc: '1st / 2nd / 3rd cards on Team tab',
                    active: settings.showPlanReferralRewards !== false,
                  },
                  {
                    key: 'showSupport',
                    label: 'Support Quick Action',
                    desc: 'Customer Support button on Home',
                    active: settings.showSupport !== false,
                  },
                  {
                    key: 'showSupportTickets',
                    label: 'Support Tickets & Live Chat',
                    desc: 'Users submit tickets & chat with Admin',
                    active: Boolean(settings.showSupportTickets),
                  },
                  {
                    key: 'showVipSystem',
                    label: 'VIP Level System (VIP 1/2/3)',
                    desc: 'VIP badges, yield bonus & tax discount',
                    active: Boolean(settings.showVipSystem),
                  },
                  {
                    key: 'showLuckySpin',
                    label: 'Daily Lucky Spin Wheel',
                    desc: 'Free daily spin wheel reward card on Home',
                    active: Boolean(settings.showLuckySpin),
                  },
                  {
                    key: 'showCustomNotifications',
                    label: 'Custom Notifications Banner',
                    desc: 'Shows Admin push alerts on User Home',
                    active: Boolean(settings.showCustomNotifications),
                  },
                  {
                    key: 'requirePlanForWithdraw',
                    label: 'Require First Plan Purchase',
                    desc: 'Blocks withdrawals ("First purchase plan") until user buys 1 plan',
                    active: settings.requirePlanForWithdraw !== false,
                  },
                  {
                    key: 'autoApproveDeposits',
                    label: 'Instant Auto-Approve Deposits',
                    desc: 'Automatically credits user Recharge Wallet on 12-digit UTR submit',
                    active: Boolean(settings.autoApproveDeposits),
                  },
                  {
                    key: 'pausePlanPurchases',
                    label: 'Pause New Plan Purchases',
                    desc: 'Temporarily stops users from buying investment plans',
                    active: Boolean(settings.pausePlanPurchases),
                  },
                  {
                    key: 'zeroWithdrawalTax',
                    label: '0% Withdrawal Tax Holiday',
                    desc: 'Temporarily sets withdrawal tax to 0% in User App',
                    active: Boolean(settings.zeroWithdrawalTax),
                  },
                  {
                    key: 'doubleCheckInBonus',
                    label: '2× Daily Check-In Bonus',
                    desc: 'Doubles the daily check-in reward in User Home',
                    active: Boolean(settings.doubleCheckInBonus),
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      ...settings,
                      [item.key]: !item.active,
                      flashOfferBadge: flashOfferBadge.trim() || settings.flashOfferBadge,
                      flashOfferTitle: flashOfferTitle.trim() || settings.flashOfferTitle,
                      flashOfferSubtitle: flashOfferSubtitle.trim(),
                      flashOfferButtonText:
                        flashOfferButtonText.trim() || settings.flashOfferButtonText,
                      promoPopupTitle: promoPopupTitle.trim() || settings.promoPopupTitle,
                      promoPopupMessage: promoPopupMessage.trim(),
                      urgentAlertText: urgentAlertText.trim(),
                      eventBannerTitle: eventBannerTitle.trim() || settings.eventBannerTitle,
                      eventBannerSubtitle: eventBannerSubtitle.trim(),
                      rechargeBonusPercent: Math.max(
                        0,
                        Math.min(100, Number(rechargeBonusPercent) || 0)
                      ),
                    })
                  }
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start justify-between gap-2.5 ${
                    item.active
                      ? 'border-emerald-300 bg-emerald-50/70'
                      : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/70'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900">{item.label}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{item.desc}</div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${
                      item.active
                        ? 'bg-emerald-700 text-white'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {item.active ? 'LIVE IN APP' : 'HIDDEN'}
                  </span>
                </button>
              ))}
            </div>

            {/* Editable Flash Offer & Live Popup Copy */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div className="p-4 rounded-2xl bg-rose-50/50 border border-rose-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-900">
                    <Flame className="w-4 h-4 text-rose-700" />
                    <span>Flash Offer Card Text</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        showFlashOffer: true,
                        flashOfferBadge: flashOfferBadge.trim() || 'LIMITED TIME FLASH OFFER',
                        flashOfferTitle: flashOfferTitle.trim() || 'Special Orchard Bonus Active!',
                        flashOfferSubtitle: flashOfferSubtitle.trim(),
                        flashOfferButtonText: flashOfferButtonText.trim() || 'View Plans',
                      })
                    }
                    className="px-3 py-1 rounded-full bg-rose-700 hover:bg-rose-800 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Show in User Panel
                  </button>
                </div>
                <input
                  type="text"
                  value={flashOfferBadge}
                  onChange={(e) => setFlashOfferBadge(e.target.value)}
                  placeholder="Badge (e.g. LIMITED TIME OFFER)"
                  className="w-full h-9 px-3 text-xs border border-slate-300 rounded-xl bg-white"
                />
                <input
                  type="text"
                  value={flashOfferTitle}
                  onChange={(e) => setFlashOfferTitle(e.target.value)}
                  placeholder="Flash Offer Title"
                  className="w-full h-9 px-3 text-xs border border-slate-300 rounded-xl bg-white"
                />
                <input
                  type="text"
                  value={flashOfferSubtitle}
                  onChange={(e) => setFlashOfferSubtitle(e.target.value)}
                  placeholder="Flash Offer Subtitle"
                  className="w-full h-9 px-3 text-xs border border-slate-300 rounded-xl bg-white"
                />
              </div>

              <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
                    <Megaphone className="w-4 h-4 text-amber-700" />
                    <span>Live Popup Modal Text</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        showPromoPopup: true,
                        promoPopupTitle: promoPopupTitle.trim() || 'Special Announcement',
                        promoPopupMessage: promoPopupMessage.trim(),
                      })
                    }
                    className="px-3 py-1 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Show Popup Now
                  </button>
                </div>
                <input
                  type="text"
                  value={promoPopupTitle}
                  onChange={(e) => setPromoPopupTitle(e.target.value)}
                  placeholder="Popup Title"
                  className="w-full h-9 px-3 text-xs border border-slate-300 rounded-xl bg-white"
                />
                <textarea
                  value={promoPopupMessage}
                  onChange={(e) => setPromoPopupMessage(e.target.value)}
                  placeholder="Popup message shown to users when enabled..."
                  rows={2}
                  className="w-full p-2.5 text-xs border border-slate-300 rounded-xl bg-white"
                />
              </div>

              {/* Urgent Alert Strip + Deposit Bonus % */}
              <div className="p-4 rounded-2xl bg-rose-50/40 border border-rose-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-900">
                    <AlertTriangle className="w-4 h-4 text-rose-700" />
                    <span>Urgent Top Alert &amp; Deposit Bonus</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          ...settings,
                          showUrgentAlert: true,
                          urgentAlertText: urgentAlertText.trim(),
                        })
                      }
                      className="px-2.5 py-1 rounded-full bg-rose-700 hover:bg-rose-800 text-white text-[10px] font-semibold cursor-pointer"
                    >
                      Show Alert
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          ...settings,
                          showRechargeBonus: true,
                          rechargeBonusPercent: Math.max(
                            1,
                            Math.min(100, Number(rechargeBonusPercent) || 5)
                          ),
                        })
                      }
                      className="px-2.5 py-1 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-semibold cursor-pointer"
                    >
                      Enable Bonus
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={urgentAlertText}
                  onChange={(e) => setUrgentAlertText(e.target.value)}
                  placeholder="Urgent notice bar text shown in User Home..."
                  className="w-full h-9 px-3 text-xs border border-slate-300 rounded-xl bg-white"
                />
                <div className="flex items-center gap-2">
                  <Percent className="w-4 h-4 text-emerald-700 shrink-0" />
                  <label className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                    Extra Deposit Bonus (%):
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={rechargeBonusPercent}
                    onChange={(e) => setRechargeBonusPercent(e.target.value)}
                    className="w-24 h-9 px-3 text-xs font-mono border border-slate-300 rounded-xl bg-white"
                  />
                </div>
              </div>

              {/* Invite Contest Event Banner */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Trophy className="w-4 h-4 text-amber-600" />
                    <span>Invite Event Banner &amp; Community</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          ...settings,
                          showEventBanner: true,
                          eventBannerTitle:
                            eventBannerTitle.trim() || 'Weekly Orchard Invite Contest Live!',
                          eventBannerSubtitle: eventBannerSubtitle.trim(),
                        })
                      }
                      className="px-2.5 py-1 rounded-full bg-rose-700 hover:bg-rose-800 text-white text-[10px] font-semibold cursor-pointer"
                    >
                      Show Event
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          ...settings,
                          showCommunityCard: true,
                        })
                      }
                      className="px-2.5 py-1 rounded-full bg-sky-700 hover:bg-sky-800 text-white text-[10px] font-semibold cursor-pointer"
                    >
                      Show Community
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={eventBannerTitle}
                  onChange={(e) => setEventBannerTitle(e.target.value)}
                  placeholder="Event Banner Title"
                  className="w-full h-9 px-3 text-xs border border-slate-300 rounded-xl bg-white"
                />
                <input
                  type="text"
                  value={eventBannerSubtitle}
                  onChange={(e) => setEventBannerSubtitle(e.target.value)}
                  placeholder="Event Banner Subtitle"
                  className="w-full h-9 px-3 text-xs border border-slate-300 rounded-xl bg-white"
                />
              </div>
            </div>

            {/* One-Click Bulk Reward Sender */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-emerald-700" />
                    <span>One-Click Bulk Reward to Members</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Credit instant ₹ bonus directly to Active Investors or All Members (updates Withdrawable Wallet + Notification).
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <select
                  value={bulkBonusTarget}
                  onChange={(e) => setBulkBonusTarget(e.target.value as 'active' | 'all')}
                  className="h-10 px-3 text-xs font-semibold border border-slate-300 rounded-xl bg-white"
                >
                  <option value="active">Active Investors Only</option>
                  <option value="all">All Members ({users.length})</option>
                </select>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={bulkBonusAmount}
                  onChange={(e) => setBulkBonusAmount(e.target.value)}
                  placeholder="Amount ₹"
                  className="h-10 px-3 text-xs font-mono border border-slate-300 rounded-xl bg-white"
                />
                <input
                  type="text"
                  value={bulkBonusNote}
                  onChange={(e) => setBulkBonusNote(e.target.value)}
                  placeholder="Bonus Title / Reason"
                  className="h-10 px-3 text-xs border border-slate-300 rounded-xl bg-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    const amt = Number(bulkBonusAmount);
                    if (Number.isFinite(amt) && amt > 0) {
                      onBulkBonus(
                        bulkBonusTarget,
                        amt,
                        bulkBonusNote.trim() || 'Admin Special Bonus'
                      );
                    }
                  }}
                  className="h-10 px-4 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Send ₹{bulkBonusAmount || '0'} Bonus
                </button>
              </div>
            </div>
          </div>

          {/* Homepage Announcement Ticker */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Homepage Announcement Ticker
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Manage the rotating notices shown on the investor Home bar
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold">
                {announcementNotices.length} Live
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={newNoticeInput}
                onChange={(e) => setNewNoticeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handlePublishNotice();
                  }
                }}
                placeholder="Add a live platform notice..."
                className="flex-1 h-11 px-3.5 text-sm border border-slate-300 rounded-xl"
              />
              <button
                type="button"
                onClick={handlePublishNotice}
                className="h-11 px-6 rounded-full text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                style={{ background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)' }}
              >
                <Send className="w-3.5 h-3.5" />
                Publish
              </button>
            </div>

            {announcementNotices.length === 0 ? (
              <div className="text-xs text-slate-400">
                No notices published yet. Add one above and tap Publish to display it on the User Home bar.
              </div>
            ) : (
              <div className="space-y-2">
                {announcementNotices.map((notice, idx) => (
                  <div
                    key={`${idx}-${notice}`}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  >
                    <span className="text-slate-800 font-medium">{notice}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveNotice(idx)}
                      className="px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3 h-3" />
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Daily Lucky Spin Rewards & Click-to-Show */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 uppercase">
                  <RotateCw className="w-3.5 h-3.5" />
                  Daily Lucky Spin Setup
                </div>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">
                  Spin Wheel Reward Slabs (₹)
                </h2>
                <p className="text-xs text-slate-500">
                  Set 6 prize amounts (₹). When an invited friend invests, their inviter automatically gets +1 Free Spin! Hidden in User Panel until you click Show below.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    showLuckySpin: !settings.showLuckySpin,
                    luckySpinRewards: spinSlots.map((s) => Math.max(1, Number(s) || 5)),
                  })
                }
                className={`h-9 px-4 rounded-full text-xs font-semibold cursor-pointer ${
                  settings.showLuckySpin
                    ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                    : 'bg-rose-700 hover:bg-rose-800 text-white'
                }`}
              >
                {settings.showLuckySpin ? 'Live in User Panel (Click to Hide)' : 'Show Lucky Spin in User Panel'}
              </button>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {spinSlots.slice(0, 6).map((val, idx) => (
                <div key={idx}>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Slot {idx + 1} (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={val}
                    onChange={(e) => {
                      const next = [...spinSlots];
                      next[idx] = e.target.value;
                      setSpinSlots(next);
                    }}
                    className="w-full h-10 px-2.5 text-xs font-mono border border-slate-300 rounded-xl bg-white"
                  />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    luckySpinRewards: spinSlots.map((s) => Math.max(1, Number(s) || 5)),
                  })
                }
                className="h-9 px-4 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Save Spin Rewards
              </button>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={spinGrantUserId || users[0]?.id || ''}
                  onChange={(e) => setSpinGrantUserId(e.target.value)}
                  className="h-9 px-3 text-xs font-semibold border border-slate-300 rounded-full bg-white"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.displayName} ({u.userCode}) · {u.luckySpinCredits ?? 0} Spins
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const targetId = spinGrantUserId || users[0]?.id;
                    if (targetId) onGrantLuckySpin(targetId, 1);
                  }}
                  className="h-9 px-4 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Give +1 Free Spin
                </button>
              </div>
            </div>
          </div>

          {/* Custom Notification Sender & Show Banner */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!notifTitle.trim() || !notifMsg.trim()) return;
              onBroadcastNotification(notifTitle.trim(), notifMsg.trim(), notifTargetUserId);
              onUpdateSettings({
                ...settings,
                showCustomNotifications: true,
              });
              setNotifTitle('');
              setNotifMsg('');
            }}
            className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 uppercase">
                  <Bell className="w-3.5 h-3.5" />
                  Custom Notification Sender
                </div>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">
                  Send Custom Alert to User Panel
                </h2>
                <p className="text-xs text-slate-500">
                  Send to All Members or 1 Member and click to display live in the User Panel.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    showCustomNotifications: !settings.showCustomNotifications,
                  })
                }
                className={`h-9 px-4 rounded-full text-xs font-semibold cursor-pointer ${
                  settings.showCustomNotifications
                    ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                }`}
              >
                {settings.showCustomNotifications
                  ? 'Home Banner LIVE (Hide)'
                  : 'Show Banner in User Panel'}
              </button>
            </div>
            <select
              value={notifTargetUserId}
              onChange={(e) => setNotifTargetUserId(e.target.value)}
              className="w-full h-10 px-3 text-xs font-semibold border border-slate-300 rounded-xl bg-white"
            >
              <option value="all">Broadcast to All Members ({users.length})</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  Only: {u.displayName} ({u.userCode})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={notifTitle}
              onChange={(e) => setNotifTitle(e.target.value)}
              placeholder="Alert Title (e.g. Weekend Bonus Credited!)"
              required
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-xl bg-white"
            />
            <textarea
              value={notifMsg}
              onChange={(e) => setNotifMsg(e.target.value)}
              placeholder="Write custom notification message..."
              rows={2}
              required
              className="w-full p-3 text-sm border border-slate-300 rounded-xl bg-white"
            />
            <button
              type="submit"
              className="h-10 px-5 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
              style={{ background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)' }}
            >
              <Send className="w-3.5 h-3.5" />
              Send &amp; Show in User Panel
            </button>
          </form>
        </div>
      )}

      {section === 'support_tickets' && (
        <div className="space-y-5 max-w-5xl">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-sky-700">
                <MessageSquareText className="w-3.5 h-3.5" />
                In-App Support Tickets &amp; Live Chat
              </div>
              <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                Member Support Tickets ({supportTickets.length})
              </h2>
              <p className="text-xs text-slate-500">
                Reply directly to members or mark tickets resolved. Hidden in User Panel until enabled.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    showSupportTickets: !settings.showSupportTickets,
                  })
                }
                className={`h-9 px-4 rounded-full text-xs font-semibold cursor-pointer ${
                  settings.showSupportTickets
                    ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                    : 'bg-rose-700 hover:bg-rose-800 text-white'
                }`}
              >
                {settings.showSupportTickets
                  ? 'Visible in User Panel (Click to Hide)'
                  : 'Show Support Tickets in User Panel'}
              </button>
              <select
                value={ticketFilter}
                onChange={(e) =>
                  setTicketFilter(e.target.value as 'all' | 'open' | 'replied' | 'resolved')
                }
                className="h-9 px-3 text-xs border border-slate-300 rounded-full bg-white"
              >
                <option value="all">All Tickets</option>
                <option value="open">Open</option>
                <option value="replied">Replied</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
          </div>

          {supportTickets.filter((t) => ticketFilter === 'all' || t.status === ticketFilter)
            .length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
              No support tickets in this filter yet.
            </div>
          ) : (
            <div className="space-y-4">
              {supportTickets
                .filter((t) => ticketFilter === 'all' || t.status === ticketFilter)
                .map((ticket) => {
                  const member = userMap.get(ticket.userId);
                  return (
                    <div
                      key={ticket.id}
                      className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-slate-900">
                              {ticket.subject}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                ticket.status === 'resolved'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : ticket.status === 'replied'
                                    ? 'bg-sky-50 text-sky-700'
                                    : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              {ticket.status}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 font-mono mt-0.5">
                            {member?.displayName ?? 'Member'} ({member?.userCode ?? ticket.userId}) ·{' '}
                            {ticket.id}
                            {ticket.referenceCode ? ` · Ref: ${ticket.referenceCode}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenUserView(ticket.userId)}
                            className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
                          >
                            Open User
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onResolveTicket(ticket.id, ticket.status !== 'resolved')
                            }
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                              ticket.status === 'resolved'
                                ? 'bg-amber-50 hover:bg-amber-100 text-amber-800'
                                : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                            }`}
                          >
                            {ticket.status === 'resolved' ? 'Reopen' : 'Mark Resolved'}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {ticket.messages.map((m) => (
                          <div
                            key={m.id}
                            className={`p-3 rounded-xl text-xs ${
                              m.sender === 'admin'
                                ? 'bg-sky-50 border border-sky-200'
                                : 'bg-slate-50 border border-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[10px] font-bold mb-0.5">
                              <span
                                className={
                                  m.sender === 'admin' ? 'text-sky-700' : 'text-rose-700'
                                }
                              >
                                {m.sender === 'admin' ? 'Admin Reply' : member?.displayName ?? 'User'}
                              </span>
                              <span className="text-slate-400 font-normal">{m.timestamp}</span>
                            </div>
                            <div className="text-slate-800">{m.text}</div>
                          </div>
                        ))}
                      </div>

                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={ticketReplies[ticket.id] ?? ''}
                          onChange={(e) =>
                            setTicketReplies((prev) => ({
                              ...prev,
                              [ticket.id]: e.target.value,
                            }))
                          }
                          placeholder="Write reply to member..."
                          className="flex-1 h-10 px-3.5 text-xs border border-slate-300 rounded-full bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const txt = (ticketReplies[ticket.id] ?? '').trim();
                            if (!txt) return;
                            onAdminReplyTicket(ticket.id, txt);
                            setTicketReplies((prev) => ({ ...prev, [ticket.id]: '' }));
                          }}
                          className="h-10 px-4 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                          style={{ background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)' }}
                        >
                          <Send className="w-3.5 h-3.5" />
                          Send Reply
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {section === 'vip_levels' && (
        <div className="space-y-6 max-w-5xl">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-700">
                  <Crown className="w-3.5 h-3.5" />
                  VIP 1 / VIP 2 / VIP 3 Level System
                </div>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                  Configure VIP Tiers &amp; Perks
                </h2>
                <p className="text-xs text-slate-500">
                  Hidden in User Panel until you click Show VIP System below.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      ...settings,
                      showVipSystem: !settings.showVipSystem,
                      vipLevels: vipDrafts,
                    })
                  }
                  className={`h-9 px-4 rounded-full text-xs font-semibold cursor-pointer ${
                    settings.showVipSystem
                      ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                      : 'bg-rose-700 hover:bg-rose-800 text-white'
                  }`}
                >
                  {settings.showVipSystem
                    ? 'VIP System LIVE (Click to Hide)'
                    : 'Show VIP System in User Panel'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      ...settings,
                      vipLevels: vipDrafts,
                    })
                  }
                  className="h-9 px-4 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save VIP Rules
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {vipDrafts.map((tier, idx) => (
                <div
                  key={tier.level}
                  className="p-4 rounded-2xl border border-amber-200 bg-amber-50/40 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-300 text-slate-950 text-xs font-bold inline-flex items-center gap-1">
                      <Crown className="w-3 h-3" />
                      VIP {tier.level}
                    </span>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Tier Title
                    </label>
                    <input
                      type="text"
                      value={tier.name}
                      onChange={(e) =>
                        setVipDrafts((prev) =>
                          prev.map((t, i) => (i === idx ? { ...t, name: e.target.value } : t))
                        )
                      }
                      className="w-full h-9 px-3 text-xs border border-slate-300 rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Min Total Deposits (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      value={tier.minDeposit}
                      onChange={(e) =>
                        setVipDrafts((prev) =>
                          prev.map((t, i) =>
                            i === idx ? { ...t, minDeposit: Math.max(0, Number(e.target.value) || 0) } : t
                          )
                        )
                      }
                      className="w-full h-9 px-3 text-xs font-mono border border-slate-300 rounded-xl bg-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Extra Yield (%)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        value={tier.extraYieldPercent}
                        onChange={(e) =>
                          setVipDrafts((prev) =>
                            prev.map((t, i) =>
                              i === idx
                                ? { ...t, extraYieldPercent: Math.max(0, Number(e.target.value) || 0) }
                                : t
                            )
                          )
                        }
                        className="w-full h-9 px-2.5 text-xs font-mono border border-slate-300 rounded-xl bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Tax Discount (%)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="50"
                        step="0.5"
                        value={tier.taxDiscountPercent}
                        onChange={(e) =>
                          setVipDrafts((prev) =>
                            prev.map((t, i) =>
                              i === idx
                                ? { ...t, taxDiscountPercent: Math.max(0, Number(e.target.value) || 0) }
                                : t
                            )
                          )
                        }
                        className="w-full h-9 px-2.5 text-xs font-mono border border-slate-300 rounded-xl bg-white"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Member VIP Tiers Overview</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-6">Member</th>
                    <th className="py-3 px-4 text-right">Total Deposits</th>
                    <th className="py-3 px-4">Current VIP Tier</th>
                    <th className="py-3 px-4">Extra Yield</th>
                    <th className="py-3 px-6 text-right">Tax Discount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {users.map((u) => {
                    const vip = getUserVipStatus(u, { ...settings, vipLevels: vipDrafts });
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-6">
                          <div className="font-semibold text-slate-900">{u.displayName}</div>
                          <div className="text-[11px] font-mono text-slate-500">{u.userCode}</div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                          {formatINR(u.totalDeposits)}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
                            {vip.name}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-emerald-700 font-semibold">
                          +{vip.extraYieldPercent}%
                        </td>
                        <td className="py-3 px-6 text-right font-mono text-rose-700 font-semibold">
                          -{vip.taxDiscountPercent}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {section === 'settings' && (
        <div className="space-y-6 max-w-4xl">
          <form
            onSubmit={handleSaveSettings}
            className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                <Settings className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  3 UPI Payment Channels, User Panel Branding, Withdrawal &amp; PDF Settings
                </h2>
                <p className="text-xs text-slate-500">
                  Configure Channel 1, Channel 2, Channel 3, User Panel Name/Background/Image, Withdrawal Time &amp; Tax, and Download PDF file.
                </p>
              </div>
            </div>

            {/* User Panel Name & Background Customizer */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Palette className="w-4 h-4 text-rose-700" />
                <span>User Panel Name, Background Color &amp; Background Image</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    User Panel Name
                  </label>
                  <input
                    type="text"
                    value={appName}
                    onChange={(e) => setAppName(e.target.value)}
                    placeholder="e.g. Global-Seafood-Alliance"
                    required
                    className="w-full h-11 px-3.5 text-sm border border-slate-300 rounded-xl bg-white"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Invitation Link Base URL
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const live =
                          typeof window !== 'undefined' && window.location?.origin
                            ? window.location.origin
                            : '';
                        setInviteLinkDomain(live);
                      }}
                      className="text-[11px] font-semibold text-sky-700 hover:underline cursor-pointer"
                    >
                      Use Live URL
                    </button>
                  </div>
                  <input
                    type="url"
                    value={inviteLinkDomain}
                    onChange={(e) => setInviteLinkDomain(e.target.value)}
                    placeholder="https://global-seafood-alliance.com"
                    className="w-full h-11 px-3.5 text-sm font-mono border border-slate-300 rounded-xl bg-white"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Base domain for invitation referral links.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    User Panel Background Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={userPanelBg.startsWith('#') && userPanelBg.length === 7 ? userPanelBg : '#f8f6f7'}
                      onChange={(e) => setUserPanelBg(e.target.value)}
                      aria-label="Pick User Panel background color"
                      className="h-11 w-14 rounded-xl border border-slate-300 bg-white p-1 cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      value={userPanelBg}
                      onChange={(e) => setUserPanelBg(e.target.value)}
                      placeholder="#f8f6f7"
                      className="w-full h-11 px-3.5 text-sm font-mono border border-slate-300 rounded-xl bg-white"
                    />
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-slate-500 font-medium">Quick Backgrounds:</span>
                {[
                  { label: 'Classic Pearl', color: '#f8f6f7' },
                  { label: 'Rose Mist', color: '#fff1f2' },
                  { label: 'Orchard Mint', color: '#f0fdf4' },
                  { label: 'Warm Gold', color: '#fefce8' },
                  { label: 'Sky Frost', color: '#f0f9ff' },
                  { label: 'Soft Lavender', color: '#f5f3ff' },
                  { label: 'Warm Sand', color: '#fafaf9' },
                ].map((preset) => (
                  <button
                    key={preset.color}
                    type="button"
                    onClick={() => setUserPanelBg(preset.color)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold border inline-flex items-center gap-1.5 cursor-pointer ${
                      userPanelBg.toLowerCase() === preset.color
                        ? 'border-rose-700 bg-rose-50 text-rose-800'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-slate-300"
                      style={{ backgroundColor: preset.color }}
                    />
                    {preset.label}
                  </button>
                ))}
              </div>

              {/* Background Image Uploader */}
              <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                  {userPanelBgImage ? (
                    <img
                      src={userPanelBgImage}
                      alt="User panel background preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-5 h-5 text-slate-400" />
                  )}
                </div>
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    User Panel Background Image URL (or Upload Image)
                  </label>
                  <input
                    type="text"
                    value={userPanelBgImage}
                    onChange={(e) => setUserPanelBgImage(e.target.value)}
                    placeholder="Optional image URL or click Upload Bg Image"
                    className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <label className="h-9 px-3.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Upload Bg Image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      void handleUploadBgImage(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
                {userPanelBgImage && (
                  <button
                    type="button"
                    onClick={() => {
                      setUserPanelBgImage('');
                      onUpdateSettings({ ...settings, userPanelBgImage: '' });
                    }}
                    className="h-9 px-3 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer"
                  >
                    Clear Image
                  </button>
                )}
              </div>

              {/* User Panel Brand Logo & Banner Images Customizer */}
              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <ImageIcon className="w-4 h-4 text-rose-700" />
                  <span>User Panel Logo &amp; Banner Images (Top Logo, Default Avatar, Home/Wallet/Team/Plans)</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(
                    [
                      {
                        field: 'appLogoUrl' as const,
                        label: 'Top Header Logo & Default Avatar',
                        value: appLogoUrl,
                        setter: setAppLogoUrl,
                      },
                      {
                        field: 'heroBannerUrl' as const,
                        label: 'Home Hero Banner Image',
                        value: heroBannerUrl,
                        setter: setHeroBannerUrl,
                      },
                      {
                        field: 'walletBannerUrl' as const,
                        label: 'Wallet & Withdraw Image',
                        value: walletBannerUrl,
                        setter: setWalletBannerUrl,
                      },
                      {
                        field: 'teamBannerUrl' as const,
                        label: 'Team Header Banner Image',
                        value: teamBannerUrl,
                        setter: setTeamBannerUrl,
                      },
                      {
                        field: 'plansBannerUrl' as const,
                        label: 'Plans Header Banner Image',
                        value: plansBannerUrl,
                        setter: setPlansBannerUrl,
                      },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.field}
                      className="p-3 rounded-xl bg-white border border-slate-200 flex items-center gap-3"
                    >
                      <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                        {item.value ? (
                          <img
                            src={item.value}
                            alt={item.label}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="text-[11px] font-bold text-slate-800 truncate">
                          {item.label}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={item.value}
                            onChange={(e) => item.setter(e.target.value)}
                            placeholder="Image URL or Upload"
                            className="flex-1 min-w-0 h-8 px-2.5 text-[11px] border border-slate-300 rounded-lg bg-white"
                          />
                          <label className="h-8 px-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0">
                            <Upload className="w-3 h-3" />
                            Upload
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                void handleUploadUserPanelAsset(item.field, e.target.files?.[0]);
                                e.target.value = '';
                              }}
                            />
                          </label>
                          {item.value && (
                            <button
                              type="button"
                              onClick={() => {
                                item.setter('');
                                onUpdateSettings({ ...settings, [item.field]: '' });
                              }}
                              className="h-8 px-2.5 rounded-full bg-rose-50 text-rose-700 text-[11px] font-semibold cursor-pointer shrink-0"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 3 UPI Recharge Channels */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <QrCode className="w-4 h-4 text-rose-700" />
                <span>Recharge UPI Channels (Channel 1, Channel 2, Channel 3)</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {upiChannels.map((ch, idx) => (
                  <div
                    key={ch.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-700 text-white text-xs font-bold">
                        {ch.label}
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium">
                        {ch.scannerUrl ? 'Custom Scanner' : 'Auto QR'}
                      </span>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Deposit UPI ID
                      </label>
                      <input
                        type="text"
                        value={ch.upiId}
                        onChange={(e) => handleChannelChange(idx, 'upiId', e.target.value)}
                        placeholder="name@upi"
                        required
                        className="w-full h-10 px-3 text-xs font-mono border border-slate-300 rounded-xl bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Display Name
                      </label>
                      <input
                        type="text"
                        value={ch.displayName}
                        onChange={(e) => handleChannelChange(idx, 'displayName', e.target.value)}
                        placeholder={`FruitGo Pay ${idx + 1}`}
                        required
                        className="w-full h-10 px-3 text-xs border border-slate-300 rounded-xl bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        UPI Scanner (QR Image URL or Upload)
                      </label>
                      <input
                        type="text"
                        value={ch.scannerUrl ?? ''}
                        onChange={(e) => handleChannelChange(idx, 'scannerUrl', e.target.value)}
                        placeholder="Optional QR image URL"
                        className="w-full h-9 px-3 text-[11px] border border-slate-300 rounded-xl bg-white mb-2"
                      />
                      <div className="flex items-center gap-2">
                        <label className="flex-1 h-9 px-3 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          Upload Scanner QR
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              void handleUploadChannelScanner(idx, e.target.files?.[0]);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {ch.scannerUrl && (
                          <button
                            type="button"
                            onClick={() => handleChannelChange(idx, 'scannerUrl', '')}
                            className="h-9 px-3 rounded-full bg-rose-50 text-rose-700 text-[11px] font-semibold cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      {ch.scannerUrl && (
                        <div className="mt-2 p-2 rounded-xl bg-white border border-slate-200 flex justify-center">
                          <img
                            src={ch.scannerUrl}
                            alt={`${ch.label} Scanner Preview`}
                            className="w-24 h-24 object-contain"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Admin Panel Login Credentials */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Lock className="w-4 h-4 text-rose-700" />
                <span>Admin Panel Login System Credentials</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Admin Username
                  </label>
                  <input
                    type="text"
                    value={adminUsername}
                    onChange={(e) => setAdminUsername(e.target.value)}
                    required
                    className="w-full h-10 px-3.5 text-sm font-mono border border-slate-300 rounded-xl bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Admin Password
                  </label>
                  <input
                    type="text"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    required
                    className="w-full h-10 px-3.5 text-sm font-mono border border-slate-300 rounded-xl bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="hidden">
                <input type="text" value={upiId} onChange={(e) => setUpiId(e.target.value)} />
                <input
                  type="text"
                  value={upiMerchantName}
                  onChange={(e) => setUpiMerchantName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Support WhatsApp Number
                </label>
                <input
                  type="text"
                  value={supportWhatsapp}
                  onChange={(e) => setSupportWhatsapp(e.target.value)}
                  placeholder="+91 90000 00000"
                  required
                  className="w-full h-11 px-3.5 text-sm font-mono border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5 text-sky-600" />
                  Telegram Customer Service
                </label>
                <input
                  type="text"
                  value={telegramSupport}
                  onChange={(e) => setTelegramSupport(e.target.value)}
                  placeholder="https://t.me/fruitgo_support"
                  required
                  className="w-full h-11 px-3.5 text-sm font-mono border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5 text-sky-600" />
                  Telegram Channel
                </label>
                <input
                  type="text"
                  value={telegramChannel}
                  onChange={(e) => setTelegramChannel(e.target.value)}
                  placeholder="https://t.me/fruitgo_official"
                  required
                  className="w-full h-11 px-3.5 text-sm font-mono border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Withdrawal Time (Shown to Users)
                </label>
                <input
                  type="text"
                  value={withdrawalTime}
                  onChange={(e) => setWithdrawalTime(e.target.value)}
                  placeholder="10:00 AM – 06:00 PM IST (Mon–Sat)"
                  required
                  className="w-full h-11 px-3.5 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Withdrawal Tax (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    step="0.5"
                    value={withdrawalFeePercent}
                    onChange={(e) => setWithdrawalFeePercent(e.target.value)}
                    required
                    className="w-full h-11 px-3.5 text-sm font-mono tabular-nums border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Min Withdraw (₹)
                  </label>
                  <input
                    type="number"
                    min="10"
                    step="1"
                    value={minWithdrawal}
                    onChange={(e) => setMinWithdrawal(e.target.value)}
                    required
                    className="w-full h-11 px-3.5 text-sm font-mono tabular-nums border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  First-Plan Invite / Welcome Bonus (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={welcomeBonus}
                  onChange={(e) => setWelcomeBonus(e.target.value)}
                  required
                  className="w-full h-11 px-3.5 text-sm font-mono tabular-nums border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Lvl B (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    step="0.5"
                    value={levelBPercent}
                    onChange={(e) => setLevelBPercent(e.target.value)}
                    required
                    className="w-full h-11 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Lvl C (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    step="0.5"
                    value={levelCPercent}
                    onChange={(e) => setLevelCPercent(e.target.value)}
                    required
                    className="w-full h-11 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Lvl D (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    step="0.5"
                    value={levelDPercent}
                    onChange={(e) => setLevelDPercent(e.target.value)}
                    required
                    className="w-full h-11 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Daily Check-In Bonus (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={dailyCheckInReward}
                  onChange={(e) => setDailyCheckInReward(e.target.value)}
                  required
                  className="w-full h-11 px-3.5 text-sm font-mono tabular-nums border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Weekly Salary (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={weeklySalaryAmount}
                    onChange={(e) => setWeeklySalaryAmount(e.target.value)}
                    required
                    className="w-full h-11 px-3.5 text-sm font-mono tabular-nums border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Weekly Invite Target
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={weeklySalaryTarget}
                    onChange={(e) => setWeeklySalaryTarget(e.target.value)}
                    required
                    className="w-full h-11 px-3.5 text-sm font-mono tabular-nums border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Monthly Salary (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={monthlySalaryAmount}
                    onChange={(e) => setMonthlySalaryAmount(e.target.value)}
                    required
                    className="w-full h-11 px-3.5 text-sm font-mono tabular-nums border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Monthly Invite Target
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={monthlySalaryTarget}
                    onChange={(e) => setMonthlySalaryTarget(e.target.value)}
                    required
                    className="w-full h-11 px-3.5 text-sm font-mono tabular-nums border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              {/* Download PDF Upload inside Settings */}
              <div className="sm:col-span-2 p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-rose-700" />
                    User Panel Download PDF File
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {customPlanPdfName
                      ? `Uploaded file: ${customPlanPdfName}`
                      : 'Upload a custom PDF file here, or leave empty to auto-generate the live Plan PDF brochure.'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="h-9 px-3.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {customPlanPdfDataUrl ? 'Replace PDF' : 'Upload PDF'}
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      className="hidden"
                      onChange={(e) => {
                        handleUploadPdfFile(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {customPlanPdfDataUrl && (
                    <button
                      type="button"
                      onClick={handleClearCustomPdf}
                      className="h-9 px-3 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer"
                    >
                      Clear PDF
                    </button>
                  )}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  PDF Plan Guide Note
                </label>
                <input
                  type="text"
                  value={pdfGuideNote}
                  onChange={(e) => setPdfGuideNote(e.target.value)}
                  placeholder="Footer note included in downloaded Global-Seafood-Alliance PDF Plan Guide"
                  className="w-full h-11 px-3.5 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={maintenanceMode}
                    onChange={(e) => setMaintenanceMode(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-rose-700"
                  />
                  <div>
                    <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      Maintenance Mode
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Pause new plan purchases &amp; withdrawals across User App.
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requireKycForWithdraw}
                    onChange={(e) => setRequireKycForWithdraw(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-rose-700"
                  />
                  <div>
                    <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                      Require Verified KYC for Withdrawals
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Members must get Admin KYC approval before requesting payouts.
                    </div>
                  </div>
                </label>
              </div>
            </div>

            <button
              type="submit"
              className="h-11 px-6 rounded-full text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
              style={{ background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)' }}
            >
              <Check className="w-4 h-4" />
              Save Platform Settings
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
