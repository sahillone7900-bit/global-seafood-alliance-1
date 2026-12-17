import React, { useState } from 'react';
import {
  Bell,
  CalendarCheck,
  Camera,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crown,
  Download,
  FileText,
  Gift,
  History,
  KeyRound,
  Landmark,
  LogOut,
  MessageSquareText,
  Plus,
  Settings,
  Smartphone,
  TrendingUp,
  Upload,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { FRUITGO_ASSETS } from '../../data/initialData';
import { AppSubPage, MainTab, SiteSettings, UserAccount, UserInvestment, WalletTransaction } from '../../types';
import { formatINR } from '../../utils/format';
import { readImageAsDataUrl } from '../../utils/imageUpload';
import { getUserVipStatus } from '../../utils/vip';
import { FruitGoLogoMark } from '../FruitVisuals';

interface WalletTabProps {
  user: UserAccount;
  transactions: WalletTransaction[];
  settings?: SiteSettings;
  onBackHome: () => void;
  onOpenSubPage: (page: AppSubPage) => void;
}

export const WalletTab: React.FC<WalletTabProps> = ({
  user,
  transactions,
  settings,
  onBackHome,
  onOpenSubPage,
}) => {
  const availableBalance = user.rechargeBalance + user.withdrawableBalance;
  const pendingWithdrawals = transactions
    .filter(
      (t) =>
        t.userId === user.id &&
        t.category === 'withdrawal' &&
        (t.status === 'pending' || t.status === 'approved')
    )
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="space-y-4 pb-8">
      <div
        className="px-4 sm:px-6 pt-4 pb-6 text-white rounded-b-[28px]"
        style={{
          background: 'linear-gradient(135deg, #d91c2b 0%, #9b0f21 55%, #4a0413 100%)',
        }}
      >
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={onBackHome}
              aria-label="Back to Home"
              className="w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h1 className="text-base font-bold">Wallet</h1>
            <div className="w-10" />
          </div>

          <div className="rounded-2xl border border-white/25 bg-black/20 p-4 sm:p-5 flex items-center gap-4">
            <img
              src={settings?.walletBannerUrl?.trim() || FRUITGO_ASSETS.walletCoins}
              alt="Wallet"
              referrerPolicy="no-referrer"
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl object-cover shrink-0 border border-white/15"
            />
            <div className="min-w-0">
              <div className="text-xs text-white/85">Available Balance</div>
              <div className="text-3xl sm:text-4xl font-extrabold font-mono tabular-nums mt-0.5 text-white">
                {formatINR(availableBalance)}
              </div>
              <div className="text-xs text-white/85 font-mono tabular-nums mt-2">
                Deposit: {formatINR(user.rechargeBalance)} · Withdrawable:{' '}
                {formatINR(user.withdrawableBalance)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-4">
        {/* Pending & Total Bank Payouts */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-rose-50/70 border border-rose-100 rounded-2xl p-4">
            <div className="text-xs text-slate-600">Pending Withdrawal</div>
            <div className="text-lg font-extrabold text-slate-900 font-mono tabular-nums mt-1">
              {formatINR(pendingWithdrawals)}
            </div>
          </div>
          <div className="bg-rose-50/70 border border-rose-100 rounded-2xl p-4">
            <div className="text-xs text-slate-600">Total Bank Payouts</div>
            <div className="text-lg font-extrabold text-slate-900 font-mono tabular-nums mt-1">
              {formatINR(user.totalBankPayouts)}
            </div>
          </div>
        </div>

        {/* Action List */}
        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
          <button
            type="button"
            onClick={() => onOpenSubPage('deposit')}
            className="w-full px-4 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <Plus className="w-5 h-5 text-rose-700" />
              Add Money
            </span>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>

          <button
            type="button"
            onClick={() => onOpenSubPage('withdraw')}
            className="w-full px-4 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <Download className="w-5 h-5 text-rose-700" />
              Withdraw Money
            </span>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>

          <button
            type="button"
            onClick={() => onOpenSubPage('history')}
            className="w-full px-4 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <History className="w-5 h-5 text-rose-700" />
              Transaction History
            </span>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>
        </div>
      </div>
    </div>
  );
};

interface MeTabProps {
  user: UserAccount;
  investments: UserInvestment[];
  settings?: SiteSettings;
  unreadNotifications: number;
  todayIncome?: number;
  onNavigateTab: (tab: MainTab) => void;
  onOpenSubPage: (page: AppSubPage) => void;
  onOpenBankModal: () => void;
  onDownloadPdf: () => void;
  onUpdateAvatar: (avatarUrl: string) => void;
  onLogout: () => void;
  onShowToast: (msg: string) => void;
}

export const MeTab: React.FC<MeTabProps> = ({
  user,
  investments,
  settings,
  unreadNotifications,
  todayIncome = 0,
  onNavigateTab,
  onOpenSubPage,
  onOpenBankModal,
  onDownloadPdf,
  onUpdateAvatar,
  onLogout,
  onShowToast,
}) => {
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);

  const userInvestments = investments.filter((i) => i.userId === user.id);
  const userInvestmentCount = userInvestments.length;
  const totalProductsValue = userInvestments.reduce((sum, i) => sum + i.price, 0);

  const copyUserId = async () => {
    try {
      await navigator.clipboard.writeText(user.userCode);
    } catch {
      // ignore
    }
    onShowToast(`User ID ${user.userCode} copied.`);
  };

  const handleChoosePhoto = async (file?: File) => {
    if (!file) return;
    setPhotoError('');
    if (file.size > 32 * 1024 * 1024) {
      setPhotoError('Image must be 32 MB or smaller.');
      return;
    }
    setPhotoBusy(true);
    try {
      const dataUrl = await readImageAsDataUrl(file, 360);
      onUpdateAvatar(dataUrl);
      setPhotoModalOpen(false);
    } catch {
      setPhotoError('Could not read the selected image file.');
    } finally {
      setPhotoBusy(false);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Curved Crimson Profile Header */}
      <div className="relative overflow-hidden">
        <div
          className="px-4 sm:px-6 pt-4 pb-16 text-white relative overflow-hidden rounded-b-[42px]"
          style={{
            background: 'linear-gradient(135deg, #e11d2e 0%, #9b0f21 55%, #5b0516 100%)',
          }}
        >
          {/* Decorative Dot Grids */}
          <div
            aria-hidden="true"
            className="hidden sm:grid grid-cols-6 gap-1.5 opacity-35 absolute left-6 bottom-5"
          >
            {Array.from({ length: 24 }).map((_, idx) => (
              <span key={idx} className="w-1 h-1 rounded-full bg-white" />
            ))}
          </div>
          <div
            aria-hidden="true"
            className="hidden sm:grid grid-cols-6 gap-1.5 opacity-35 absolute right-6 bottom-5"
          >
            {Array.from({ length: 24 }).map((_, idx) => (
              <span key={idx} className="w-1 h-1 rounded-full bg-white" />
            ))}
          </div>

          <div className="max-w-4xl mx-auto flex items-center justify-between relative z-10">
            <button
              type="button"
              onClick={() => onNavigateTab('home')}
              aria-label="Back"
              className="w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h1 className="text-base font-bold">Me</h1>
            <button
              type="button"
              onClick={() => onOpenSubPage('profile')}
              aria-label="Profile settings"
              className="w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Overlapping Profile Avatar & Info */}
        <div className="max-w-4xl mx-auto px-4 sm:px-6 -mt-12 text-center relative z-10">
          <div className="relative inline-block">
            <button
              type="button"
              onClick={() => {
                setPhotoError('');
                setPhotoModalOpen(true);
              }}
              aria-label="Change profile photo"
              className="w-24 h-24 rounded-full bg-white p-1 border-2 border-amber-300 shadow-md mx-auto flex items-center justify-center overflow-hidden cursor-pointer"
            >
              {user.avatarUrl || settings?.appLogoUrl?.trim() ? (
                <img
                  src={user.avatarUrl || settings?.appLogoUrl?.trim()}
                  alt={user.displayName}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <FruitGoLogoMark className="w-full h-full p-0.5" />
              )}
            </button>
            <span className="absolute -top-3 right-0 text-amber-400 rotate-12 pointer-events-none" aria-hidden="true">
              <Crown className="w-6 h-6 fill-amber-300" />
            </span>
            <button
              type="button"
              onClick={() => {
                setPhotoError('');
                setPhotoModalOpen(true);
              }}
              aria-label="Upload profile photo"
              className="absolute -bottom-0.5 right-0 w-7 h-7 rounded-full bg-[#b91c1c] text-white border-2 border-white shadow flex items-center justify-center cursor-pointer hover:bg-[#991b1b]"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="mt-2 flex items-center justify-center gap-1.5">
            <span className="text-xl font-bold text-slate-900">{user.displayName}</span>
            <span className="w-5 h-5 rounded-full bg-rose-700 text-white text-[10px] flex items-center justify-center">
              ✓
            </span>
          </div>

          <div className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-600 font-mono">
            <span>User ID: {user.userCode}</span>
            <button
              type="button"
              onClick={copyUserId}
              aria-label="Copy User ID"
              className="p-1 hover:text-rose-700 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="mt-2 flex items-center justify-center gap-3">
            <span className="h-px w-10 bg-slate-200" aria-hidden="true" />
            <span
              className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full text-xs font-semibold text-white border border-amber-300 shadow-xs"
              style={{
                background: 'linear-gradient(90deg, #dc2626 0%, #580617 100%)',
              }}
            >
              <Crown className="w-3.5 h-3.5 text-amber-300" />
              {settings?.showVipSystem
                ? getUserVipStatus(user, settings).name
                : 'Active Member'}
            </span>
            <span className="h-px w-10 bg-slate-200" aria-hidden="true" />
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-4">
        {/* Embedded My Wallet Summary Card */}
        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm">
          <div
            className="px-4 py-3 text-white flex items-center justify-between"
            style={{
              background: 'linear-gradient(90deg, #e11d2e 0%, #7f0d20 100%)',
            }}
          >
            <div className="flex items-center gap-2.5 text-sm font-bold">
              <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </span>
              <span>My Wallet</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('wallet')}
              className="inline-flex items-center gap-1 text-xs font-medium text-white/95 hover:text-white cursor-pointer"
            >
              View Details
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-3 sm:p-4 grid grid-cols-3 gap-2.5 bg-rose-50/20">
            <div className="bg-white border border-rose-100/80 rounded-xl p-2.5 sm:p-3 text-center shadow-[0_1px_4px_rgba(155,15,33,0.04)]">
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-600 leading-tight">
                <Wallet className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="text-left">Withdraw Balance</span>
              </div>
              <div className="mt-2 text-sm sm:text-base font-extrabold text-slate-900 font-mono tabular-nums">
                {formatINR(user.withdrawableBalance)}
              </div>
            </div>

            <div className="bg-white border border-rose-100/80 rounded-xl p-2.5 sm:p-3 text-center shadow-[0_1px_4px_rgba(155,15,33,0.04)]">
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-600 leading-tight">
                <CalendarCheck className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="text-left">Today Income</span>
              </div>
              <div className="mt-2 text-sm sm:text-base font-extrabold text-slate-900 font-mono tabular-nums">
                {formatINR(todayIncome)}
              </div>
            </div>

            <div className="bg-white border border-rose-100/80 rounded-xl p-2.5 sm:p-3 text-center shadow-[0_1px_4px_rgba(155,15,33,0.04)]">
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-600 leading-tight">
                <Smartphone className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="text-left">Recharge Balance</span>
              </div>
              <div className="mt-2 text-sm sm:text-base font-extrabold text-slate-900 font-mono tabular-nums">
                {formatINR(user.rechargeBalance)}
              </div>
            </div>

            <div className="bg-white border border-rose-100/80 rounded-xl p-2.5 sm:p-3 text-center shadow-[0_1px_4px_rgba(155,15,33,0.04)]">
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-600 leading-tight">
                <Users className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="text-left">Team Income</span>
              </div>
              <div className="mt-2 text-sm sm:text-base font-extrabold text-slate-900 font-mono tabular-nums">
                {formatINR(user.teamIncome)}
              </div>
            </div>

            <div
              className="bg-white border border-rose-100/80 rounded-xl p-2.5 sm:p-3 text-center shadow-[0_1px_4px_rgba(155,15,33,0.04)]"
              title={`${userInvestmentCount} product(s)`}
            >
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-600 leading-tight">
                <Gift className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="text-left">Total Products</span>
              </div>
              <div className="mt-2 text-sm sm:text-base font-extrabold text-slate-900 font-mono tabular-nums">
                {formatINR(totalProductsValue)}
              </div>
            </div>

            <div className="bg-white border border-rose-100/80 rounded-xl p-2.5 sm:p-3 text-center shadow-[0_1px_4px_rgba(155,15,33,0.04)]">
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-600 leading-tight">
                <TrendingUp className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="text-left">Total Income</span>
              </div>
              <div className="mt-2 text-sm sm:text-base font-extrabold text-slate-900 font-mono tabular-nums">
                {formatINR(user.totalIncome)}
              </div>
            </div>
          </div>
        </div>

        {/* Dual Action CTA Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onOpenSubPage('withdraw')}
            className="h-11 rounded-full text-sm font-semibold text-white inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            style={{
              background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)',
            }}
          >
            <Upload className="w-4 h-4" />
            Withdraw
          </button>
          <button
            type="button"
            onClick={() => onOpenSubPage('deposit')}
            className="h-11 rounded-full text-sm font-semibold text-[#4a0413] bg-white border-2 border-[#7f0d20] hover:bg-rose-50 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Smartphone className="w-4 h-4" />
            Recharge
          </button>
        </div>

        {/* Menu List Card */}
        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
          <button
            type="button"
            onClick={() => onOpenSubPage('my_investments')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-slate-900">
              <span className="w-9 h-9 rounded-full bg-rose-700 text-white flex items-center justify-center shrink-0">
                <Gift className="w-4 h-4" />
              </span>
              My Investments
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {settings?.showGiftCode !== false && (
            <button
              type="button"
              onClick={() => onOpenSubPage('gift_code')}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
            >
              <span className="flex items-center gap-3 text-sm font-medium text-slate-900">
                <span className="w-9 h-9 rounded-full bg-rose-700 text-white flex items-center justify-center shrink-0">
                  <Gift className="w-4 h-4" />
                </span>
                Gift Code
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenBankModal}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-slate-900">
              <span className="w-9 h-9 rounded-full bg-rose-700 text-white flex items-center justify-center shrink-0">
                <Landmark className="w-4 h-4" />
              </span>
              Bank Accounts
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => onOpenSubPage('notifications')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-slate-900">
              <span className="w-9 h-9 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </span>
              Notifications
              {unreadNotifications > 0 && (
                <span className="text-xs font-mono font-bold text-rose-700">
                  ({unreadNotifications})
                </span>
              )}
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {settings?.showSupportTickets && (
            <button
              type="button"
              onClick={() => onOpenSubPage('support')}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
            >
              <span className="flex items-center gap-3 text-sm font-medium text-slate-900">
                <span className="w-9 h-9 rounded-full bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                  <MessageSquareText className="w-4 h-4" />
                </span>
                Support Tickets &amp; Live Chat
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenSubPage('profile')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-slate-900">
              <span className="w-9 h-9 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4" />
              </span>
              Profile &amp; Password
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {settings?.showDownloadPdf !== false && (
            <button
              type="button"
              onClick={onDownloadPdf}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
            >
              <span className="flex items-center gap-3 text-sm font-medium text-slate-900">
                <span className="w-9 h-9 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </span>
                Download PDF
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-rose-50/50 cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-rose-700">
              <span className="w-9 h-9 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                <LogOut className="w-4 h-4" />
              </span>
              Logout
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      </div>

      {/* Profile Photo Upload Modal */}
      {photoModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Profile Photo</h2>
                <p className="text-sm text-slate-500 mt-1 leading-snug">
                  Upload a JPG, PNG, WebP, GIF, or BMP image (max 32 MB).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPhotoModalOpen(false)}
                aria-label="Close"
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex justify-center py-2">
              <div className="w-32 h-32 rounded-full bg-white p-1 border-2 border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.45)] flex items-center justify-center overflow-hidden">
                {user.avatarUrl || settings?.appLogoUrl?.trim() ? (
                  <img
                    src={user.avatarUrl || settings?.appLogoUrl?.trim()}
                    alt={user.displayName}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <FruitGoLogoMark className="w-full h-full p-1" />
                )}
              </div>
            </div>

            {photoError && (
              <div className="text-xs font-medium text-rose-700 text-center">{photoError}</div>
            )}

            <div className="space-y-2.5">
              <label
                className="w-full h-12 rounded-full text-sm font-semibold text-white inline-flex items-center justify-center gap-2 shadow-md cursor-pointer"
                style={{
                  background: 'linear-gradient(90deg, #ef4444 0%, #b91c1c 100%)',
                }}
              >
                <Camera className="w-4 h-4" />
                <span>{photoBusy ? 'Uploading...' : 'Choose Photo'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,image/*"
                  className="hidden"
                  onChange={(e) => {
                    void handleChoosePhoto(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>

              {user.avatarUrl && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateAvatar('');
                    setPhotoModalOpen(false);
                  }}
                  className="w-full h-10 rounded-full border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Reset to Default Logo
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
