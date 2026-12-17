import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  Calendar,
  ChevronRight,
  Crown,
  Download,
  FileText,
  Flame,
  Gift,
  Headphones,
  Megaphone,
  MessageCircle,
  MessageSquareText,
  Percent,
  RotateCw,
  Send,
  Sparkles,
  TrendingUp,
  Trophy,
  UserPlus,
  X,
} from 'lucide-react';
import { FRUITGO_ASSETS } from '../../data/initialData';
import { AppNotification, AppSubPage, MainTab, SiteSettings, UserAccount } from '../../types';
import { addDaysISO, formatINR, todayISO } from '../../utils/format';
import { getUserVipStatus } from '../../utils/vip';
import { FruitGoLogoMark } from '../FruitVisuals';

interface HomeTabProps {
  user: UserAccount;
  settings: SiteSettings;
  unreadNotifications: number;
  latestNotification?: AppNotification;
  openTicketsCount?: number;
  directInvitesCount: number;
  totalProductsValue: number;
  todayIncome?: number;
  pendingWeeklySalary?: boolean;
  pendingMonthlySalary?: boolean;
  leaderboardEntries?: Array<{ id: string; name: string; userCode: string; totalIncome: number }>;
  recentPayouts?: Array<{ id: string; userCode: string; amount: number; createdAt: string }>;
  onNavigateTab: (tab: MainTab) => void;
  onOpenSubPage: (page: AppSubPage) => void;
  onDownloadPdf: () => void;
  onDailyCheckIn: () => void;
  onPlayLuckySpin: (rewardAmount: number) => void;
  onClaimSalary: (period: 'weekly' | 'monthly') => void;
  onShowToast: (msg: string) => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  user,
  settings,
  unreadNotifications,
  latestNotification,
  openTicketsCount = 0,
  directInvitesCount,
  totalProductsValue,
  todayIncome = 0,
  pendingWeeklySalary = false,
  pendingMonthlySalary = false,
  leaderboardEntries = [],
  recentPayouts = [],
  onNavigateTab,
  onOpenSubPage,
  onDownloadPdf,
  onDailyCheckIn,
  onPlayLuckySpin,
  onClaimSalary,
  onShowToast,
}) => {
  const availableBalance = user.rechargeBalance + user.withdrawableBalance;
  const checkedInToday = user.lastCheckInDate === todayISO();
  const availableSpins = Math.max(0, user.luckySpinCredits ?? 0);
  const brandName = settings.appName?.trim() || 'Global-Seafood-Alliance';
  const vipStatus = useMemo(() => getUserVipStatus(user, settings), [user, settings]);
  const spinRewards = useMemo(() => {
    const arr = (settings.luckySpinRewards ?? [5, 10, 15, 25, 50, 100])
      .map((n) => Math.max(1, Number(n) || 5))
      .slice(0, 6);
    while (arr.length < 6) arr.push(10);
    return arr;
  }, [settings.luckySpinRewards]);

  const notices = useMemo(() => {
    const list = (settings.announcementNotices ?? []).map((n) => n.trim()).filter(Boolean);
    if (list.length > 0) return list;
    return settings.announcementText.trim() ? [settings.announcementText.trim()] : [];
  }, [settings.announcementNotices, settings.announcementText]);

  const [noticeIdx, setNoticeIdx] = useState(0);
  const [popupDismissed, setPopupDismissed] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [wheelRotation, setWheelRotation] = useState(0);
  const [lastSpinWon, setLastSpinWon] = useState<number | null>(null);
  const [renderNow] = useState(() => Date.now());

  const dayMs = 24 * 60 * 60 * 1000;
  const weeklyCooldownDays = useMemo(() => {
    if (!user.lastWeeklySalaryDate) return 0;
    const elapsed = renderNow - Date.parse(user.lastWeeklySalaryDate);
    if (!Number.isFinite(elapsed) || elapsed >= 7 * dayMs) return 0;
    return Math.max(1, Math.ceil((7 * dayMs - elapsed) / dayMs));
  }, [user.lastWeeklySalaryDate, renderNow, dayMs]);

  const monthlyCooldownDays = useMemo(() => {
    if (!user.lastMonthlySalaryDate) return 0;
    const elapsed = renderNow - Date.parse(user.lastMonthlySalaryDate);
    if (!Number.isFinite(elapsed) || elapsed >= 30 * dayMs) return 0;
    return Math.max(1, Math.ceil((30 * dayMs - elapsed) / dayMs));
  }, [user.lastMonthlySalaryDate, renderNow, dayMs]);

  const weeklyTargetMet = directInvitesCount >= settings.weeklySalaryTarget;
  const monthlyTargetMet = directInvitesCount >= settings.monthlySalaryTarget;

  useEffect(() => {
    setPopupDismissed(false);
  }, [settings.showPromoPopup, settings.promoPopupTitle, settings.promoPopupMessage]);

  useEffect(() => {
    if (notices.length <= 1) {
      setNoticeIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setNoticeIdx((prev) => (prev + 1) % notices.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [notices.length]);

  const activeNotice = notices[noticeIdx % Math.max(1, notices.length)] ?? '';

  const buildExternalHref = (raw: string, type: 'tg' | 'wa') => {
    const val = raw.trim();
    if (!val) return '#';
    if (val.startsWith('http://') || val.startsWith('https://')) return val;
    if (type === 'tg') {
      return `https://t.me/${val.replace(/^@/, '')}`;
    }
    const digits = val.replace(/\D/g, '');
    const waDigits =
      digits.length === 10
        ? `91${digits}`
        : digits.length === 11 && digits.startsWith('0')
          ? `91${digits.slice(1)}`
          : digits;
    return `https://wa.me/${waDigits}`;
  };

  const handleSpinWheel = () => {
    if (isSpinning || availableSpins <= 0) return;
    const winIdx = Math.floor(Math.random() * spinRewards.length);
    const sliceAngle = 360 / spinRewards.length;
    const targetSectorAngle = 360 - (winIdx * sliceAngle + sliceAngle / 2);
    const nextRotation = wheelRotation + 360 * 5 + targetSectorAngle - (wheelRotation % 360);
    setWheelRotation(nextRotation);
    setIsSpinning(true);
    const wonAmount = spinRewards[winIdx];
    window.setTimeout(() => {
      setIsSpinning(false);
      setLastSpinWon(wonAmount);
      onPlayLuckySpin(wonAmount);
    }, 2400);
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Admin Click-to-Show Promo Popup Modal */}
      {settings.showPromoPopup && !popupDismissed && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl border border-amber-200">
            <div
              className="px-5 py-4 text-white flex items-center justify-between"
              style={{
                background: 'linear-gradient(135deg, #d91c2b 0%, #8b0c22 60%, #4a0413 100%)',
              }}
            >
              <div className="flex items-center gap-2 font-bold text-base">
                <Megaphone className="w-5 h-5 text-amber-300" />
                <span>{settings.promoPopupTitle?.trim() || 'Special Announcement'}</span>
              </div>
              <button
                type="button"
                onClick={() => setPopupDismissed(true)}
                aria-label="Close popup"
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-center">
              <p className="text-sm text-slate-700 leading-relaxed">
                {settings.promoPopupMessage?.trim() ||
                  'Exclusive rewards & fast UPI recharge bonus live now.'}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setPopupDismissed(true);
                    onNavigateTab('plans');
                  }}
                  className="h-10 rounded-full text-xs font-semibold text-white cursor-pointer"
                  style={{ background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)' }}
                >
                  View Plans
                </button>
                <button
                  type="button"
                  onClick={() => setPopupDismissed(true)}
                  className="h-10 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Top Crimson Brand Header */}
      <div
        className="px-4 sm:px-6 pt-4 pb-6 text-white rounded-b-[28px]"
        style={{
          background: 'linear-gradient(135deg, #d91c2b 0%, #9b0f21 55%, #4a0413 100%)',
        }}
      >
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2.5">
              {settings.appLogoUrl?.trim() ? (
                <img
                  src={settings.appLogoUrl.trim()}
                  alt={brandName}
                  className="w-9 h-9 rounded-full object-cover bg-white p-0.5 border border-amber-300 shrink-0"
                />
              ) : (
                <FruitGoLogoMark className="w-9 h-9 shrink-0" />
              )}
              <span className="text-2xl font-bold tracking-tight">
                {brandName === 'FruitGo' ? (
                  <>
                    Fruit<span className="text-amber-300">Go</span>
                  </>
                ) : (
                  <span className="text-white">{brandName}</span>
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onOpenSubPage('notifications')}
              aria-label="Open notifications"
              className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/15 hover:bg-white/25 transition-colors cursor-pointer"
            >
              <Bell className="w-5 h-5 text-white" />
              {unreadNotifications > 0 && (
                <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-amber-300 ring-2 ring-[#9b0f21]" />
              )}
            </button>
          </div>

          {/* Hero Orchard Banner */}
          <div className="relative rounded-2xl overflow-hidden border border-white/15 shadow-lg bg-slate-900">
            <img
              src={settings.heroBannerUrl?.trim() || FRUITGO_ASSETS.heroBanner}
              alt={`Fresh harvest with ${brandName}`}
              referrerPolicy="no-referrer"
              className="w-full h-44 sm:h-56 lg:h-64 object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/40 to-transparent flex flex-col justify-center p-5 sm:p-8">
              <div className="text-2xl sm:text-3xl font-extrabold italic tracking-tight text-white">
                {brandName === 'FruitGo' ? (
                  <>
                    Fruit<span className="text-amber-300">go</span>
                  </>
                ) : (
                  <span className="text-white">{brandName}</span>
                )}
              </div>
              <div className="text-xs sm:text-sm italic text-white/95 mt-0.5">
                Grow Together...
              </div>
              <div className="mt-3 inline-block max-w-[230px] bg-amber-300 text-slate-950 text-xs font-bold px-3 py-1.5 rounded-lg leading-tight shadow">
                Smart Earning With {brandName}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-4">
        {settings.maintenanceMode && (
          <div className="rounded-2xl bg-amber-100 border border-amber-300 px-4 py-3 text-xs font-semibold text-amber-950">
            Scheduled Maintenance Active: New plan purchases &amp; withdrawals are temporarily paused by Admin.
          </div>
        )}

        {user.isBlocked && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-800">
            Account Restricted: Your account is temporarily paused by Admin. Contact Customer Support for assistance.
          </div>
        )}

        {settings.showUrgentAlert && settings.urgentAlertText?.trim() && (
          <div className="rounded-2xl bg-rose-700 text-white px-4 py-3 flex items-center gap-2.5 text-xs shadow-sm">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
            <div className="min-w-0 flex-1 leading-snug">
              <span className="font-bold uppercase tracking-wider text-amber-300 mr-1.5">
                Notice:
              </span>
              <span className="font-medium">{settings.urgentAlertText.trim()}</span>
            </div>
          </div>
        )}

        {activeNotice && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200/80 px-4 py-2.5 flex items-center justify-between gap-2.5 text-xs text-amber-950">
            <div className="flex items-center gap-2.5 min-w-0">
              <Bell className="w-4 h-4 text-amber-700 shrink-0" />
              <span className="font-medium leading-snug">{activeNotice}</span>
            </div>
            {notices.length > 1 && (
              <span className="text-[10px] font-mono text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full shrink-0">
                {(noticeIdx % notices.length) + 1}/{notices.length}
              </span>
            )}
          </div>
        )}

        {/* Admin Click-to-Show Custom Notification Banner */}
        {settings.showCustomNotifications && latestNotification && (
          <div className="bg-white border border-rose-200 rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-900 truncate">
                    {latestNotification.title}
                  </span>
                  {unreadNotifications > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-700 text-white text-[10px] font-bold">
                      {unreadNotifications} New
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                  {latestNotification.message}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenSubPage('notifications')}
              className="px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              View All
            </button>
          </div>
        )}

        {/* Crimson Welcome Back Wallet Summary Card */}
        <div
          className="rounded-2xl overflow-hidden text-white shadow-md border-b-2 border-amber-300"
          style={{
            background: 'linear-gradient(135deg, #c8102e 0%, #8b0c22 55%, #4a0413 100%)',
          }}
        >
          <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="relative shrink-0">
                <div className="w-14 h-14 rounded-full bg-white p-0.5 border-2 border-amber-300 flex items-center justify-center overflow-hidden">
                  {user.avatarUrl || settings.appLogoUrl?.trim() ? (
                    <img
                      src={user.avatarUrl || settings.appLogoUrl?.trim()}
                      alt={user.displayName}
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <FruitGoLogoMark className="w-full h-full p-0.5" />
                  )}
                </div>
                <span className="absolute -top-2 left-1/2 -translate-x-1/2 text-amber-300 text-xs font-bold">
                  ★
                </span>
              </div>
              <div>
                <div className="text-xs text-white/90 font-medium">Welcome back,</div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xl font-bold text-amber-300 leading-tight">
                    {user.displayName}
                  </span>
                  {settings.showVipSystem && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-300 text-slate-950 text-[10px] font-extrabold">
                      <Crown className="w-3 h-3" />
                      VIP {vipStatus.level}
                    </span>
                  )}
                </div>
                <div className="text-[11px] italic text-white/80 mt-0.5">
                  Keep Growing with {brandName}...
                </div>
              </div>
            </div>

            <div className="pl-4 border-l border-white/25 text-right sm:text-left">
              <div className="text-xs text-white/85">Available Balance</div>
              <div className="mt-0.5 flex items-center gap-3">
                <span className="text-2xl font-bold font-mono tabular-nums text-white">
                  {formatINR(availableBalance)}
                </span>
                <TrendingUp className="w-5 h-5 text-amber-300 shrink-0" />
              </div>
            </div>
          </div>

          <div className="bg-black/25 px-4 py-3 grid grid-cols-3 gap-2.5 text-center text-[11px] font-mono tabular-nums">
            <div className="rounded-lg bg-white/10 px-2 py-1.5">
              <div className="text-white/75 font-sans text-[10px]">Withdraw Balance</div>
              <div className="text-amber-300 font-bold mt-0.5">{formatINR(user.withdrawableBalance)}</div>
            </div>
            <div className="rounded-lg bg-white/10 px-2 py-1.5">
              <div className="text-white/75 font-sans text-[10px]">Today Income</div>
              <div className="text-amber-300 font-bold mt-0.5">{formatINR(todayIncome)}</div>
            </div>
            <div className="rounded-lg bg-white/10 px-2 py-1.5">
              <div className="text-white/75 font-sans text-[10px]">Recharge Balance</div>
              <div className="text-amber-300 font-bold mt-0.5">{formatINR(user.rechargeBalance)}</div>
            </div>
            <div className="rounded-lg bg-white/10 px-2 py-1.5">
              <div className="text-white/75 font-sans text-[10px]">Team Income</div>
              <div className="text-amber-300 font-bold mt-0.5">{formatINR(user.teamIncome)}</div>
            </div>
            <div className="rounded-lg bg-white/10 px-2 py-1.5">
              <div className="text-white/75 font-sans text-[10px]">Total Products</div>
              <div className="text-amber-300 font-bold mt-0.5">{formatINR(totalProductsValue)}</div>
            </div>
            <div className="rounded-lg bg-white/10 px-2 py-1.5">
              <div className="text-white/75 font-sans text-[10px]">Total Income</div>
              <div className="text-amber-300 font-bold mt-0.5">{formatINR(user.totalIncome)}</div>
            </div>
          </div>
        </div>

        {/* Quick Action Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
          {settings.showDownloadPdf !== false && (
            <button
              type="button"
              onClick={onDownloadPdf}
              className="bg-white border border-slate-200 hover:border-rose-200 rounded-2xl p-3 sm:p-4 flex flex-col items-center text-center gap-2 transition-colors cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <div className="flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-slate-800 leading-tight">
                <span>Download PDF</span>
                <ChevronRight className="w-3.5 h-3.5 text-rose-700 shrink-0 hidden sm:inline" />
              </div>
            </button>
          )}

          {settings.showGiftCode !== false && (
            <button
              type="button"
              onClick={() => onOpenSubPage('gift_code')}
              className="bg-white border border-slate-200 hover:border-rose-200 rounded-2xl p-3 sm:p-4 flex flex-col items-center text-center gap-2 transition-colors cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
                <Gift className="w-5 h-5" />
              </div>
              <div className="flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-slate-800 leading-tight">
                <span>Gift Code</span>
                <ChevronRight className="w-3.5 h-3.5 text-rose-700 shrink-0 hidden sm:inline" />
              </div>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              onShowToast(`Add ${brandName} to your Home Screen from browser menu for quick app access.`)
            }
            className="bg-white border border-slate-200 hover:border-rose-200 rounded-2xl p-3 sm:p-4 flex flex-col items-center text-center gap-2 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
              <Download className="w-5 h-5" />
            </div>
            <div className="flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-slate-800 leading-tight">
              <span>Get App</span>
              <ChevronRight className="w-3.5 h-3.5 text-rose-700 shrink-0 hidden sm:inline" />
            </div>
          </button>

          {settings.showSupport !== false && (
            <button
              type="button"
              onClick={() => onOpenSubPage('support')}
              className="bg-white border border-slate-200 hover:border-rose-200 rounded-2xl p-3 sm:p-4 flex flex-col items-center text-center gap-2 transition-colors cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
                <Headphones className="w-5 h-5" />
              </div>
              <div className="flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-slate-800 leading-tight">
                <span>Support</span>
                <ChevronRight className="w-3.5 h-3.5 text-rose-700 shrink-0 hidden sm:inline" />
              </div>
            </button>
          )}
        </div>

        {/* Admin Click-to-Show Flash Offer Card */}
        {settings.showFlashOffer && (
          <div
            className="rounded-2xl p-4 sm:p-5 text-white flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 border border-amber-300/60 shadow-md"
            style={{
              background: 'linear-gradient(135deg, #9b0f21 0%, #c8102e 55%, #b45309 100%)',
            }}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-full bg-amber-300 text-rose-950 flex items-center justify-center shrink-0">
                <Flame className="w-5 h-5" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1 text-[11px] font-bold tracking-wide text-amber-300 uppercase">
                  <Sparkles className="w-3.5 h-3.5" />
                  {settings.flashOfferBadge?.trim() || 'LIMITED TIME FLASH OFFER'}
                </div>
                <div className="text-base sm:text-lg font-bold leading-snug mt-0.5">
                  {settings.flashOfferTitle?.trim() || 'Special Orchard Bonus Active!'}
                </div>
                <p className="text-xs text-rose-100 mt-0.5">
                  {settings.flashOfferSubtitle?.trim() ||
                    'Upgrade or invite today to unlock extra daily earnings and instant referral rewards.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('plans')}
              className="px-4 py-2 rounded-full bg-amber-300 hover:bg-amber-200 text-slate-950 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {settings.flashOfferButtonText?.trim() || 'View Plans'}
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Admin Click-to-Show Extra Deposit Bonus Card */}
        {settings.showRechargeBonus && (settings.rechargeBonusPercent ?? 0) > 0 && (
          <div className="rounded-2xl p-4 bg-gradient-to-r from-emerald-900 via-emerald-800 to-emerald-700 text-white flex items-center justify-between gap-3 border border-emerald-400/40 shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-300 text-emerald-950 flex items-center justify-center shrink-0">
                <Percent className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold uppercase tracking-wide text-amber-300">
                  Limited Time Deposit Bonus
                </div>
                <div className="text-sm font-bold leading-snug">
                  Get +{settings.rechargeBonusPercent}% Extra on Every Recharge!
                </div>
                <div className="text-[11px] text-emerald-100">
                  Credited automatically to your Recharge Wallet on approval.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenSubPage('deposit')}
              className="px-4 py-2 rounded-full bg-amber-300 hover:bg-amber-200 text-emerald-950 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Recharge Now
            </button>
          </div>
        )}

        {/* Daily Check-In Strip */}
        {settings.showDailyCheckIn !== false && settings.dailyCheckInReward > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">Daily Check-In Bonus</div>
                <div className="text-xs text-slate-500 font-mono tabular-nums">
                  Claim ₹{settings.dailyCheckInReward} every day to your withdrawable wallet
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={checkedInToday}
              onClick={onDailyCheckIn}
              className={`min-h-[40px] px-4 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                checkedInToday
                  ? 'bg-slate-100 text-slate-500 cursor-not-allowed'
                  : 'text-white cursor-pointer'
              }`}
              style={
                !checkedInToday
                  ? { background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)' }
                  : undefined
              }
            >
              {checkedInToday ? 'Claimed Today' : `Claim ₹${settings.dailyCheckInReward}`}
            </button>
          </div>
        )}

        {/* Admin Click-to-Show VIP Level System Card */}
        {settings.showVipSystem && (
          <div className="bg-white border border-amber-200 rounded-2xl p-4 space-y-3 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Crown className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-bold text-slate-900">{vipStatus.name}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                      +{vipStatus.extraYieldPercent}% Daily Yield
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Withdrawal Tax Discount:{' '}
                    <strong className="text-rose-700">-{vipStatus.taxDiscountPercent}%</strong> · Total Deposit:{' '}
                    <span className="font-mono font-semibold">{formatINR(user.totalDeposits)}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenSubPage('deposit')}
                className="px-3 py-1.5 rounded-full bg-amber-300 hover:bg-amber-200 text-slate-950 text-[11px] font-bold whitespace-nowrap cursor-pointer"
              >
                {vipStatus.nextTier ? 'Upgrade VIP' : 'Max VIP'}
              </button>
            </div>
            {vipStatus.nextTier ? (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-600 font-mono tabular-nums">
                  <span>Next: {vipStatus.nextTier.name}</span>
                  <span>
                    {formatINR(vipStatus.remainingDeposit)} more to unlock (+
                    {vipStatus.nextTier.extraYieldPercent}% Yield)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-500"
                    style={{ width: `${vipStatus.progressPercent}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="text-[11px] font-semibold text-emerald-700">
                Top Royal VIP tier unlocked! Enjoy maximum daily yield &amp; lowest withdrawal tax.
              </div>
            )}
          </div>
        )}

        {/* Admin Click-to-Show Daily Lucky Spin Wheel */}
        {settings.showLuckySpin && (
          <div className="bg-white border border-rose-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                  <RotateCw className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">Daily Lucky Spin</div>
                  <div className="text-xs text-slate-500">
                    Invite a friend who invests to earn +1 Free Spin · Win up to ₹{Math.max(...spinRewards)}
                  </div>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${
                  availableSpins > 0
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {availableSpins > 0
                  ? `${availableSpins} Free Spin${availableSpins > 1 ? 's' : ''} Ready`
                  : '0 Spins Left'}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div className="relative w-44 h-44 shrink-0">
                <div
                  aria-hidden="true"
                  className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[8px] border-r-[8px] border-t-[14px] border-l-transparent border-r-transparent border-t-slate-900"
                />
                <svg
                  viewBox="0 0 200 200"
                  className="w-full h-full rounded-full shadow-md border-4 border-amber-300"
                  style={{
                    transform: `rotate(${wheelRotation}deg)`,
                    transition: 'transform 2.4s cubic-bezier(0.17, 0.67, 0.12, 0.99)',
                  }}
                >
                  {spinRewards.map((amt, i) => {
                    const colors = ['#dc2626', '#f59e0b', '#9b0f21', '#059669', '#be123c', '#d97706'];
                    const startDeg = i * 60 - 90;
                    const endDeg = startDeg + 60;
                    const rad = (d: number) => (d * Math.PI) / 180;
                    const x1 = 100 + 100 * Math.cos(rad(startDeg));
                    const y1 = 100 + 100 * Math.sin(rad(startDeg));
                    const x2 = 100 + 100 * Math.cos(rad(endDeg));
                    const y2 = 100 + 100 * Math.sin(rad(endDeg));
                    const midDeg = startDeg + 30;
                    const tx = 100 + 62 * Math.cos(rad(midDeg));
                    const ty = 100 + 62 * Math.sin(rad(midDeg));
                    return (
                      <g key={i}>
                        <path
                          d={`M100,100 L${x1},${y1} A100,100 0 0,1 ${x2},${y2} Z`}
                          fill={colors[i % colors.length]}
                          stroke="#ffffff"
                          strokeWidth="2"
                        />
                        <text
                          x={tx}
                          y={ty}
                          fill="#ffffff"
                          fontSize="14"
                          fontWeight="bold"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          transform={`rotate(${midDeg + 90}, ${tx}, ${ty})`}
                        >
                          ₹{amt}
                        </text>
                      </g>
                    );
                  })}
                  <circle cx="100" cy="100" r="18" fill="#ffffff" stroke="#f59e0b" strokeWidth="3" />
                </svg>
              </div>

              <div className="flex-1 w-full space-y-3 text-center sm:text-left">
                <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono">
                  {spinRewards.map((amt, i) => (
                    <div
                      key={i}
                      className="px-2 py-1 rounded-lg bg-rose-50 border border-rose-100 font-bold text-rose-800 text-center"
                    >
                      ₹{amt}
                    </div>
                  ))}
                </div>
                {lastSpinWon !== null && (
                  <div className="text-xs font-bold text-emerald-700">
                    Congratulations! You won ₹{lastSpinWon} in your Withdrawable Wallet!
                  </div>
                )}
                {availableSpins > 0 || isSpinning ? (
                  <button
                    type="button"
                    disabled={isSpinning}
                    onClick={handleSpinWheel}
                    className={`w-full h-11 rounded-full text-xs font-bold inline-flex items-center justify-center gap-2 transition-all ${
                      isSpinning
                        ? 'bg-slate-100 text-slate-500 cursor-not-allowed'
                        : 'text-white shadow-sm cursor-pointer'
                    }`}
                    style={
                      !isSpinning
                        ? { background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)' }
                        : undefined
                    }
                  >
                    <RotateCw className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
                    {isSpinning
                      ? 'Spinning Wheel...'
                      : `Spin & Win Instant Cash (${availableSpins} Left)`}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('team')}
                    className="w-full h-11 rounded-full text-xs font-bold inline-flex items-center justify-center gap-2 text-white shadow-sm cursor-pointer"
                    style={{ background: 'linear-gradient(90deg, #059669 0%, #065f46 100%)' }}
                  >
                    <UserPlus className="w-4 h-4" />
                    Invite Friend Who Invests for +1 Spin
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Admin Click-to-Show Live Support Ticket Card */}
        {settings.showSupportTickets && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                <MessageSquareText className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-slate-900">Live Support Tickets</span>
                  {openTicketsCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                      {openTicketsCount} Active
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500">
                  Report deposit/withdrawal issues &amp; chat directly with Admin
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenSubPage('support')}
              className="h-10 px-4 rounded-full text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
              style={{ background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)' }}
            >
              Open Chat
            </button>
          </div>
        )}

        {/* Weekly & Monthly Salary Cards (Visible only when Admin opens them) */}
        {((Boolean(user.weeklySalaryUnlocked) || pendingWeeklySalary) && settings.weeklySalaryAmount > 0 ||
          (Boolean(user.monthlySalaryUnlocked) || pendingMonthlySalary) && settings.monthlySalaryAmount > 0) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(Boolean(user.weeklySalaryUnlocked) || pendingWeeklySalary) &&
              settings.weeklySalaryAmount > 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-bold text-slate-900">Weekly Salary</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            pendingWeeklySalary
                              ? 'bg-amber-100 text-amber-800'
                              : weeklyCooldownDays > 0
                                ? 'bg-slate-100 text-slate-700'
                                : weeklyTargetMet
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {pendingWeeklySalary
                            ? 'Pending Approval'
                            : weeklyCooldownDays > 0
                              ? `Cooldown (${weeklyCooldownDays}d)`
                              : weeklyTargetMet
                                ? 'Ready to Claim'
                                : 'Target In Progress'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        Target: {settings.weeklySalaryTarget} invites · Claim every 7 days
                      </div>
                      <div className="text-[11px] font-medium text-rose-700 mt-0.5">
                        {user.lastWeeklySalaryDate && weeklyCooldownDays > 0
                          ? `Next Claim: ${addDaysISO(user.lastWeeklySalaryDate, 7)} (${weeklyCooldownDays}d left)`
                          : `Next Weekly: ${formatINR(settings.nextWeeklySalaryAmount ?? settings.weeklySalaryAmount)} (${settings.nextWeeklySalaryDate || 'Upcoming'})`}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-extrabold text-rose-700 font-mono tabular-nums">
                      {formatINR(settings.weeklySalaryAmount)}
                    </div>
                    <div className="text-[11px] text-emerald-700 font-mono tabular-nums">
                      Earned {formatINR(user.weeklySalaryEarned ?? 0)}
                    </div>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-600 font-mono tabular-nums">
                    <span>Invite Progress</span>
                    <span>
                      {Math.min(directInvitesCount, settings.weeklySalaryTarget)} /{' '}
                      {settings.weeklySalaryTarget}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-rose-600"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (directInvitesCount / Math.max(1, settings.weeklySalaryTarget)) * 100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>
                {pendingWeeklySalary ? (
                  <button
                    type="button"
                    disabled
                    className="w-full h-10 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold cursor-not-allowed"
                  >
                    Weekly Salary Pending Admin Approval
                  </button>
                ) : weeklyCooldownDays > 0 ? (
                  <button
                    type="button"
                    disabled
                    className="w-full h-10 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold cursor-not-allowed"
                  >
                    Claimed · Next in {weeklyCooldownDays}d ({addDaysISO(user.lastWeeklySalaryDate!, 7)})
                  </button>
                ) : weeklyTargetMet ? (
                  <button
                    type="button"
                    onClick={() => onClaimSalary('weekly')}
                    className="w-full h-10 rounded-full text-xs font-semibold text-white cursor-pointer"
                    style={{ background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)' }}
                  >
                    Claim Weekly Salary ({formatINR(settings.weeklySalaryAmount)})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('team')}
                    className="w-full h-10 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold cursor-pointer"
                  >
                    Invite {settings.weeklySalaryTarget - directInvitesCount} more ({directInvitesCount}/{settings.weeklySalaryTarget}) to Claim
                  </button>
                )}
              </div>
            )}

            {(Boolean(user.monthlySalaryUnlocked) || pendingMonthlySalary) &&
              settings.monthlySalaryAmount > 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-bold text-slate-900">Monthly Salary</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            pendingMonthlySalary
                              ? 'bg-amber-100 text-amber-800'
                              : monthlyCooldownDays > 0
                                ? 'bg-slate-100 text-slate-700'
                                : monthlyTargetMet
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {pendingMonthlySalary
                            ? 'Pending Approval'
                            : monthlyCooldownDays > 0
                              ? `Cooldown (${monthlyCooldownDays}d)`
                              : monthlyTargetMet
                                ? 'Ready to Claim'
                                : 'Target In Progress'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        Target: {settings.monthlySalaryTarget} invites · Claim every 1 month
                      </div>
                      <div className="text-[11px] font-medium text-emerald-700 mt-0.5">
                        {user.lastMonthlySalaryDate && monthlyCooldownDays > 0
                          ? `Next Claim: ${addDaysISO(user.lastMonthlySalaryDate, 30)} (${monthlyCooldownDays}d left)`
                          : `Next Monthly: ${formatINR(settings.nextMonthlySalaryAmount ?? settings.monthlySalaryAmount)} (${settings.nextMonthlySalaryDate || 'Upcoming'})`}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-extrabold text-amber-800 font-mono tabular-nums">
                      {formatINR(settings.monthlySalaryAmount)}
                    </div>
                    <div className="text-[11px] text-emerald-700 font-mono tabular-nums">
                      Earned {formatINR(user.monthlySalaryEarned ?? 0)}
                    </div>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-600 font-mono tabular-nums">
                    <span>Invite Progress</span>
                    <span>
                      {Math.min(directInvitesCount, settings.monthlySalaryTarget)} /{' '}
                      {settings.monthlySalaryTarget}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-500"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (directInvitesCount / Math.max(1, settings.monthlySalaryTarget)) * 100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>
                {pendingMonthlySalary ? (
                  <button
                    type="button"
                    disabled
                    className="w-full h-10 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold cursor-not-allowed"
                  >
                    Monthly Salary Pending Admin Approval
                  </button>
                ) : monthlyCooldownDays > 0 ? (
                  <button
                    type="button"
                    disabled
                    className="w-full h-10 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold cursor-not-allowed"
                  >
                    Claimed · Next in {monthlyCooldownDays}d ({addDaysISO(user.lastMonthlySalaryDate!, 30)})
                  </button>
                ) : monthlyTargetMet ? (
                  <button
                    type="button"
                    onClick={() => onClaimSalary('monthly')}
                    className="w-full h-10 rounded-full text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 cursor-pointer"
                  >
                    Claim Monthly Salary ({formatINR(settings.monthlySalaryAmount)})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('team')}
                    className="w-full h-10 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold cursor-pointer"
                  >
                    Invite {settings.monthlySalaryTarget - directInvitesCount} more ({directInvitesCount}/{settings.monthlySalaryTarget}) to Claim
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Admin Click-to-Show Invite Contest / Event Banner */}
        {settings.showEventBanner && (
          <div
            className="rounded-2xl p-4 sm:p-5 text-white flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 border border-amber-300/60 shadow-sm"
            style={{
              background: 'linear-gradient(135deg, #4a0413 0%, #8b0c22 55%, #b45309 100%)',
            }}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-full bg-amber-300 text-rose-950 flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wide text-amber-300">
                  Special Invite Event
                </div>
                <div className="text-base font-bold leading-snug">
                  {settings.eventBannerTitle?.trim() || 'Weekly Orchard Invite Contest Live!'}
                </div>
                <p className="text-xs text-rose-100 mt-0.5">
                  {settings.eventBannerSubtitle?.trim() ||
                    'Invite 5+ active members this week to unlock Weekly Salary & VIP Cash Rewards.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('team')}
              className="px-4 py-2 rounded-full bg-amber-300 hover:bg-amber-200 text-slate-950 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Invite &amp; Win
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Admin Click-to-Show Official Community Card */}
        {settings.showCommunityCard && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <div>
              <div className="text-sm font-bold text-slate-900">
                Official {brandName} Community
              </div>
              <div className="text-xs text-slate-500">
                Join our official channels for payment proofs, gift codes, and instant support.
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {settings.telegramChannel && (
                <a
                  href={buildExternalHref(settings.telegramChannel, 'tg')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-3 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Send className="w-4 h-4 text-sky-600" />
                  Telegram Channel
                </a>
              )}
              {settings.telegramSupport && (
                <a
                  href={buildExternalHref(settings.telegramSupport, 'tg')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-900 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Send className="w-4 h-4 text-indigo-600" />
                  Telegram Support
                </a>
              )}
              {settings.supportWhatsapp && (
                <a
                  href={buildExternalHref(settings.supportWhatsapp, 'wa')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  WhatsApp Group / Help
                </a>
              )}
            </div>
          </div>
        )}

        {/* Admin Click-to-Show Top Orchard Earners Leaderboard */}
        {settings.showLeaderboard && leaderboardEntries.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span className="text-sm font-bold text-slate-900">Top Orchard Earners</span>
              </div>
              <span className="text-[11px] font-semibold text-rose-700">Live Rankings</span>
            </div>
            <div className="divide-y divide-slate-100">
              {leaderboardEntries.slice(0, 5).map((entry, idx) => (
                <div key={entry.id} className="py-2 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 ${
                        idx === 0
                          ? 'bg-amber-300 text-slate-950'
                          : idx === 1
                            ? 'bg-slate-200 text-slate-900'
                            : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{entry.name}</div>
                      <div className="text-[10px] font-mono text-slate-500">{entry.userCode}</div>
                    </div>
                  </div>
                  <div className="font-mono font-bold text-emerald-700 tabular-nums shrink-0">
                    {formatINR(entry.totalIncome)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Admin Click-to-Show Live Payout Proof Feed */}
        {settings.showPayoutFeed && recentPayouts.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                <span className="text-sm font-bold text-slate-900">Live Verified Payouts</span>
              </div>
              <span className="text-[11px] font-semibold text-emerald-700">Paid</span>
            </div>
            <div className="space-y-2">
              {recentPayouts.slice(0, 4).map((p) => (
                <div
                  key={p.id}
                  className="px-3 py-2 rounded-xl bg-emerald-50/50 border border-emerald-200 flex items-center justify-between text-xs"
                >
                  <span className="text-slate-700 font-mono">
                    {p.userCode} · <span className="text-slate-500">{p.createdAt}</span>
                  </span>
                  <span className="font-mono font-bold text-emerald-700 tabular-nums">
                    +{formatINR(p.amount)} Paid
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Green Welcome Offer Banner */}
        {settings.showWelcomeOffer !== false && (
          <div
            className="rounded-2xl p-4 sm:p-5 text-white flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 border border-emerald-500/40 shadow-sm"
            style={{
              background: 'linear-gradient(135deg, #166534 0%, #15803d 55%, #064e3b 100%)',
            }}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-full bg-amber-300 text-emerald-950 flex items-center justify-center shrink-0">
                <Gift className="w-5 h-5" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1 text-[11px] font-bold tracking-wide text-amber-300 uppercase">
                  <Sparkles className="w-3.5 h-3.5" />
                  Welcome Offer · First Plan Only
                </div>
                <div className="text-base sm:text-lg font-bold leading-snug mt-0.5">
                  Invest for the First Time &amp; Get ₹{settings.welcomeBonus} Bonus!
                </div>
                <p className="text-xs text-emerald-100 mt-0.5">
                  {user.firstPlanBonusClaimed
                    ? `Welcome bonus of ₹${settings.welcomeBonus} has been credited to your account.`
                    : 'Automatically credited to your wallet after your first active investment.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('plans')}
              className="px-4 py-2 rounded-full bg-amber-300 hover:bg-amber-200 text-emerald-950 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {user.firstPlanBonusClaimed ? 'View Plans' : 'Claim'}
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Bottom Opportunity Banner */}
        <div
          className="rounded-2xl p-5 sm:p-6 text-white relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, #064e3b 0%, #14532d 60%, #052e16 100%)',
          }}
        >
          <div className="relative z-10 max-w-md">
            <div className="text-2xl font-extrabold italic">
              {brandName === 'FruitGo' ? (
                <>
                  Fruit<span className="text-amber-300">go</span>
                </>
              ) : (
                <span className="text-amber-300">{brandName}</span>
              )}
            </div>
            <div className="text-lg font-bold italic text-white mt-1 leading-snug">
              Better Opportunity
              <br />
              Brighter Future...
            </div>
          </div>
          <div className="absolute right-6 bottom-0 flex items-end gap-2 opacity-85" aria-hidden="true">
            <div className="w-4 h-7 bg-amber-400/80 rounded-t" />
            <div className="w-4 h-11 bg-amber-400/85 rounded-t" />
            <div className="w-4 h-14 bg-amber-300 rounded-t" />
            <div className="w-4 h-20 bg-amber-300 rounded-t" />
            <div className="w-4 h-24 bg-amber-200 rounded-t" />
          </div>
        </div>
      </div>
    </div>
  );
};
