import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  Gift,
  Info,
  Plus,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import { FRUITGO_ASSETS } from '../../data/initialData';
import { AppSubPage, FruitPlan, PlanTier, SiteSettings, UserAccount, UserInvestment } from '../../types';
import { formatINR } from '../../utils/format';
import { FruitArtwork } from '../FruitVisuals';

interface PlansTabProps {
  user: UserAccount;
  plans: FruitPlan[];
  investments: UserInvestment[];
  settings: SiteSettings;
  onPurchasePlan: (planId: string) => boolean;
  onOpenSubPage: (page: AppSubPage) => void;
}

export const PlansTab: React.FC<PlansTabProps> = ({
  user,
  plans,
  investments,
  settings,
  onPurchasePlan,
  onOpenSubPage,
}) => {
  const [filter, setFilter] = useState<'all' | PlanTier>('all');
  const [selectedPlan, setSelectedPlan] = useState<FruitPlan | null>(null);

  const userPurchasedCountMap = useMemo(() => {
    const map: Record<string, number> = {};
    investments.forEach((inv) => {
      if (inv.userId === user.id) {
        map[inv.planId] = (map[inv.planId] || 0) + 1;
      }
    });
    return map;
  }, [investments, user.id]);

  const visiblePlans = useMemo(
    () =>
      plans.filter(
        (p) => p.isActive && (filter === 'all' || p.tier === filter)
      ),
    [plans, filter]
  );

  const totalBalance = user.rechargeBalance + user.withdrawableBalance;

  const handleConfirmPurchase = () => {
    if (!selectedPlan) return;
    const ok = onPurchasePlan(selectedPlan.id);
    if (ok) {
      setSelectedPlan(null);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Top Crimson Promotional Header */}
      <div
        className="px-4 sm:px-6 pt-5 pb-6 text-white rounded-b-[28px]"
        style={{
          background: 'linear-gradient(135deg, #d91c2b 0%, #9b0f21 55%, #4a0413 100%)',
        }}
      >
        <div className="max-w-5xl mx-auto">
          <div className="rounded-2xl border border-amber-300/30 bg-black/20 p-5 flex items-center justify-between gap-4 overflow-hidden">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold leading-snug text-white">
                Choose Your Plan &amp; Start Earning Today!
              </h1>
              <p className="text-xs text-rose-100 mt-1.5">
                Daily rewards credit directly to your withdrawable wallet every 24 hours.
              </p>
            </div>
            <img
              src={settings.plansBannerUrl?.trim() || FRUITGO_ASSETS.giftCoins}
              alt="Plan Rewards"
              referrerPolicy="no-referrer"
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl object-cover shrink-0 border border-white/15"
            />
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-4">
        {/* Filter Pill Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: 'all', label: 'All Plans' },
              { key: 'popular', label: 'Popular' },
              { key: 'sweet', label: 'Sweet' },
              { key: 'premium', label: 'Premium' },
              { key: 'plants', label: 'Plants' },
              { key: 'fixed', label: 'Fixed Plan' },
            ] as const
          ).map((item) => {
            const active = filter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key)}
                className={`h-10 px-4 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'text-white shadow-sm'
                    : 'bg-rose-50/80 text-slate-700 hover:bg-rose-100/70 border border-rose-100'
                }`}
                style={
                  active
                    ? { background: 'linear-gradient(90deg, #b91c1c 0%, #4a0413 100%)' }
                    : undefined
                }
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Welcome Offer Banner */}
        <div
          className="rounded-2xl p-4 sm:p-5 text-white flex items-center gap-3.5 border border-emerald-500/40"
          style={{
            background: 'linear-gradient(135deg, #166534 0%, #15803d 60%, #064e3b 100%)',
          }}
        >
          <div className="w-11 h-11 rounded-full bg-amber-300 text-emerald-950 flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1 text-[11px] font-bold tracking-wide text-amber-300 uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              Welcome Offer · First Plan Only
            </div>
            <div className="text-sm sm:text-base font-bold mt-0.5">
              Invest for the First Time &amp; Get ₹{settings.welcomeBonus} Bonus!
            </div>
            <div className="text-xs text-emerald-100 mt-0.5">
              Automatically credited to your wallet after your first active investment.
            </div>
          </div>
        </div>

        {/* Fruit Plans Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {visiblePlans.map((plan) => {
            const purchasedCount = userPurchasedCountMap[plan.id] || 0;
            const maxLimit = plan.purchaseLimit ?? 1;
            const isLimitReached = maxLimit > 0 && purchasedCount >= maxLimit;
            return (
              <div
                key={plan.id}
                className={`bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between shadow-xs transition-colors relative ${
                  plan.isSoldOut || isLimitReached ? 'opacity-85 bg-slate-50/60' : 'hover:border-rose-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-semibold capitalize">
                      {plan.tier === 'fixed' ? 'Fixed Plan' : plan.tier}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-semibold font-mono">
                        Limit: {purchasedCount}/{maxLimit}
                      </span>
                      {plan.isSoldOut && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-bold uppercase tracking-wide">
                          Sold Out
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="h-28 sm:h-32 flex items-center justify-center bg-slate-50 rounded-xl overflow-hidden border border-slate-100">
                    <FruitArtwork
                      svgKey={plan.svgKey}
                      imageUrl={plan.imageUrl}
                      alt={plan.name}
                      className={`h-full w-full ${plan.imageUrl ? 'object-cover' : 'object-contain'} ${plan.isSoldOut ? 'grayscale opacity-70' : ''}`}
                    />
                  </div>
                  <div className="mt-3 text-center">
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                      {plan.name}
                    </h2>
                    <div className="mt-1 text-xl sm:text-2xl font-extrabold text-[#4a0413] font-mono tabular-nums">
                      ₹{plan.price.toLocaleString('en-IN')}
                    </div>
                    <div className="mt-1 inline-flex items-center gap-1 text-xs text-slate-600 font-mono tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      <span>
                        {plan.tier === 'fixed'
                          ? `₹${(plan.dailyIncome * plan.durationDays).toLocaleString('en-IN')} after ${plan.durationDays} ${plan.durationUnit === 'hours' ? 'hrs' : 'days'}`
                          : `₹${plan.dailyIncome} / ${plan.durationUnit === 'hours' ? 'hour' : 'day'}`}
                      </span>
                    </div>
                  </div>
                </div>

                {plan.isSoldOut ? (
                  <button
                    type="button"
                    disabled
                    className="mt-4 w-full h-10 rounded-full text-xs font-semibold text-slate-500 bg-slate-200 cursor-not-allowed"
                  >
                    Sold Out
                  </button>
                ) : isLimitReached ? (
                  <button
                    type="button"
                    disabled
                    className="mt-4 w-full h-10 rounded-full text-xs font-semibold text-amber-800 bg-amber-100 cursor-not-allowed"
                  >
                    Limit Reached ({purchasedCount}/{maxLimit})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSelectedPlan(plan)}
                    className="mt-4 w-full h-10 rounded-full text-xs font-semibold text-white inline-flex items-center justify-center gap-1 transition-opacity hover:opacity-95 cursor-pointer"
                    style={{
                      background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)',
                    }}
                  >
                    View Details
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Plan Details Modal / Bottom Sheet */}
      {selectedPlan && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mb-3 sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center overflow-hidden shrink-0">
                  <FruitArtwork
                    svgKey={selectedPlan.svgKey}
                    imageUrl={selectedPlan.imageUrl}
                    alt={selectedPlan.name}
                    className={`w-full h-full ${selectedPlan.imageUrl ? 'object-cover' : 'object-contain p-1.5'}`}
                  />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{selectedPlan.name}</h3>
                  <div className="text-2xl font-extrabold text-[#4a0413] font-mono tabular-nums mt-0.5">
                    ₹{selectedPlan.price.toLocaleString('en-IN')}
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-xs font-semibold text-[#4a0413] font-mono tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-rose-700" />
                    {selectedPlan.tier === 'fixed'
                      ? `Fixed Total ₹${(selectedPlan.dailyIncome * selectedPlan.durationDays).toLocaleString('en-IN')} (${selectedPlan.durationDays} ${selectedPlan.durationUnit === 'hours' ? 'hrs' : 'days'})`
                      : `₹${selectedPlan.dailyIncome} / ${selectedPlan.durationUnit === 'hours' ? 'hour' : 'day'}`}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                aria-label="Close plan details"
                className="w-9 h-9 rounded-full border border-rose-200 text-rose-700 flex items-center justify-center hover:bg-rose-50 shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-700">
              {selectedPlan.description}
            </p>

            <div className="mt-4 pt-4 border-t border-slate-200">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-3">
                <ShieldCheck className="w-4 h-4 text-rose-700" />
                <span>Plan Benefits</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 mb-3">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Investment</div>
                  <div className="text-sm font-extrabold text-slate-900 font-mono tabular-nums mt-0.5">
                    ₹{selectedPlan.price.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">
                    {selectedPlan.durationUnit === 'hours' ? 'Hourly Income' : 'Daily Income'}
                  </div>
                  <div className="text-sm font-extrabold text-emerald-700 font-mono tabular-nums mt-0.5">
                    ₹{selectedPlan.dailyIncome.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Period</div>
                  <div className="text-sm font-extrabold text-slate-900 font-mono tabular-nums mt-0.5">
                    {selectedPlan.durationDays} {selectedPlan.durationUnit === 'hours' ? 'hours' : 'days'}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-rose-50/70 border border-rose-200">
                  <div className="text-[11px] text-rose-700 font-medium">Total Income</div>
                  <div className="text-sm font-extrabold text-[#4a0413] font-mono tabular-nums mt-0.5">
                    ₹{Math.round(selectedPlan.dailyIncome * selectedPlan.durationDays).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>
              <ul className="space-y-2 text-xs text-slate-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-rose-700 shrink-0" />
                  <span>Rewards credited to your withdrawable wallet</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-rose-700 shrink-0" />
                  <span>
                    {selectedPlan.tier === 'fixed'
                      ? `Unlocks automatically when ${selectedPlan.durationDays} ${selectedPlan.durationUnit === 'hours' ? 'hours' : 'days'} complete`
                      : `First reward after ${selectedPlan.durationUnit === 'hours' ? '1 hour' : '24 hours'}`}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-rose-700 shrink-0" />
                  <span>Track your earnings in My Investments</span>
                </li>
              </ul>
            </div>

            <div className="mt-4 p-3.5 rounded-2xl bg-rose-50/70 border border-rose-100 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white text-rose-700 flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Payment Method</div>
                <div className="text-xs font-bold text-slate-900">
                  {settings.appName?.trim() || 'Global-Seafood-Alliance'} Wallet
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] text-slate-500">Available Wallet Balance</div>
                <div className="text-lg font-extrabold text-[#4a0413] font-mono tabular-nums">
                  {formatINR(totalBalance)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedPlan(null);
                  onOpenSubPage('deposit');
                }}
                className="h-10 px-4 rounded-full border border-rose-700 text-xs font-semibold text-rose-800 hover:bg-rose-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Deposit Funds
              </button>
            </div>

            {totalBalance < selectedPlan.price && (
              <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
                <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  Insufficient balance. Deposit ₹
                  {(selectedPlan.price - totalBalance).toLocaleString('en-IN')} to purchase this plan.
                </span>
              </div>
            )}

            <button
              type="button"
              disabled={Boolean(selectedPlan.isSoldOut) || totalBalance < selectedPlan.price}
              onClick={handleConfirmPurchase}
              className={`mt-4 w-full h-12 rounded-full text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-opacity ${
                !selectedPlan.isSoldOut && totalBalance >= selectedPlan.price
                  ? 'cursor-pointer hover:opacity-95'
                  : 'opacity-50 cursor-not-allowed'
              }`}
              style={{
                background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)',
              }}
            >
              <CheckCircle2 className="w-4 h-4" />
              {selectedPlan.isSoldOut ? 'Sold Out' : 'Confirm Purchase'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
