import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  Gift,
  Headphones,
  History,
  Landmark,
  Lock,
  Megaphone,
  MessageCircle,
  MessageSquareText,
  Phone,
  Plus,
  Send,
  ShieldCheck,
  Smartphone,
  Ticket,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { FRUITGO_ASSETS, INITIAL_SETTINGS } from '../../data/initialData';
import {
  AppNotification,
  AppSubPage,
  BankAccount,
  GiftRedemption,
  SiteSettings,
  SupportTicket,
  TxCategory,
  UpiChannelConfig,
  UserAccount,
  UserInvestment,
  WalletTransaction,
} from '../../types';
import { formatINR } from '../../utils/format';
import { getUserVipStatus } from '../../utils/vip';
import { DemoUpiQrSvg, EmptyDocumentIllustration } from '../FruitVisuals';

/* =========================================================
   1. Deposit Funds + UPI Payment Checkout (3 Channels)
   ========================================================= */

interface DepositFlowProps {
  mode: 'deposit' | 'checkout';
  pendingAmount: number;
  settings: SiteSettings;
  onSetPendingAmount: (amount: number) => void;
  onProceedCheckout: () => void;
  onBack: () => void;
  onSubmitUtr: (amount: number, utr: string, channelLabel?: string) => boolean;
  onShowToast: (msg: string) => void;
}

const DEPOSIT_PRESETS = [560, 2700, 4500, 9000, 16000];

export const DepositFlow: React.FC<DepositFlowProps> = ({
  mode,
  pendingAmount,
  settings,
  onSetPendingAmount,
  onProceedCheckout,
  onBack,
  onSubmitUtr,
  onShowToast,
}) => {
  const channels: UpiChannelConfig[] = useMemo(() => {
    const fallback = INITIAL_SETTINGS.upiChannels ?? [];
    const list =
      settings.upiChannels && settings.upiChannels.length > 0 ? settings.upiChannels : fallback;
    return list.map((ch, idx) =>
      idx === 0
        ? {
            ...ch,
            upiId: ch.upiId || settings.upiId,
            displayName: ch.displayName || settings.upiMerchantName,
          }
        : ch
    );
  }, [settings]);

  const [amountInput, setAmountInput] = useState(String(pendingAmount || 560));
  const [selectedChannelId, setSelectedChannelId] = useState<'channel1' | 'channel2' | 'channel3'>(
    'channel1'
  );
  const [selectedUpiApp, setSelectedUpiApp] = useState<'Paytm' | 'Gpay' | 'PhonePe Bank'>('Paytm');
  const [utrInput, setUtrInput] = useState('');

  const activeChannel =
    channels.find((c) => c.id === selectedChannelId) ?? channels[0] ?? {
      id: 'channel1' as const,
      label: 'Channel 1',
      upiId: settings.upiId,
      displayName: settings.upiMerchantName,
      scannerUrl: '',
    };

  const handleProceed = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amountInput);
    if (!Number.isFinite(amt) || amt < 100) {
      onShowToast('Minimum deposit amount is ₹100.');
      return;
    }
    onSetPendingAmount(amt);
    onProceedCheckout();
  };

  const handleCopyText = async (val: string, label: string) => {
    try {
      await navigator.clipboard.writeText(val);
    } catch {
      // ignore
    }
    onShowToast(`${label} copied: ${val}`);
  };

  const handleSubmitUtr = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = utrInput.replace(/\D+/g, '');
    if (cleaned.length !== 12) {
      onShowToast('Please enter a valid 12-digit UTR / Ref No.');
      return;
    }
    const ok = onSubmitUtr(pendingAmount, cleaned, activeChannel.label);
    if (ok !== false) {
      setUtrInput('');
    }
  };

  const [txRef] = useState(() => `GSA${Date.now().toString().slice(-8)}`);

  if (mode === 'checkout') {
    const upiParams = `pa=${encodeURIComponent(activeChannel.upiId)}&pn=${encodeURIComponent(activeChannel.displayName)}&am=${pendingAmount.toFixed(2)}&cu=INR&tr=${encodeURIComponent(txRef)}&tn=${encodeURIComponent('Wallet Recharge')}&mode=02`;
    const upiUri = `upi://pay?${upiParams}`;
    return (
      <div className="max-w-lg mx-auto px-4 py-6 space-y-5 pb-12">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 cursor-pointer"
            aria-label="Back to amount"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h1 className="text-base font-bold text-slate-900">UPI Payment Checkout</h1>
        </div>

        {/* Selected Channel Scanner */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 text-center space-y-3">
          <div className="flex items-center justify-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[11px] font-bold">
              {activeChannel.label}
            </span>
          </div>
          <div className="text-xs font-medium text-slate-500">Scan UPI Scanner QR To Pay</div>
          <div className="inline-block p-3 bg-white qr-safe-white border border-slate-200 rounded-xl">
            {activeChannel.scannerUrl ? (
              <img
                src={activeChannel.scannerUrl}
                alt={`${activeChannel.label} UPI Scanner`}
                className="w-48 h-48 object-contain rounded-lg"
              />
            ) : (
              <DemoUpiQrSvg value={upiUri} className="w-44 h-44" />
            )}
          </div>
          <p className="text-xs font-medium text-rose-700 leading-relaxed">
            Pay exactly {formatINR(pendingAmount)} ({activeChannel.label}) and submit your UTR below.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-sm font-bold text-slate-900">Choose a payment app (Direct Pay)</div>
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
              Direct Pay · No Risk Alert
            </span>
          </div>

          {/* Primary 1-Click Universal UPI Intent */}
          <a
            href={upiUri}
            onClick={() => onShowToast(`Opening UPI App to pay ${formatINR(pendingAmount)} directly...`)}
            className="w-full h-12 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all"
          >
            <Smartphone className="w-4 h-4" />
            <span>Pay Directly with Any UPI App</span>
          </a>

          <div className="space-y-2 pt-1">
            {(
              [
                {
                  name: 'Paytm' as const,
                  href: `paytmmp://pay?${upiParams}`,
                },
                {
                  name: 'Gpay' as const,
                  href: `tez://upi/pay?${upiParams}`,
                },
                {
                  name: 'PhonePe Bank' as const,
                  href: `phonepe://pay?${upiParams}`,
                },
              ] as const
            ).map((app) => {
              const active = selectedUpiApp === app.name;
              return (
                <a
                  key={app.name}
                  href={app.href}
                  onClick={() => {
                    setSelectedUpiApp(app.name);
                    onShowToast(`Opening ${app.name} to pay ${formatINR(pendingAmount)}...`);
                  }}
                  className={`w-full px-4 py-3 rounded-xl border flex items-center justify-between text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-50/70 border-blue-400'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100/70'
                  }`}
                >
                  <span className="text-sm font-semibold text-slate-900">{app.name}</span>
                  <span className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold">
                    Pay Directly
                  </span>
                </a>
              );
            })}
          </div>

        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between border border-blue-500 rounded-xl overflow-hidden">
            <div className="px-3.5 py-2.5 text-sm min-w-0">
              <span className="text-slate-500 mr-2">UPI ID:</span>
              <span className="font-mono font-semibold text-slate-900 break-all">
                {activeChannel.upiId}
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleCopyText(activeChannel.upiId, `${activeChannel.label} UPI ID`)}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shrink-0"
              aria-label="Copy UPI ID"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center justify-between border border-blue-500 rounded-xl overflow-hidden">
            <div className="px-3.5 py-2.5 text-sm">
              <span className="text-slate-500 mr-2">Amount:</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {pendingAmount.toFixed(2)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleCopyText(pendingAmount.toFixed(2), 'Amount')}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shrink-0"
              aria-label="Copy Amount"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmitUtr} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="text-sm font-bold text-slate-900">Paid? Submit UTR/Ref No</div>
          <div className="flex items-center gap-2 border border-slate-300 rounded-xl px-3 h-11">
            <CreditCard className="w-4 h-4 text-slate-500 shrink-0" />
            <span className="text-xs font-bold text-rose-700 shrink-0">* UTR</span>
            <input
              type="text"
              inputMode="numeric"
              maxLength={12}
              value={utrInput}
              onChange={(e) => setUtrInput(e.target.value.replace(/\D+/g, '').slice(0, 12))}
              placeholder="Enter 12-digit UTR / Ref No"
              required
              className="w-full text-sm focus:outline-none font-mono"
            />
          </div>
          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Submit UTR ({activeChannel.label})
          </button>
          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Verification via {activeChannel.label} · Balance credits after UTR verification</span>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-10">
      <div
        className="px-4 sm:px-6 pt-4 pb-6 text-white rounded-b-[28px]"
        style={{
          background: 'linear-gradient(135deg, #d91c2b 0%, #9b0f21 55%, #4a0413 100%)',
        }}
      >
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={onBack}
              className="w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
              aria-label="Back"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h1 className="text-base font-bold">Recharge / Deposit Funds</h1>
            <div className="w-10" />
          </div>
          <div className="flex justify-center">
            <img
              src={FRUITGO_ASSETS.walletCoins}
              alt="Deposit Funds"
              referrerPolicy="no-referrer"
              className="w-32 h-32 rounded-2xl object-cover border border-white/20"
            />
          </div>
        </div>
      </div>

      <form onSubmit={handleProceed} className="max-w-2xl mx-auto px-4 sm:px-6 space-y-5">
        {settings.showRechargeBonus && (settings.rechargeBonusPercent ?? 0) > 0 && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-950 flex items-center justify-between gap-2">
            <div>
              <span className="font-bold text-emerald-800">
                +{settings.rechargeBonusPercent}% Extra Deposit Bonus Active!
              </span>{' '}
              Deposit {formatINR(Number(amountInput) || 0)} &amp; get{' '}
              <span className="font-bold">
                +{formatINR(((Number(amountInput) || 0) * (settings.rechargeBonusPercent ?? 0)) / 100)}
              </span>{' '}
              extra on approval.
            </div>
          </div>
        )}
        <div>
          <label className="block text-sm font-bold text-slate-900 mb-2">Enter Amount</label>
          <input
            type="number"
            min="100"
            step="1"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            required
            className="w-full h-12 px-4 text-base font-mono tabular-nums bg-white border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-rose-700/20 focus:border-rose-700"
          />
          <div className="mt-3 grid grid-cols-4 gap-2">
            {DEPOSIT_PRESETS.slice(0, 4).map((val) => {
              const selected = Number(amountInput) === val;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmountInput(String(val))}
                  className={`h-10 rounded-full text-xs font-mono tabular-nums font-semibold border transition-colors cursor-pointer ${
                    selected
                      ? 'border-rose-700 bg-rose-50 text-rose-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  ₹{val.toLocaleString('en-IN')}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setAmountInput('16000')}
            className={`mt-2 w-full h-10 rounded-full text-xs font-mono tabular-nums font-semibold border transition-colors cursor-pointer ${
              Number(amountInput) === 16000
                ? 'border-rose-700 bg-rose-50 text-rose-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            ₹16,000
          </button>
        </div>

        {/* 3 UPI Recharge Channels */}
        <div className="space-y-2.5">
          <div className="text-sm font-bold text-slate-900">
            Select Recharge UPI Channel (Channel 1 / 2 / 3):
          </div>
          <div className="space-y-2">
            {channels.map((ch) => {
              const selected = ch.id === activeChannel.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelectedChannelId(ch.id)}
                  className={`w-full p-3.5 rounded-2xl border-2 flex items-center justify-between text-left transition-all cursor-pointer ${
                    selected
                      ? 'bg-white border-rose-700 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-rose-200'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        selected
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      <Smartphone className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900">{ch.label}</div>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full shrink-0 ${
                      selected
                        ? 'border-[5px] border-rose-700 bg-white'
                        : 'border-2 border-slate-300 bg-white'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          className="w-full h-12 rounded-full text-sm font-semibold text-white shadow-md cursor-pointer"
          style={{
            background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)',
          }}
        >
          Proceed to Pay ({activeChannel.label})
        </button>
      </form>
    </div>
  );
};

/* =========================================================
   2. Withdraw Funds + Bank Account Modal
   ========================================================= */

interface WithdrawFlowProps {
  user: UserAccount;
  banks: BankAccount[];
  settings: SiteSettings;
  pendingWithdrawalTotal: number;
  todayWithdrawCount?: number;
  todayWithdrawAmount?: number;
  hasInvested?: boolean;
  onBack: () => void;
  onOpenBankModal: () => void;
  onOpenHistory: () => void;
  onSubmitWithdraw: (amount: number, bankId: string) => boolean;
}

export const WithdrawFlow: React.FC<WithdrawFlowProps> = ({
  user,
  banks,
  settings,
  pendingWithdrawalTotal,
  todayWithdrawCount = 0,
  todayWithdrawAmount = 0,
  hasInvested = false,
  onBack,
  onOpenBankModal,
  onOpenHistory,
  onSubmitWithdraw,
}) => {
  const [amountInput, setAmountInput] = useState('');
  const [selectedBankId, setSelectedBankId] = useState(banks[0]?.id ?? '');

  const vipStatus = useMemo(() => getUserVipStatus(user, settings), [user, settings]);
  const vipTaxDiscount = settings.showVipSystem ? vipStatus.taxDiscountPercent : 0;
  const effectiveFeePercent = settings.zeroWithdrawalTax
    ? 0
    : Math.max(0, Number((settings.withdrawalFeePercent - vipTaxDiscount).toFixed(2)));

  const dailyLimitCount = settings.dailyWithdrawalLimit ?? 1;
  const dailyLimitAmt = settings.dailyWithdrawalMaxAmount ?? 0;
  const dailyLimitReached = dailyLimitCount > 0 && todayWithdrawCount >= dailyLimitCount;
  const remainingDailyAmt =
    dailyLimitAmt > 0 ? Math.max(0, dailyLimitAmt - todayWithdrawAmount) : null;

  const checkTime = useMemo(() => {
    const str = (settings.withdrawalTime || '10:00 AM – 06:00 PM').trim();
    let startMins = 600;
    let endMins = 1080;
    try {
      const matches = str.match(/(\d{1,2}):(\d{2})\s*(AM|PM|am|pm)?/g);
      if (matches && matches.length >= 2) {
        const parseMatch = (m: string) => {
          const parts = m.match(/(\d{1,2}):(\d{2})\s*(AM|PM|am|pm)?/i);
          if (!parts) return 0;
          let h = parseInt(parts[1], 10);
          const min = parseInt(parts[2], 10);
          const ap = (parts[3] || '').toUpperCase();
          if (ap === 'PM' && h < 12) h += 12;
          if (ap === 'AM' && h === 12) h = 0;
          return h * 60 + min;
        };
        startMins = parseMatch(matches[0]);
        endMins = parseMatch(matches[1]);
      }
    } catch {}
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    return {
      isAllowed: nowMins >= startMins && nowMins <= endMins,
      timeStr: str,
    };
  }, [settings.withdrawalTime]);

  const withdrawalBlocked = settings.withdrawalsPaused || dailyLimitReached || !checkTime.isAllowed;

  const parsedAmount = Number(amountInput) || 0;
  const feeRate = effectiveFeePercent / 100;
  const fee = Number((parsedAmount * feeRate).toFixed(2));
  const netReceive = Math.max(0, Number((parsedAmount - fee).toFixed(2)));

  const effectiveBankId = selectedBankId || banks[0]?.id || '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveBankId) {
      onOpenBankModal();
      return;
    }
    if (onSubmitWithdraw(parsedAmount, effectiveBankId)) {
      setAmountInput('');
    }
  };

  return (
    <div className="space-y-4 pb-10">
      <div
        className="px-4 sm:px-6 pt-4 pb-6 text-white rounded-b-[28px]"
        style={{
          background: 'linear-gradient(135deg, #d91c2b 0%, #9b0f21 55%, #4a0413 100%)',
        }}
      >
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={onBack}
              className="w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
              aria-label="Back"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h1 className="text-base font-bold">Withdraw Funds</h1>
            <div className="w-10" />
          </div>
          <div className="flex justify-center">
            <img
              src={settings.walletBannerUrl?.trim() || FRUITGO_ASSETS.walletCoins}
              alt="Withdraw Funds"
              referrerPolicy="no-referrer"
              className="w-32 h-32 rounded-2xl object-cover border border-white/20"
            />
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="max-w-2xl mx-auto px-4 sm:px-6 space-y-5">
        {settings.withdrawalsPaused && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-800 font-semibold">
            Withdrawals are temporarily paused by Admin. Please check back during active payout hours.
          </div>
        )}

        {!checkTime.isAllowed && !settings.withdrawalsPaused && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-800 font-semibold">
            Withdrawals are only allowed during configured withdrawal hours: {checkTime.timeStr}.
          </div>
        )}

        {dailyLimitReached && !settings.withdrawalsPaused && checkTime.isAllowed && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 font-semibold">
            1-Day Withdrawal Limit Reached ({todayWithdrawCount}/{dailyLimitCount} used today). You can submit your next withdrawal tomorrow.
          </div>
        )}

        {settings.requirePlanForWithdraw !== false && !hasInvested && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 font-semibold">
            First purchase plan: You must purchase at least 1 investment plan before withdrawing.
          </div>
        )}

        {settings.requireKycForWithdraw && user.kycStatus !== 'verified' && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 font-medium">
            KYC Verification Required: Please verify your ID in Me → Profile &amp; Password before withdrawing.
          </div>
        )}

        <div className="text-center">
          <div className="text-xs text-slate-600">Withdrawable Balance</div>
          <div className="text-3xl font-extrabold text-[#4a0413] font-mono tabular-nums mt-0.5">
            {formatINR(user.withdrawableBalance)}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-rose-50/70 border border-rose-100 rounded-2xl p-3.5">
            <div className="text-xs text-slate-600">Pending Withdrawal</div>
            <div className="text-base font-bold text-slate-900 font-mono tabular-nums mt-1">
              {formatINR(pendingWithdrawalTotal)}
            </div>
          </div>
          <div className="bg-rose-50/70 border border-rose-100 rounded-2xl p-3.5">
            <div className="text-xs text-slate-600">Total Bank Payouts</div>
            <div className="text-base font-bold text-slate-900 font-mono tabular-nums mt-1">
              {formatINR(user.totalBankPayouts)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="bg-white border border-slate-200 rounded-2xl p-3">
            <div className="text-slate-500">Withdrawal Time</div>
            <div className="font-bold text-slate-900 mt-0.5">
              {settings.withdrawalTime?.trim() || '10:00 AM – 06:00 PM IST (Mon–Sat)'}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-3">
            <div className="text-slate-500">Withdrawal Tax &amp; Min</div>
            <div className="font-bold text-rose-700 font-mono tabular-nums mt-0.5">
              Tax {effectiveFeePercent}% · Min ₹{settings.minWithdrawal}
              {vipTaxDiscount > 0 && (
                <span className="block text-[10px] text-emerald-700 font-sans">
                  VIP {vipStatus.level} Discount (-{vipTaxDiscount}% applied)
                </span>
              )}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-3">
            <div className="text-slate-500">1-Day Withdrawal Limit</div>
            <div className="font-bold text-slate-900 font-mono tabular-nums mt-0.5">
              {dailyLimitCount > 0
                ? `${dailyLimitCount} / Day (${todayWithdrawCount}/${dailyLimitCount} used)`
                : 'Unlimited / Day'}
              {dailyLimitAmt > 0 && remainingDailyAmt !== null && (
                <span className="block text-[10px] text-slate-600 font-sans">
                  Max {formatINR(dailyLimitAmt)}/day · Left {formatINR(remainingDailyAmt)}
                </span>
              )}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-900 mb-2">Withdrawal Amount</label>
          <input
            type="number"
            min={settings.minWithdrawal}
            max={settings.maxWithdrawal ?? 500000}
            step="1"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            placeholder={`Min. ₹${settings.minWithdrawal}`}
            required
            className="w-full h-12 px-4 text-base font-mono tabular-nums bg-white border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-rose-700/20 focus:border-rose-700"
          />
          <div className="mt-3 grid grid-cols-4 gap-2">
            {[100, 500, 1000, 5000].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setAmountInput(String(v))}
                className="h-9 rounded-full border border-slate-200 bg-white hover:bg-rose-50 text-xs font-mono tabular-nums font-semibold text-slate-800 cursor-pointer"
              >
                ₹{v.toLocaleString('en-IN')}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-bold text-slate-900">Bank Account</label>
            <button
              type="button"
              onClick={onOpenBankModal}
              className="text-xs font-semibold text-rose-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Bank
            </button>
          </div>
          <select
            value={effectiveBankId}
            onChange={(e) => setSelectedBankId(e.target.value)}
            className="w-full h-12 px-4 text-sm bg-white border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-rose-700/20 focus:border-rose-700"
          >
            {banks.length === 0 ? (
              <option value="">Select bank account (Add one first)</option>
            ) : (
              banks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bankName} · ****{b.accountNumber.slice(-4)} ({b.ifscCode})
                </option>
              ))
            )}
          </select>
        </div>

        <div className="bg-rose-50/70 border border-rose-100 rounded-2xl p-4 space-y-2.5 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Withdrawal Amount</span>
            <span className="font-mono tabular-nums font-semibold text-slate-900">
              {formatINR(parsedAmount)}
            </span>
          </div>
          <div className="flex justify-between text-slate-600 pb-2.5 border-b border-rose-200/70">
            <span>
              Withdrawal Tax ({effectiveFeePercent}%
              {vipTaxDiscount > 0 ? ` · VIP -${vipTaxDiscount}%` : ''})
            </span>
            <span className="font-mono tabular-nums font-semibold text-slate-900">
              {formatINR(fee)}
            </span>
          </div>
          <div className="flex justify-between font-bold text-[#4a0413]">
            <span>You Will Receive</span>
            <span className="font-mono tabular-nums">{formatINR(netReceive)}</span>
          </div>
        </div>

        <button
          type="submit"
          disabled={Boolean(withdrawalBlocked)}
          className={`w-full h-12 rounded-full text-sm font-semibold text-white shadow-md ${
            withdrawalBlocked
              ? 'bg-slate-400 cursor-not-allowed'
              : 'cursor-pointer'
          }`}
          style={
            !withdrawalBlocked
              ? {
                  background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)',
                }
              : undefined
          }
        >
          {settings.withdrawalsPaused
            ? 'Withdrawals Paused by Admin'
            : dailyLimitReached
              ? `Daily Limit Reached (${todayWithdrawCount}/${dailyLimitCount} Today)`
              : !checkTime.isAllowed
                ? `Withdrawal Time: ${checkTime.timeStr}`
                : 'Review Withdrawal'}
        </button>

        <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-rose-700" />
          <span>Bank payout only after admin approval</span>
        </div>

        <button
          type="button"
          onClick={onOpenHistory}
          className="w-full h-11 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <History className="w-4 h-4" />
          Transaction History
        </button>
      </form>
    </div>
  );
};

/* =========================================================
   3. Bank Accounts Modal (List + Add Form)
   ========================================================= */

interface BankModalProps {
  isOpen: boolean;
  banks: BankAccount[];
  onClose: () => void;
  onAddBank: (bank: Omit<BankAccount, 'id' | 'userId'>) => boolean;
  onDeleteBank: (bankId: string) => void;
}

export const BankAccountModal: React.FC<BankModalProps> = ({
  isOpen,
  banks,
  onClose,
  onAddBank,
  onDeleteBank,
}) => {
  const [adding, setAdding] = useState(banks.length === 0);
  const [bankName, setBankName] = useState('');
  const [holderName, setHolderName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [bankError, setBankError] = useState('');

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setBankError('');
    const cleanedAcc = accountNumber.replace(/\D+/g, '');
    const cleanedIfsc = ifscCode.trim().toUpperCase();

    if (!bankName.trim() || !holderName.trim()) {
      setBankError('Please enter bank name and account holder name.');
      return;
    }
    if (cleanedAcc.length < 6 || cleanedAcc.length > 16) {
      setBankError('Account number must be 6 to 16 digits only.');
      return;
    }
    if (!/^[A-Z0-9]{11}$/.test(cleanedIfsc)) {
      setBankError('IFSC Code must be exactly 11 characters (e.g. SBIN0001234).');
      return;
    }

    const ok = onAddBank({
      bankName: bankName.trim(),
      holderName: holderName.trim(),
      accountNumber: cleanedAcc,
      ifscCode: cleanedIfsc,
    });
    if (ok) {
      setBankName('');
      setHolderName('');
      setAccountNumber('');
      setIfscCode('');
      setBankError('');
      setAdding(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Bank Accounts</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage your saved bank accounts for withdrawals.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {adding ? (
          <form onSubmit={handleSave} className="space-y-3.5 pt-2">
            <button
              type="button"
              onClick={() => {
                setBankError('');
                setAdding(false);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back · Add Bank Account
            </button>
            {bankError && (
              <div className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {bankError}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Bank Name</label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => {
                  setBankName(e.target.value);
                  setBankError('');
                }}
                placeholder="e.g. State Bank of India"
                required
                className="w-full h-11 px-4 text-sm border border-slate-300 rounded-full focus:outline-none focus:border-rose-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Account Holder Name
              </label>
              <input
                type="text"
                value={holderName}
                onChange={(e) => {
                  setHolderName(e.target.value);
                  setBankError('');
                }}
                placeholder="As per bank passbook"
                required
                className="w-full h-11 px-4 text-sm border border-slate-300 rounded-full focus:outline-none focus:border-rose-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Account Number <span className="text-[11px] text-slate-400">(6-16 digits only)</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={16}
                value={accountNumber}
                onChange={(e) => {
                  setAccountNumber(e.target.value.replace(/\D+/g, '').slice(0, 16));
                  setBankError('');
                }}
                placeholder="6-16 digits only"
                required
                className="w-full h-11 px-4 text-sm font-mono border border-slate-300 rounded-full focus:outline-none focus:border-rose-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                IFSC Code <span className="text-[11px] text-slate-400">(11 characters)</span>
              </label>
              <input
                type="text"
                maxLength={11}
                value={ifscCode}
                onChange={(e) => {
                  setIfscCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11));
                  setBankError('');
                }}
                placeholder="E.G. SBIN0001234"
                required
                className="w-full h-11 px-4 text-sm font-mono uppercase border border-slate-300 rounded-full focus:outline-none focus:border-rose-700"
              />
            </div>
            <button
              type="submit"
              className="w-full h-11 rounded-full text-sm font-semibold text-white cursor-pointer"
              style={{
                background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)',
              }}
            >
              Save Bank Account
            </button>
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="w-full h-11 rounded-full border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
          </form>
        ) : (
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-500">
                1 Account = 1 unique Bank Account (cannot be reused on another ID).
              </span>
              {banks.length === 0 && (
                <button
                  type="button"
                  onClick={() => setAdding(true)}
                  className="px-3.5 py-2 rounded-full border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Bank
                </button>
              )}
            </div>

            {banks.length === 0 ? (
              <div className="border border-dashed border-slate-300 rounded-2xl p-6 text-center text-xs text-slate-500">
                No bank account added yet. Add one to withdraw funds.
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {banks.map((b) => (
                  <div
                    key={b.id}
                    className="p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                        <Landmark className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{b.bankName}</div>
                        <div className="text-xs text-slate-500 font-mono">
                          ****{b.accountNumber.slice(-4)} · {b.ifscCode}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteBank(b.id)}
                      aria-label="Remove bank"
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* =========================================================
   4. Transaction History, My Investments, Gift Code, Notifications, Profile, Support, Auth
   ========================================================= */

export const TransactionHistoryPage: React.FC<{
  transactions: WalletTransaction[];
  onBack: () => void;
}> = ({ transactions, onBack }) => {
  const [category, setCategory] = useState<TxCategory>('deposit');

  const items = useMemo(
    () => transactions.filter((t) => t.category === category),
    [transactions, category]
  );

  const emptyLabel =
    category === 'deposit'
      ? 'No deposit transactions yet.'
      : category === 'withdrawal'
        ? 'No withdrawal transactions yet.'
        : 'No other income transactions yet.';

  return (
    <div className="space-y-4 pb-8">
      <div
        className="px-4 sm:px-6 pt-4 pb-6 text-white rounded-b-[28px]"
        style={{
          background: 'linear-gradient(135deg, #d91c2b 0%, #9b0f21 55%, #4a0413 100%)',
        }}
      >
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
            aria-label="Back"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold">Transaction History</h1>
          <div className="w-10" />
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { key: 'deposit', label: 'Deposit' },
              { key: 'withdrawal', label: 'Withdrawal' },
              { key: 'other_income', label: 'Other Income' },
            ] as const
          ).map((tab) => {
            const active = category === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setCategory(tab.key)}
                className={`h-10 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'text-white shadow-sm'
                    : 'bg-rose-50/80 text-slate-700 hover:bg-rose-100/70'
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

        {items.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <EmptyDocumentIllustration className="w-24 h-24 mx-auto" />
            <div className="text-base font-bold text-slate-900">No Transactions Yet</div>
            <p className="text-xs text-slate-500">{emptyLabel}</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map((tx) => (
              <div
                key={tx.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900">{tx.title}</div>
                  <div className="text-xs text-slate-500 font-mono mt-0.5">
                    {tx.id} · {tx.reference}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">{tx.createdAt}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-base font-extrabold text-slate-900 font-mono tabular-nums">
                    {formatINR(tx.amount)}
                  </div>
                  <div
                    className={`text-xs font-semibold mt-0.5 ${
                      tx.status === 'success'
                        ? 'text-emerald-700'
                        : tx.status === 'approved'
                          ? tx.category === 'withdrawal'
                            ? 'text-sky-700'
                            : 'text-emerald-700'
                          : tx.status === 'pending'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                    }`}
                  >
                    {tx.status === 'success'
                      ? 'Success'
                      : tx.status === 'approved'
                        ? 'Approved'
                        : tx.status === 'pending'
                          ? 'Pending'
                          : 'Failed'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const MyInvestmentsPage: React.FC<{
  investments: UserInvestment[];
  onBack: () => void;
  onBrowsePlans: () => void;
}> = ({ investments, onBack, onBrowsePlans }) => (
  <div className="space-y-4 pb-8">
    <div
      className="px-4 sm:px-6 pt-4 pb-6 text-white rounded-b-[28px]"
      style={{
        background: 'linear-gradient(135deg, #d91c2b 0%, #9b0f21 55%, #4a0413 100%)',
      }}
    >
      <div className="max-w-3xl mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
          aria-label="Back"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="text-base font-bold">My Investments</h1>
        <div className="w-10" />
      </div>
    </div>

    <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-3">
      {investments.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 shadow-xs">
          <p className="text-sm text-slate-600">No investments yet.</p>
          <button
            type="button"
            onClick={onBrowsePlans}
            className="px-6 py-2.5 rounded-full text-sm font-semibold text-white cursor-pointer"
            style={{
              background: 'linear-gradient(90deg, #dc2626 0%, #9b0f21 100%)',
            }}
          >
            Browse Plans
          </button>
        </div>
      ) : (
        investments.map((inv) => {
          const unit = inv.durationUnit === 'hours' ? 'hours' : 'days';
          const unitShort = inv.durationUnit === 'hours' ? 'hr' : 'day';
          return (
            <div
              key={inv.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-bold text-slate-900">{inv.planName}</span>
                  {inv.isFixedPlan && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                      Fixed Plan (Payout at completion)
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 font-mono mt-0.5">
                  {inv.id} · Started {inv.createdAt}
                </div>
                <div className="text-xs text-slate-600 mt-1 font-mono tabular-nums">
                  Progress: {inv.daysCredited} / {inv.durationDays} {unit} ·{' '}
                  {inv.isFixedPlan
                    ? `Maturity ₹${(inv.dailyIncome * inv.durationDays).toLocaleString('en-IN')}`
                    : `₹${inv.dailyIncome}/${unitShort}`}
                </div>
              </div>
              <div className="text-right">
                <div className="text-base font-extrabold text-[#4a0413] font-mono tabular-nums">
                  {formatINR(inv.price)}
                </div>
                <div className="text-xs font-semibold text-emerald-700 font-mono tabular-nums">
                  Earned: {formatINR(inv.totalEarned)}
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  </div>
);

export const GiftCodePage: React.FC<{
  redemptions: GiftRedemption[];
  onBack: () => void;
  onRedeemCode: (code: string) => boolean | Promise<boolean>;
}> = ({ redemptions, onBack, onRedeemCode }) => {
  const [code, setCode] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    const ok = await onRedeemCode(code.trim().toUpperCase());
    if (ok) {
      setCode('');
    }
  };

  return (
    <div className="space-y-4 pb-8">
      <div
        className="px-4 sm:px-6 pt-4 pb-6 text-white rounded-b-[28px]"
        style={{
          background: 'linear-gradient(135deg, #d91c2b 0%, #9b0f21 55%, #4a0413 100%)',
        }}
      >
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={onBack}
              className="w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
              aria-label="Back"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h1 className="text-base font-bold">Gift Code</h1>
            <div className="w-10" />
          </div>
          <div className="flex justify-center">
            <img
              src={FRUITGO_ASSETS.giftCoins}
              alt="Gift Code"
              referrerPolicy="no-referrer"
              className="w-32 h-32 rounded-2xl object-cover border border-white/20"
            />
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 space-y-5">
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
              <Ticket className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">Enter Gift Code</div>
              <div className="text-xs text-slate-500">
                Single-use per account · Credited immediately
              </div>
            </div>
          </div>

          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="ENTER CODE (E.G. FRUIT50)"
            required
            className="w-full h-12 px-4 text-sm font-mono tracking-wider uppercase bg-white border border-slate-300 rounded-full focus:outline-none focus:border-rose-700"
          />

          <button
            type="submit"
            className="w-full h-11 rounded-full text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
            style={{
              background: 'linear-gradient(90deg, #dc2626 0%, #9b0f21 100%)',
            }}
          >
            <Gift className="w-4 h-4" />
            Redeem Gift Code
          </button>
        </form>

        <div className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">Redeemed History</h2>
          {redemptions.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <EmptyDocumentIllustration className="w-20 h-20 mx-auto" />
              <div className="text-sm font-bold text-slate-900">No Transactions Yet</div>
              <p className="text-xs text-slate-500">
                No gift codes redeemed yet. Enter an active code above to get started.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
              {redemptions.map((r) => (
                <div key={r.id} className="px-4 py-3 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-mono font-bold text-slate-900">{r.code}</div>
                    <div className="text-xs text-slate-500">{r.redeemedAt}</div>
                  </div>
                  <div className="text-sm font-bold font-mono tabular-nums text-emerald-700">
                    +{formatINR(r.amount)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const NotificationsPage: React.FC<{
  notifications: AppNotification[];
  onBack: () => void;
  onMarkAllRead: () => void;
}> = ({ notifications, onBack, onMarkAllRead }) => (
  <div className="space-y-4 pb-8">
    <div
      className="px-4 sm:px-6 pt-4 pb-6 text-white rounded-b-[28px]"
      style={{
        background: 'linear-gradient(135deg, #d91c2b 0%, #9b0f21 55%, #4a0413 100%)',
      }}
    >
      <div className="max-w-3xl mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
          aria-label="Back"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="text-base font-bold">Notifications</h1>
        <div className="w-10" />
      </div>
    </div>

    <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-3">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onMarkAllRead}
          className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
        >
          Mark all read
        </button>
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
          No notifications yet.
        </div>
      ) : (
        notifications.map((n) => (
          <div
            key={n.id}
            className={`bg-white border rounded-2xl p-4 flex items-start gap-3.5 ${
              n.read ? 'border-slate-200 opacity-80' : 'border-rose-200 shadow-xs'
            }`}
          >
            <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900">{n.title}</div>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.message}</p>
              <div className="text-[11px] text-slate-400 mt-1.5 font-mono">{n.timestamp}</div>
            </div>
          </div>
        ))
      )}
    </div>
  </div>
);

export const ProfilePage: React.FC<{
  user: UserAccount;
  banks: BankAccount[];
  onBack: () => void;
  onSaveProfile: (updates: Partial<UserAccount>) => void;
  onOpenBankModal: () => void;
}> = ({ user, banks, onBack, onSaveProfile, onOpenBankModal }) => {
  const [name, setName] = useState(user.name);
  const [displayName, setDisplayName] = useState(user.displayName);
  const [city, setCity] = useState(user.city);
  const [kycFullName, setKycFullName] = useState(user.kycFullName ?? user.name);
  const [kycDocId, setKycDocId] = useState(user.kycDocumentId ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      name: name.trim() || user.name,
      displayName: displayName.trim() || user.displayName,
      city: city.trim(),
    });
  };

  const handleKycSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!kycFullName.trim() || kycDocId.trim().length < 4) return;
    onSaveProfile({
      kycFullName: kycFullName.trim(),
      kycDocumentId: kycDocId.trim().toUpperCase(),
      kycStatus: 'pending',
    });
  };

  return (
    <div className="space-y-4 pb-10">
      <div
        className="px-4 sm:px-6 pt-4 pb-6 text-white rounded-b-[28px]"
        style={{
          background: 'linear-gradient(135deg, #d91c2b 0%, #9b0f21 55%, #4a0413 100%)',
        }}
      >
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
            aria-label="Back"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold">Profile &amp; Password</h1>
          <div className="w-10" />
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 space-y-4">
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <User className="w-4 h-4 text-rose-700" />
            <span>My Profile</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-700 font-bold text-xl flex items-center justify-center shrink-0 overflow-hidden border border-amber-300">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                user.name.charAt(0).toUpperCase()
              )}
            </div>
            <div>
              <div className="text-base font-bold text-slate-900">{user.displayName}</div>
              <div className="text-xs text-slate-500 font-mono">
                User ID {user.userCode} · +91 {user.phone}
              </div>
              <span className="mt-1 inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium">
                Active
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 px-4 text-sm border border-slate-200 rounded-full focus:outline-none focus:border-rose-700"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Display Name</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full h-11 px-4 text-sm border border-slate-200 rounded-full focus:outline-none focus:border-rose-700"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Optional"
              className="w-full h-11 px-4 text-sm border border-slate-200 rounded-full focus:outline-none focus:border-rose-700"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              New password (optional)
            </label>
            <input
              type="password"
              placeholder="Leave blank to keep current password"
              className="w-full h-11 px-4 text-sm border border-slate-200 rounded-full focus:outline-none focus:border-rose-700"
            />
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-full text-sm font-semibold text-white cursor-pointer"
            style={{
              background: 'linear-gradient(90deg, #dc2626 0%, #9b0f21 100%)',
            }}
          >
            Save changes
          </button>
        </form>

        {/* Preferences */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="text-sm font-bold text-slate-900">Preferences</div>
          <div className="p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between">
            <span className="text-sm text-slate-800">Push notifications</span>
            <button
              type="button"
              onClick={() => onSaveProfile({ pushNotifications: !user.pushNotifications })}
              aria-label="Toggle push notifications"
              className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer ${
                user.pushNotifications ? 'bg-rose-700' : 'bg-slate-300'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  user.pushNotifications ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          <div className="p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between">
            <span className="text-sm text-slate-800">SMS notifications</span>
            <button
              type="button"
              onClick={() => onSaveProfile({ smsNotifications: !user.smsNotifications })}
              aria-label="Toggle SMS notifications"
              className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer ${
                user.smsNotifications ? 'bg-rose-700' : 'bg-slate-300'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  user.smsNotifications ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          <div className="p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between">
            <span className="text-sm text-slate-800">Language</span>
            <select
              value={user.language}
              onChange={(e) =>
                onSaveProfile({ language: e.target.value as 'English' | 'Hindi' })
              }
              className="h-9 px-3 text-sm border border-slate-200 rounded-full bg-white"
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
            </select>
          </div>
        </div>

        {/* Bank Accounts Quick Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Landmark className="w-4 h-4 text-rose-700" />
              <span>Bank Accounts</span>
            </div>
            <button
              type="button"
              onClick={onOpenBankModal}
              className="px-3.5 py-1.5 rounded-full border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              + Add Bank
            </button>
          </div>
          <p className="text-xs text-slate-500">
            {banks.length === 0
              ? 'No bank account added yet. Add one to withdraw funds.'
              : `${banks.length} bank account(s) linked for withdrawals.`}
          </p>
        </div>

        {/* KYC Verification Card */}
        <form
          onSubmit={handleKycSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShieldCheck className="w-4 h-4 text-rose-700" />
              <span>KYC Verification</span>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                user.kycStatus === 'verified'
                  ? 'bg-emerald-50 text-emerald-700'
                  : user.kycStatus === 'pending'
                    ? 'bg-amber-50 text-amber-800'
                    : user.kycStatus === 'rejected'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-slate-100 text-slate-600'
              }`}
            >
              {user.kycStatus ?? 'unverified'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={kycFullName}
              onChange={(e) => setKycFullName(e.target.value)}
              placeholder="Legal Name (as per PAN / ID)"
              disabled={user.kycStatus === 'verified'}
              required
              className="w-full h-11 px-4 text-sm border border-slate-200 rounded-full focus:outline-none focus:border-rose-700 disabled:bg-slate-50"
            />
            <input
              type="text"
              value={kycDocId}
              onChange={(e) => setKycDocId(e.target.value.toUpperCase())}
              placeholder="PAN / ID Number"
              disabled={user.kycStatus === 'verified'}
              required
              className="w-full h-11 px-4 text-sm font-mono uppercase border border-slate-200 rounded-full focus:outline-none focus:border-rose-700 disabled:bg-slate-50"
            />
          </div>
          {user.kycStatus !== 'verified' && (
            <button
              type="submit"
              className="w-full h-11 rounded-full border border-rose-700 text-xs font-semibold text-rose-800 hover:bg-rose-50 cursor-pointer"
            >
              {user.kycStatus === 'pending' ? 'Update Pending KYC' : 'Submit KYC for Admin Approval'}
            </button>
          )}
        </form>
      </div>
    </div>
  );
};

export const SupportPage: React.FC<{
  settings: SiteSettings;
  tickets?: SupportTicket[];
  onCreateTicket?: (subject: string, referenceCode: string, message: string) => void;
  onReplyTicket?: (ticketId: string, text: string) => void;
  onBack: () => void;
  onShowToast: (msg: string) => void;
}> = ({ settings, tickets = [], onCreateTicket, onReplyTicket, onBack, onShowToast }) => {
  const [ticketSubject, setTicketSubject] = useState('Deposit / UTR Verification');
  const [ticketRef, setTicketRef] = useState('');
  const [ticketMsg, setTicketMsg] = useState('');
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});

  const supportNumber = settings.supportWhatsapp;
  const toTelegramHref = (raw: string) => {
    const val = raw.trim();
    if (!val) return 'https://t.me/';
    if (val.startsWith('http://') || val.startsWith('https://')) return val;
    return `https://t.me/${val.replace(/^@/, '')}`;
  };

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketMsg.trim() || !onCreateTicket) return;
    onCreateTicket(ticketSubject.trim(), ticketRef.trim(), ticketMsg.trim());
    setTicketRef('');
    setTicketMsg('');
  };

  return (
    <div className="space-y-4 pb-8">
      <div
        className="px-4 sm:px-6 pt-4 pb-6 text-white rounded-b-[28px]"
        style={{
          background: 'linear-gradient(135deg, #d91c2b 0%, #9b0f21 55%, #4a0413 100%)',
        }}
      >
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onBack}
              className="w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
              aria-label="Back"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h1 className="text-base font-bold">Customer Support</h1>
            <div className="w-10" />
          </div>
          <div className="flex items-center gap-3.5 pb-1">
            <div className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center shrink-0">
              <Headphones className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="text-lg font-bold">24×7 Help Desk</div>
              <div className="text-xs text-rose-100">Reach our official support team quickly</div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 space-y-4">
        {/* In-App Support Tickets & Live Chat (Visible when Admin enables it) */}
        {settings.showSupportTickets && onCreateTicket && (
          <div className="space-y-4">
            <form
              onSubmit={handleSubmitTicket}
              className="bg-white border border-sky-200 rounded-2xl p-5 space-y-3 shadow-xs"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                  <MessageSquareText className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">Submit a Support Ticket</div>
                  <div className="text-xs text-slate-500">
                    Direct live help with Admin for deposits, withdrawals &amp; account queries
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  className="h-10 px-3 text-xs font-semibold border border-slate-300 rounded-xl bg-white"
                >
                  <option value="Deposit / UTR Verification">Deposit / UTR Verification</option>
                  <option value="Withdrawal Delay / Bank Help">Withdrawal Delay / Bank Help</option>
                  <option value="Password / Account Help">Password / Account Help</option>
                  <option value="Team / Salary Query">Team / Salary Query</option>
                  <option value="Other Question">Other Question</option>
                </select>
                <input
                  type="text"
                  value={ticketRef}
                  onChange={(e) => setTicketRef(e.target.value)}
                  placeholder="Optional UTR / Order ID"
                  className="h-10 px-3 text-xs font-mono border border-slate-300 rounded-xl bg-white"
                />
              </div>

              <textarea
                value={ticketMsg}
                onChange={(e) => setTicketMsg(e.target.value)}
                rows={3}
                required
                placeholder="Describe your issue clearly so Admin can reply fast..."
                className="w-full p-3 text-xs border border-slate-300 rounded-xl bg-white"
              />

              <button
                type="submit"
                className="w-full h-11 rounded-full text-xs font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
                style={{ background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)' }}
              >
                <Send className="w-3.5 h-3.5" />
                Submit Ticket to Admin
              </button>
            </form>

            {tickets.length > 0 && (
              <div className="space-y-3">
                <div className="text-sm font-bold text-slate-900">
                  My Support Tickets ({tickets.length})
                </div>
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-slate-900">{t.subject}</div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {t.id}
                          {t.referenceCode ? ` · Ref: ${t.referenceCode}` : ''} · {t.createdAt}
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          t.status === 'resolved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : t.status === 'replied'
                              ? 'bg-sky-50 text-sky-700'
                              : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>

                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {t.messages.map((m) => (
                        <div
                          key={m.id}
                          className={`p-2.5 rounded-xl text-xs ${
                            m.sender === 'admin'
                              ? 'bg-sky-50 border border-sky-200 text-slate-900'
                              : 'bg-slate-50 border border-slate-200 text-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-bold mb-0.5">
                            <span className={m.sender === 'admin' ? 'text-sky-700' : 'text-rose-700'}>
                              {m.sender === 'admin' ? 'Admin Support' : 'You'}
                            </span>
                            <span className="text-slate-400 font-normal">{m.timestamp}</span>
                          </div>
                          <div className="leading-relaxed">{m.text}</div>
                        </div>
                      ))}
                    </div>

                    {t.status !== 'resolved' && onReplyTicket && (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={replyInputs[t.id] ?? ''}
                          onChange={(e) =>
                            setReplyInputs((prev) => ({ ...prev, [t.id]: e.target.value }))
                          }
                          placeholder="Write a follow-up message..."
                          className="flex-1 h-9 px-3 text-xs border border-slate-300 rounded-full bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const txt = (replyInputs[t.id] ?? '').trim();
                            if (!txt) return;
                            onReplyTicket(t.id, txt);
                            setReplyInputs((prev) => ({ ...prev, [t.id]: '' }));
                          }}
                          className="h-9 px-4 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                        >
                          Send
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">WhatsApp Support</div>
                <div className="text-xs text-slate-500 font-mono">{supportNumber}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(supportNumber).catch(() => {});
                onShowToast(`Support number copied: ${supportNumber}`);
              }}
              aria-label="Copy support number"
              className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 cursor-pointer"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => onShowToast('WhatsApp support request queued.')}
            className="w-full h-11 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            Chat on WhatsApp
          </button>
        </div>

        {/* Telegram Customer Service */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-full bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                <Send className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900">Telegram Customer Service</div>
                <div className="text-xs text-slate-500 font-mono truncate">
                  {settings.telegramSupport || '@fruitgo_support'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(settings.telegramSupport).catch(() => {});
                onShowToast('Telegram customer service link copied.');
              }}
              aria-label="Copy Telegram support"
              className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 cursor-pointer shrink-0"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
          <a
            href={toTelegramHref(settings.telegramSupport)}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-11 rounded-full bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Send className="w-4 h-4" />
            Contact Telegram Support
          </a>
        </div>

        {/* Telegram Channel */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                <Megaphone className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900">Official Telegram Channel</div>
                <div className="text-xs text-slate-500 font-mono truncate">
                  {settings.telegramChannel || '@fruitgo_official'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(settings.telegramChannel).catch(() => {});
                onShowToast('Telegram channel link copied.');
              }}
              aria-label="Copy Telegram channel"
              className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 cursor-pointer shrink-0"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
          <a
            href={toTelegramHref(settings.telegramChannel)}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-11 rounded-full text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            style={{ background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)' }}
          >
            <Megaphone className="w-4 h-4" />
            Join Official Telegram Channel
          </a>
        </div>

        <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-100 flex items-start gap-3 text-xs text-slate-600 leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
          <span>
            Keep your registered mobile number or User ID ready for faster help. Official Fruitgo
            support never asks for your password or SMS OTP.
          </span>
        </div>
      </div>
    </div>
  );
};

export const AuthScreens: React.FC<{
  mode: 'auth_login' | 'auth_signup';
  users: UserAccount[];
  brandName?: string;
  initialInviteCode?: string;
  prefillPhone?: string;
  onShowToast?: (msg: string) => void;
  onSwitchMode: (mode: 'auth_login' | 'auth_signup') => void;
  onLoginPhone: (phone: string, password: string) => void;
  onSignupUser: (
    name: string,
    phone: string,
    password: string,
    inviteCode: string
  ) => void | Promise<boolean | void>;
}> = ({
  mode,
  users,
  brandName = 'Global-Seafood-Alliance',
  initialInviteCode = '',
  prefillPhone = '',
  onShowToast,
  onSwitchMode,
  onLoginPhone,
  onSignupUser,
}) => {
  const [signupBusy, setSignupBusy] = useState(false);
  const [phone, setPhone] = useState(prefillPhone || '');
  const [password, setPassword] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [name, setName] = useState('');
  const [inviteCode, setInviteCode] = useState(initialInviteCode);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPass, setShowPass] = useState(false);

  // Validation error messages
  const [passwordMismatchError, setPasswordMismatchError] = useState('');
  const [inviteError, setInviteError] = useState('');
  const [termsError, setTermsError] = useState('');
  const [formError, setFormError] = useState('');

  // 6-digit OTP verification step (Supports both real SMS and preview test mode)
  const [otpStep, setOtpStep] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpPreviewCode, setOtpPreviewCode] = useState('');
  const [otpMode, setOtpMode] = useState<'sms_sent' | 'preview_fallback'>('sms_sent');
  const [otpResendTimer, setOtpResendTimer] = useState(0);
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');

  // Forgot Password state
  const [forgotPasswordStep, setForgotPasswordStep] = useState(false);
  const [forgotPhone, setForgotPhone] = useState('');
  const [forgotOtpSent, setForgotOtpSent] = useState(false);
  const [forgotPreviewOtp, setForgotPreviewOtp] = useState('');
  const [forgotOtpInput, setForgotOtpInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState(false);

  React.useEffect(() => {
    if (prefillPhone) {
      setPhone(prefillPhone);
    }
  }, [prefillPhone]);

  React.useEffect(() => {
    if (initialInviteCode) {
      setInviteCode(initialInviteCode);
    }
  }, [initialInviteCode]);

  React.useEffect(() => {
    setOtpStep(false);
    setOtpSending(false);
    setOtpPreviewCode('');
    setOtpResendTimer(0);
    setOtpInput('');
    setOtpError('');
    setForgotPasswordStep(false);
    setForgotPhone('');
    setForgotOtpSent(false);
    setForgotPreviewOtp('');
    setForgotOtpInput('');
    setNewPassword('');
    setConfirmNewPassword('');
    setForgotError('');
    setForgotSuccess(false);
    setPasswordMismatchError('');
    setInviteError('');
    setTermsError('');
    setFormError('');
  }, [mode]);

  React.useEffect(() => {
    if (otpResendTimer <= 0) return;
    const t = window.setTimeout(() => setOtpResendTimer((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [otpResendTimer]);

  const sendOtpCode = async (cleanedPhone: string): Promise<boolean> => {
    setOtpSending(true);
    setOtpError('');
    try {
      const res = await fetch('/api/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: cleanedPhone }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        mode?: 'sms_sent' | 'preview_fallback';
        previewOtp?: string;
        resendInSeconds?: number;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        if (typeof data.resendInSeconds === 'number' && data.resendInSeconds > 0) {
          setOtpResendTimer(data.resendInSeconds);
        }
        const errMsg = data.error || 'Failed to send SMS OTP. Please try again.';
        setFormError(errMsg);
        setOtpError(errMsg);
        onShowToast?.(errMsg);
        return false;
      }

      const modeVal = data.mode === 'preview_fallback' ? 'preview_fallback' : 'sms_sent';
      setOtpMode(modeVal);
      setOtpPreviewCode(modeVal === 'preview_fallback' && data.previewOtp ? data.previewOtp : '');
      setOtpInput('');
      setOtpResendTimer(typeof data.resendInSeconds === 'number' ? data.resendInSeconds : 30);
      onShowToast?.(
        modeVal === 'sms_sent'
          ? `6-digit SMS OTP sent to +91 ${cleanedPhone}`
          : `Test OTP generated for +91 ${cleanedPhone}`
      );
      return true;
    } catch {
      const errMsg = 'Network error sending SMS OTP. Please try again.';
      setFormError(errMsg);
      setOtpError(errMsg);
      onShowToast?.(errMsg);
      return false;
    } finally {
      setOtpSending(false);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    onLoginPhone(phone.replace(/\D+/g, ''), password);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPhone = phone.replace(/\D+/g, '');
    let hasError = false;

    setFormError('');
    setPasswordMismatchError('');
    setInviteError('');
    setTermsError('');

    if (!name.trim()) {
      setFormError('Please enter your full name.');
      hasError = true;
    } else if (cleanedPhone.length !== 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      hasError = true;
    } else if (users.some((u) => u.phone.replace(/\D+/g, '') === cleanedPhone)) {
      setFormError('This mobile number is already registered');
      onShowToast?.('This mobile number is already registered');
      return;
    }

    if (!password || password.length < 4) {
      setPasswordMismatchError('Please create a strong password (minimum 4 characters).');
      hasError = true;
    } else if (password !== confirmPass) {
      setPasswordMismatchError('Passwords do not match');
      hasError = true;
    }

    if (!inviteCode.trim()) {
      setInviteError('Invitation code is required');
      hasError = true;
    }

    if (!acceptedTerms) {
      setTermsError('Please accept the Terms & Conditions and Privacy Policy');
      hasError = true;
    }

    if (hasError) return;

    const sent = await sendOtpCode(cleanedPhone);
    if (sent) {
      setOtpStep(true);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedOtp = otpInput.replace(/\D+/g, '');
    if (cleanedOtp.length !== 6) {
      setOtpError('Please enter the 6-digit SMS code.');
      return;
    }
    const cleanedPhone = phone.replace(/\D+/g, '');
    setSignupBusy(true);
    setOtpError('');
    try {
      const verifyRes = await fetch('/api/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: cleanedPhone, code: cleanedOtp }),
      });
      const verifyData = (await verifyRes.json().catch(() => ({}))) as {
        ok?: boolean;
        verified?: boolean;
        error?: string;
      };
      if (!verifyRes.ok || !verifyData.ok || !verifyData.verified) {
        setOtpError(verifyData.error || 'Invalid 6-digit SMS code. Please check and try again.');
        return;
      }

      const result = await onSignupUser(name.trim(), cleanedPhone, password, inviteCode.trim());
      if (result === false) {
        setOtpStep(false);
        setFormError('This mobile number is already registered');
        return;
      }
      setOtpStep(false);
    } catch {
      setOtpError('Network error verifying OTP. Please try again.');
    } finally {
      setSignupBusy(false);
    }
  };

  return (
    <div className="min-h-[82vh] bg-white pb-10">
      <div
        className="px-4 pt-6 pb-8 rounded-b-[32px] text-center"
        style={{
          background: 'linear-gradient(135deg, #d91c2b 0%, #9b0f21 55%, #4a0413 100%)',
        }}
      >
        <img
          src={FRUITGO_ASSETS.walletCoins}
          alt={brandName}
          referrerPolicy="no-referrer"
          className="w-28 h-28 rounded-2xl object-cover mx-auto border border-white/25 shadow-lg"
        />
      </div>

      <div className="max-w-md mx-auto px-5 pt-6 space-y-4">
        {mode === 'auth_login' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                Welcome Back to
                <br />
                {brandName}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Freshness you can taste — sign in to continue
              </p>
            </div>

            <div className="h-12 px-4 rounded-full border border-slate-300 flex items-center gap-2.5 bg-white">
              <Phone className="w-4 h-4 text-rose-700 shrink-0" />
              <span className="text-xs font-semibold text-slate-700 shrink-0">+91</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile Number"
                required
                className="w-full text-sm focus:outline-none font-mono"
              />
            </div>

            <div className="h-12 px-4 rounded-full border border-slate-300 flex items-center gap-2.5 bg-white">
              <Lock className="w-4 h-4 text-rose-700 shrink-0" />
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                required
                className="w-full text-sm focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPass ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
            </div>

            <button
              type="submit"
              className="w-full h-12 rounded-full text-sm font-semibold text-white inline-flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
              style={{
                background: 'linear-gradient(90deg, #dc2626 0%, #9b0f21 100%)',
              }}
            >
              Log In
              <ChevronRight className="w-4 h-4" />
            </button>

            <p className="text-center text-xs text-slate-600">
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => onSwitchMode('auth_signup')}
                className="font-bold text-slate-900 hover:text-rose-700 cursor-pointer"
              >
                Create Account
              </button>
            </p>
          </form>
        ) : forgotPasswordStep ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setForgotError('');
              const cleanedPhone = forgotPhone.replace(/\D+/g, '');
              if (cleanedPhone.length !== 10) {
                setForgotError('Please enter a valid 10-digit mobile number.');
                return;
              }

              if (!forgotOtpSent) {
                const sent = await sendOtpCode(cleanedPhone);
                if (sent) {
                  setForgotOtpSent(true);
                  setForgotPreviewOtp(otpPreviewCode);
                }
                return;
              }

              const cleanedOtp = forgotOtpInput.replace(/\D+/g, '');
              if (cleanedOtp.length !== 6) {
                setForgotError('Please enter the 6-digit OTP code.');
                return;
              }
              if (!newPassword || newPassword.length < 4) {
                setForgotError('Please enter new password (minimum 4 characters).');
                return;
              }
              if (newPassword !== confirmNewPassword) {
                setForgotError('Passwords do not match.');
                return;
              }

              try {
                const verifyRes = await fetch('/api/otp/verify', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ phone: cleanedPhone, code: cleanedOtp }),
                });
                const verifyData = (await verifyRes.json().catch(() => ({}))) as {
                  ok?: boolean;
                  verified?: boolean;
                  error?: string;
                };
                if (!verifyRes.ok || !verifyData.ok || !verifyData.verified) {
                  setForgotError(verifyData.error || 'Invalid 6-digit OTP code. Please check and try again.');
                  return;
                }

                const userObj = users.find((u) => u.phone.replace(/\D+/g, '') === cleanedPhone);
                if (!userObj) {
                  setForgotError('Mobile number is not registered with an account.');
                  return;
                }
                userObj.password = newPassword;
                setForgotSuccess(true);
                onShowToast?.('Password successfully updated! Please log in.');
                window.setTimeout(() => {
                  setForgotPasswordStep(false);
                  setForgotOtpSent(false);
                  onSwitchMode('auth_login');
                }, 1500);
              } catch {
                setForgotError('Network error resetting password. Please try again.');
              }
            }}
            className="space-y-4"
          >
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">Forgot Password</h1>
              <p className="text-xs text-slate-500 mt-1">
                Enter your mobile number to receive 6 digit OTP &amp; reset your password.
              </p>
            </div>

            {forgotError && (
              <div className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {forgotError}
              </div>
            )}

            {forgotSuccess && (
              <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                Password updated successfully! Redirecting to login...
              </div>
            )}

            <div className="h-12 px-4 rounded-full border border-slate-300 flex items-center gap-2.5 bg-white">
              <Phone className="w-4 h-4 text-rose-700 shrink-0" />
              <span className="text-xs font-semibold text-slate-700 shrink-0">+91</span>
              <input
                type="tel"
                value={forgotPhone}
                onChange={(e) => setForgotPhone(e.target.value)}
                placeholder="Mobile Number"
                required
                disabled={forgotOtpSent}
                className="w-full text-sm focus:outline-none font-mono disabled:bg-transparent"
              />
            </div>

            {forgotOtpSent && (
              <>
                {otpMode === 'preview_fallback' && (
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-semibold text-amber-900">
                        Test Mode OTP Code
                      </div>
                      <div className="text-lg font-extrabold font-mono tracking-[0.25em] text-rose-700 mt-0.5">
                        {otpPreviewCode || forgotPreviewOtp}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setForgotOtpInput(otpPreviewCode || forgotPreviewOtp)}
                      className="px-3 py-1.5 rounded-full bg-white border border-amber-300 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer shrink-0"
                    >
                      Auto-fill
                    </button>
                  </div>
                )}

                <div className="h-12 px-4 rounded-full border border-rose-700 flex items-center gap-2.5 bg-white">
                  <ShieldCheck className="w-4 h-4 text-rose-700 shrink-0" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={forgotOtpInput}
                    onChange={(e) => setForgotOtpInput(e.target.value.replace(/\D+/g, '').slice(0, 6))}
                    placeholder="Enter 6 digit OTP"
                    required
                    className="w-full text-sm font-mono tracking-[0.2em] focus:outline-none"
                  />
                </div>

                <div className="h-12 px-4 rounded-full border border-slate-300 flex items-center gap-2.5 bg-white">
                  <Lock className="w-4 h-4 text-rose-700 shrink-0" />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Please enter new password"
                    required
                    className="w-full text-sm focus:outline-none"
                  />
                </div>

                <div className="h-12 px-4 rounded-full border border-slate-300 flex items-center gap-2.5 bg-white">
                  <Lock className="w-4 h-4 text-rose-700 shrink-0" />
                  <input
                    type="password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Please enter confirm password"
                    required
                    className="w-full text-sm focus:outline-none"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={otpSending || forgotSuccess}
              className="w-full h-12 rounded-full text-sm font-semibold text-white inline-flex items-center justify-center gap-1.5 shadow-md cursor-pointer disabled:opacity-60"
              style={{
                background: 'linear-gradient(90deg, #dc2626 0%, #9b0f21 100%)',
              }}
            >
              {otpSending ? 'Sending OTP...' : !forgotOtpSent ? 'Send OTP' : 'Reset Password'}
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-between text-xs px-1">
              <button
                type="button"
                onClick={() => {
                  setForgotPasswordStep(false);
                  setForgotOtpSent(false);
                }}
                className="font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Back to Login
              </button>
              {forgotOtpSent && (
                <button
                  type="button"
                  onClick={() => void sendOtpCode(forgotPhone.replace(/\D+/g, ''))}
                  className="font-bold text-rose-700 hover:underline cursor-pointer"
                >
                  Resend Code
                </button>
              )}
            </div>
          </form>
        ) : otpStep ? (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">Verify Mobile Number</h1>
              <p className="text-xs text-slate-600 mt-1">
                Enter the 6-digit code SMS sent to{' '}
                <span className="font-mono font-bold text-slate-900">
                  +91 {phone.replace(/\D+/g, '')}
                </span>
              </p>
            </div>

            {otpMode === 'preview_fallback' && otpPreviewCode ? (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold text-amber-900">
                    Test Mode OTP Code
                  </div>
                  <div className="text-lg font-extrabold font-mono tracking-[0.25em] text-rose-700 mt-0.5">
                    {otpPreviewCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOtpInput(otpPreviewCode)}
                  className="px-3 py-1.5 rounded-full bg-white border border-amber-300 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer shrink-0"
                >
                  Auto-fill
                </button>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium">
                6-digit verification SMS sent to +91 {phone.replace(/\D+/g, '')}. Please check your SMS inbox (valid for 5 minutes).
              </div>
            )}

            <div className="space-y-1">
              <div className="h-12 px-4 rounded-full border border-rose-700 flex items-center gap-2.5 bg-white">
                <ShieldCheck className="w-4 h-4 text-rose-700 shrink-0" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) => {
                    setOtpInput(e.target.value.replace(/\D+/g, '').slice(0, 6));
                    setOtpError('');
                  }}
                  placeholder="Enter 6-digit SMS code"
                  className="w-full text-base font-mono tracking-[0.25em] focus:outline-none"
                />
              </div>
              {otpError && (
                <p className="text-xs font-semibold text-rose-700 px-2">{otpError}</p>
              )}
            </div>

            <div className="flex items-center justify-between text-xs px-1">
              <button
                type="button"
                onClick={() => setOtpStep(false)}
                className="font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Edit Mobile Number
              </button>
              <button
                type="button"
                disabled={otpSending || otpResendTimer > 0}
                onClick={() => void sendOtpCode(phone.replace(/\D+/g, ''))}
                className="font-bold text-rose-700 hover:underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {otpSending
                  ? 'Sending...'
                  : otpResendTimer > 0
                  ? `Resend in ${otpResendTimer}s`
                  : 'Resend Code'}
              </button>
            </div>

            <button
              type="submit"
              disabled={signupBusy}
              className="w-full h-12 rounded-full text-sm font-semibold text-white inline-flex items-center justify-center gap-1.5 shadow-md cursor-pointer disabled:opacity-60"
              style={{
                background: 'linear-gradient(90deg, #dc2626 0%, #9b0f21 100%)',
              }}
            >
              {signupBusy ? 'Creating Account...' : 'Verify & Continue to Login'}
              <ChevronRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignup} noValidate className="space-y-3.5">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                Create Your
                <br />
                {brandName} Account
              </h1>
              <p className="text-xs text-slate-500 mt-1">Freshness meets growth — join today.</p>
            </div>

            {formError && (
              <div className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {formError}
              </div>
            )}

            <div className="h-12 px-4 rounded-full border border-rose-700 flex items-center gap-2.5 bg-white">
              <User className="w-4 h-4 text-rose-700 shrink-0" />
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setFormError('');
                }}
                placeholder="Enter your full name"
                className="w-full text-sm focus:outline-none"
              />
            </div>

            <div className="h-12 px-4 rounded-full border border-slate-300 flex items-center gap-2.5 bg-white">
              <Phone className="w-4 h-4 text-rose-700 shrink-0" />
              <span className="text-xs font-semibold text-slate-700 shrink-0">+91</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setFormError('');
                }}
                placeholder="Enter your mobile number"
                className="w-full text-sm focus:outline-none font-mono"
              />
            </div>

            <div className="h-12 px-4 rounded-full border border-slate-300 flex items-center gap-2.5 bg-white">
              <Lock className="w-4 h-4 text-rose-700 shrink-0" />
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setPasswordMismatchError('');
                }}
                placeholder="Create a strong password"
                className="w-full text-sm focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPass ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
            </div>

            <div className="space-y-1">
              <div className="h-12 px-4 rounded-full border border-slate-300 flex items-center gap-2.5 bg-white">
                <Lock className="w-4 h-4 text-rose-700 shrink-0" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={confirmPass}
                  onChange={(e) => {
                    setConfirmPass(e.target.value);
                    setPasswordMismatchError('');
                  }}
                  placeholder="Re-enter your password"
                  className="w-full text-sm focus:outline-none"
                />
              </div>
              {passwordMismatchError && (
                <p className="text-xs font-semibold text-rose-700 px-3">
                  {passwordMismatchError}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <div className="h-12 px-4 rounded-full border border-slate-300 flex items-center gap-2.5 bg-white">
                <Gift className="w-4 h-4 text-rose-700 shrink-0" />
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => {
                    setInviteCode(e.target.value.toUpperCase());
                    setInviteError('');
                  }}
                  placeholder="Enter invitation code *"
                  className="w-full text-sm focus:outline-none font-mono uppercase"
                />
              </div>
              {inviteError && (
                <p className="text-xs font-semibold text-rose-700 px-3">{inviteError}</p>
              )}
            </div>

            <div className="space-y-1 px-1">
              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => {
                    setAcceptedTerms(e.target.checked);
                    setTermsError('');
                  }}
                  className="mt-0.5 h-4 w-4 accent-rose-700 shrink-0"
                />
                <span>I agree to the Terms &amp; Conditions and Privacy Policy.</span>
              </label>
              {termsError && (
                <p className="text-xs font-semibold text-rose-700 pl-6">{termsError}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={otpSending}
              className="w-full h-12 rounded-full text-sm font-semibold text-white inline-flex items-center justify-center gap-1.5 shadow-md cursor-pointer disabled:opacity-60"
              style={{
                background: 'linear-gradient(90deg, #dc2626 0%, #9b0f21 100%)',
              }}
            >
              {otpSending ? 'Sending SMS OTP...' : 'Sign Up'}
              <ChevronRight className="w-4 h-4" />
            </button>

            <p className="text-center text-xs text-slate-600">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => onSwitchMode('auth_login')}
                className="font-bold text-slate-900 hover:text-rose-700 cursor-pointer"
              >
                Log In
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
};
