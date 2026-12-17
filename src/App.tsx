import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Gem,
  Home,
  LogOut,
  ShieldCheck,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  INITIAL_BANKS,
  INITIAL_GIFT_CODES,
  INITIAL_INVESTMENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PLANS,
  INITIAL_REDEMPTIONS,
  INITIAL_SETTINGS,
  INITIAL_TEAM_MEMBERS,
  INITIAL_TRANSACTIONS,
  INITIAL_USERS,
} from './data/initialData';
import {
  AdminActivityEntry,
  AppNotification,
  AppSubPage,
  BankAccount,
  FruitPlan,
  GiftCodeItem,
  GiftRedemption,
  MainTab,
  SiteSettings,
  SupportTicket,
  TeamMember,
  UserAccount,
  UserInvestment,
  WalletTransaction,
  WorkspaceMode,
} from './types';
import { HomeTab } from './components/fruitgo/HomeTab';
import { PlansTab } from './components/fruitgo/PlansTab';
import { TeamTab } from './components/fruitgo/TeamTab';
import { MeTab, WalletTab } from './components/fruitgo/WalletAndMeTabs';
import {
  AuthScreens,
  BankAccountModal,
  DepositFlow,
  GiftCodePage,
  MyInvestmentsPage,
  NotificationsPage,
  ProfilePage,
  SupportPage,
  TransactionHistoryPage,
  WithdrawFlow,
} from './components/fruitgo/SubPages';
import { AdminConsole } from './components/fruitgo/AdminConsole';
import { AdminLogin } from './components/fruitgo/AdminLogin';
import { PhpSourceView } from './components/PhpSourceView';
import { addDaysISO, formatINR, localTodayISO, todayISO } from './utils/format';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  auth,
  isVerifiedAdminUser,
  signInWithGoogle,
} from './firebase';
import {
  type CloudReferralRecord,
  type InviteLookupRecord,
  deleteBankFromCloud,
  deleteGiftCodeFromCloud,
  deleteInvestmentFromCloud,
  deletePlanFromCloud,
  deleteUserFromCloud,
  fetchSeedStatus,
  lookupGiftCodeInCloud,
  lookupInviteCodeInCloud,
  lookupPhoneExistsInCloud,
  markNotificationReadInCloud,
  redeemGiftCodeInCloud,
  registerCloudUserWithReferral,
  saveAdminLogToCloud,
  saveBankToCloud,
  saveGiftCodeToCloud,
  saveInvestmentToCloud,
  saveNotificationToCloud,
  savePlanToCloud,
  saveSettingsToCloud,
  saveSupportTicketToCloud,
  saveTransactionToCloud,
  saveUserAsAdminInCloud,
  seedCloudCatalogAsAdmin,
  subscribeCloudState,
  updateTeamReferralStatsInCloud,
  updateUserSelfFieldsInCloud,
} from './services/firestoreSync';
import { buildPdfBlob } from './utils/pdfExport';
import { getUserVipStatus } from './utils/vip';
import { triggerDownload } from './utils/zipExport';

const STORAGE_KEY = 'fruitgo_app_state_v2';

interface PersistedFruitGoState {
  users: UserAccount[];
  plans: FruitPlan[];
  investments: UserInvestment[];
  transactions: WalletTransaction[];
  banks: BankAccount[];
  giftCodes: GiftCodeItem[];
  redemptions: GiftRedemption[];
  notifications: AppNotification[];
  teamMembers: TeamMember[];
  settings?: SiteSettings;
  adminLogs?: AdminActivityEntry[];
  supportTickets?: SupportTicket[];
  activeUserId: string;
}

function loadState(): PersistedFruitGoState {
  const todayLocal = localTodayISO();
  const normalizeUsers = (list: UserAccount[]) =>
    list.map((u) =>
      u.todayIncomeDate === todayLocal
        ? u
        : { ...u, todayIncome: 0, todayIncomeDate: todayLocal }
    );
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedFruitGoState;
      if (Array.isArray(parsed.users) && parsed.users.length > 0) {
        const loadedSettings = {
          ...INITIAL_SETTINGS,
          ...(parsed.settings ?? {}),
        };
        if (!loadedSettings.appName || loadedSettings.appName.trim() === 'FruitGo') {
          loadedSettings.appName = 'Global-Seafood-Alliance';
        }
        return {
          ...parsed,
          users: normalizeUsers(parsed.users),
          adminLogs: Array.isArray(parsed.adminLogs) ? parsed.adminLogs : [],
          supportTickets: Array.isArray(parsed.supportTickets) ? parsed.supportTickets : [],
          settings: loadedSettings,
        };
      }
    }
  } catch {
    // Fall back to defaults
  }
  return {
    users: normalizeUsers(INITIAL_USERS),
    plans: INITIAL_PLANS,
    investments: INITIAL_INVESTMENTS,
    transactions: INITIAL_TRANSACTIONS,
    banks: INITIAL_BANKS,
    giftCodes: INITIAL_GIFT_CODES,
    redemptions: INITIAL_REDEMPTIONS,
    notifications: INITIAL_NOTIFICATIONS,
    teamMembers: INITIAL_TEAM_MEMBERS,
    settings: INITIAL_SETTINGS,
    adminLogs: [],
    supportTickets: [],
    activeUserId: INITIAL_USERS[0].id,
  };
}

function formattedTimestamp(): string {
  const now = new Date();
  return now.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function addTodayIncome(u: UserAccount, delta: number, todayLocal: string) {
  const base = u.todayIncomeDate === todayLocal ? u.todayIncome : 0;
  return {
    todayIncome: Number((base + delta).toFixed(2)),
    todayIncomeDate: todayLocal,
  };
}

export default function App() {
  const initial = useMemo(() => loadState(), []);

  const [users, setUsers] = useState<UserAccount[]>(initial.users);
  const [plans, setPlans] = useState<FruitPlan[]>(initial.plans);
  const [investments, setInvestments] = useState<UserInvestment[]>(initial.investments);
  const [transactions, setTransactions] = useState<WalletTransaction[]>(initial.transactions);
  const [banks, setBanks] = useState<BankAccount[]>(initial.banks);
  const [giftCodes, setGiftCodes] = useState<GiftCodeItem[]>(initial.giftCodes);
  const [redemptions, setRedemptions] = useState<GiftRedemption[]>(initial.redemptions);
  const [notifications, setNotifications] = useState<AppNotification[]>(initial.notifications);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(initial.teamMembers);
  const [settings, setSettings] = useState<SiteSettings>({
    ...INITIAL_SETTINGS,
    ...(initial.settings ?? {}),
  });
  const [adminLogs, setAdminLogs] = useState<AdminActivityEntry[]>(
    initial.adminLogs ?? []
  );
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(
    initial.supportTickets ?? []
  );
  const [activeUserId, setActiveUserId] = useState<string>(initial.activeUserId);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [cloudReferrals, setCloudReferrals] = useState<CloudReferralRecord[]>([]);
  const [fatalSyncError, setFatalSyncError] = useState<Error | null>(null);

  if (fatalSyncError) {
    throw fatalSyncError;
  }

  const isCloudAdmin = useMemo(() => isVerifiedAdminUser(firebaseUser), [firebaseUser]);

  const resolveOwnerUid = useCallback(
    (userId?: string) =>
      users.find((u) => u.id === userId)?.ownerUid || firebaseUser?.uid || 'demo_owner',
    [users, firebaseUser]
  );

  const canSyncUser = useCallback(
    (u?: UserAccount) =>
      Boolean(
        firebaseUser?.uid &&
          firebaseUser.emailVerified &&
          (isCloudAdmin || (u && u.ownerUid === firebaseUser.uid))
      ),
    [firebaseUser, isCloudAdmin]
  );

  const pushAdminLog = (action: string, detail: string) => {
    const entry: AdminActivityEntry = {
      id: `log_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`,
      action,
      detail,
      timestamp: formattedTimestamp(),
    };
    setAdminLogs((prev) => [entry, ...prev.slice(0, 149)]);
    if (isCloudAdmin) {
      void saveAdminLogToCloud(entry).catch(() => {});
    }
  };

  const isAdminUrl = () => {
    try {
      const params = new URLSearchParams(window.location.search);
      return (
        params.get('panel') === 'admin' ||
        window.location.hash.toLowerCase() === '#admin' ||
        window.location.pathname.replace(/\/+$/, '').endsWith('/admin')
      );
    } catch {
      return false;
    }
  };

  const getRefCodeFromUrl = () => {
    try {
      const params = new URLSearchParams(window.location.search);
      return (params.get('invite') || params.get('ref') || '').trim().toUpperCase();
    } catch {
      return '';
    }
  };

  const getPathForUserView = (
    tab: MainTab,
    page: AppSubPage,
    inviteCode?: string
  ): string => {
    if (page === 'auth_login') return '/login';
    if (page === 'auth_signup') {
      return inviteCode ? `/signup?invite=${encodeURIComponent(inviteCode)}` : '/signup';
    }
    if (page === 'main') {
      if (tab === 'plans') return '/Plans';
      if (tab === 'team') return '/Team';
      if (tab === 'wallet') return '/Wallet';
      if (tab === 'me') return '/Me';
      return '/Home';
    }
    const subPathMap: Record<Exclude<AppSubPage, 'main' | 'auth_login' | 'auth_signup'>, string> = {
      deposit: '/deposit',
      checkout: '/checkout',
      withdraw: '/withdraw',
      history: '/history',
      my_investments: '/my-investments',
      gift_code: '/gift-code',
      notifications: '/notifications',
      profile: '/profile',
      support: '/support',
      team_levels: '/Team/Levels',
    };
    return subPathMap[page] || '/Home';
  };

  const parseAuthRouteOnLoad = (): 'auth_login' | 'auth_signup' | null => {
    try {
      const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
      if (path.endsWith('/signup') || getRefCodeFromUrl()) return 'auth_signup';
      if (path.endsWith('/login')) return 'auth_login';
      return null;
    } catch {
      return null;
    }
  };

  const initialRefCode = useMemo(() => getRefCodeFromUrl(), []);
  const initialAuthPage = useMemo(() => parseAuthRouteOnLoad(), []);

  const [workspace, setWorkspace] = useState<WorkspaceMode>(() =>
    isAdminUrl() ? 'admin' : 'app'
  );
  const [adminAuthenticated, setAdminAuthenticated] = useState<boolean>(false);
  const [mainTab, setMainTab] = useState<MainTab>('home');
  const [subPage, setSubPage] = useState<AppSubPage>(() =>
    !isAdminUrl() && initialAuthPage ? initialAuthPage : 'main'
  );
  const [authPrefillPhone, setAuthPrefillPhone] = useState<string>('');
  const [inviteCodeFromLink, setInviteCodeFromLink] = useState<string>(initialRefCode);
  const [pendingDepositAmount, setPendingDepositAmount] = useState<number>(560);
  const [bankModalOpen, setBankModalOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);
  const skipPersistRef = useRef(false);

  const navigateUserView = useCallback(
    (nextTab: MainTab, nextSubPage: AppSubPage, inviteOverride?: string) => {
      setWorkspace('app');
      setMainTab(nextTab);
      setSubPage(nextSubPage);
      try {
        const code = inviteOverride ?? inviteCodeFromLink;
        const targetUrl = getPathForUserView(nextTab, nextSubPage, code);
        if (window.location.pathname + window.location.search !== targetUrl) {
          window.history.pushState(
            { workspace: 'app', mainTab: nextTab, subPage: nextSubPage, inviteCode: code },
            '',
            targetUrl
          );
        }
      } catch {
        // ignore history restrictions
      }
    },
    [inviteCodeFromLink]
  );

  // Set clean initial path on load (Chrome refresh always opens /Home when in app mode)
  useEffect(() => {
    if (isAdminUrl()) return;
    try {
      const targetUrl = getPathForUserView(mainTab, subPage, inviteCodeFromLink);
      window.history.replaceState(
        { workspace: 'app', mainTab, subPage, inviteCode: inviteCodeFromLink },
        '',
        targetUrl
      );
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const syncRoute = (event?: PopStateEvent) => {
      if (isAdminUrl()) {
        setWorkspace('admin');
        return;
      }
      const ref = getRefCodeFromUrl();
      if (ref) {
        setInviteCodeFromLink(ref);
      }
      const st = event?.state as
        | { workspace?: WorkspaceMode; mainTab?: MainTab; subPage?: AppSubPage; inviteCode?: string }
        | null
        | undefined;
      if (st && st.workspace === 'app') {
        setWorkspace('app');
        setMainTab(st.mainTab || 'home');
        setSubPage(st.subPage || 'main');
        return;
      }
      const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
      setWorkspace('app');
      if (path.endsWith('/signup') || ref) {
        setSubPage('auth_signup');
        return;
      }
      if (path.endsWith('/login')) {
        setSubPage('auth_login');
        return;
      }
      if (path.endsWith('/plans')) {
        setMainTab('plans');
        setSubPage('main');
      } else if (path.endsWith('/team/levels')) {
        setMainTab('team');
        setSubPage('team_levels');
      } else if (path.endsWith('/team')) {
        setMainTab('team');
        setSubPage('main');
      } else if (path.endsWith('/wallet')) {
        setMainTab('wallet');
        setSubPage('main');
      } else if (path.endsWith('/me')) {
        setMainTab('me');
        setSubPage('main');
      } else if (path.endsWith('/deposit')) {
        setSubPage('deposit');
      } else if (path.endsWith('/checkout')) {
        setSubPage('checkout');
      } else if (path.endsWith('/withdraw')) {
        setSubPage('withdraw');
      } else if (path.endsWith('/history')) {
        setSubPage('history');
      } else if (path.endsWith('/my-investments')) {
        setSubPage('my_investments');
      } else if (path.endsWith('/gift-code')) {
        setSubPage('gift_code');
      } else if (path.endsWith('/notifications')) {
        setSubPage('notifications');
      } else if (path.endsWith('/profile')) {
        setSubPage('profile');
      } else if (path.endsWith('/support')) {
        setSubPage('support');
      } else {
        setMainTab('home');
        setSubPage('main');
      }
    };
    const handleHash = () => syncRoute();
    const handlePop = (e: PopStateEvent) => syncRoute(e);
    window.addEventListener('hashchange', handleHash);
    window.addEventListener('popstate', handlePop);
    return () => {
      window.removeEventListener('hashchange', handleHash);
      window.removeEventListener('popstate', handlePop);
    };
  }, []);

  // Cross-tab live sync so Admin changes & referral signups in another tab reflect immediately
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue) as PersistedFruitGoState;
        skipPersistRef.current = true;
        if (Array.isArray(parsed.users) && parsed.users.length > 0) setUsers(parsed.users);
        if (Array.isArray(parsed.plans)) setPlans(parsed.plans);
        if (Array.isArray(parsed.investments)) setInvestments(parsed.investments);
        if (Array.isArray(parsed.transactions)) setTransactions(parsed.transactions);
        if (Array.isArray(parsed.banks)) setBanks(parsed.banks);
        if (Array.isArray(parsed.giftCodes)) setGiftCodes(parsed.giftCodes);
        if (Array.isArray(parsed.redemptions)) setRedemptions(parsed.redemptions);
        if (Array.isArray(parsed.notifications)) setNotifications(parsed.notifications);
        if (Array.isArray(parsed.teamMembers)) setTeamMembers(parsed.teamMembers);
        if (parsed.settings) setSettings({ ...INITIAL_SETTINGS, ...parsed.settings });
        if (Array.isArray(parsed.adminLogs)) setAdminLogs(parsed.adminLogs);
        if (Array.isArray(parsed.supportTickets)) setSupportTickets(parsed.supportTickets);
      } catch {
        // ignore invalid storage payload
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    if (skipPersistRef.current) {
      skipPersistRef.current = false;
      return;
    }
    try {
      const payload: PersistedFruitGoState = {
        users,
        plans,
        investments,
        transactions,
        banks,
        giftCodes,
        redemptions,
        notifications,
        teamMembers,
        settings,
        adminLogs,
        supportTickets,
        activeUserId,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [
    users,
    plans,
    investments,
    transactions,
    banks,
    giftCodes,
    redemptions,
    notifications,
    teamMembers,
    settings,
    adminLogs,
    supportTickets,
    activeUserId,
  ]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Firestore Real-Time Cloud Sync (gated on Auth Readiness + Verified Google User)
  useEffect(() => {
    if (!authReady || !firebaseUser?.uid || !firebaseUser.emailVerified) return;

    const mergeById = <T extends { id: string }>(local: T[], incoming: T[]): T[] => {
      const map = new Map<string, T>();
      for (const item of incoming) map.set(item.id, item);
      for (const item of local) {
        if (!map.has(item.id)) map.set(item.id, item);
      }
      return Array.from(map.values());
    };

    const unsub = subscribeCloudState({
      uid: firebaseUser.uid,
      isAdmin: isCloudAdmin,
      onPatch: (patch) => {
        if (patch.settings) {
          setSettings((prev) => ({
            ...INITIAL_SETTINGS,
            ...prev,
            ...patch.settings,
            adminUsername: prev.adminUsername,
            adminPassword: prev.adminPassword,
          }));
        }
        if (patch.plans && patch.plans.length > 0) {
          setPlans(patch.plans);
        }
        if (patch.users && patch.users.length > 0) {
          setUsers((prev) => {
            if (isCloudAdmin) {
              return mergeById(prev, patch.users!);
            }
            const merged = mergeById(prev, patch.users!);
            return merged;
          });
          if (!isCloudAdmin) {
            const ownCloudUser = patch.users.find((u) => u.ownerUid === firebaseUser.uid);
            if (ownCloudUser) {
              setActiveUserId(ownCloudUser.id);
            }
          }
        }
        if (patch.teamReferrals) {
          setCloudReferrals(patch.teamReferrals);
        }
        if (patch.investments && patch.investments.length > 0) {
          setInvestments((prev) => (isCloudAdmin ? patch.investments! : mergeById(prev, patch.investments!)));
        }
        if (patch.transactions && patch.transactions.length > 0) {
          setTransactions((prev) => (isCloudAdmin ? patch.transactions! : mergeById(prev, patch.transactions!)));
        }
        if (patch.banks) {
          setBanks((prev) => (isCloudAdmin && patch.banks!.length > 0 ? patch.banks! : mergeById(prev, patch.banks!)));
        }
        if (patch.notifications && patch.notifications.length > 0) {
          setNotifications((prev) => mergeById(prev, patch.notifications!));
        }
        if (patch.supportTickets) {
          setSupportTickets((prev) => (isCloudAdmin && patch.supportTickets!.length > 0 ? patch.supportTickets! : mergeById(prev, patch.supportTickets!)));
        }
        if (patch.redemptions && patch.redemptions.length > 0) {
          setRedemptions((prev) => mergeById(prev, patch.redemptions!));
        }
        if (patch.giftCodes && patch.giftCodes.length > 0) {
          setGiftCodes(patch.giftCodes);
        }
        if (patch.adminLogs && patch.adminLogs.length > 0) {
          setAdminLogs(patch.adminLogs);
        }
      },
      onError: (err) => {
        if (err.message.toLowerCase().includes('quota exceeded')) {
          setToast('Daily Firestore quota reached. Local cache remains active until midnight Pacific.');
          return;
        }
        setFatalSyncError(err);
      },
    });

    return unsub;
  }, [authReady, firebaseUser?.uid, firebaseUser?.emailVerified, isCloudAdmin]);

  const handleGoogleAdminSignIn = async (): Promise<boolean> => {
    try {
      const user = await signInWithGoogle();
      setFirebaseUser(user);
      if (isVerifiedAdminUser(user)) {
        setAdminAuthenticated(true);
        try {
          const alreadySeeded = await fetchSeedStatus();
          if (!alreadySeeded) {
            await seedCloudCatalogAsAdmin(settings, plans, giftCodes);
            setToast('Verified Admin Cloud connected & Plans/Settings synced to Cloud!');
          } else {
            setToast('Verified Admin Cloud connected!');
          }
        } catch {
          setToast('Verified Admin Cloud connected!');
        }
        return true;
      }
      setToast('Signed in with Google, but only sahillone7900@gmail.com can unlock Admin Cloud.');
      return false;
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setToast(
        msg.includes('popup-closed')
          ? 'Google sign-in popup closed.'
          : 'Could not connect Google Cloud Sync.'
      );
      return false;
    }
  };

  const syncServerMutate = useCallback((type: string, payload: any) => {
    fetch('/api/platform/mutate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, payload }),
    }).catch(() => {});
  }, []);

  const handleSyncCloudCatalog = async (): Promise<void> => {
    if (!isCloudAdmin) {
      setToast('Connect sahillone7900@gmail.com to sync Cloud Defaults.');
      return;
    }
    await seedCloudCatalogAsAdmin(settings, plans, giftCodes);
    setToast('Synced App Settings, Plans & Gift Codes to Firestore Cloud!');
    pushAdminLog('Sync Cloud Defaults', 'Pushed platform settings, plans, and gift codes to Firestore.');
  };

  const brandName = settings.appName?.trim() || 'Global-Seafood-Alliance';
  useEffect(() => {
    document.title = brandName;
  }, [brandName]);
  const isUserDark = workspace === 'app' && settings.userPanelTheme === 'dark';
  const userPanelBg = isUserDark ? '#0b1120' : settings.userPanelBg?.trim() || '#f8f6f7';
  const userPanelBgImage = settings.userPanelBgImage?.trim() || '';

  const leaderboardEntries = useMemo(
    () =>
      [...users]
        .filter((u) => u.totalIncome > 0)
        .sort((a, b) => b.totalIncome - a.totalIncome)
        .slice(0, 5)
        .map((u) => ({
          id: u.id,
          name: u.displayName,
          userCode: u.userCode,
          totalIncome: u.totalIncome,
        })),
    [users]
  );

  const recentPayouts = useMemo(() => {
    const uMap = new Map(users.map((u) => [u.id, u]));
    return transactions
      .filter((t) => t.category === 'withdrawal' && (t.status === 'success' || t.status === 'approved'))
      .slice(0, 5)
      .map((t) => ({
        id: t.id,
        userCode: uMap.get(t.userId)?.userCode ?? 'Member',
        amount: t.netAmount || t.amount,
        createdAt: t.createdAt,
      }));
  }, [transactions, users]);

  useEffect(() => {
    document.title = brandName;
  }, [brandName]);

  const currentUser = useMemo(
    () => users.find((u) => u.id === activeUserId) ?? users[0],
    [users, activeUserId]
  );

  const userBanks = useMemo(
    () => banks.filter((b) => b.userId === currentUser.id),
    [banks, currentUser.id]
  );

  const userTransactions = useMemo(
    () => transactions.filter((t) => t.userId === currentUser.id),
    [transactions, currentUser.id]
  );

  const userInvestments = useMemo(
    () => investments.filter((i) => i.userId === currentUser.id),
    [investments, currentUser.id]
  );

  const userNotifications = useMemo(
    () =>
      notifications.filter(
        (n) => n.userId === currentUser.id || n.userId === 'all'
      ),
    [notifications, currentUser.id]
  );

  const unreadNotifications = useMemo(
    () => userNotifications.filter((n) => !n.read).length,
    [userNotifications]
  );

  const currentUserTickets = useMemo(
    () => supportTickets.filter((t) => t.userId === currentUser.id),
    [supportTickets, currentUser.id]
  );

  const pendingWithdrawalTotal = useMemo(
    () =>
      userTransactions
        .filter(
          (t) =>
            t.category === 'withdrawal' &&
            (t.status === 'pending' || t.status === 'approved')
        )
        .reduce((sum, t) => sum + t.amount, 0),
    [userTransactions]
  );

  const todayUserWithdrawals = useMemo(() => {
    const todayLocal = localTodayISO();
    const todayPrefix = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    return userTransactions.filter(
      (t) =>
        t.category === 'withdrawal' &&
        t.status !== 'failed' &&
        (t.createdDate === todayLocal || t.createdAt.startsWith(todayPrefix))
    );
  }, [userTransactions]);

  const todayWithdrawCount = todayUserWithdrawals.length;
  const todayWithdrawAmount = useMemo(
    () => todayUserWithdrawals.reduce((sum, t) => sum + t.amount, 0),
    [todayUserWithdrawals]
  );

  const pendingWeeklySalary = useMemo(
    () =>
      userTransactions.some(
        (t) => t.status === 'pending' && t.salaryPeriod === 'weekly'
      ),
    [userTransactions]
  );

  const pendingMonthlySalary = useMemo(
    () =>
      userTransactions.some(
        (t) => t.status === 'pending' && t.salaryPeriod === 'monthly'
      ),
    [userTransactions]
  );

  const userTeamMembers = useMemo<TeamMember[]>(() => {
    const matchesReferrer = (u: UserAccount, parent: UserAccount) =>
      u.id !== parent.id &&
      (u.referredBy === parent.id ||
        (!!u.referredBy &&
          (u.referredBy.toUpperCase() === parent.inviteCode.toUpperCase() ||
            u.referredBy.toUpperCase() === parent.userCode.toUpperCase())));

    const mapMember = (u: UserAccount, level: 'B' | 'C' | 'D'): TeamMember => {
      const userInvs = investments.filter((inv) => inv.userId === u.id);
      const invested = userInvs.reduce((s, inv) => s + inv.price, 0);
      const earned = userInvs.reduce((s, inv) => s + inv.totalEarned, 0);
      const commissionEarned = transactions
        .filter(
          (tx) =>
            tx.userId === currentUser.id &&
            tx.category === 'other_income' &&
            tx.status === 'approved' &&
            (tx.reference.includes(u.displayName) || tx.reference.includes(u.userCode)) &&
            (tx.title.includes('Team Commission') || tx.title.includes('Invite Bonus'))
        )
        .reduce((s, tx) => s + tx.amount, 0);
      return {
        id: u.id,
        userCode: u.userCode,
        name: u.displayName,
        level,
        joinedAt: u.createdAt,
        isActive: userInvs.some((inv) => inv.status === 'active'),
        invested,
        earned,
        commissionEarned: Number(commissionEarned.toFixed(2)),
        planNames: Array.from(new Set(userInvs.map((inv) => inv.planName))),
        phone: u.phone,
      };
    };

    const levelBUsers = users.filter((u) => matchesReferrer(u, currentUser));
    const levelCUsers = users.filter((u) => levelBUsers.some((b) => matchesReferrer(u, b)));
    const levelDUsers = users.filter((u) => levelCUsers.some((c) => matchesReferrer(u, c)));

    const localTeam: TeamMember[] = [
      ...levelBUsers.map((u) => mapMember(u, 'B')),
      ...levelCUsers.map((u) => mapMember(u, 'C')),
      ...levelDUsers.map((u) => mapMember(u, 'D')),
    ];

    if (cloudReferrals.length === 0) return localTeam;

    const myUid = firebaseUser?.uid;
    const directRefs = cloudReferrals.filter(
      (r) =>
        r.userId !== currentUser.id &&
        (r.inviterUserId === currentUser.id || (myUid && r.inviterOwnerUid === myUid))
    );
    const directIds = new Set(directRefs.map((r) => r.userId));
    const levelCRefs = cloudReferrals.filter(
      (r) => r.userId !== currentUser.id && !directIds.has(r.userId) && directIds.has(r.inviterUserId)
    );
    const levelCIds = new Set(levelCRefs.map((r) => r.userId));
    const levelDRefs = cloudReferrals.filter(
      (r) =>
        r.userId !== currentUser.id &&
        !directIds.has(r.userId) &&
        !levelCIds.has(r.userId) &&
        levelCIds.has(r.inviterUserId)
    );

    const byId = new Map<string, TeamMember>();
    for (const m of localTeam) byId.set(m.id, m);
    for (const r of directRefs) {
      byId.set(r.userId, { ...r, id: r.userId, level: 'B', phone: r.phone || '' });
    }
    for (const r of levelCRefs) {
      byId.set(r.userId, { ...r, id: r.userId, level: 'C', phone: r.phone || '' });
    }
    for (const r of levelDRefs) {
      byId.set(r.userId, { ...r, id: r.userId, level: 'D', phone: r.phone || '' });
    }
    return Array.from(byId.values());
  }, [users, investments, transactions, currentUser, cloudReferrals, firebaseUser?.uid]);

  const currentUserDirectInvites = useMemo(
    () => userTeamMembers.filter((m) => m.level === 'B').length,
    [userTeamMembers]
  );

  const currentUserTotalProductsValue = useMemo(
    () => userInvestments.reduce((sum, inv) => sum + inv.price, 0),
    [userInvestments]
  );

  const currentUserTodayIncome =
    currentUser.todayIncomeDate === localTodayISO() ? currentUser.todayIncome : 0;

  const handleDownloadPdfSummary = () => {
    if (settings.customPlanPdfDataUrl) {
      try {
        const parts = settings.customPlanPdfDataUrl.split(',');
        const base64 = parts[1];
        if (base64) {
          const byteChars = atob(base64);
          const byteNums = new Array(byteChars.length);
          for (let i = 0; i < byteChars.length; i += 1) {
            byteNums[i] = byteChars.charCodeAt(i);
          }
          const blob = new Blob([new Uint8Array(byteNums)], { type: 'application/pdf' });
          const fileName = settings.customPlanPdfName?.trim() || `${brandName}-Plans.pdf`;
          triggerDownload(blob, fileName);
          setToast(`Downloaded ${fileName}.`);
          return;
        }
      } catch {
        // fallback to generated PDF
      }
    }
    const visiblePlans = plans.filter((p) => p.isActive);
    const lines: string[] = [
      `${brandName} Investment Plans (${visiblePlans.length} Plans)`,
      '',
      ...(visiblePlans.length === 0
        ? ['No active plans available right now.']
        : visiblePlans.flatMap((p, idx) => {
            const unitLabel = p.durationUnit === 'hours' ? 'hour' : 'day';
            const unitsPlural = p.durationUnit === 'hours' ? 'hours' : 'days';
            const totalReturn = p.dailyIncome * p.durationDays;
            const statusText = p.isSoldOut ? 'SOLD OUT' : 'AVAILABLE';
            const payoutText = p.tier === 'fixed' ? 'Maturity Payout' : `Rs.${p.dailyIncome}/${unitLabel}`;
            return [
              `${idx + 1}. ${p.name} [${p.tier.toUpperCase()}] - ${statusText}`,
              `   Price: Rs.${p.price} | Rate: ${payoutText} | Term: ${p.durationDays} ${unitsPlural} | Total Return: Rs.${totalReturn}`,
              `   Referral Milestones: 1st = Rs.${p.referralMilestones[0]}, 2nd = Rs.${p.referralMilestones[1]}, 3rd = Rs.${p.referralMilestones[2]}`,
              '',
            ];
          })),
      settings.pdfGuideNote || `Official ${brandName} Plan Brochure.`,
    ];
    const blob = buildPdfBlob(`${brandName} - Investment Plans Guide`, lines);
    triggerDownload(blob, `${brandName}-Plans.pdf`);
    setToast(`${brandName} Plans PDF downloaded.`);
  };

  // User App Actions
  const checkWithdrawalTimeWindow = (timeStr?: string): { allowed: boolean; message: string } => {
    const str = (timeStr || '10:00 AM – 06:00 PM').trim();
    let startMins = 600; // 10:00 AM
    let endMins = 1080;  // 06:00 PM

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
    } catch {
      // fallback
    }

    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const allowed = nowMins >= startMins && nowMins <= endMins;
    return {
      allowed,
      message: `Withdrawal time is ${str}. Please withdraw during allowed hours.`,
    };
  };

  const handleSubmitUtr = (amount: number, utr: string, channelLabel?: string): boolean => {
    const cleaned = utr.replace(/\D+/g, '');
    if (cleaned.length !== 12) {
      setToast('Please enter a valid 12-digit UTR / Ref No.');
      return false;
    }
    const duplicate = transactions.some((t) => {
      if (t.category !== 'deposit') return false;
      return t.reference.includes(cleaned) || t.reference.toLowerCase().includes(cleaned.toLowerCase());
    });
    if (duplicate) {
      setToast('Already this UTR submit');
      return false;
    }

    const txnId = `DEP${Date.now().toString().slice(-10)}`;
    const autoApprove = Boolean(settings.autoApproveDeposits);
    const bonusPct =
      autoApprove && settings.showRechargeBonus && (settings.rechargeBonusPercent ?? 0) > 0
        ? settings.rechargeBonusPercent ?? 0
        : 0;
    const depositBonus =
      bonusPct > 0 ? Number(((amount * bonusPct) / 100).toFixed(2)) : 0;
    const ts = formattedTimestamp();
    const ownerUid = resolveOwnerUid(currentUser.id);

    const depositTx: WalletTransaction = {
      id: txnId,
      userId: currentUser.id,
      ownerUid,
      category: 'deposit',
      title: channelLabel ? `UPI Deposit (${channelLabel})` : 'UPI Deposit Request',
      amount,
      fee: 0,
      netAmount: amount,
      reference: `${channelLabel ? `${channelLabel} · ` : ''}UTR ${cleaned}`,
      status: autoApprove ? 'approved' : 'pending',
      createdAt: ts,
    };

    const bonusTx: WalletTransaction | null =
      depositBonus > 0
        ? {
            id: `DBN${Date.now().toString().slice(-8)}`,
            userId: currentUser.id,
            ownerUid,
            category: 'other_income',
            title: `Deposit Bonus (+${bonusPct}%)`,
            amount: depositBonus,
            fee: 0,
            netAmount: depositBonus,
            reference: txnId,
            status: 'approved',
            createdAt: ts,
          }
        : null;

    const nextRecharge = Number((currentUser.rechargeBalance + amount + depositBonus).toFixed(2));
    const nextTotalDeposits = Number((currentUser.totalDeposits + amount).toFixed(2));

    if (autoApprove) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                rechargeBalance: nextRecharge,
                totalDeposits: nextTotalDeposits,
              }
            : u
        )
      );
    }

    setTransactions((prev) => [
      ...(bonusTx ? [bonusTx] : []),
      depositTx,
      ...prev,
    ]);

    if (canSyncUser(currentUser)) {
      void saveTransactionToCloud(depositTx, ownerUid);
      if (bonusTx) void saveTransactionToCloud(bonusTx, ownerUid);
      if (autoApprove) {
        void updateUserSelfFieldsInCloud(currentUser.id, {
          rechargeBalance: nextRecharge,
          totalDeposits: nextTotalDeposits,
        });
      }
    }

    navigateUserView(mainTab, 'history');
    setToast(
      autoApprove
        ? `Deposit ${txnId} instant-approved! ${formatINR(amount + depositBonus)} credited.`
        : `Deposit ${txnId} submitted via ${channelLabel || 'UPI'}! Awaiting verification.`
    );
    return true;
  };

  const handleAddBank = (bankData: Omit<BankAccount, 'id' | 'userId'>): boolean => {
    const normalizedAcc = bankData.accountNumber.replace(/\D+/g, '');
    const normalizedIfsc = bankData.ifscCode.trim().toUpperCase();
    if (normalizedAcc.length < 6 || normalizedAcc.length > 16) {
      setToast('Account number must be 6 to 16 digits only.');
      return false;
    }
    if (!/^[A-Z0-9]{11}$/.test(normalizedIfsc)) {
      setToast('IFSC Code must be exactly 11 characters (e.g. SBIN0001234).');
      return false;
    }
    if (userBanks.length >= 1) {
      setToast('1 Account = 1 Bank Account. Remove your existing bank before adding another.');
      return false;
    }
    const alreadyLinked = banks.find(
      (b) => b.accountNumber.replace(/\D+/g, '') === normalizedAcc
    );
    if (alreadyLinked) {
      setToast('These bank details are already linked to another account.');
      return false;
    }
    const ownerUid = resolveOwnerUid(currentUser.id);
    const newBank: BankAccount = {
      ...bankData,
      accountNumber: normalizedAcc,
      ifscCode: normalizedIfsc,
      id: `bnk_${Date.now()}`,
      userId: currentUser.id,
      ownerUid,
    };
    setBanks((prev) => [...prev, newBank]);
    if (canSyncUser(currentUser)) {
      void saveBankToCloud(newBank, ownerUid);
    }
    setToast('Bank account linked successfully.');
    return true;
  };

  const handleDeleteBank = (bankId: string) => {
    const target = banks.find((b) => b.id === bankId);
    setBanks((prev) => prev.filter((b) => b.id !== bankId));
    if (canSyncUser(currentUser) || (isCloudAdmin && target)) {
      void deleteBankFromCloud(bankId);
    }
    setToast('Bank account removed.');
  };

  const handleDailyCheckIn = () => {
    if (currentUser.isBlocked) {
      setToast('Your account is currently restricted by Admin.');
      return;
    }
    if (settings.maintenanceMode) {
      setToast('Daily check-in is paused during scheduled maintenance.');
      return;
    }
    if (settings.dailyCheckInReward <= 0) return;
    const today = todayISO();
    const todayLocal = localTodayISO();
    if (currentUser.lastCheckInDate === today) {
      setToast('You have already claimed today’s check-in bonus.');
      return;
    }
    const multiplier = settings.doubleCheckInBonus ? 2 : 1;
    const reward = settings.dailyCheckInReward * multiplier;
    const ownerUid = resolveOwnerUid(currentUser.id);
    const nextWithdrawable = Number((currentUser.withdrawableBalance + reward).toFixed(2));
    const nextToday = addTodayIncome(currentUser, reward, todayLocal);
    const nextTotalIncome = Number((currentUser.totalIncome + reward).toFixed(2));
    const checkTx: WalletTransaction = {
      id: `CHK${Date.now().toString().slice(-8)}`,
      userId: currentUser.id,
      ownerUid,
      category: 'other_income',
      title: 'Daily Check-In Bonus',
      amount: reward,
      fee: 0,
      netAmount: reward,
      reference: today,
      status: 'approved',
      createdAt: formattedTimestamp(),
    };

    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              withdrawableBalance: nextWithdrawable,
              ...nextToday,
              totalIncome: nextTotalIncome,
              lastCheckInDate: today,
            }
          : u
      )
    );
    setTransactions((prev) => [checkTx, ...prev]);

    if (canSyncUser(currentUser)) {
      void updateUserSelfFieldsInCloud(currentUser.id, {
        withdrawableBalance: nextWithdrawable,
        ...nextToday,
        totalIncome: nextTotalIncome,
        lastCheckInDate: today,
      });
      void saveTransactionToCloud(checkTx, ownerUid);
    }
    setToast(`Claimed ${formatINR(reward)} daily check-in bonus!`);
  };

  const handlePlayLuckySpin = (wonAmount: number) => {
    if (currentUser.isBlocked) {
      setToast('Your account is currently restricted by Admin.');
      return;
    }
    const today = todayISO();
    const availableSpins = Math.max(0, currentUser.luckySpinCredits ?? 0);
    if (availableSpins <= 0) {
      setToast('Invite a friend who invests to earn +1 Free Spin!');
      return;
    }
    const reward = Math.max(1, Number(wonAmount) || 5);
    const todayLocal = localTodayISO();
    const ownerUid = resolveOwnerUid(currentUser.id);
    const nextWithdrawable = Number((currentUser.withdrawableBalance + reward).toFixed(2));
    const nextToday = addTodayIncome(currentUser, reward, todayLocal);
    const nextTotalIncome = Number((currentUser.totalIncome + reward).toFixed(2));
    const nextCredits = Math.max(0, (currentUser.luckySpinCredits ?? 0) - 1);
    const spinTx: WalletTransaction = {
      id: `SPN${Date.now().toString().slice(-8)}`,
      userId: currentUser.id,
      ownerUid,
      category: 'other_income',
      title: 'Daily Lucky Spin Reward',
      amount: reward,
      fee: 0,
      netAmount: reward,
      reference: today,
      status: 'approved',
      createdAt: formattedTimestamp(),
    };

    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              withdrawableBalance: nextWithdrawable,
              ...nextToday,
              totalIncome: nextTotalIncome,
              luckySpinCredits: nextCredits,
              lastLuckySpinDate: today,
            }
          : u
      )
    );
    setTransactions((prev) => [spinTx, ...prev]);

    if (canSyncUser(currentUser)) {
      void updateUserSelfFieldsInCloud(currentUser.id, {
        withdrawableBalance: nextWithdrawable,
        ...nextToday,
        totalIncome: nextTotalIncome,
        luckySpinCredits: nextCredits,
        lastLuckySpinDate: today,
      });
      void saveTransactionToCloud(spinTx, ownerUid);
    }
    setToast(`Lucky Spin won ${formatINR(reward)}! Added to Withdrawable Wallet.`);
  };

  const handleCreateTicket = (subject: string, referenceCode: string, message: string) => {
    const ts = formattedTimestamp();
    const ownerUid = resolveOwnerUid(currentUser.id);
    const ticket: SupportTicket = {
      id: `TKT-${Date.now().toString().slice(-6)}`,
      userId: currentUser.id,
      ownerUid,
      subject,
      referenceCode: referenceCode || undefined,
      status: 'open',
      createdAt: ts,
      updatedAt: ts,
      messages: [
        {
          id: `msg_${Date.now()}`,
          sender: 'user',
          text: message,
          timestamp: ts,
        },
      ],
    };
    setSupportTickets((prev) => [ticket, ...prev]);
    if (canSyncUser(currentUser)) {
      void saveSupportTicketToCloud(ticket, ownerUid, false);
    }
    setToast(`Support ticket ${ticket.id} sent to Admin.`);
  };

  const handleUserReplyTicket = (ticketId: string, text: string) => {
    const ts = formattedTimestamp();
    const target = supportTickets.find((t) => t.id === ticketId);
    const updatedTicket = target
      ? {
          ...target,
          status: 'open' as const,
          updatedAt: ts,
          messages: [
            ...target.messages,
            { id: `msg_${Date.now()}`, sender: 'user' as const, text, timestamp: ts },
          ],
        }
      : null;
    setSupportTickets((prev) =>
      prev.map((t) => (t.id === ticketId && updatedTicket ? updatedTicket : t))
    );
    if (updatedTicket && canSyncUser(currentUser) && (isCloudAdmin || target?.status !== 'resolved')) {
      void saveSupportTicketToCloud(
        updatedTicket,
        target?.ownerUid || resolveOwnerUid(currentUser.id),
        true
      );
    }
    setToast('Message sent to Admin Support.');
  };

  const handleAdminReplyTicket = (ticketId: string, text: string) => {
    const target = supportTickets.find((t) => t.id === ticketId);
    const ts = formattedTimestamp();
    const updatedTicket = target
      ? {
          ...target,
          status: 'replied' as const,
          updatedAt: ts,
          messages: [
            ...target.messages,
            { id: `msg_${Date.now()}`, sender: 'admin' as const, text, timestamp: ts },
          ],
        }
      : null;
    setSupportTickets((prev) =>
      prev.map((t) => (t.id === ticketId && updatedTicket ? updatedTicket : t))
    );
    if (target) {
      const targetOwner = target.ownerUid || resolveOwnerUid(target.userId);
      const replyNotif: AppNotification = {
        id: `ntf_${Date.now()}_tkt`,
        userId: target.userId,
        ownerUid: targetOwner,
        title: `Support Reply (${target.id})`,
        message: text,
        timestamp: ts,
        read: false,
      };
      setNotifications((prev) => [replyNotif, ...prev]);
      if (isCloudAdmin && updatedTicket) {
        void saveSupportTicketToCloud(updatedTicket, targetOwner, true);
        void saveNotificationToCloud(replyNotif, targetOwner);
      }
      pushAdminLog('Support Ticket Reply', `${target.id}: ${text.slice(0, 60)}`);
    }
    setToast(`Reply sent on ${ticketId}.`);
  };

  const handleResolveTicket = (ticketId: string, resolved: boolean) => {
    const target = supportTickets.find((t) => t.id === ticketId);
    const updatedTicket = target
      ? {
          ...target,
          status: (resolved ? 'resolved' : 'open') as SupportTicket['status'],
          updatedAt: formattedTimestamp(),
        }
      : null;
    setSupportTickets((prev) =>
      prev.map((t) => (t.id === ticketId && updatedTicket ? updatedTicket : t))
    );
    if (isCloudAdmin && target && updatedTicket) {
      void saveSupportTicketToCloud(
        updatedTicket,
        target.ownerUid || resolveOwnerUid(target.userId),
        true
      );
    }
    setToast(resolved ? `Ticket ${ticketId} marked resolved.` : `Ticket ${ticketId} reopened.`);
  };

  const handleClaimSalary = (period: 'weekly' | 'monthly') => {
    if (currentUser.isBlocked) {
      setToast('Your account is currently restricted by Admin.');
      return;
    }
    if (settings.maintenanceMode) {
      setToast('Salary claims are paused during scheduled maintenance.');
      return;
    }
    const isPendingAlready =
      period === 'weekly' ? pendingWeeklySalary : pendingMonthlySalary;
    if (isPendingAlready) {
      setToast(
        `Your ${period === 'weekly' ? 'Weekly' : 'Monthly'} Salary request is already pending Admin approval.`
      );
      return;
    }

    const target =
      period === 'weekly' ? settings.weeklySalaryTarget : settings.monthlySalaryTarget;
    const reward =
      period === 'weekly' ? settings.weeklySalaryAmount : settings.monthlySalaryAmount;
    if (reward <= 0) return;

    const isUnlocked =
      period === 'weekly'
        ? Boolean(currentUser.weeklySalaryUnlocked)
        : Boolean(currentUser.monthlySalaryUnlocked);

    if (!isUnlocked) {
      setToast(
        `${period === 'weekly' ? 'Weekly' : 'Monthly'} Salary is currently locked by Admin.`
      );
      return;
    }

    if (currentUserDirectInvites < target) {
      setToast(
        `Complete ${target} direct invites to claim (${currentUserDirectInvites}/${target} done). Invite ${target - currentUserDirectInvites} more member(s).`
      );
      return;
    }

    const today = todayISO();
    const todayLocal = localTodayISO();
    const dayMs = 24 * 60 * 60 * 1000;

    if (period === 'weekly' && currentUser.lastWeeklySalaryDate) {
      const parsedLast = Date.parse(currentUser.lastWeeklySalaryDate);
      const elapsedMs = Date.now() - parsedLast;
      if (Number.isFinite(elapsedMs) && elapsedMs < 7 * dayMs) {
        const daysLeft = Math.max(1, Math.ceil((7 * dayMs - elapsedMs) / dayMs));
        const nextDate = addDaysISO(currentUser.lastWeeklySalaryDate, 7);
        setToast(
          `Weekly salary already claimed! Next claim available in ${daysLeft} day(s) (${nextDate}).`
        );
        return;
      }
    }

    if (period === 'monthly' && currentUser.lastMonthlySalaryDate) {
      const parsedLast = Date.parse(currentUser.lastMonthlySalaryDate);
      const elapsedMs = Date.now() - parsedLast;
      if (Number.isFinite(elapsedMs) && elapsedMs < 30 * dayMs) {
        const daysLeft = Math.max(1, Math.ceil((30 * dayMs - elapsedMs) / dayMs));
        const nextDate = addDaysISO(currentUser.lastMonthlySalaryDate, 30);
        setToast(
          `Monthly salary already claimed! Next claim available in ${daysLeft} day(s) (${nextDate}).`
        );
        return;
      }
    }

    const txnId = `SAL${Date.now().toString().slice(-8)}`;
    const ownerUid = resolveOwnerUid(currentUser.id);
    const nextWithdrawable = Number((currentUser.withdrawableBalance + reward).toFixed(2));
    const nextToday = addTodayIncome(currentUser, reward, todayLocal);
    const nextTotalIncome = Number((currentUser.totalIncome + reward).toFixed(2));
    const nextWeeklyEarned =
      period === 'weekly'
        ? Number(((currentUser.weeklySalaryEarned ?? 0) + reward).toFixed(2))
        : currentUser.weeklySalaryEarned;
    const nextMonthlyEarned =
      period === 'monthly'
        ? Number(((currentUser.monthlySalaryEarned ?? 0) + reward).toFixed(2))
        : currentUser.monthlySalaryEarned;

    const salaryTx: WalletTransaction = {
      id: txnId,
      userId: currentUser.id,
      ownerUid,
      category: 'other_income',
      title: period === 'weekly' ? 'Weekly Salary Claimed' : 'Monthly Salary Claimed',
      amount: reward,
      fee: 0,
      netAmount: reward,
      reference: `${currentUserDirectInvites}/${target} Direct Invites`,
      salaryPeriod: period,
      status: 'approved',
      createdAt: formattedTimestamp(),
    };
    const salaryNotif: AppNotification = {
      id: `ntf_${Date.now()}`,
      userId: currentUser.id,
      ownerUid,
      title: `${period === 'weekly' ? 'Weekly' : 'Monthly'} Salary Claimed`,
      message: `${formatINR(reward)} credited to your Withdrawable Wallet (${currentUserDirectInvites}/${target} invites). Next claim opens after ${period === 'weekly' ? '7 days' : '1 month (30 days)'}.`,
      timestamp: formattedTimestamp(),
      read: false,
    };

    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              withdrawableBalance: nextWithdrawable,
              ...nextToday,
              totalIncome: nextTotalIncome,
              weeklySalaryEarned: nextWeeklyEarned,
              monthlySalaryEarned: nextMonthlyEarned,
              lastWeeklySalaryDate: period === 'weekly' ? today : u.lastWeeklySalaryDate,
              lastMonthlySalaryDate: period === 'monthly' ? today : u.lastMonthlySalaryDate,
            }
          : u
      )
    );

    setTransactions((prev) => [salaryTx, ...prev]);
    setNotifications((prev) => [salaryNotif, ...prev]);

    if (canSyncUser(currentUser)) {
      void updateUserSelfFieldsInCloud(currentUser.id, {
        withdrawableBalance: nextWithdrawable,
        ...nextToday,
        totalIncome: nextTotalIncome,
        ...(period === 'weekly'
          ? { weeklySalaryEarned: nextWeeklyEarned, lastWeeklySalaryDate: today }
          : { monthlySalaryEarned: nextMonthlyEarned, lastMonthlySalaryDate: today }),
      });
      void saveTransactionToCloud(salaryTx, ownerUid);
      if (isCloudAdmin) {
        void saveNotificationToCloud(salaryNotif, ownerUid);
      }
    }

    setToast(
      `${period === 'weekly' ? 'Weekly' : 'Monthly'} Salary (${formatINR(reward)}) credited! Next claim after ${period === 'weekly' ? '7 days' : '1 month'}.`
    );
  };

  const handleSubmitWithdraw = (amount: number, bankId: string): boolean => {
    if (currentUser.isBlocked) {
      setToast('Your account is currently restricted by Admin. Withdrawals are disabled.');
      return false;
    }
    if (settings.requirePlanForWithdraw !== false && userInvestments.length === 0) {
      setToast('First purchase plan');
      return false;
    }
    const timeCheck = checkWithdrawalTimeWindow(settings.withdrawalTime);
    if (!timeCheck.allowed) {
      setToast(timeCheck.message);
      return false;
    }
    if (settings.maintenanceMode || settings.withdrawalsPaused) {
      setToast('Withdrawals are temporarily paused by Admin.');
      return false;
    }
    if (settings.requireKycForWithdraw && currentUser.kycStatus !== 'verified') {
      setToast('Please complete KYC verification in Profile before withdrawing.');
      return false;
    }
    const bank = userBanks.find((b) => b.id === bankId);
    if (!bank) {
      setToast('Please add and select a bank account first.');
      return false;
    }
    const maxW = settings.maxWithdrawal ?? 500000;
    if (amount < settings.minWithdrawal || amount > maxW) {
      setToast(`Withdrawal must be between ₹${settings.minWithdrawal} and ${formatINR(maxW)}.`);
      return false;
    }
    const dailyLimitCount = settings.dailyWithdrawalLimit ?? 1;
    if (dailyLimitCount > 0 && todayWithdrawCount >= dailyLimitCount) {
      setToast(
        `Daily limit reached (${todayWithdrawCount}/${dailyLimitCount} withdrawal${dailyLimitCount > 1 ? 's' : ''} today). Next withdrawal tomorrow.`
      );
      return false;
    }
    const dailyLimitAmt = settings.dailyWithdrawalMaxAmount ?? 0;
    if (dailyLimitAmt > 0 && todayWithdrawAmount + amount > dailyLimitAmt) {
      const rem = Math.max(0, dailyLimitAmt - todayWithdrawAmount);
      setToast(
        `1-Day max withdrawal limit is ${formatINR(dailyLimitAmt)} (Remaining today: ${formatINR(rem)}).`
      );
      return false;
    }
    if (amount > currentUser.withdrawableBalance) {
      setToast('Insufficient withdrawable balance.');
      return false;
    }
    const vipDiscount = settings.showVipSystem
      ? getUserVipStatus(currentUser, settings).taxDiscountPercent
      : 0;
    const effectiveFeePct = settings.zeroWithdrawalTax
      ? 0
      : Math.max(0, settings.withdrawalFeePercent - vipDiscount);
    const fee = Number((amount * (effectiveFeePct / 100)).toFixed(2));
    const netAmount = Number((amount - fee).toFixed(2));
    const txnId = `WDR${Date.now().toString().slice(-10)}`;
    const ownerUid = resolveOwnerUid(currentUser.id);
    const nextWithdrawable = Number((currentUser.withdrawableBalance - amount).toFixed(2));
    const wdrTx: WalletTransaction = {
      id: txnId,
      userId: currentUser.id,
      ownerUid,
      category: 'withdrawal',
      title: 'Bank Withdrawal Request',
      amount,
      fee,
      netAmount,
      reference: `${bank.bankName} ****${bank.accountNumber.slice(-4)}`,
      bankDetails: {
        bankName: bank.bankName,
        holderName: bank.holderName,
        accountNumber: bank.accountNumber,
        ifscCode: bank.ifscCode,
      },
      status: 'pending',
      createdAt: formattedTimestamp(),
      createdDate: localTodayISO(),
    };

    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              withdrawableBalance: nextWithdrawable,
            }
          : u
      )
    );
    setTransactions((prev) => [wdrTx, ...prev]);

    if (canSyncUser(currentUser)) {
      void updateUserSelfFieldsInCloud(currentUser.id, {
        withdrawableBalance: nextWithdrawable,
      });
      void saveTransactionToCloud(wdrTx, ownerUid);
    }

    navigateUserView(mainTab, 'history');
    setToast(`Withdrawal ${txnId} queued for admin approval.`);
    return true;
  };

  const handlePurchasePlan = (planId: string): boolean => {
    if (currentUser.isBlocked) {
      setToast('Your account is currently restricted by Admin. Plan purchases are disabled.');
      return false;
    }
    if (settings.maintenanceMode || settings.pausePlanPurchases) {
      setToast('New plan purchases are paused by Admin.');
      return false;
    }
    const plan = plans.find((p) => p.id === planId && p.isActive);
    if (!plan) return false;
    if (plan.isSoldOut) {
      setToast('This plan is currently Sold Out.');
      return false;
    }
    const userPurchasedCount = investments.filter(
      (inv) => inv.userId === currentUser.id && inv.planId === plan.id
    ).length;
    const maxLimit = plan.purchaseLimit ?? 1;
    if (maxLimit > 0 && userPurchasedCount >= maxLimit) {
      setToast(`You have reached the maximum purchase limit (${maxLimit}) for this plan.`);
      return false;
    }

    const totalBalance = currentUser.rechargeBalance + currentUser.withdrawableBalance;
    if (totalBalance < plan.price) {
      setToast('Insufficient wallet balance. Deposit funds first.');
      return false;
    }

    const fromRecharge = Math.min(currentUser.rechargeBalance, plan.price);
    const fromWithdrawable = plan.price - fromRecharge;
    const bonus = currentUser.firstPlanBonusClaimed ? 0 : settings.welcomeBonus;
    const todayLocal = localTodayISO();
    const isFixedPlan = plan.tier === 'fixed';
    const durationUnit = plan.durationUnit ?? 'days';
    const ts = formattedTimestamp();
    const ownerUid = resolveOwnerUid(currentUser.id);

    const todayUtc = todayISO();
    const directSponsor = findDirectReferrer(currentUser);
    const directSponsorTodayPlanInvites = directSponsor
      ? users.filter(
          (u) =>
            u.id !== directSponsor.id &&
            (u.referredBy === directSponsor.id ||
              (!!u.referredBy &&
                (u.referredBy.toUpperCase() === directSponsor.inviteCode.toUpperCase() ||
                  u.referredBy.toUpperCase() === directSponsor.userCode.toUpperCase()))) &&
            investments.some(
              (inv) =>
                inv.userId === u.id &&
                inv.planId === plan.id &&
                inv.createdAt.slice(0, 10) === todayUtc
            )
        ).length
      : 0;
    const alreadyInvestedBefore = userInvestments.length > 0;
    const earnedFreeSpin = Boolean(directSponsor && !alreadyInvestedBefore);
    const inviteBonus =
      directSponsor && !alreadyInvestedBefore
        ? plan.referralMilestones[Math.min(2, directSponsorTodayPlanInvites)] ??
          plan.referralMilestones[0] ??
          0
        : 0;

    const nextRecharge = Number((currentUser.rechargeBalance - fromRecharge).toFixed(2));
    const nextWithdrawable = Number(
      (currentUser.withdrawableBalance - fromWithdrawable + bonus).toFixed(2)
    );
    const buyerTodayDelta = addTodayIncome(currentUser, bonus, todayLocal);
    const nextTotalIncome = Number((currentUser.totalIncome + bonus).toFixed(2));

    const updatedSponsor: UserAccount | null =
      directSponsor && (inviteBonus > 0 || earnedFreeSpin)
        ? {
            ...directSponsor,
            withdrawableBalance: Number((directSponsor.withdrawableBalance + inviteBonus).toFixed(2)),
            ...addTodayIncome(directSponsor, inviteBonus, todayLocal),
            teamIncome: Number((directSponsor.teamIncome + inviteBonus).toFixed(2)),
            totalIncome: Number((directSponsor.totalIncome + inviteBonus).toFixed(2)),
            luckySpinCredits: (directSponsor.luckySpinCredits ?? 0) + (earnedFreeSpin ? 1 : 0),
          }
        : null;

    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === currentUser.id) {
          return {
            ...u,
            rechargeBalance: nextRecharge,
            withdrawableBalance: nextWithdrawable,
            ...buyerTodayDelta,
            totalIncome: nextTotalIncome,
            firstPlanBonusClaimed: true,
          };
        }
        if (updatedSponsor && u.id === updatedSponsor.id) {
          return updatedSponsor;
        }
        return u;
      })
    );

    const newInv: UserInvestment = {
      id: `INV-${Math.floor(1000 + Math.random() * 9000)}`,
      userId: currentUser.id,
      ownerUid,
      planId: plan.id,
      planName: plan.name,
      price: plan.price,
      dailyIncome: plan.dailyIncome,
      durationDays: plan.durationDays,
      durationUnit,
      isFixedPlan,
      daysCredited: 0,
      totalEarned: 0,
      status: 'active',
      createdAt: todayISO(),
    };
    setInvestments((prev) => [newInv, ...prev]);

    const bonusTx: WalletTransaction | null =
      bonus > 0
        ? {
            id: `BON${Date.now().toString().slice(-8)}`,
            userId: currentUser.id,
            ownerUid,
            category: 'other_income',
            title: 'First Plan Welcome Bonus',
            amount: bonus,
            fee: 0,
            netAmount: bonus,
            reference: plan.name,
            status: 'approved',
            createdAt: ts,
          }
        : null;

    const sponsorOwnerUid = directSponsor ? resolveOwnerUid(directSponsor.id) : ownerUid;
    const inviteTx: WalletTransaction | null =
      directSponsor && inviteBonus > 0
        ? {
            id: `INV${(Date.now() + 3).toString().slice(-8)}`,
            userId: directSponsor.id,
            ownerUid: sponsorOwnerUid,
            category: 'other_income',
            title: `Direct Invite Bonus (${plan.name})`,
            amount: inviteBonus,
            fee: 0,
            netAmount: inviteBonus,
            reference: `From ${currentUser.displayName} (${currentUser.userCode})`,
            status: 'approved',
            createdAt: ts,
          }
        : null;

    const extraTxs: WalletTransaction[] = [
      ...(bonusTx ? [bonusTx] : []),
      ...(inviteTx ? [inviteTx] : []),
    ];
    if (extraTxs.length > 0) {
      setTransactions((prev) => [...extraTxs, ...prev]);
    }

    let inviteNotif: AppNotification | null = null;
    if (directSponsor && (inviteBonus > 0 || earnedFreeSpin)) {
      inviteNotif = {
        id: `ntf_${Date.now()}_inv`,
        userId: directSponsor.id,
        ownerUid: sponsorOwnerUid,
        title:
          inviteBonus > 0 && earnedFreeSpin
            ? 'Invite Bonus + 1 Free Spin Earned!'
            : earnedFreeSpin
              ? '1 Free Lucky Spin Earned!'
              : 'Direct Invite Bonus Credited',
        message: `${currentUser.displayName} invested in ${plan.name}.${
          inviteBonus > 0 ? ` You earned ${formatINR(inviteBonus)} Invite Bonus` : ''
        }${earnedFreeSpin ? `${inviteBonus > 0 ? ' and ' : ' You earned '}+1 Free Lucky Spin!` : '.'}`,
        timestamp: ts,
        read: false,
      };
      setNotifications((prev) => [inviteNotif!, ...prev]);
    }

    if (canSyncUser(currentUser)) {
      void updateUserSelfFieldsInCloud(currentUser.id, {
        rechargeBalance: nextRecharge,
        withdrawableBalance: nextWithdrawable,
        firstPlanBonusClaimed: true,
        ...(bonus > 0 ? { ...buyerTodayDelta, totalIncome: nextTotalIncome } : {}),
      });
      void saveInvestmentToCloud(newInv, ownerUid);
      if (bonusTx) void saveTransactionToCloud(bonusTx, ownerUid);

      const newTotalInvested =
        userInvestments.reduce((sum, i) => sum + i.price, 0) + plan.price;
      const allMyPlanNames = Array.from(
        new Set([...userInvestments.map((i) => i.planName), plan.name])
      );
      void updateTeamReferralStatsInCloud(currentUser.id, newTotalInvested, allMyPlanNames);

      if (isCloudAdmin && updatedSponsor) {
        void saveUserAsAdminInCloud(updatedSponsor, sponsorOwnerUid);
        if (inviteTx) void saveTransactionToCloud(inviteTx, sponsorOwnerUid);
        if (inviteNotif) void saveNotificationToCloud(inviteNotif, sponsorOwnerUid);
      }
    }

    setToast(
      bonus > 0
        ? `Purchased ${plan.name}! ₹${bonus} Welcome Bonus credited.`
        : `Purchased ${plan.name} successfully!`
    );
    return true;
  };

  const handleRedeemGiftCode = async (code: string): Promise<boolean> => {
    const normalized = code.trim().toUpperCase();
    let gift = giftCodes.find((g) => g.code === normalized && g.isActive);
    if (!gift && firebaseUser?.uid && firebaseUser.emailVerified) {
      const cloudGift = await lookupGiftCodeInCloud(normalized);
      if (cloudGift && cloudGift.isActive) {
        gift = cloudGift;
      }
    }
    if (!gift) {
      setToast('Invalid or inactive gift code.');
      return false;
    }
    const cloudUid = firebaseUser?.uid;
    if (gift.usedBy.includes(currentUser.id) || (cloudUid && gift.usedBy.includes(cloudUid))) {
      setToast('You have already redeemed this gift code.');
      return false;
    }
    if (gift.usedBy.length >= gift.maxUses) {
      setToast('This gift code has reached its maximum member limit.');
      return false;
    }

    const minR = Math.max(1, gift.minReward ?? 1);
    const maxR = Math.max(minR, gift.maxReward ?? 9);
    const awardAmount =
      gift.distributionMode === 'random'
        ? Math.floor(Math.random() * (maxR - minR + 1)) + minR
        : gift.rewardAmount;

    const ownerUid = resolveOwnerUid(currentUser.id);
    const redeemerTrackId = canSyncUser(currentUser) && cloudUid ? cloudUid : currentUser.id;
    const redemption: GiftRedemption = {
      id: `red_${Date.now()}`,
      userId: currentUser.id,
      ownerUid,
      code: normalized,
      amount: awardAmount,
      redeemedAt: formattedTimestamp(),
    };
    const todayLocal = localTodayISO();
    const nextWithdrawable = Number((currentUser.withdrawableBalance + awardAmount).toFixed(2));
    const nextToday = addTodayIncome(currentUser, awardAmount, todayLocal);
    const nextTotalIncome = Number((currentUser.totalIncome + awardAmount).toFixed(2));
    const giftTx: WalletTransaction = {
      id: `GFT${Date.now().toString().slice(-8)}`,
      userId: currentUser.id,
      ownerUid,
      category: 'other_income',
      title: 'Gift Code Reward',
      amount: awardAmount,
      fee: 0,
      netAmount: awardAmount,
      reference: normalized,
      status: 'approved',
      createdAt: formattedTimestamp(),
    };

    setGiftCodes((prev) => {
      const exists = prev.some((g) => g.code === normalized);
      const updatedGift = {
        ...gift!,
        usedBy: Array.from(new Set([...gift!.usedBy, redeemerTrackId])),
      };
      return exists
        ? prev.map((g) => (g.code === normalized ? updatedGift : g))
        : [updatedGift, ...prev];
    });
    setRedemptions((prev) => [redemption, ...prev]);
    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              withdrawableBalance: nextWithdrawable,
              ...nextToday,
              totalIncome: nextTotalIncome,
            }
          : u
      )
    );
    setTransactions((prev) => [giftTx, ...prev]);

    if (canSyncUser(currentUser)) {
      void redeemGiftCodeInCloud(gift, redemption, redeemerTrackId);
      void updateUserSelfFieldsInCloud(currentUser.id, {
        withdrawableBalance: nextWithdrawable,
        ...nextToday,
        totalIncome: nextTotalIncome,
      });
      void saveTransactionToCloud(giftTx, ownerUid);
    }

    setToast(`Gift code ${normalized} redeemed for ${formatINR(awardAmount)}!`);
    return true;
  };

  // Admin Actions
  const handleApproveTx = (txId: string) => {
    const tx = transactions.find(
      (t) =>
        t.id === txId &&
        (t.status === 'pending' || (t.category === 'withdrawal' && t.status === 'success'))
    );
    if (!tx) return;

    const isReApproveSuccessWithdrawal =
      tx.category === 'withdrawal' && tx.status === 'success';

    const bonusPct =
      tx.category === 'deposit' && settings.showRechargeBonus && (settings.rechargeBonusPercent ?? 0) > 0
        ? settings.rechargeBonusPercent ?? 0
        : 0;
    const depositBonus =
      bonusPct > 0 ? Number(((tx.amount * bonusPct) / 100).toFixed(2)) : 0;

    const targetUser = users.find((u) => u.id === tx.userId);
    const ownerUid = tx.ownerUid || resolveOwnerUid(tx.userId);
    let updatedUser: UserAccount | null = null;

    if (targetUser && isReApproveSuccessWithdrawal) {
      updatedUser = {
        ...targetUser,
        totalBankPayouts: Math.max(
          0,
          Number((targetUser.totalBankPayouts - tx.netAmount).toFixed(2))
        ),
      };
    } else if (targetUser && tx.category === 'deposit') {
      updatedUser = {
        ...targetUser,
        rechargeBalance: Number((targetUser.rechargeBalance + tx.amount + depositBonus).toFixed(2)),
        totalDeposits: Number((targetUser.totalDeposits + tx.amount).toFixed(2)),
      };
    } else if (targetUser && tx.category === 'other_income' && tx.salaryPeriod) {
      const today = todayISO();
      const todayLocal = localTodayISO();
      const period = tx.salaryPeriod;
      updatedUser = {
        ...targetUser,
        withdrawableBalance: Number((targetUser.withdrawableBalance + tx.amount).toFixed(2)),
        ...addTodayIncome(targetUser, tx.amount, todayLocal),
        totalIncome: Number((targetUser.totalIncome + tx.amount).toFixed(2)),
        weeklySalaryEarned:
          period === 'weekly'
            ? Number(((targetUser.weeklySalaryEarned ?? 0) + tx.amount).toFixed(2))
            : targetUser.weeklySalaryEarned,
        monthlySalaryEarned:
          period === 'monthly'
            ? Number(((targetUser.monthlySalaryEarned ?? 0) + tx.amount).toFixed(2))
            : targetUser.monthlySalaryEarned,
        lastWeeklySalaryDate:
          period === 'weekly' ? today : targetUser.lastWeeklySalaryDate,
        lastMonthlySalaryDate:
          period === 'monthly' ? today : targetUser.lastMonthlySalaryDate,
      };
    }

    if (updatedUser) {
      setUsers((prev) => prev.map((u) => (u.id === tx.userId ? updatedUser! : u)));
    }

    const updatedTx: WalletTransaction = { ...tx, ownerUid, status: 'approved' };
    const bonusTx: WalletTransaction | null =
      depositBonus > 0
        ? {
            id: `DBN${Date.now().toString().slice(-8)}`,
            userId: tx.userId,
            ownerUid,
            category: 'other_income',
            title: `Deposit Bonus (+${bonusPct}%)`,
            amount: depositBonus,
            fee: 0,
            netAmount: depositBonus,
            reference: tx.id,
            status: 'approved',
            createdAt: formattedTimestamp(),
          }
        : null;

    setTransactions((prev) => {
      const updated = prev.map((t) => (t.id === txId ? updatedTx : t));
      return bonusTx ? [bonusTx, ...updated] : updated;
    });

    const approveNotif: AppNotification = {
      id: `ntf_${Date.now()}`,
      userId: tx.userId,
      ownerUid,
      title: tx.salaryPeriod
        ? `${tx.salaryPeriod === 'weekly' ? 'Weekly' : 'Monthly'} Salary Approved`
        : `Transaction ${tx.id}`,
      message:
        tx.category === 'withdrawal'
          ? isReApproveSuccessWithdrawal
            ? `Your withdrawal of ${formatINR(tx.amount)} was moved back to Approval status by admin.`
            : `Your withdrawal of ${formatINR(tx.amount)} is approved and queued for bank payout.`
          : tx.salaryPeriod
            ? `Your ${tx.salaryPeriod} salary of ${formatINR(tx.amount)} was approved and credited to your Withdrawable Wallet.`
            : depositBonus > 0
              ? `Your deposit of ${formatINR(tx.amount)} (+${formatINR(depositBonus)} extra bonus) was approved by admin.`
              : `Your ${tx.category} of ${formatINR(tx.amount)} was approved by admin.`,
      timestamp: formattedTimestamp(),
      read: false,
    };
    setNotifications((prev) => [approveNotif, ...prev]);

    if (isCloudAdmin) {
      if (updatedUser) void saveUserAsAdminInCloud(updatedUser, ownerUid);
      void saveTransactionToCloud(updatedTx, ownerUid);
      if (bonusTx) void saveTransactionToCloud(bonusTx, ownerUid);
      void saveNotificationToCloud(approveNotif, ownerUid);
    }

    setToast(
      tx.category === 'withdrawal'
        ? isReApproveSuccessWithdrawal
          ? `Moved ${tx.id} back to Approval status.`
          : `Approved ${tx.id}. Mark Success once bank transfer is completed.`
        : tx.salaryPeriod
          ? `Approved ${tx.salaryPeriod} salary ${tx.id} (${formatINR(tx.amount)}).`
          : depositBonus > 0
            ? `Approved ${tx.id} with +${formatINR(depositBonus)} deposit bonus.`
            : `Approved ${tx.id}.`
    );
    pushAdminLog(
      isReApproveSuccessWithdrawal ? 'Re-Approve Withdrawal' : 'Approve Transaction',
      `${tx.id} (${formatINR(tx.amount)}) ${isReApproveSuccessWithdrawal ? 'moved back to Approved' : 'approved'}.`
    );
  };

  const handleMarkSuccessTx = (txId: string) => {
    const tx = transactions.find(
      (t) =>
        t.id === txId &&
        t.category === 'withdrawal' &&
        (t.status === 'pending' || t.status === 'approved')
    );
    if (!tx) return;

    const ownerUid = tx.ownerUid || resolveOwnerUid(tx.userId);
    const targetUser = users.find((u) => u.id === tx.userId);
    const updatedUser: UserAccount | null = targetUser
      ? {
          ...targetUser,
          totalBankPayouts: Number((targetUser.totalBankPayouts + tx.netAmount).toFixed(2)),
        }
      : null;
    const updatedTx: WalletTransaction = { ...tx, ownerUid, status: 'success' };
    const successNotif: AppNotification = {
      id: `ntf_${Date.now()}`,
      userId: tx.userId,
      ownerUid,
      title: `Withdrawal ${tx.id} Success`,
      message: `Bank payout of ${formatINR(tx.netAmount)} completed successfully!`,
      timestamp: formattedTimestamp(),
      read: false,
    };

    if (updatedUser) {
      setUsers((prev) => prev.map((u) => (u.id === tx.userId ? updatedUser : u)));
    }
    setTransactions((prev) => prev.map((t) => (t.id === txId ? updatedTx : t)));
    setNotifications((prev) => [successNotif, ...prev]);

    if (isCloudAdmin) {
      if (updatedUser) void saveUserAsAdminInCloud(updatedUser, ownerUid);
      void saveTransactionToCloud(updatedTx, ownerUid);
      void saveNotificationToCloud(successNotif, ownerUid);
    }

    setToast(`Withdrawal ${tx.id} marked as Success.`);
    pushAdminLog('Payout Success', `${tx.id} (${formatINR(tx.netAmount)}) marked Success.`);
  };

  const handleFailTx = (txId: string) => {
    const tx = transactions.find(
      (t) =>
        t.id === txId &&
        (t.status === 'pending' ||
          (t.category === 'withdrawal' && (t.status === 'approved' || t.status === 'success')) ||
          (t.category === 'deposit' && (t.status === 'approved' || t.status === 'success')))
    );
    if (!tx) return;

    const ownerUid = tx.ownerUid || resolveOwnerUid(tx.userId);
    const targetUser = users.find((u) => u.id === tx.userId);
    let updatedUser: UserAccount | null = null;
    let reversedBonusTx: WalletTransaction | null = null;

    if (tx.category === 'withdrawal' && targetUser) {
      updatedUser = {
        ...targetUser,
        withdrawableBalance: Number((targetUser.withdrawableBalance + tx.amount).toFixed(2)),
        totalBankPayouts:
          tx.status === 'success'
            ? Math.max(0, Number((targetUser.totalBankPayouts - tx.netAmount).toFixed(2)))
            : targetUser.totalBankPayouts,
      };
    } else if (tx.category === 'deposit' && (tx.status === 'approved' || tx.status === 'success')) {
      const bonusTx = transactions.find(
        (t) =>
          t.category === 'other_income' &&
          t.reference === tx.id &&
          (t.status === 'approved' || t.status === 'success')
      );
      const bonusAmount = bonusTx ? bonusTx.amount : 0;
      const totalToReverse = tx.amount + bonusAmount;

      if (targetUser) {
        updatedUser = {
          ...targetUser,
          rechargeBalance: Math.max(0, Number((targetUser.rechargeBalance - totalToReverse).toFixed(2))),
          totalDeposits: Math.max(0, Number((targetUser.totalDeposits - tx.amount).toFixed(2))),
        };
      }
      if (bonusTx) {
        reversedBonusTx = { ...bonusTx, ownerUid, status: 'failed' };
      }
    }

    const updatedTx: WalletTransaction = { ...tx, ownerUid, status: 'failed' };
    const failNotif: AppNotification = {
      id: `ntf_${Date.now()}`,
      userId: tx.userId,
      ownerUid,
      title: `${tx.category === 'deposit' ? 'Deposit' : 'Withdrawal'} ${tx.id} Rejected`,
      message:
        tx.category === 'deposit'
          ? `Your deposit of ${formatINR(tx.amount)} (${tx.id}) was rejected and reversed by admin.`
          : `Your withdrawal of ${formatINR(tx.amount)} (${tx.id}) was marked failed by admin.`,
      timestamp: formattedTimestamp(),
      read: false,
    };

    if (updatedUser) {
      setUsers((prev) => prev.map((u) => (u.id === tx.userId ? updatedUser! : u)));
    }
    setTransactions((prev) =>
      prev.map((t) => {
        if (t.id === txId) return updatedTx;
        if (reversedBonusTx && t.id === reversedBonusTx.id) return reversedBonusTx;
        return t;
      })
    );
    setNotifications((prev) => [failNotif, ...prev]);

    if (isCloudAdmin) {
      if (updatedUser) void saveUserAsAdminInCloud(updatedUser, ownerUid);
      if (reversedBonusTx) void saveTransactionToCloud(reversedBonusTx, ownerUid);
      void saveTransactionToCloud(updatedTx, ownerUid);
      void saveNotificationToCloud(failNotif, ownerUid);
    }

    setToast(
      tx.category === 'deposit' && (tx.status === 'approved' || tx.status === 'success')
        ? `Deposit ${tx.id} rejected & reversed (${formatINR(tx.amount)} deducted from user recharge balance).`
        : `Marked ${tx.id} failed.`
    );
    pushAdminLog(
      tx.category === 'deposit' && (tx.status === 'approved' || tx.status === 'success')
        ? 'Reject Approved Deposit'
        : 'Reject Transaction',
      `${tx.id} (${formatINR(tx.amount)}) marked failed.`
    );
  };

  const findDirectReferrer = (member: UserAccount): UserAccount | undefined => {
    if (!member.referredBy) return undefined;
    const ref = member.referredBy;
    const refUpper = ref.toUpperCase();
    return users.find(
      (u) =>
        u.id !== member.id &&
        (u.id === ref ||
          u.inviteCode.toUpperCase() === refUpper ||
          u.userCode.toUpperCase() === refUpper)
    );
  };

  const uplineOwnsSamePlan = (uplineId: string, inv: UserInvestment) =>
    investments.some(
      (i) =>
        i.userId === uplineId &&
        (i.planId === inv.planId ||
          (i.planName.toLowerCase() === inv.planName.toLowerCase() && i.price === inv.price))
    );

  const collectTeamCommissions = (
    inv: UserInvestment,
    payoutYield: number,
    ts: string,
    seedBase: number
  ) => {
    const investor = users.find((u) => u.id === inv.userId);
    if (!investor || payoutYield <= 0) {
      return { credits: new Map<string, number>(), txs: [] as WalletTransaction[] };
    }

    const credits = new Map<string, number>();
    const txs: WalletTransaction[] = [];

    const lvlB = findDirectReferrer(investor);
    const lvlC = lvlB ? findDirectReferrer(lvlB) : undefined;
    const lvlD = lvlC ? findDirectReferrer(lvlC) : undefined;

    const tiers: Array<{ upline: UserAccount | undefined; level: 'B' | 'C' | 'D'; pct: number }> = [
      { upline: lvlB, level: 'B', pct: settings.levelBPercent },
      { upline: lvlC, level: 'C', pct: settings.levelCPercent },
      { upline: lvlD, level: 'D', pct: settings.levelDPercent },
    ];

    tiers.forEach(({ upline, level, pct }, idx) => {
      if (!upline || pct <= 0) return;
      // Same-product commission rule: upline earns commission only if they also bought the same product
      if (!uplineOwnsSamePlan(upline.id, inv)) return;
      const commission = Number((payoutYield * (pct / 100)).toFixed(2));
      if (commission <= 0) return;
      credits.set(
        upline.id,
        Number(((credits.get(upline.id) ?? 0) + commission).toFixed(2))
      );
      txs.push({
        id: `COM${(seedBase + idx).toString().slice(-8)}`,
        userId: upline.id,
        category: 'other_income',
        title: `Level ${level} Team Commission (${pct}%)`,
        amount: commission,
        fee: 0,
        netAmount: commission,
        reference: `From ${investor.displayName} (${investor.userCode}) · ${inv.planName}`,
        status: 'approved',
        createdAt: ts,
      });
    });

    return { credits, txs };
  };

  const isInvestmentFixed = (inv: UserInvestment) =>
    Boolean(inv.isFixedPlan || plans.find((p) => p.id === inv.planId)?.tier === 'fixed');

  const handleCreditDailyYield = (invId: string) => {
    const inv = investments.find((i) => i.id === invId && i.status === 'active');
    if (!inv) return;

    const fixed = isInvestmentFixed(inv);
    const unitLabel = inv.durationUnit === 'hours' ? 'Hr' : 'Day';
    const nextDays = inv.daysCredited + 1;
    const completed = nextDays >= inv.durationDays;
    const basePayout = fixed
      ? completed
        ? Number((inv.dailyIncome * inv.durationDays).toFixed(2))
        : 0
      : inv.dailyIncome;
    const investorUser = users.find((u) => u.id === inv.userId);
    const vipYieldPct =
      settings.showVipSystem && investorUser
        ? getUserVipStatus(investorUser, settings).extraYieldPercent
        : 0;
    const payoutNow =
      basePayout > 0 && vipYieldPct > 0
        ? Number((basePayout * (1 + vipYieldPct / 100)).toFixed(2))
        : basePayout;

    const ts = formattedTimestamp();
    const base = Date.now();
    const { credits: teamCredits, txs: teamTxs } = collectTeamCommissions(
      inv,
      payoutNow,
      ts,
      base + 1
    );

    const updatedInv: UserInvestment = {
      ...inv,
      daysCredited: nextDays,
      totalEarned: Number((inv.totalEarned + payoutNow).toFixed(2)),
      status: completed ? 'completed' : 'active',
    };
    setInvestments((prev) => prev.map((i) => (i.id === invId ? updatedInv : i)));
    if (isCloudAdmin) {
      void saveInvestmentToCloud(updatedInv, inv.ownerUid || resolveOwnerUid(inv.userId));
    }

    if (payoutNow > 0 || teamCredits.size > 0) {
      const todayLocal = localTodayISO();
      const changedUsers: UserAccount[] = [];
      setUsers((prev) =>
        prev.map((u) => {
          const isInvestor = u.id === inv.userId;
          const teamBonus = teamCredits.get(u.id) ?? 0;
          if (!isInvestor && teamBonus === 0) return u;
          const directYield = isInvestor ? payoutNow : 0;
          const nextU: UserAccount = {
            ...u,
            withdrawableBalance: Number(
              (u.withdrawableBalance + directYield + teamBonus).toFixed(2)
            ),
            ...addTodayIncome(u, directYield + teamBonus, todayLocal),
            teamIncome: Number((u.teamIncome + teamBonus).toFixed(2)),
            totalIncome: Number((u.totalIncome + directYield + teamBonus).toFixed(2)),
          };
          changedUsers.push(nextU);
          return nextU;
        })
      );
      const ownerUid = inv.ownerUid || resolveOwnerUid(inv.userId);
      const yieldTx: WalletTransaction | null =
        payoutNow > 0
          ? {
              id: `INC${base.toString().slice(-8)}`,
              userId: inv.userId,
              ownerUid,
              category: 'other_income',
              title: fixed
                ? `Fixed Plan Maturity Payout (${inv.planName})`
                : `${inv.durationUnit === 'hours' ? 'Hourly' : 'Daily'} Plan Yield (${inv.planName})`,
              amount: payoutNow,
              fee: 0,
              netAmount: payoutNow,
              reference: `${unitLabel} ${nextDays}/${inv.durationDays}`,
              status: 'approved',
              createdAt: ts,
            }
          : null;
      setTransactions((prev) => [
        ...(yieldTx ? [yieldTx] : []),
        ...teamTxs,
        ...prev,
      ]);

      if (isCloudAdmin) {
        changedUsers.forEach((cu) =>
          void saveUserAsAdminInCloud(cu, cu.ownerUid || resolveOwnerUid(cu.id))
        );
        if (yieldTx) void saveTransactionToCloud(yieldTx, ownerUid);
        teamTxs.forEach((ttx) =>
          void saveTransactionToCloud(ttx, resolveOwnerUid(ttx.userId))
        );
      }

      setToast(
        fixed
          ? `Fixed Plan completed (${nextDays}/${inv.durationDays})! Paid ${formatINR(payoutNow)} maturity reward.`
          : `Credited ${formatINR(payoutNow)} reward to investor.`
      );
    } else {
      setToast(
        `Fixed Plan progress updated (${nextDays}/${inv.durationDays} ${inv.durationUnit === 'hours' ? 'hours' : 'days'}). Full payout releases upon completion.`
      );
    }
  };

  const handleCreditAllDailyYield = () => {
    const active = investments.filter((i) => i.status === 'active');
    if (active.length === 0) return;

    const userCredits = new Map<string, number>();
    const teamCredits = new Map<string, number>();
    const newTxs: WalletTransaction[] = [];
    const ts = formattedTimestamp();
    const base = Date.now();
    const payoutByInvId = new Map<string, number>();

    active.forEach((inv, idx) => {
      const fixed = isInvestmentFixed(inv);
      const nextDays = inv.daysCredited + 1;
      const completed = nextDays >= inv.durationDays;
      const basePayout = fixed
        ? completed
          ? Number((inv.dailyIncome * inv.durationDays).toFixed(2))
          : 0
        : inv.dailyIncome;
      const investorUser = users.find((u) => u.id === inv.userId);
      const vipYieldPct =
        settings.showVipSystem && investorUser
          ? getUserVipStatus(investorUser, settings).extraYieldPercent
          : 0;
      const payoutNow =
        basePayout > 0 && vipYieldPct > 0
          ? Number((basePayout * (1 + vipYieldPct / 100)).toFixed(2))
          : basePayout;
      payoutByInvId.set(inv.id, payoutNow);

      if (payoutNow > 0) {
        const unitLabel = inv.durationUnit === 'hours' ? 'Hr' : 'Day';
        const ownerUid = inv.ownerUid || resolveOwnerUid(inv.userId);
        userCredits.set(
          inv.userId,
          Number(((userCredits.get(inv.userId) ?? 0) + payoutNow).toFixed(2))
        );
        newTxs.push({
          id: `INC${(base + idx * 10).toString().slice(-8)}`,
          userId: inv.userId,
          ownerUid,
          category: 'other_income',
          title: fixed
            ? `Fixed Plan Maturity Payout (${inv.planName})`
            : `${inv.durationUnit === 'hours' ? 'Hourly' : 'Daily'} Plan Yield (${inv.planName})`,
          amount: payoutNow,
          fee: 0,
          netAmount: payoutNow,
          reference: `${unitLabel} ${nextDays}/${inv.durationDays}`,
          status: 'approved',
          createdAt: ts,
        });

        const { credits: perInvTeam, txs: perInvTxs } = collectTeamCommissions(
          inv,
          payoutNow,
          ts,
          base + idx * 10 + 1
        );
        perInvTeam.forEach((val, uid) => {
          teamCredits.set(uid, Number(((teamCredits.get(uid) ?? 0) + val).toFixed(2)));
        });
        newTxs.push(...perInvTxs);
      }
    });

    const updatedInvs: UserInvestment[] = [];
    setInvestments((prev) =>
      prev.map((i) => {
        if (i.status !== 'active') return i;
        const nextDays = i.daysCredited + 1;
        const payoutNow = payoutByInvId.get(i.id) ?? 0;
        const nextInv: UserInvestment = {
          ...i,
          daysCredited: nextDays,
          totalEarned: Number((i.totalEarned + payoutNow).toFixed(2)),
          status: nextDays >= i.durationDays ? 'completed' : 'active',
        };
        updatedInvs.push(nextInv);
        return nextInv;
      })
    );

    const todayLocal = localTodayISO();
    const changedUsers: UserAccount[] = [];
    setUsers((prev) =>
      prev.map((u) => {
        const credit = userCredits.get(u.id) ?? 0;
        const teamBonus = teamCredits.get(u.id) ?? 0;
        if (credit === 0 && teamBonus === 0) return u;
        const nextU: UserAccount = {
          ...u,
          withdrawableBalance: Number(
            (u.withdrawableBalance + credit + teamBonus).toFixed(2)
          ),
          ...addTodayIncome(u, credit + teamBonus, todayLocal),
          teamIncome: Number((u.teamIncome + teamBonus).toFixed(2)),
          totalIncome: Number((u.totalIncome + credit + teamBonus).toFixed(2)),
        };
        changedUsers.push(nextU);
        return nextU;
      })
    );

    if (newTxs.length > 0) {
      setTransactions((prev) => [...newTxs, ...prev]);
    }
    if (isCloudAdmin) {
      updatedInvs.forEach((invItem) =>
        void saveInvestmentToCloud(invItem, invItem.ownerUid || resolveOwnerUid(invItem.userId))
      );
      changedUsers.forEach((cu) =>
        void saveUserAsAdminInCloud(cu, cu.ownerUid || resolveOwnerUid(cu.id))
      );
      newTxs.forEach((t) =>
        void saveTransactionToCloud(t, t.ownerUid || resolveOwnerUid(t.userId))
      );
    }
    setToast(`Settled +1 cycle for ${active.length} active plan(s).`);
  };

  const handleToggleBlockUser = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const nextBlocked = !target.isBlocked;
    const updatedUser = { ...target, isBlocked: nextBlocked };
    setUsers((prev) => prev.map((u) => (u.id === userId ? updatedUser : u)));
    if (isCloudAdmin) {
      void saveUserAsAdminInCloud(updatedUser, resolveOwnerUid(userId));
    }
    setToast(
      nextBlocked
        ? `Blocked ${target.displayName} from withdrawals & plan purchases.`
        : `Unblocked ${target.displayName}.`
    );
  };

  const handleApproveKyc = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const ownerUid = resolveOwnerUid(userId);
    const updatedUser: UserAccount = { ...target, kycStatus: 'verified' };
    const notif: AppNotification = {
      id: `ntf_${Date.now()}`,
      userId,
      ownerUid,
      title: 'KYC Verified',
      message: 'Your identity verification was approved by Admin.',
      timestamp: formattedTimestamp(),
      read: false,
    };
    setUsers((prev) => prev.map((u) => (u.id === userId ? updatedUser : u)));
    setNotifications((prev) => [notif, ...prev]);
    if (isCloudAdmin) {
      void saveUserAsAdminInCloud(updatedUser, ownerUid);
      void saveNotificationToCloud(notif, ownerUid);
    }
    setToast(`KYC approved for ${target.displayName}.`);
  };

  const handleRejectKyc = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const ownerUid = resolveOwnerUid(userId);
    const updatedUser: UserAccount = { ...target, kycStatus: 'rejected' };
    const notif: AppNotification = {
      id: `ntf_${Date.now()}`,
      userId,
      ownerUid,
      title: 'KYC Rejected',
      message: 'Your KYC submission was rejected. Please re-submit valid details in Profile.',
      timestamp: formattedTimestamp(),
      read: false,
    };
    setUsers((prev) => prev.map((u) => (u.id === userId ? updatedUser : u)));
    setNotifications((prev) => [notif, ...prev]);
    if (isCloudAdmin) {
      void saveUserAsAdminInCloud(updatedUser, ownerUid);
      void saveNotificationToCloud(notif, ownerUid);
    }
    setToast(`KYC rejected for ${target.displayName}.`);
  };

  const handlePaySalary = (
    userId: string,
    period: 'weekly' | 'monthly',
    customAmount?: number,
    labelOverride?: string
  ) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const reward =
      typeof customAmount === 'number' && customAmount > 0
        ? customAmount
        : period === 'weekly'
          ? settings.weeklySalaryAmount
          : settings.monthlySalaryAmount;
    if (reward <= 0) {
      setToast('Configure a salary amount greater than ₹0 in Settings first.');
      return;
    }
    const today = todayISO();
    const todayLocal = localTodayISO();
    const label =
      labelOverride ?? (period === 'weekly' ? 'Weekly Salary' : 'Monthly Salary');
    const ownerUid = resolveOwnerUid(userId);

    const updatedUser: UserAccount = {
      ...target,
      withdrawableBalance: Number((target.withdrawableBalance + reward).toFixed(2)),
      ...addTodayIncome(target, reward, todayLocal),
      totalIncome: Number((target.totalIncome + reward).toFixed(2)),
      weeklySalaryEarned:
        period === 'weekly'
          ? Number(((target.weeklySalaryEarned ?? 0) + reward).toFixed(2))
          : target.weeklySalaryEarned,
      monthlySalaryEarned:
        period === 'monthly'
          ? Number(((target.monthlySalaryEarned ?? 0) + reward).toFixed(2))
          : target.monthlySalaryEarned,
      lastWeeklySalaryDate: period === 'weekly' ? today : target.lastWeeklySalaryDate,
      lastMonthlySalaryDate: period === 'monthly' ? today : target.lastMonthlySalaryDate,
    };
    const salaryTx: WalletTransaction = {
      id: `SAL${Date.now().toString().slice(-8)}${Math.floor(10 + Math.random() * 89)}`,
      userId,
      ownerUid,
      category: 'other_income',
      title: `${label} Payout`,
      amount: reward,
      fee: 0,
      netAmount: reward,
      reference: `Admin ${label} Credit`,
      status: 'approved',
      createdAt: formattedTimestamp(),
    };
    const salaryNotif: AppNotification = {
      id: `ntf_${Date.now()}_${Math.floor(10 + Math.random() * 89)}`,
      userId,
      ownerUid,
      title: `${label} Credited`,
      message: `Admin credited ${formatINR(reward)} ${label} to your Withdrawable Wallet.`,
      timestamp: formattedTimestamp(),
      read: false,
    };

    setUsers((prev) => prev.map((u) => (u.id === userId ? updatedUser : u)));
    setTransactions((prev) => [salaryTx, ...prev]);
    setNotifications((prev) => [salaryNotif, ...prev]);

    if (isCloudAdmin) {
      void saveUserAsAdminInCloud(updatedUser, ownerUid);
      void saveTransactionToCloud(salaryTx, ownerUid);
      void saveNotificationToCloud(salaryNotif, ownerUid);
    }
    setToast(`Added ${formatINR(reward)} ${label} for ${target.displayName}.`);
  };

  const handleToggleSalaryUnlock = (userId: string, period: 'weekly' | 'monthly') => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const currentlyUnlocked =
      period === 'weekly'
        ? Boolean(target.weeklySalaryUnlocked)
        : Boolean(target.monthlySalaryUnlocked);
    const nextUnlocked = !currentlyUnlocked;
    const label = period === 'weekly' ? 'Weekly Salary' : 'Monthly Salary';
    const ownerUid = resolveOwnerUid(userId);
    const updatedUser: UserAccount = {
      ...target,
      weeklySalaryUnlocked: period === 'weekly' ? nextUnlocked : target.weeklySalaryUnlocked,
      monthlySalaryUnlocked: period === 'monthly' ? nextUnlocked : target.monthlySalaryUnlocked,
    };

    setUsers((prev) => prev.map((u) => (u.id === userId ? updatedUser : u)));
    if (isCloudAdmin) {
      void saveUserAsAdminInCloud(updatedUser, ownerUid);
    }
    if (nextUnlocked) {
      const notif: AppNotification = {
        id: `ntf_${Date.now()}`,
        userId,
        ownerUid,
        title: `${label} Opened`,
        message: `Admin has opened ${label} in your User Panel. You can claim it from the Home page.`,
        timestamp: formattedTimestamp(),
        read: false,
      };
      setNotifications((prev) => [notif, ...prev]);
      if (isCloudAdmin) {
        void saveNotificationToCloud(notif, ownerUid);
      }
    }
    setToast(
      nextUnlocked
        ? `Opened ${label} in ${target.displayName}'s User Panel.`
        : `Hidden ${label} from ${target.displayName}'s User Panel.`
    );
  };

  const handleToggleSalaryAll = (period: 'weekly' | 'monthly', show: boolean) => {
    const label = period === 'weekly' ? 'Weekly Salary' : 'Monthly Salary';
    const nextUsers = users.map((u) => ({
      ...u,
      weeklySalaryUnlocked: period === 'weekly' ? show : u.weeklySalaryUnlocked,
      monthlySalaryUnlocked: period === 'monthly' ? show : u.monthlySalaryUnlocked,
    }));
    setUsers(nextUsers);
    if (isCloudAdmin) {
      nextUsers.forEach((u) => void saveUserAsAdminInCloud(u, resolveOwnerUid(u.id)));
    }
    setToast(
      show
        ? `${label} is now visible in all User Panels.`
        : `${label} is now hidden from all User Panels.`
    );
  };

  const handleAdjustWallet = (
    userId: string,
    walletType: 'recharge' | 'withdrawable',
    mode: 'credit' | 'deduct',
    amount: number,
    note: string
  ) => {
    const targetUser = users.find((u) => u.id === userId);
    if (!targetUser || amount <= 0) return;

    const currentBal =
      walletType === 'recharge' ? targetUser.rechargeBalance : targetUser.withdrawableBalance;
    if (mode === 'deduct' && currentBal < amount) {
      setToast(
        `Insufficient ${walletType} balance for ${targetUser.displayName} (Available: ${formatINR(currentBal)}).`
      );
      return;
    }

    const delta = mode === 'credit' ? amount : -amount;
    const ownerUid = resolveOwnerUid(userId);
    const updatedUser: UserAccount = {
      ...targetUser,
      rechargeBalance:
        walletType === 'recharge'
          ? Number((targetUser.rechargeBalance + delta).toFixed(2))
          : targetUser.rechargeBalance,
      withdrawableBalance:
        walletType === 'withdrawable'
          ? Number((targetUser.withdrawableBalance + delta).toFixed(2))
          : targetUser.withdrawableBalance,
      totalDeposits:
        walletType === 'recharge' && mode === 'credit'
          ? Number((targetUser.totalDeposits + amount).toFixed(2))
          : targetUser.totalDeposits,
      totalIncome:
        walletType === 'withdrawable' && mode === 'credit'
          ? Number((targetUser.totalIncome + amount).toFixed(2))
          : targetUser.totalIncome,
    };

    const txnId = `ADJ${Date.now().toString().slice(-8)}`;
    const adjTx: WalletTransaction = {
      id: txnId,
      userId,
      ownerUid,
      category: 'other_income',
      title: `Admin ${mode === 'credit' ? 'Credit' : 'Deduct'} (${walletType === 'recharge' ? 'Recharge' : 'Withdrawable'})`,
      amount,
      fee: 0,
      netAmount: amount,
      reference: note,
      status: 'approved',
      createdAt: formattedTimestamp(),
    };
    const adjNotif: AppNotification = {
      id: `ntf_${Date.now()}`,
      userId,
      ownerUid,
      title: `Wallet ${mode === 'credit' ? 'Credited' : 'Deducted'}`,
      message: `Admin ${mode === 'credit' ? 'credited' : 'deducted'} ${formatINR(amount)} (${walletType} wallet): ${note}`,
      timestamp: formattedTimestamp(),
      read: false,
    };

    setUsers((prev) => prev.map((u) => (u.id === userId ? updatedUser : u)));
    setTransactions((prev) => [adjTx, ...prev]);
    setNotifications((prev) => [adjNotif, ...prev]);

    if (isCloudAdmin) {
      void saveUserAsAdminInCloud(updatedUser, ownerUid);
      void saveTransactionToCloud(adjTx, ownerUid);
      void saveNotificationToCloud(adjNotif, ownerUid);
    }

    setToast(
      `${mode === 'credit' ? 'Credited' : 'Deducted'} ${formatINR(amount)} ${mode === 'credit' ? 'to' : 'from'} ${targetUser.displayName}'s ${walletType} wallet.`
    );
    pushAdminLog(
      `Wallet ${mode === 'credit' ? 'Credit' : 'Deduct'}`,
      `${targetUser.displayName} (${walletType}): ${formatINR(amount)} · ${note}`
    );
  };

  const handleInternalReinvest = (userId: string, amount: number): boolean => {
    const targetUser = users.find((u) => u.id === userId);
    if (!targetUser || !Number.isFinite(amount) || amount <= 0) return false;
    if (amount > targetUser.withdrawableBalance) {
      setToast(
        `Insufficient withdrawable balance for ${targetUser.displayName} (Available: ${formatINR(targetUser.withdrawableBalance)}).`
      );
      return false;
    }

    const ts = formattedTimestamp();
    const ownerUid = resolveOwnerUid(userId);
    const updatedUser: UserAccount = {
      ...targetUser,
      withdrawableBalance: Number((targetUser.withdrawableBalance - amount).toFixed(2)),
      rechargeBalance: Number((targetUser.rechargeBalance + amount).toFixed(2)),
    };
    const reiTx: WalletTransaction = {
      id: `REI${Date.now().toString().slice(-8)}`,
      userId,
      ownerUid,
      category: 'other_income',
      title: 'Zero-Fee Internal Reinvestment',
      amount,
      fee: 0,
      netAmount: amount,
      reference: 'Withdrawable → Recharge Wallet',
      status: 'approved',
      createdAt: ts,
    };
    const reiNotif: AppNotification = {
      id: `ntf_${Date.now()}`,
      userId,
      ownerUid,
      title: 'Zero-Fee Reinvestment Completed',
      message: `${formatINR(amount)} transferred from Withdrawable Balance to Recharge Wallet with zero fees.`,
      timestamp: ts,
      read: false,
    };

    setUsers((prev) => prev.map((u) => (u.id === userId ? updatedUser : u)));
    setTransactions((prev) => [reiTx, ...prev]);
    setNotifications((prev) => [reiNotif, ...prev]);

    if (isCloudAdmin) {
      void saveUserAsAdminInCloud(updatedUser, ownerUid);
      void saveTransactionToCloud(reiTx, ownerUid);
      void saveNotificationToCloud(reiNotif, ownerUid);
    }

    setToast(
      `Transferred ${formatINR(amount)} to ${targetUser.displayName}'s Recharge Wallet with zero fees.`
    );
    pushAdminLog(
      'Zero-Fee Reinvestment',
      `${targetUser.displayName}: ${formatINR(amount)} moved to Recharge Wallet.`
    );
    return true;
  };

  const handleUpdateSettings = (updates: SiteSettings) => {
    setSettings(updates);
    if (isCloudAdmin) {
      void saveSettingsToCloud(updates);
    }
    setToast('Platform settings updated across User App.');
    pushAdminLog('Update Settings', `Updated branding (${updates.appName || 'Global-Seafood-Alliance'}), UPI channels, or platform rules.`);
  };

  const handleApproveAllDeposits = () => {
    const pendingDepositsList = transactions.filter(
      (t) => t.category === 'deposit' && t.status === 'pending'
    );
    if (pendingDepositsList.length === 0) return;

    const bonusPct =
      settings.showRechargeBonus && (settings.rechargeBonusPercent ?? 0) > 0
        ? settings.rechargeBonusPercent ?? 0
        : 0;

    const creditsByUser = new Map<string, { deposit: number; bonus: number }>();
    const bonusTxs: WalletTransaction[] = [];
    const ts = formattedTimestamp();

    pendingDepositsList.forEach((tx, idx) => {
      const bAmt = bonusPct > 0 ? Number(((tx.amount * bonusPct) / 100).toFixed(2)) : 0;
      const cur = creditsByUser.get(tx.userId) ?? { deposit: 0, bonus: 0 };
      creditsByUser.set(tx.userId, {
        deposit: Number((cur.deposit + tx.amount).toFixed(2)),
        bonus: Number((cur.bonus + bAmt).toFixed(2)),
      });
      if (bAmt > 0) {
        bonusTxs.push({
          id: `DBN${Date.now().toString().slice(-7)}${idx}`,
          userId: tx.userId,
          ownerUid: tx.ownerUid || resolveOwnerUid(tx.userId),
          category: 'other_income',
          title: `Deposit Bonus (+${bonusPct}%)`,
          amount: bAmt,
          fee: 0,
          netAmount: bAmt,
          reference: tx.id,
          status: 'approved',
          createdAt: ts,
        });
      }
    });

    const changedUsers: UserAccount[] = [];
    setUsers((prev) =>
      prev.map((u) => {
        const credit = creditsByUser.get(u.id);
        if (!credit || credit.deposit <= 0) return u;
        const nextU: UserAccount = {
          ...u,
          rechargeBalance: Number((u.rechargeBalance + credit.deposit + credit.bonus).toFixed(2)),
          totalDeposits: Number((u.totalDeposits + credit.deposit).toFixed(2)),
        };
        changedUsers.push(nextU);
        return nextU;
      })
    );

    const pendingIds = new Set(pendingDepositsList.map((d) => d.id));
    const updatedDeposits = pendingDepositsList.map((d) => ({
      ...d,
      status: 'approved' as const,
    }));
    setTransactions((prev) => [
      ...bonusTxs,
      ...prev.map((t) => (pendingIds.has(t.id) ? { ...t, status: 'approved' as const } : t)),
    ]);

    const newNotifs: AppNotification[] = pendingDepositsList.map((tx, idx) => {
      const bAmt = bonusPct > 0 ? Number(((tx.amount * bonusPct) / 100).toFixed(2)) : 0;
      return {
        id: `ntf_${Date.now()}_${idx}`,
        userId: tx.userId,
        ownerUid: tx.ownerUid || resolveOwnerUid(tx.userId),
        title: `Deposit ${tx.id} Approved`,
        message:
          bAmt > 0
            ? `Your deposit of ${formatINR(tx.amount)} (+${formatINR(bAmt)} bonus) was approved and added to your Recharge Balance.`
            : `Your deposit of ${formatINR(tx.amount)} was approved and added to your Recharge Balance.`,
        timestamp: ts,
        read: false,
      };
    });
    setNotifications((prev) => [...newNotifs, ...prev]);

    if (isCloudAdmin) {
      changedUsers.forEach((cu) => void saveUserAsAdminInCloud(cu, resolveOwnerUid(cu.id)));
      updatedDeposits.forEach((tx) =>
        void saveTransactionToCloud(tx, tx.ownerUid || resolveOwnerUid(tx.userId))
      );
      bonusTxs.forEach((tx) =>
        void saveTransactionToCloud(tx, tx.ownerUid || resolveOwnerUid(tx.userId))
      );
      newNotifs.forEach((n) =>
        void saveNotificationToCloud(n, n.ownerUid || resolveOwnerUid(n.userId))
      );
    }

    setToast(`Approved all ${pendingDepositsList.length} pending UTR deposit(s).`);
    pushAdminLog('Bulk Approve Deposits', `Approved ${pendingDepositsList.length} pending deposit(s).`);
  };

  const handleApproveAllWithdrawals = () => {
    const pendingList = transactions.filter(
      (t) => t.category === 'withdrawal' && t.status === 'pending'
    );
    if (pendingList.length === 0) return;
    const ids = new Set(pendingList.map((t) => t.id));
    const ts = formattedTimestamp();
    const updatedList = pendingList.map((t) => ({ ...t, status: 'approved' as const }));
    const newNotifs: AppNotification[] = pendingList.map((tx, idx) => ({
      id: `ntf_${Date.now()}_${idx}`,
      userId: tx.userId,
      ownerUid: tx.ownerUid || resolveOwnerUid(tx.userId),
      title: `Withdrawal ${tx.id} Approved`,
      message: `Your withdrawal of ${formatINR(tx.amount)} is approved and queued for bank payout.`,
      timestamp: ts,
      read: false,
    }));
    setTransactions((prev) =>
      prev.map((t) => (ids.has(t.id) ? { ...t, status: 'approved' } : t))
    );
    setNotifications((prev) => [...newNotifs, ...prev]);
    if (isCloudAdmin) {
      updatedList.forEach((tx) =>
        void saveTransactionToCloud(tx, tx.ownerUid || resolveOwnerUid(tx.userId))
      );
      newNotifs.forEach((n) =>
        void saveNotificationToCloud(n, n.ownerUid || resolveOwnerUid(n.userId))
      );
    }
    setToast(`Approved ${pendingList.length} pending withdrawal(s).`);
    pushAdminLog('Bulk Approve Withdrawals', `Approved ${pendingList.length} pending withdrawal(s).`);
  };

  const handleMarkAllApprovedSuccess = () => {
    const approvedList = transactions.filter(
      (t) => t.category === 'withdrawal' && t.status === 'approved'
    );
    if (approvedList.length === 0) return;
    const payoutByUser = new Map<string, number>();
    approvedList.forEach((tx) => {
      payoutByUser.set(
        tx.userId,
        Number(((payoutByUser.get(tx.userId) ?? 0) + tx.netAmount).toFixed(2))
      );
    });
    const ids = new Set(approvedList.map((t) => t.id));
    const ts = formattedTimestamp();
    const changedUsers: UserAccount[] = [];
    setUsers((prev) =>
      prev.map((u) => {
        const addPayout = payoutByUser.get(u.id) ?? 0;
        if (addPayout <= 0) return u;
        const nextU: UserAccount = {
          ...u,
          totalBankPayouts: Number((u.totalBankPayouts + addPayout).toFixed(2)),
        };
        changedUsers.push(nextU);
        return nextU;
      })
    );
    const updatedList = approvedList.map((t) => ({ ...t, status: 'success' as const }));
    const newNotifs: AppNotification[] = approvedList.map((tx, idx) => ({
      id: `ntf_${Date.now()}_${idx}`,
      userId: tx.userId,
      ownerUid: tx.ownerUid || resolveOwnerUid(tx.userId),
      title: `Withdrawal ${tx.id} Success`,
      message: `Bank payout of ${formatINR(tx.netAmount)} completed successfully!`,
      timestamp: ts,
      read: false,
    }));
    setTransactions((prev) =>
      prev.map((t) => (ids.has(t.id) ? { ...t, status: 'success' } : t))
    );
    setNotifications((prev) => [...newNotifs, ...prev]);

    if (isCloudAdmin) {
      changedUsers.forEach((cu) => void saveUserAsAdminInCloud(cu, resolveOwnerUid(cu.id)));
      updatedList.forEach((tx) =>
        void saveTransactionToCloud(tx, tx.ownerUid || resolveOwnerUid(tx.userId))
      );
      newNotifs.forEach((n) =>
        void saveNotificationToCloud(n, n.ownerUid || resolveOwnerUid(n.userId))
      );
    }
    setToast(`Marked ${approvedList.length} approved withdrawal(s) as Success.`);
    pushAdminLog('Bulk Payout Success', `Settled ${approvedList.length} approved withdrawal(s).`);
  };

  const handleAssignPlanToMember = (
    userId: string,
    planId: string,
    deductWallet: boolean
  ) => {
    const targetUser = users.find((u) => u.id === userId);
    const plan = plans.find((p) => p.id === planId);
    if (!targetUser || !plan) return;

    const directSponsor = findDirectReferrer(targetUser);
    const hadInvestedBefore = investments.some((i) => i.userId === targetUser.id);
    const awardInviterSpin = Boolean(directSponsor && !hadInvestedBefore);
    let updatedTarget: UserAccount | null = null;
    let updatedSponsor: UserAccount | null = null;

    if (deductWallet) {
      const totalBal = targetUser.rechargeBalance + targetUser.withdrawableBalance;
      if (totalBal < plan.price) {
        setToast(
          `${targetUser.displayName} only has ${formatINR(totalBal)} total balance (needs ${formatINR(plan.price)}).`
        );
        return;
      }
      const fromRecharge = Math.min(targetUser.rechargeBalance, plan.price);
      const fromWithdrawable = plan.price - fromRecharge;
      updatedTarget = {
        ...targetUser,
        rechargeBalance: Number((targetUser.rechargeBalance - fromRecharge).toFixed(2)),
        withdrawableBalance: Number((targetUser.withdrawableBalance - fromWithdrawable).toFixed(2)),
      };
    }
    if (awardInviterSpin && directSponsor) {
      updatedSponsor = {
        ...directSponsor,
        luckySpinCredits: (directSponsor.luckySpinCredits ?? 0) + 1,
      };
    }
    if (updatedTarget || updatedSponsor) {
      setUsers((prev) =>
        prev.map((u) => {
          if (updatedTarget && u.id === updatedTarget.id) return updatedTarget;
          if (updatedSponsor && u.id === updatedSponsor.id) return updatedSponsor;
          return u;
        })
      );
    }

    const invId = `INV-${Math.floor(1000 + Math.random() * 9000)}`;
    const ts = formattedTimestamp();
    const ownerUid = resolveOwnerUid(userId);
    const sponsorOwnerUid = directSponsor ? resolveOwnerUid(directSponsor.id) : ownerUid;
    const newInv: UserInvestment = {
      id: invId,
      userId,
      ownerUid,
      planId: plan.id,
      planName: plan.name,
      price: plan.price,
      dailyIncome: plan.dailyIncome,
      durationDays: plan.durationDays,
      durationUnit: plan.durationUnit ?? 'days',
      isFixedPlan: plan.tier === 'fixed',
      daysCredited: 0,
      totalEarned: 0,
      status: 'active',
      createdAt: todayISO(),
    };
    const memberNotif: AppNotification = {
      id: `ntf_${Date.now()}`,
      userId,
      ownerUid,
      title: `Plan Activated: ${plan.name}`,
      message: deductWallet
        ? `Admin activated ${plan.name} (${formatINR(plan.dailyIncome)}/${plan.durationUnit === 'hours' ? 'hr' : 'day'}) using your wallet balance.`
        : `Admin gifted you ${plan.name} (${formatINR(plan.dailyIncome)}/${plan.durationUnit === 'hours' ? 'hr' : 'day'} for ${plan.durationDays} ${plan.durationUnit === 'hours' ? 'hours' : 'days'}).`,
      timestamp: ts,
      read: false,
    };
    const sponsorNotif: AppNotification | null =
      awardInviterSpin && directSponsor
        ? {
            id: `ntf_${Date.now()}_spn`,
            userId: directSponsor.id,
            ownerUid: sponsorOwnerUid,
            title: '1 Free Lucky Spin Earned!',
            message: `${targetUser.displayName} invested in ${plan.name}. You earned +1 Free Lucky Spin!`,
            timestamp: ts,
            read: false,
          }
        : null;

    setInvestments((prev) => [newInv, ...prev]);
    setNotifications((prev) => [
      memberNotif,
      ...(sponsorNotif ? [sponsorNotif] : []),
      ...prev,
    ]);

    if (isCloudAdmin) {
      if (updatedTarget) void saveUserAsAdminInCloud(updatedTarget, ownerUid);
      if (updatedSponsor) void saveUserAsAdminInCloud(updatedSponsor, sponsorOwnerUid);
      void saveInvestmentToCloud(newInv, ownerUid);
      void saveNotificationToCloud(memberNotif, ownerUid);
      if (sponsorNotif) void saveNotificationToCloud(sponsorNotif, sponsorOwnerUid);
    }

    setToast(
      `Assigned ${plan.name} to ${targetUser.displayName} (${deductWallet ? 'Wallet Deducted' : 'Free Promo'}).`
    );
    pushAdminLog(
      'Assign Plan',
      `${plan.name} → ${targetUser.displayName} (${deductWallet ? 'Deducted' : 'Promo'})`
    );
  };

  const handleCompleteInvestment = (invId: string) => {
    const inv = investments.find((i) => i.id === invId);
    if (!inv || inv.status === 'completed') return;
    const updatedInv: UserInvestment = { ...inv, status: 'completed' };
    setInvestments((prev) => prev.map((i) => (i.id === invId ? updatedInv : i)));
    if (isCloudAdmin) {
      void saveInvestmentToCloud(updatedInv, inv.ownerUid || resolveOwnerUid(inv.userId));
    }
    setToast(`Marked order ${invId} (${inv.planName}) as Completed.`);
    pushAdminLog('Complete Plan Order', `${invId} (${inv.planName}) marked Completed.`);
  };

  const handleRefundInvestment = (invId: string) => {
    const inv = investments.find((i) => i.id === invId);
    if (!inv) return;
    const member = users.find((u) => u.id === inv.userId);
    const ownerUid = inv.ownerUid || resolveOwnerUid(inv.userId);
    const updatedMember: UserAccount | null = member
      ? {
          ...member,
          rechargeBalance: Number((member.rechargeBalance + inv.price).toFixed(2)),
        }
      : null;
    const rfdTx: WalletTransaction = {
      id: `RFD${Date.now().toString().slice(-8)}`,
      userId: inv.userId,
      ownerUid,
      category: 'other_income',
      title: `Plan Refund (${inv.planName})`,
      amount: inv.price,
      fee: 0,
      netAmount: inv.price,
      reference: `Order ${inv.id} cancelled by Admin`,
      status: 'approved',
      createdAt: formattedTimestamp(),
    };
    const rfdNotif: AppNotification = {
      id: `ntf_${Date.now()}`,
      userId: inv.userId,
      ownerUid,
      title: `Plan Order Refunded`,
      message: `Order ${inv.id} (${inv.planName}) was cancelled by Admin and ${formatINR(inv.price)} refunded to Recharge Balance.`,
      timestamp: formattedTimestamp(),
      read: false,
    };

    if (updatedMember) {
      setUsers((prev) => prev.map((u) => (u.id === inv.userId ? updatedMember : u)));
    }
    setInvestments((prev) => prev.filter((i) => i.id !== invId));
    setTransactions((prev) => [rfdTx, ...prev]);
    setNotifications((prev) => [rfdNotif, ...prev]);

    if (isCloudAdmin) {
      void deleteInvestmentFromCloud(invId);
      if (updatedMember) void saveUserAsAdminInCloud(updatedMember, ownerUid);
      void saveTransactionToCloud(rfdTx, ownerUid);
      void saveNotificationToCloud(rfdNotif, ownerUid);
    }
    setToast(`Cancelled ${inv.id} & refunded ${formatINR(inv.price)} to ${member?.displayName ?? 'member'}.`);
    pushAdminLog('Cancel & Refund Order', `${inv.id} (${inv.planName}) refunded ${formatINR(inv.price)}.`);
  };

  const handleDeleteMember = (userId: string) => {
    if (users.length <= 1) {
      setToast('Cannot delete the only remaining member.');
      return;
    }
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const removedInvIds = investments.filter((i) => i.userId === userId).map((i) => i.id);
    const removedBankIds = banks.filter((b) => b.userId === userId).map((b) => b.id);
    const remaining = users.filter((u) => u.id !== userId);
    setUsers(remaining);
    setInvestments((prev) => prev.filter((i) => i.userId !== userId));
    setBanks((prev) => prev.filter((b) => b.userId !== userId));
    if (activeUserId === userId && remaining[0]) {
      setActiveUserId(remaining[0].id);
    }
    if (isCloudAdmin) {
      void deleteUserFromCloud(userId);
      removedInvIds.forEach((id) => void deleteInvestmentFromCloud(id));
      removedBankIds.forEach((id) => void deleteBankFromCloud(id));
    }
    setToast(`Removed member ${target.displayName} (${target.userCode}).`);
    pushAdminLog('Delete Member', `Removed ${target.displayName} (${target.userCode}).`);
  };

  const handleImportBackup = (rawJson: string) => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<PersistedFruitGoState>;
      if (!Array.isArray(parsed.users) || parsed.users.length === 0) {
        setToast('Invalid backup file: missing members list.');
        return;
      }
      const todayLocal = localTodayISO();
      const restoredUsers = parsed.users.map((u) =>
        u.todayIncomeDate === todayLocal
          ? u
          : { ...u, todayIncome: 0, todayIncomeDate: todayLocal }
      );
      setUsers(restoredUsers);
      if (Array.isArray(parsed.plans)) setPlans(parsed.plans);
      if (Array.isArray(parsed.investments)) setInvestments(parsed.investments);
      if (Array.isArray(parsed.transactions)) setTransactions(parsed.transactions);
      if (Array.isArray(parsed.banks)) setBanks(parsed.banks);
      if (Array.isArray(parsed.giftCodes)) setGiftCodes(parsed.giftCodes);
      if (Array.isArray(parsed.redemptions)) setRedemptions(parsed.redemptions);
      if (parsed.settings) {
        setSettings({ ...INITIAL_SETTINGS, ...parsed.settings });
      }
      setActiveUserId(restoredUsers[0].id);
      setToast(`Restored backup (${restoredUsers.length} members).`);
      pushAdminLog('Restore Backup', `Restored JSON backup with ${restoredUsers.length} members.`);
    } catch {
      setToast('Failed to parse JSON backup file.');
    }
  };

  const handleEditMember = (
    userId: string,
    updates: {
      displayName?: string;
      phone?: string;
      city?: string;
      newPassword?: string;
      avatarUrl?: string;
    }
  ) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const updatedUser: UserAccount = {
      ...target,
      displayName: updates.displayName ?? target.displayName,
      name: updates.displayName ?? target.name,
      phone: updates.phone ?? target.phone,
      city: updates.city ?? target.city,
      password: updates.newPassword ?? target.password,
      avatarUrl:
        updates.avatarUrl !== undefined ? updates.avatarUrl || undefined : target.avatarUrl,
    };
    setUsers((prev) => prev.map((u) => (u.id === userId ? updatedUser : u)));
    if (isCloudAdmin) {
      void saveUserAsAdminInCloud(updatedUser, resolveOwnerUid(userId));
    }
    setToast(
      updates.newPassword
        ? `Updated ${target.displayName} profile and reset password.`
        : `Updated ${target.displayName} details.`
    );
    pushAdminLog(
      'Edit Member',
      `${target.displayName}${updates.newPassword ? ' (password reset)' : ''}`
    );
  };

  const handleCreateMember = (
    name: string,
    phone: string,
    referralCode?: string,
    initialRecharge = 0
  ) => {
    const normalizedCode = (referralCode || '').trim().toUpperCase();
    const referrer = normalizedCode
      ? users.find(
          (u) =>
            u.inviteCode.toUpperCase() === normalizedCode ||
            u.userCode.toUpperCase() === normalizedCode ||
            u.id.toUpperCase() === normalizedCode
        )
      : undefined;
    const ownerUid = firebaseUser?.uid || 'admin_created';
    const newUser: UserAccount = {
      id: `usr_${Date.now()}`,
      ownerUid,
      userCode: `PB${Math.floor(100000 + Math.random() * 900000)}`,
      name,
      displayName: name,
      phone,
      city: '',
      inviteCode: `FRUIT${Math.floor(100 + Math.random() * 900)}`,
      referredBy: referrer?.id ?? (normalizedCode || undefined),
      rechargeBalance: initialRecharge,
      withdrawableBalance: 0,
      todayIncome: 0,
      todayIncomeDate: localTodayISO(),
      teamIncome: 0,
      totalIncome: 0,
      totalDeposits: initialRecharge,
      totalBankPayouts: 0,
      firstPlanBonusClaimed: false,
      pushNotifications: true,
      smsNotifications: false,
      language: 'English',
      role: 'user',
      createdAt: todayISO(),
    };
    setUsers((prev) => [newUser, ...prev]);
    if (isCloudAdmin) {
      const sponsorLookup: InviteLookupRecord | null = referrer
        ? {
            code: referrer.userCode,
            ownerUid: referrer.ownerUid || ownerUid,
            userId: referrer.id,
            userCode: referrer.userCode,
            displayName: referrer.displayName,
            uplineOwnerUids: [referrer.ownerUid || ownerUid],
          }
        : null;
      void registerCloudUserWithReferral(newUser, ownerUid, sponsorLookup);
    }
    setToast(`Created member ${name} (${newUser.userCode}).`);
    pushAdminLog('Create Member', `${name} (${newUser.userCode}) · Opening ${formatINR(initialRecharge)}`);
  };

  const handleUpdateAvatar = (avatarUrl: string) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === currentUser.id ? { ...u, avatarUrl: avatarUrl || undefined } : u))
    );
    if (canSyncUser(currentUser)) {
      void updateUserSelfFieldsInCloud(currentUser.id, { avatarUrl: avatarUrl || '' });
    }
    setToast(avatarUrl ? 'Profile photo updated.' : 'Profile photo reset to default.');
  };

  const handleBulkBonus = (target: 'all' | 'active', amount: number, note: string) => {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const activeIds = new Set(
      investments.filter((i) => i.status === 'active').map((i) => i.userId)
    );
    const recipients = users.filter((u) => target === 'all' || activeIds.has(u.id));
    if (recipients.length === 0) {
      setToast('No matching active investors found for bulk bonus.');
      return;
    }
    const recipientIds = new Set(recipients.map((r) => r.id));
    const todayLocal = localTodayISO();
    const ts = formattedTimestamp();

    const changedUsers: UserAccount[] = [];
    setUsers((prev) =>
      prev.map((u) => {
        if (!recipientIds.has(u.id)) return u;
        const nextU: UserAccount = {
          ...u,
          withdrawableBalance: Number((u.withdrawableBalance + amount).toFixed(2)),
          ...addTodayIncome(u, amount, todayLocal),
          totalIncome: Number((u.totalIncome + amount).toFixed(2)),
        };
        changedUsers.push(nextU);
        return nextU;
      })
    );

    const newTxs: WalletTransaction[] = recipients.map((r, idx) => ({
      id: `BNS${(Date.now() + idx).toString().slice(-8)}`,
      userId: r.id,
      ownerUid: resolveOwnerUid(r.id),
      category: 'other_income',
      title: note || 'Admin Special Bonus',
      amount,
      fee: 0,
      netAmount: amount,
      reference: `Bulk Reward (${target === 'active' ? 'Active Investors' : 'All Members'})`,
      status: 'approved',
      createdAt: ts,
    }));
    const newNotifs: AppNotification[] = recipients.map((r, idx) => ({
      id: `ntf_${Date.now()}_blk_${idx}`,
      userId: r.id,
      ownerUid: resolveOwnerUid(r.id),
      title: note || 'Admin Special Bonus Credited',
      message: `Admin credited ${formatINR(amount)} to your Withdrawable Wallet!`,
      timestamp: ts,
      read: false,
    }));

    setTransactions((prev) => [...newTxs, ...prev]);
    setNotifications((prev) => [...newNotifs, ...prev]);

    if (isCloudAdmin) {
      changedUsers.forEach((cu) => void saveUserAsAdminInCloud(cu, resolveOwnerUid(cu.id)));
      newTxs.forEach((tx) => void saveTransactionToCloud(tx, tx.ownerUid || resolveOwnerUid(tx.userId)));
      newNotifs.forEach((n) => void saveNotificationToCloud(n, n.ownerUid || resolveOwnerUid(n.userId)));
    }

    setToast(`Credited ${formatINR(amount)} to ${recipients.length} member(s)!`);
    pushAdminLog(
      'Bulk Bonus Credit',
      `${formatINR(amount)} × ${recipients.length} (${target === 'active' ? 'Active' : 'All'}) · ${note}`
    );
  };

  const handleGrantLuckySpin = (userId: string, count = 1) => {
    const target = users.find((u) => u.id === userId);
    if (!target || count <= 0) return;
    const ownerUid = resolveOwnerUid(userId);
    const updatedUser: UserAccount = {
      ...target,
      luckySpinCredits: Math.max(0, (target.luckySpinCredits ?? 0) + count),
    };
    const notif: AppNotification = {
      id: `ntf_${Date.now()}_spn_adm`,
      userId,
      ownerUid,
      title: `${count} Free Lucky Spin${count > 1 ? 's' : ''} Credited!`,
      message: `Admin granted you +${count} Free Lucky Spin${count > 1 ? 's' : ''}. Open Home to spin and win!`,
      timestamp: formattedTimestamp(),
      read: false,
    };
    setUsers((prev) => prev.map((u) => (u.id === userId ? updatedUser : u)));
    setNotifications((prev) => [notif, ...prev]);
    if (isCloudAdmin) {
      void saveUserAsAdminInCloud(updatedUser, ownerUid);
      void saveNotificationToCloud(notif, ownerUid);
    }
    setToast(`Granted +${count} Free Spin to ${target.displayName}.`);
    pushAdminLog('Grant Free Spin', `+${count} Lucky Spin → ${target.displayName} (${target.userCode})`);
  };

  const handleResetTodayIncome = () => {
    const todayLocal = localTodayISO();
    const nextUsers = users.map((u) => ({ ...u, todayIncome: 0, todayIncomeDate: todayLocal }));
    setUsers(nextUsers);
    if (isCloudAdmin) {
      nextUsers.forEach((u) => void saveUserAsAdminInCloud(u, resolveOwnerUid(u.id)));
    }
    setToast('Started new day — reset Today Income to ₹0.00 for all members.');
    pushAdminLog('New Day Reset', 'Reset Today Income to ₹0.00 for all members.');
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      users,
      plans,
      investments,
      transactions,
      banks,
      giftCodes,
      redemptions,
      settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    triggerDownload(blob, `fruitgo-backup-${todayISO()}.json`);
    setToast('Downloaded full JSON backup.');
  };

  const handleCopyAdminLink = async () => {
    const adminUrl = `${window.location.origin}/?panel=admin`;
    try {
      await navigator.clipboard.writeText(adminUrl);
      setToast(`Admin link copied: ${adminUrl}`);
    } catch {
      setToast(`Admin URL: ${adminUrl}`);
    }
  };

  const handleResetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    setUsers(INITIAL_USERS);
    setPlans(INITIAL_PLANS);
    setInvestments(INITIAL_INVESTMENTS);
    setTransactions(INITIAL_TRANSACTIONS);
    setBanks(INITIAL_BANKS);
    setGiftCodes(INITIAL_GIFT_CODES);
    setRedemptions(INITIAL_REDEMPTIONS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setTeamMembers(INITIAL_TEAM_MEMBERS);
    setSupportTickets([]);
    setSettings(INITIAL_SETTINGS);
    setActiveUserId(INITIAL_USERS[0].id);
    setSubPage('main');
    setMainTab('home');
    setToast('Global-Seafood-Alliance demo reset to default state.');
  };

  const showBottomBar =
    workspace === 'app' && subPage === 'main';

  return (
    <div
      className={`min-h-screen flex flex-col ${
        isUserDark ? 'fruitgo-user-dark text-slate-100' : 'text-slate-900'
      }`}
      style={{
        backgroundColor: workspace === 'app' ? userPanelBg : '#f8f6f7',
        ...(workspace === 'app' && userPanelBgImage
          ? {
              backgroundImage: `url(${userPanelBgImage})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundAttachment: 'fixed',
            }
          : {}),
      }}
    >
      {/* Floating Return button visible ONLY when an authenticated Admin previews the User App */}
      {adminAuthenticated && workspace === 'app' && (
        <button
          type="button"
          onClick={() => setWorkspace('admin')}
          className="fixed top-3 right-3 z-50 px-3.5 py-2 rounded-full bg-slate-900/95 hover:bg-slate-800 text-white text-xs font-semibold shadow-lg inline-flex items-center gap-1.5 border border-white/20 cursor-pointer"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
          Back to Admin
        </button>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-lg flex items-center gap-3 max-w-[92vw]"
        >
          <span className="truncate">{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-white cursor-pointer"
            aria-label="Close toast"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Content Viewport */}
      <main className={`flex-1 ${showBottomBar ? 'pb-20' : ''}`}>
        {workspace === 'app' && (
          <>
            {subPage === 'main' && mainTab === 'home' && (
              <HomeTab
                user={currentUser}
                settings={settings}
                unreadNotifications={unreadNotifications}
                latestNotification={userNotifications[0]}
                openTicketsCount={
                  currentUserTickets.filter((t) => t.status !== 'resolved').length
                }
                directInvitesCount={currentUserDirectInvites}
                totalProductsValue={currentUserTotalProductsValue}
                todayIncome={currentUserTodayIncome}
                pendingWeeklySalary={pendingWeeklySalary}
                pendingMonthlySalary={pendingMonthlySalary}
                leaderboardEntries={leaderboardEntries}
                recentPayouts={recentPayouts}
                onNavigateTab={(tab) => navigateUserView(tab, 'main')}
                onOpenSubPage={(page) => navigateUserView(mainTab, page)}
                onDownloadPdf={handleDownloadPdfSummary}
                onDailyCheckIn={handleDailyCheckIn}
                onPlayLuckySpin={handlePlayLuckySpin}
                onClaimSalary={handleClaimSalary}
                onShowToast={(msg) => setToast(msg)}
              />
            )}

            {workspace === 'app' && subPage === 'main' && mainTab === 'plans' && (
              <PlansTab
                user={currentUser}
                plans={plans}
                investments={investments}
                settings={settings}
                onPurchasePlan={handlePurchasePlan}
                onOpenSubPage={(page) => navigateUserView(mainTab, page)}
              />
            )}

            {subPage === 'main' && mainTab === 'team' && (
              <TeamTab
                user={currentUser}
                plans={plans}
                teamMembers={userTeamMembers}
                investments={investments}
                transactions={transactions}
                settings={settings}
                showLevelsPage={false}
                onToggleLevelsPage={(open) =>
                  navigateUserView('team', open ? 'team_levels' : 'main')
                }
                onShowToast={(msg) => setToast(msg)}
              />
            )}

            {subPage === 'team_levels' && (
              <TeamTab
                user={currentUser}
                plans={plans}
                teamMembers={userTeamMembers}
                investments={investments}
                transactions={transactions}
                settings={settings}
                showLevelsPage={true}
                onToggleLevelsPage={() => navigateUserView('team', 'main')}
                onShowToast={(msg) => setToast(msg)}
              />
            )}

            {subPage === 'main' && mainTab === 'wallet' && (
              <WalletTab
                user={currentUser}
                transactions={transactions}
                settings={settings}
                onBackHome={() => navigateUserView('home', 'main')}
                onOpenSubPage={(page) => navigateUserView(mainTab, page)}
              />
            )}

            {subPage === 'main' && mainTab === 'me' && (
              <MeTab
                user={currentUser}
                investments={investments}
                settings={settings}
                todayIncome={currentUserTodayIncome}
                unreadNotifications={unreadNotifications}
                onNavigateTab={(tab) => navigateUserView(tab, 'main')}
                onOpenSubPage={(page) => navigateUserView(mainTab, page)}
                onOpenBankModal={() => setBankModalOpen(true)}
                onDownloadPdf={handleDownloadPdfSummary}
                onUpdateAvatar={handleUpdateAvatar}
                onLogout={() => {
                  navigateUserView('home', 'auth_login');
                  setToast('Logged out.');
                }}
                onShowToast={(msg) => setToast(msg)}
              />
            )}

            {(subPage === 'deposit' || subPage === 'checkout') && (
              <DepositFlow
                mode={subPage}
                pendingAmount={pendingDepositAmount}
                settings={settings}
                onSetPendingAmount={setPendingDepositAmount}
                onProceedCheckout={() => navigateUserView(mainTab, 'checkout')}
                onBack={() =>
                  navigateUserView(mainTab, subPage === 'checkout' ? 'deposit' : 'main')
                }
                onSubmitUtr={handleSubmitUtr}
                onShowToast={(msg) => setToast(msg)}
              />
            )}

            {subPage === 'withdraw' && (
              <WithdrawFlow
                user={currentUser}
                banks={userBanks}
                settings={settings}
                pendingWithdrawalTotal={pendingWithdrawalTotal}
                todayWithdrawCount={todayWithdrawCount}
                todayWithdrawAmount={todayWithdrawAmount}
                hasInvested={userInvestments.length > 0}
                onBack={() => navigateUserView(mainTab, 'main')}
                onOpenBankModal={() => setBankModalOpen(true)}
                onOpenHistory={() => navigateUserView(mainTab, 'history')}
                onSubmitWithdraw={handleSubmitWithdraw}
              />
            )}

            {subPage === 'history' && (
              <TransactionHistoryPage
                transactions={userTransactions}
                onBack={() => navigateUserView(mainTab, 'main')}
              />
            )}

            {subPage === 'my_investments' && (
              <MyInvestmentsPage
                investments={userInvestments}
                onBack={() => navigateUserView(mainTab, 'main')}
                onBrowsePlans={() => {
                  navigateUserView('plans', 'main');
                }}
              />
            )}

            {subPage === 'gift_code' && (
              <GiftCodePage
                redemptions={redemptions.filter((r) => r.userId === currentUser.id)}
                onBack={() => navigateUserView(mainTab, 'main')}
                onRedeemCode={handleRedeemGiftCode}
              />
            )}

            {subPage === 'notifications' && (
              <NotificationsPage
                notifications={userNotifications}
                onBack={() => navigateUserView(mainTab, 'main')}
                onMarkAllRead={() => {
                  const toMark = userNotifications.filter((n) => !n.read && n.userId !== 'all');
                  setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                  if (canSyncUser(currentUser)) {
                    toMark.forEach((n) => void markNotificationReadInCloud(n.id));
                  }
                  setToast('All notifications marked as read.');
                }}
              />
            )}

            {subPage === 'profile' && (
              <ProfilePage
                user={currentUser}
                banks={userBanks}
                onBack={() => navigateUserView(mainTab, 'main')}
                onSaveProfile={(updates) => {
                  setUsers((prev) =>
                    prev.map((u) => (u.id === currentUser.id ? { ...u, ...updates } : u))
                  );
                  if (canSyncUser(currentUser)) {
                    if (updates.kycStatus === 'pending') {
                      void updateUserSelfFieldsInCloud(currentUser.id, {
                        kycStatus: 'pending',
                        kycFullName: updates.kycFullName,
                        kycDocumentId: updates.kycDocumentId,
                      });
                    } else {
                      void updateUserSelfFieldsInCloud(currentUser.id, updates as Record<string, unknown>);
                    }
                  }
                  setToast('Profile preferences saved.');
                }}
                onOpenBankModal={() => setBankModalOpen(true)}
              />
            )}

            {subPage === 'support' && (
              <SupportPage
                settings={settings}
                tickets={currentUserTickets}
                onCreateTicket={handleCreateTicket}
                onReplyTicket={handleUserReplyTicket}
                onBack={() => navigateUserView(mainTab, 'main')}
                onShowToast={(msg) => setToast(msg)}
              />
            )}

            {(subPage === 'auth_login' || subPage === 'auth_signup') && (
              <AuthScreens
                mode={subPage}
                users={users}
                brandName={brandName}
                initialInviteCode={inviteCodeFromLink}
                prefillPhone={authPrefillPhone}
                onShowToast={(msg) => setToast(msg)}
                onSwitchMode={(m) => navigateUserView('home', m)}
                onLoginPhone={(phone, password) => {
                  const cleanedPhone = phone.replace(/\D+/g, '');
                  const found = users.find((u) => u.phone.replace(/\D+/g, '') === cleanedPhone);
                  if (!found) {
                    setToast('Mobile number not found.');
                    return;
                  }
                  if (found.password && found.password !== password) {
                    setToast('Incorrect password. Contact Admin if you need a reset.');
                    return;
                  }
                  setActiveUserId(found.id);
                  navigateUserView('home', 'main');
                  setToast(`Welcome back, ${found.displayName}!`);
                }}
                onSignupUser={async (name, phone, password, inviteCode) => {
                  const cleanedPhone = phone.replace(/\D+/g, '');
                  if (users.some((u) => u.phone.replace(/\D+/g, '') === cleanedPhone)) {
                    setToast('This mobile number is already registered');
                    return false;
                  }

                  const normalizedCode = inviteCode.trim().toUpperCase();

                  try {
                    const res = await fetch('/api/users/register', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        name,
                        phone: cleanedPhone,
                        password,
                        inviteCode: normalizedCode,
                      }),
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok || !data.ok || !data.user) {
                      setToast(data.error || 'Registration failed. Please try again.');
                      return false;
                    }

                    const newUser: UserAccount = data.user;
                    setUsers((prev) => {
                      if (prev.some((u) => u.id === newUser.id || u.phone === newUser.phone)) return prev;
                      return [newUser, ...prev];
                    });
                    syncServerMutate('bulk_sync_users', [newUser]);
                    setAuthPrefillPhone(cleanedPhone);
                    setActiveUserId(newUser.id);
                    navigateUserView('home', 'auth_login');
                    setToast(`Account verified & created for ${name}! Please log in now.`);
                    return true;
                  } catch {
                    setToast('Network error during registration. Please try again.');
                    return false;
                  }
                }}
              />
            )}
          </>
        )}

        {workspace === 'admin' && !adminAuthenticated && (
          <AdminLogin
            expectedUsername={settings.adminUsername?.trim() || 'admin'}
            expectedPassword={settings.adminPassword || 'fruitgo123'}
            brandName={brandName}
            cloudEmail={firebaseUser?.email ?? null}
            isCloudAdmin={isCloudAdmin}
            onGoogleCloudSignIn={handleGoogleAdminSignIn}
            onAuthenticated={() => {
              setAdminAuthenticated(true);
              setToast('Logged in to Admin Panel.');
            }}
            onBackToUserApp={() => setWorkspace('app')}
          />
        )}

        {workspace === 'admin' && adminAuthenticated && (
          <AdminConsole
            users={users}
            plans={plans}
            investments={investments}
            transactions={transactions}
            banks={banks}
            giftCodes={giftCodes}
            redemptions={redemptions}
            settings={settings}
            adminLogs={adminLogs}
            supportTickets={supportTickets}
            cloudEmail={firebaseUser?.email ?? null}
            isCloudAdmin={isCloudAdmin}
            onGoogleCloudSignIn={handleGoogleAdminSignIn}
            onSyncCloudCatalog={handleSyncCloudCatalog}
            onAdminReplyTicket={handleAdminReplyTicket}
            onResolveTicket={handleResolveTicket}
            onClearAdminLogs={() => {
              setAdminLogs([]);
              setToast('Cleared Admin activity log.');
            }}
            onAdminLogout={() => {
              setAdminAuthenticated(false);
              setWorkspace('app');
              setToast('Logged out of Admin Panel.');
            }}
            onApproveTx={handleApproveTx}
            onMarkSuccessTx={handleMarkSuccessTx}
            onFailTx={handleFailTx}
            onApproveAllWithdrawals={handleApproveAllWithdrawals}
            onMarkAllApprovedSuccess={handleMarkAllApprovedSuccess}
            onCreditDailyYield={handleCreditDailyYield}
            onCreditAllDailyYield={handleCreditAllDailyYield}
            onAssignPlanToMember={handleAssignPlanToMember}
            onCompleteInvestment={handleCompleteInvestment}
            onRefundInvestment={handleRefundInvestment}
            onAddPlan={(planInput) => {
              const newPlan: FruitPlan = {
                ...planInput,
                id: `pln_${Date.now()}`,
                isActive: true,
              };
              setPlans((prev) => [...prev, newPlan]);
              if (isCloudAdmin) {
                void savePlanToCloud(newPlan);
              }
              setToast(`Published "${planInput.name}" plan.`);
              pushAdminLog('Publish Plan', `${planInput.name} (${formatINR(planInput.price)})`);
            }}
            onUpdatePlan={(planId, updates) => {
              const existing = plans.find((p) => p.id === planId);
              const nextPlan = existing ? { ...existing, ...updates } : null;
              setPlans((prev) =>
                prev.map((p) => (p.id === planId && nextPlan ? nextPlan : p))
              );
              if (isCloudAdmin && nextPlan) {
                void savePlanToCloud(nextPlan);
              }
              setToast('Plan details updated.');
              pushAdminLog('Update Plan', updates.name || planId);
            }}
            onTogglePlan={(planId) => {
              const existing = plans.find((p) => p.id === planId);
              const nextPlan = existing ? { ...existing, isActive: !existing.isActive } : null;
              setPlans((prev) =>
                prev.map((p) => (p.id === planId && nextPlan ? nextPlan : p))
              );
              if (isCloudAdmin && nextPlan) {
                void savePlanToCloud(nextPlan);
              }
            }}
            onTogglePlanSoldOut={(planId) => {
              const target = plans.find((p) => p.id === planId);
              const nextPlan = target ? { ...target, isSoldOut: !target.isSoldOut } : null;
              setPlans((prev) =>
                prev.map((p) => (p.id === planId && nextPlan ? nextPlan : p))
              );
              if (isCloudAdmin && nextPlan) {
                void savePlanToCloud(nextPlan);
              }
              if (target) {
                setToast(
                  target.isSoldOut
                    ? `${target.name} restocked and available for purchase.`
                    : `${target.name} marked Sold Out.`
                );
              }
            }}
            onDeletePlan={(planId) => {
              setPlans((prev) => prev.filter((p) => p.id !== planId));
              if (isCloudAdmin) {
                void deletePlanFromCloud(planId);
              }
              setToast('Plan deleted.');
              pushAdminLog('Delete Plan', planId);
            }}
            onAddGiftCode={(
              code,
              rewardAmount,
              maxUses,
              distributionMode,
              minReward,
              maxReward
            ) => {
              const newGift: GiftCodeItem = {
                code,
                rewardAmount,
                distributionMode,
                minReward,
                maxReward,
                maxUses: Math.max(1, maxUses),
                usedBy: [],
                isActive: true,
              };
              setGiftCodes((prev) => [newGift, ...prev]);
              if (isCloudAdmin) {
                void saveGiftCodeToCloud(newGift);
              }
              setToast(
                distributionMode === 'random'
                  ? `Lucky gift code ${code} published (₹${minReward}–₹${maxReward} random for up to ${maxUses} members).`
                  : `Gift code ${code} published (${formatINR(rewardAmount)} for up to ${maxUses} members).`
              );
              pushAdminLog('Publish Gift Code', `${code} (max ${maxUses} members)`);
            }}
            onToggleGiftCode={(code) => {
              const existing = giftCodes.find((g) => g.code === code);
              const nextGift = existing ? { ...existing, isActive: !existing.isActive } : null;
              setGiftCodes((prev) =>
                prev.map((g) => (g.code === code && nextGift ? nextGift : g))
              );
              if (isCloudAdmin && nextGift) {
                void saveGiftCodeToCloud(nextGift);
              }
            }}
            onDeleteGiftCode={(code) => {
              setGiftCodes((prev) => prev.filter((g) => g.code !== code));
              if (isCloudAdmin) {
                void deleteGiftCodeFromCloud(code);
              }
              setToast(`Gift code ${code} removed.`);
              pushAdminLog('Delete Gift Code', code);
            }}
            onBroadcastNotification={(title, message, targetUserId = 'all') => {
              const targetOwner = targetUserId === 'all' ? 'all' : resolveOwnerUid(targetUserId);
              const notif: AppNotification = {
                id: `ntf_${Date.now()}`,
                userId: targetUserId,
                ownerUid: targetOwner,
                title,
                message,
                timestamp: formattedTimestamp(),
                read: false,
              };
              setNotifications((prev) => [notif, ...prev]);
              if (isCloudAdmin) {
                void saveNotificationToCloud(notif, targetOwner);
              }
              setToast(
                targetUserId === 'all'
                  ? 'Broadcast notification sent to all members.'
                  : 'Direct notification sent to selected member.'
              );
              pushAdminLog('Send Notification', `${title} (${targetUserId === 'all' ? 'All Members' : targetUserId})`);
            }}
            onAdjustWallet={handleAdjustWallet}
            onInternalReinvest={handleInternalReinvest}
            onUpdateSettings={handleUpdateSettings}
            onToggleBlockUser={handleToggleBlockUser}
            onApproveKyc={handleApproveKyc}
            onRejectKyc={handleRejectKyc}
            onPaySalary={handlePaySalary}
            onToggleSalaryUnlock={handleToggleSalaryUnlock}
            onToggleSalaryAll={handleToggleSalaryAll}
            onOpenUserView={(userId) => {
              setActiveUserId(userId);
              navigateUserView('home', 'main');
            }}
            onApproveAllDeposits={handleApproveAllDeposits}
            onEditMember={handleEditMember}
            onCreateMember={handleCreateMember}
            onDeleteMember={handleDeleteMember}
            onBulkBonus={handleBulkBonus}
            onGrantLuckySpin={handleGrantLuckySpin}
            onResetTodayIncome={handleResetTodayIncome}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onCopyAdminLink={handleCopyAdminLink}
            onOpenPhpSource={() => setWorkspace('php')}
            onSwitchToUserApp={() => navigateUserView(mainTab, subPage)}
            onResetDemo={handleResetDemo}
          />
        )}

        {workspace === 'php' && !adminAuthenticated && (
          <AdminLogin
            expectedUsername={settings.adminUsername?.trim() || 'admin'}
            expectedPassword={settings.adminPassword || 'fruitgo123'}
            brandName={brandName}
            cloudEmail={firebaseUser?.email ?? null}
            isCloudAdmin={isCloudAdmin}
            onGoogleCloudSignIn={handleGoogleAdminSignIn}
            onAuthenticated={() => {
              setAdminAuthenticated(true);
              setToast('Logged in to Admin Panel.');
            }}
            onBackToUserApp={() => navigateUserView(mainTab, subPage)}
          />
        )}

        {workspace === 'php' && adminAuthenticated && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 text-white px-5 py-3.5 rounded-2xl">
              <div className="text-sm font-bold">{brandName} PHP &amp; MySQL Source Bundle</div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWorkspace('admin')}
                  className="h-9 px-3.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Admin Panel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminAuthenticated(false);
                    navigateUserView('home', 'main');
                  }}
                  className="h-9 px-3.5 rounded-full bg-rose-600 hover:bg-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Logout Admin
                </button>
              </div>
            </div>
            <PhpSourceView />
          </div>
        )}
      </main>

      {/* Fixed Bottom 5-Tab Bar (FruitGo Navigation) */}
      {showBottomBar && (
        <nav
          aria-label="Primary app navigation"
          className={`fixed bottom-0 left-0 right-0 z-40 backdrop-blur-md border-t ${
            isUserDark
              ? 'bg-slate-900/95 border-slate-800'
              : 'bg-white/95 border-slate-200'
          }`}
        >
          <div className="max-w-5xl mx-auto grid grid-cols-5 h-16">
            {(
              [
                { key: 'home', label: 'Home', Icon: Home },
                { key: 'plans', label: 'Plans', Icon: Gem },
                { key: 'team', label: 'Team', Icon: Users },
                { key: 'wallet', label: 'Wallet', Icon: Wallet },
                { key: 'me', label: 'Me', Icon: User },
              ] as const
            ).map(({ key, label, Icon }) => {
              const active = mainTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => navigateUserView(key, 'main')}
                  className={`relative flex flex-col items-center justify-center min-h-[44px] transition-colors cursor-pointer ${
                    active
                      ? isUserDark
                        ? 'text-amber-300 font-semibold'
                        : 'text-rose-700 font-semibold'
                      : isUserDark
                        ? 'text-slate-400 hover:text-slate-100'
                        : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[11px] mt-1 leading-none">{label}</span>
                  {active && (
                    <span
                      className={`w-8 h-0.5 rounded-full mt-1 ${
                        isUserDark ? 'bg-amber-300' : 'bg-rose-700'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Bank Account Modal */}
      <BankAccountModal
        isOpen={bankModalOpen}
        banks={userBanks}
        onClose={() => setBankModalOpen(false)}
        onAddBank={handleAddBank}
        onDeleteBank={handleDeleteBank}
      />
    </div>
  );
}
