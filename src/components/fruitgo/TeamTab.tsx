import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  Copy,
  Lock,
  MessageCircle,
  Search,
  ShieldCheck,
  Star,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { FRUITGO_ASSETS } from '../../data/initialData';
import { FruitPlan, SiteSettings, TeamMember, UserAccount, UserInvestment, WalletTransaction } from '../../types';
import { formatINR, todayISO } from '../../utils/format';

interface TeamTabProps {
  user: UserAccount;
  plans: FruitPlan[];
  teamMembers: TeamMember[];
  investments?: UserInvestment[];
  transactions?: WalletTransaction[];
  settings: SiteSettings;
  showLevelsPage: boolean;
  onToggleLevelsPage: (open: boolean) => void;
  onShowToast: (msg: string) => void;
  onUpdateMemberPhone?: (memberId: string, userCode: string, phone: string) => void;
}

export const TeamTab: React.FC<TeamTabProps> = ({
  user,
  plans,
  teamMembers,
  investments = [],
  transactions = [],
  settings,
  showLevelsPage,
  onToggleLevelsPage,
  onShowToast,
  onUpdateMemberPhone,
}) => {
  const [activeLevel, setActiveLevel] = useState<'B' | 'C' | 'D'>('B');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [phoneEditorMember, setPhoneEditorMember] = useState<{
    id: string;
    name: string;
    userCode: string;
    currentPhone: string;
  } | null>(null);
  const [phoneInput, setPhoneInput] = useState('');

  const todayIso = todayISO();
  const todayGbPrefix = useMemo(
    () =>
      new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    []
  );
  const directMemberIds = useMemo(
    () => new Set(teamMembers.filter((m) => m.level === 'B').map((m) => m.id)),
    [teamMembers]
  );

  const activeCount = useMemo(
    () => teamMembers.filter((m) => m.isActive).length,
    [teamMembers]
  );

  const levelMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return teamMembers.filter((m) => {
      const matchesLevel = m.level === activeLevel;
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' ? m.isActive : !m.isActive);
      const matchesQuery =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.userCode.toLowerCase().includes(q) ||
        (m.phone && m.phone.toLowerCase().includes(q));
      return matchesLevel && matchesStatus && matchesQuery;
    });
  }, [teamMembers, activeLevel, statusFilter, searchQuery]);

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedDirectLink, setCopiedDirectLink] = useState(false);

  const inviteBaseUrl = useMemo(() => {
    const raw = (settings.inviteLinkDomain || 'https://global-seafood-alliance.com').trim().replace(/\/+$/, '');
    return raw || 'https://global-seafood-alliance.com';
  }, [settings.inviteLinkDomain]);

  const invitationLink = `${inviteBaseUrl}/signup?invite=${user.userCode}`;

  const directAppOrigin = useMemo(() => {
    try {
      return window.location.origin.replace(/\/+$/, '');
    } catch {
      return '';
    }
  }, []);

  const directAppLink = `${directAppOrigin}/signup?invite=${user.userCode}`;

  const buildWhatsAppLink = (member: TeamMember) => {
    const digits = (member.phone || '').replace(/\D/g, '');
    if (digits.length < 10) return null;
    const waDigits =
      digits.length === 10
        ? `91${digits}`
        : digits.length === 11 && digits.startsWith('0')
          ? `91${digits.slice(1)}`
          : digits.length === 12 && digits.startsWith('91')
            ? digits
            : digits;
    const appTitle = settings.appName?.trim() || 'Global-Seafood-Alliance';
    const text = `Hi ${member.name} (${member.userCode}), check out ${appTitle}! Your account is linked under my team. Open here to invest & claim rewards: ${directAppLink}`;
    return `https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`;
  };

  const levelCounts = useMemo(() => {
    const inLevel = teamMembers.filter((m) => m.level === activeLevel);
    return {
      total: inLevel.length,
      active: inLevel.filter((m) => m.isActive).length,
      inactive: inLevel.filter((m) => !m.isActive).length,
    };
  }, [teamMembers, activeLevel]);

  const copyReferralLink = async () => {
    try {
      await navigator.clipboard.writeText(invitationLink);
    } catch {
      // Fallback ignored
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2500);
    onShowToast('Invitation link copied.');
  };

  const copyDirectReferralLink = async () => {
    try {
      await navigator.clipboard.writeText(directAppLink);
    } catch {
      // Fallback ignored
    }
    setCopiedDirectLink(true);
    window.setTimeout(() => setCopiedDirectLink(false), 2500);
    onShowToast('Direct live invite link copied.');
  };

  const copyInviteCodeOnly = async () => {
    try {
      await navigator.clipboard.writeText(user.userCode);
    } catch {
      // ignore
    }
    onShowToast(`Invitation code ${user.userCode} copied.`);
  };

  if (showLevelsPage) {
    const commissionText =
      activeLevel === 'B'
        ? `${settings.levelBPercent}% of daily investment earnings`
        : activeLevel === 'C'
          ? `${settings.levelCPercent}% of daily investment earnings`
          : `${settings.levelDPercent}% of daily investment earnings`;

    return (
      <div className="space-y-4 pb-8">
        <div
          className="px-4 sm:px-6 pt-4 pb-6 text-white rounded-b-[28px]"
          style={{
            background: 'linear-gradient(135deg, #d91c2b 0%, #9b0f21 55%, #4a0413 100%)',
          }}
        >
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onToggleLevelsPage(false)}
                aria-label="Back to Team"
                className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-lg font-bold">Team Levels</h1>
                <p className="text-xs text-rose-100">Grow Your Team, Earn More</p>
              </div>
            </div>
            <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center">
              <Trophy className="w-6 h-6 text-amber-300" />
            </div>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-4">
          {/* Level Tabs */}
          <div className="grid grid-cols-3 gap-2">
            {(['B', 'C', 'D'] as const).map((lvl) => {
              const selected = activeLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setActiveLevel(lvl)}
                  className={`h-10 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    selected
                      ? 'text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                  style={
                    selected
                      ? { background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)' }
                      : undefined
                  }
                >
                  {lvl === 'B' ? <Star className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  Level {lvl}
                </button>
              );
            })}
          </div>

          {/* 3 Summary Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 text-center">
              <Users className="w-5 h-5 text-rose-700 mx-auto" />
              <div className="text-xs text-slate-500 mt-1">Total</div>
              <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                {levelCounts.total}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4 text-center">
              <UserCheck className="w-5 h-5 text-emerald-700 mx-auto" />
              <div className="text-xs text-slate-500 mt-1">Active</div>
              <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                {levelCounts.active}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4 text-center">
              <UserPlus className="w-5 h-5 text-slate-600 mx-auto" />
              <div className="text-xs text-slate-500 mt-1">Inactive</div>
              <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                {levelCounts.inactive}
              </div>
            </div>
          </div>

          {/* Commission Banner */}
          <div className="rounded-2xl p-4 bg-gradient-to-r from-amber-50 to-rose-50 border border-amber-200/70 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-[#4a0413] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">Level {activeLevel} Commission</div>
                <div className="text-xs text-slate-600">{commissionText}</div>
              </div>
            </div>
            <div className="text-xl font-extrabold text-emerald-700 font-mono tabular-nums">
              {formatINR(user.teamIncome)}
            </div>
          </div>

          {/* Filter Chips */}
          <div className="grid grid-cols-3 gap-2">
            {(['all', 'active', 'inactive'] as const).map((st) => {
              const selected = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`h-10 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    selected
                      ? 'text-white'
                      : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                  style={
                    selected
                      ? { background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)' }
                      : undefined
                  }
                >
                  {st === 'all' && <Users className="w-3.5 h-3.5" />}
                  {st === 'active' && <CheckCircle2 className="w-3.5 h-3.5" />}
                  {st === 'inactive' && <XCircle className="w-3.5 h-3.5" />}
                  {st.charAt(0).toUpperCase() + st.slice(1)}
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, user ID, or phone"
              className="w-full h-11 pl-11 pr-4 text-sm bg-white border border-slate-200 rounded-full focus:outline-none focus:ring-2 focus:ring-rose-700/20 focus:border-rose-700"
            />
          </div>

          {/* Member Cards */}
          {levelMembers.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
              <div className="text-sm font-semibold text-slate-900">
                No Level {activeLevel} members found
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Share your invitation code ({user.userCode}) to expand this tier.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {levelMembers.map((member) => {
                const waUrl = buildWhatsAppLink(member);
                return (
                  <div
                    key={member.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center shrink-0">
                          {member.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 truncate">{member.name}</div>
                          <div className="text-xs text-slate-600 font-mono break-all">
                            {member.userCode}
                            {member.phone ? ` · +91 ${member.phone}` : ''}
                            {` · ${member.joinedAt}`}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium inline-flex items-center gap-1 shrink-0 ${
                          member.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {member.isActive ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        {member.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-amber-50/60 border border-amber-100">
                      <div>
                        <div className="text-[11px] text-slate-500">Invested</div>
                        <div className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                          {member.invested > 0 ? formatINR(member.invested) : 'Not Invested'}
                        </div>
                      </div>
                      <div className="border-l border-amber-200/80 pl-2">
                        <div className="text-[11px] text-slate-500">Earned</div>
                        <div className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                          {formatINR(member.earned)}
                        </div>
                      </div>
                      <div className="border-l border-amber-200/80 pl-2">
                        <div className="text-[11px] text-slate-500">Your Commission</div>
                        <div className="text-sm font-bold text-emerald-700 font-mono tabular-nums">
                          {formatINR(member.commissionEarned ?? 0)}
                        </div>
                      </div>
                    </div>

                    {waUrl ? (
                      <div className="flex items-center gap-2">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 h-10 rounded-full border border-emerald-700 bg-emerald-50/70 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 inline-flex items-center justify-center gap-2 transition-colors"
                        >
                          <MessageCircle className="w-4 h-4 text-emerald-600" />
                          <span>WhatsApp Reminder (+91 {member.phone?.slice(-10)})</span>
                        </a>
                        {onUpdateMemberPhone && (
                          <button
                            type="button"
                            title="Edit / Update Member Phone"
                            onClick={() => {
                              setPhoneEditorMember({
                                id: member.id,
                                name: member.name,
                                userCode: member.userCode,
                                currentPhone: member.phone || '',
                              });
                              setPhoneInput(member.phone || '');
                            }}
                            className="w-10 h-10 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (onUpdateMemberPhone) {
                              setPhoneEditorMember({
                                id: member.id,
                                name: member.name,
                                userCode: member.userCode,
                                currentPhone: member.phone || '',
                              });
                              setPhoneInput('');
                            } else {
                              const appTitle = settings.appName?.trim() || 'Global-Seafood-Alliance';
                              const text = `Hi ${member.name} (${member.userCode}), check out ${appTitle}! Join my team: ${directAppLink}`;
                              window.location.href = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
                            }
                          }}
                          className="flex-1 h-10 rounded-full border border-emerald-700 bg-emerald-50/70 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4 text-emerald-600" />
                          <span>WhatsApp Reminder (Set Mobile Number)</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-8">
      {/* Top Team Header */}
      <div
        className="px-4 sm:px-6 pt-4 pb-5 text-white rounded-b-[28px]"
        style={{
          background: 'linear-gradient(135deg, #d91c2b 0%, #9b0f21 55%, #4a0413 100%)',
        }}
      >
        <div className="max-w-4xl mx-auto">
          <div className="text-center font-bold text-base mb-3">My Team</div>
          <div className="rounded-2xl overflow-hidden border border-white/15 bg-[#3e0310]">
            <img
              src={settings.teamBannerUrl?.trim() || FRUITGO_ASSETS.teamBanner}
              alt="Referral Team"
              referrerPolicy="no-referrer"
              className="w-full h-36 sm:h-48 object-cover"
            />
            <div className="px-5 py-3.5 bg-[#3e0310] flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-sm font-medium text-white/90">
                <Users className="w-5 h-5 text-white" />
                <span>My Team Members</span>
              </div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-white">
                {teamMembers.length}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-4">
        {/* 3 Summary Tiles */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 text-center">
            <Users className="w-5 h-5 text-rose-700 mx-auto" />
            <div className="text-[11px] sm:text-xs text-slate-600 mt-1">Total Team</div>
            <div className="text-lg sm:text-xl font-bold text-slate-900 font-mono tabular-nums mt-0.5">
              {teamMembers.length}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 text-center">
            <UserCheck className="w-5 h-5 text-rose-700 mx-auto" />
            <div className="text-[11px] sm:text-xs text-slate-600 mt-1">Active Team</div>
            <div className="text-lg sm:text-xl font-bold text-slate-900 font-mono tabular-nums mt-0.5">
              {activeCount}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 text-center">
            <Trophy className="w-5 h-5 text-rose-700 mx-auto" />
            <div className="text-[11px] sm:text-xs text-slate-600 mt-1">Team Income</div>
            <div className="text-lg sm:text-xl font-bold text-slate-900 font-mono tabular-nums mt-0.5">
              {formatINR(user.teamIncome)}
            </div>
          </div>
        </div>

        {/* Level B, C & D Button */}
        <button
          type="button"
          onClick={() => onToggleLevelsPage(true)}
          className="w-full h-11 bg-white border border-slate-200 hover:border-rose-200 rounded-full text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Users className="w-4 h-4 text-rose-700" />
          Level B, C &amp; D Members
        </button>

        {/* MY INVITATION CODE Card */}
        <div
          className="rounded-2xl p-4 sm:p-5 text-white border border-amber-300/30 space-y-3"
          style={{
            background: 'linear-gradient(135deg, #c8102e 0%, #8b0c22 55%, #4a0413 100%)',
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                MY INVITATION CODE
              </div>
              <div className="text-xl sm:text-2xl font-extrabold font-mono tracking-wider text-white mt-0.5">
                {user.userCode}
              </div>
            </div>
            <button
              type="button"
              onClick={copyInviteCodeOnly}
              className="h-9 px-3.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Code
            </button>
          </div>

          <div className="space-y-2">
            <div className="bg-black/25 border border-white/15 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="min-w-0">
                <div className="text-[10px] text-amber-300 font-bold uppercase tracking-wider mb-0.5">
                  Official Domain Link
                </div>
                <div className="text-xs font-mono text-white/95 break-all select-all">
                  {invitationLink}
                </div>
              </div>
              <button
                type="button"
                onClick={copyReferralLink}
                className="h-9 px-4 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>

            {directAppOrigin && (
              <div className="bg-black/20 border border-white/15 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="text-[10px] text-rose-200 font-bold uppercase tracking-wider mb-0.5">
                    Direct Live App Link (Works Instantly on Any Phone)
                  </div>
                  <div className="text-xs font-mono text-white/90 break-all select-all">
                    {directAppLink}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={copyDirectReferralLink}
                  className="h-9 px-4 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedDirectLink ? 'Copied' : 'Copy Live Link'}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Plan-Wise Referral Rewards */}
        {settings.showPlanReferralRewards !== false && (
          <div className="space-y-3 pt-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Plan-Wise Referral Rewards</h2>
              <p className="text-xs text-slate-500">
                Daily cycle resets at 12:00 AM IST · Invite Code: <span className="font-mono font-semibold">{user.userCode}</span>
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {plans.filter((p) => p.isActive).map((plan) => {
                const planBonusTxs = transactions.filter(
                  (tx) =>
                    tx.userId === user.id &&
                    tx.category === 'other_income' &&
                    tx.status === 'approved' &&
                    tx.title === `Direct Invite Bonus (${plan.name})`
                );
                const todayPlanBonusTxs = planBonusTxs.filter(
                  (tx) =>
                    tx.createdAt.startsWith(todayGbPrefix) ||
                    tx.createdAt.slice(0, 10) === todayIso
                );
                const todayDirectBuyers = new Set(
                  investments
                    .filter(
                      (inv) =>
                        inv.planId === plan.id &&
                        directMemberIds.has(inv.userId) &&
                        inv.createdAt.slice(0, 10) === todayIso
                    )
                    .map((inv) => inv.userId)
                );

                const rawTodayCount = Math.max(todayPlanBonusTxs.length, todayDirectBuyers.size);
                const completedToday = Math.min(3, rawTodayCount);
                const nextIdx = completedToday < 3 ? completedToday : -1;
                const nextLabel = nextIdx === 0 ? '1st' : nextIdx === 1 ? '2nd' : '3rd';
                const todayEarned = todayPlanBonusTxs.reduce((s, t) => s + t.amount, 0);
                const totalEarned = planBonusTxs.reduce((s, t) => s + t.amount, 0);
                const progressPercent = Math.min(100, Math.round((completedToday / 3) * 100));

                return (
                  <div
                    key={plan.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-slate-900">{plan.name}</div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          Plan Price: ₹{plan.price.toLocaleString('en-IN')}
                        </div>
                      </div>
                      {nextIdx >= 0 ? (
                        <span className="px-2.5 py-1 rounded-full bg-rose-50 text-xs font-semibold text-rose-800 font-mono tabular-nums">
                          Next: {nextLabel} = ₹{plan.referralMilestones[nextIdx]}
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-xs font-semibold text-emerald-700 font-mono tabular-nums">
                          3/3 Done Today
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {plan.referralMilestones.map((reward, idx) => {
                        const isDone = idx < completedToday;
                        const isUpNext = idx === nextIdx;
                        return (
                          <div
                            key={idx}
                            className={`rounded-xl p-2.5 text-center border ${
                              isUpNext
                                ? 'border-rose-700 bg-rose-50/50'
                                : isDone
                                  ? 'border-emerald-300 bg-emerald-50/60'
                                  : 'border-slate-200 bg-slate-50/40'
                            }`}
                          >
                            <div className="text-[11px] text-slate-500">
                              {idx === 0 ? '1st' : idx === 1 ? '2nd' : '3rd'}
                            </div>
                            <div className="text-sm font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                              ₹{reward}
                            </div>
                            {isUpNext && (
                              <span className="mt-1 inline-block px-2 py-0.5 rounded-full bg-rose-700 text-white text-[9px] font-bold">
                                UP NEXT
                              </span>
                            )}
                            {isDone && (
                              <span className="mt-1 inline-block px-2 py-0.5 rounded-full bg-emerald-700 text-white text-[9px] font-bold">
                                CLAIMED ✓
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                        <span>{completedToday}/3 today</span>
                        <span>
                          Today {formatINR(todayEarned)} · Total {formatINR(totalEarned)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-rose-100 overflow-hidden">
                        <div
                          className="h-full bg-rose-700 rounded-full transition-all duration-300"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Referred Members List */}
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900">
              Invited Team Members ({teamMembers.length})
            </h3>
            <span className="text-xs font-semibold text-emerald-700 font-mono">
              Commission Earned: {formatINR(user.teamIncome)}
            </span>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            {teamMembers.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-500">
                No referred members yet. Share your referral link to get started.
              </div>
            ) : (
              teamMembers.map((m) => {
                const waUrl = buildWhatsAppLink(m);
                return (
                  <div key={m.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 flex items-center gap-2 flex-wrap">
                        <span>{m.name}</span>
                        <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold">
                          Level {m.level}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5 break-all">
                        {m.userCode}
                        {m.phone ? ` · +91 ${m.phone}` : ''} · Joined {m.joinedAt}
                      </div>
                      <div className="text-xs mt-1 font-mono">
                        {m.invested > 0 ? (
                          <span className="text-emerald-700 font-semibold">
                            Invested {formatINR(m.invested)}
                            {m.planNames && m.planNames.length > 0
                              ? ` (${m.planNames.join(', ')})`
                              : ''}
                            {(m.commissionEarned ?? 0) > 0
                              ? ` · Your Bonus/Comm: ${formatINR(m.commissionEarned ?? 0)}`
                              : ''}
                          </span>
                        ) : (
                          <span className="text-slate-400">Not Invested yet</span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                          m.invested > 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {m.invested > 0 ? 'Invested' : 'Not Invested'}
                      </span>
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3 h-3" />
                          WhatsApp
                        </a>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Team Benefits */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2.5">
          <h3 className="text-base font-bold text-slate-900">Team Commission &amp; Invite Rules</h3>
          <ul className="space-y-2 text-xs text-slate-700">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-rose-700 shrink-0" />
              <span>Direct Invite Bonus credits automatically when your invitee buys their first plan</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-rose-700 shrink-0" />
              <span>Level B ({settings.levelBPercent}%), Level C ({settings.levelCPercent}%), Level D ({settings.levelDPercent}%) team commission applies when you own the same plan</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-rose-700 shrink-0" />
              <span>Different plan purchases award the direct Invite Bonus only (no recurring commission)</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-rose-700 shrink-0" />
              <span>All commissions credit automatically to your withdrawable wallet</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Member Phone Editor Modal */}
      {phoneEditorMember && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    WhatsApp Reminder
                  </div>
                  <div className="text-xs text-slate-500">
                    {phoneEditorMember.name} ({phoneEditorMember.userCode})
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPhoneEditorMember(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 inline-flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                10-Digit Mobile Number
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">
                  +91
                </span>
                <input
                  type="tel"
                  maxLength={10}
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  className="w-full h-11 pl-12 pr-4 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                WhatsApp will open automatically to remind this member to invest &amp; earn.
              </p>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPhoneEditorMember(null)}
                className="flex-1 h-11 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const cleaned = phoneInput.replace(/\D/g, '');
                  if (cleaned.length !== 10) {
                    onShowToast('Please enter a valid 10-digit mobile number.');
                    return;
                  }
                  if (onUpdateMemberPhone) {
                    onUpdateMemberPhone(phoneEditorMember.id, phoneEditorMember.userCode, cleaned);
                  }
                  const appTitle = settings.appName?.trim() || 'Global-Seafood-Alliance';
                  const text = `Hi ${phoneEditorMember.name} (${phoneEditorMember.userCode}), check out ${appTitle}! Your account is linked under my team. Open here to invest & claim rewards: ${directAppLink}`;
                  const waUrl = `https://wa.me/91${cleaned}?text=${encodeURIComponent(text)}`;
                  setPhoneEditorMember(null);
                  window.open(waUrl, '_blank', 'noopener,noreferrer');
                }}
                className="flex-1 h-11 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Save &amp; Chat</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
