import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AdminActivityEntry,
  AppNotification,
  BankAccount,
  FruitPlan,
  GiftCodeItem,
  GiftRedemption,
  SiteSettings,
  SupportTicket,
  TeamMember,
  UserAccount,
  UserInvestment,
  WalletTransaction,
} from '../types';

export interface InviteLookupRecord {
  code: string;
  ownerUid: string;
  userId: string;
  userCode: string;
  displayName: string;
  uplineOwnerUids: string[];
}

export interface PhoneLookupRecord {
  phoneHash: string;
  ownerUid: string;
  userId: string;
}

export interface CloudReferralRecord extends TeamMember {
  ownerUid: string;
  inviterOwnerUid: string;
  inviterUserId: string;
  uplineOwnerUids: string[];
  userId: string;
}

export interface CloudSnapshotBundle {
  settings?: Partial<SiteSettings>;
  plans?: FruitPlan[];
  users?: Array<UserAccount & { ownerUid?: string }>;
  investments?: Array<UserInvestment & { ownerUid?: string }>;
  transactions?: Array<WalletTransaction & { ownerUid?: string }>;
  banks?: Array<BankAccount & { ownerUid?: string }>;
  giftCodes?: GiftCodeItem[];
  redemptions?: Array<GiftRedemption & { ownerUid?: string }>;
  notifications?: Array<AppNotification & { ownerUid?: string }>;
  supportTickets?: Array<SupportTicket & { ownerUid?: string }>;
  adminLogs?: AdminActivityEntry[];
  teamReferrals?: CloudReferralRecord[];
}

function cleanId(raw: string): string {
  const sanitized = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return sanitized || `id_${Date.now()}`;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

function clipStr(val: string | undefined, maxLen: number): string {
  if (!val) return '';
  return val.length > maxLen ? val.slice(0, maxLen) : val;
}

export async function hashPhone(phone: string): Promise<string> {
  const normalized = phone.replace(/\D+/g, '').slice(-10);
  const bytes = new TextEncoder().encode(`gsa_phone_${normalized}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const ALLOWED_SETTINGS_KEYS = [
  'appName', 'upiId', 'upiMerchantName', 'upiChannels', 'inviteLinkDomain',
  'supportWhatsapp', 'telegramSupport', 'telegramChannel',
  'withdrawalFeePercent', 'withdrawalTime', 'withdrawalStartTime', 'withdrawalEndTime', 'withdrawalHoursStrict',
  'minWithdrawal', 'maxWithdrawal', 'dailyWithdrawalLimit', 'dailyWithdrawalMaxAmount', 'withdrawalsPaused',
  'welcomeBonus', 'announcementText', 'announcementNotices',
  'levelBPercent', 'levelCPercent', 'levelDPercent', 'dailyCheckInReward',
  'weeklySalaryAmount', 'weeklySalaryTarget', 'monthlySalaryAmount', 'monthlySalaryTarget',
  'nextWeeklySalaryDate', 'nextWeeklySalaryAmount', 'nextMonthlySalaryDate', 'nextMonthlySalaryAmount',
  'pdfGuideNote', 'customPlanPdfDataUrl', 'customPlanPdfName',
  'maintenanceMode', 'requireKycForWithdraw', 'requirePlanForWithdraw', 'autoApproveDeposits',
  'pausePlanPurchases', 'zeroWithdrawalTax', 'doubleCheckInBonus',
  'showDailyCheckIn', 'showWelcomeOffer', 'showGiftCode', 'showDownloadPdf', 'showSupport', 'showPlanReferralRewards',
  'showFlashOffer', 'flashOfferBadge', 'flashOfferTitle', 'flashOfferSubtitle', 'flashOfferButtonText',
  'showPromoPopup', 'promoPopupTitle', 'promoPopupMessage',
  'showUrgentAlert', 'urgentAlertText',
  'showEventBanner', 'eventBannerTitle', 'eventBannerSubtitle',
  'showCommunityCard', 'showRechargeBonus', 'rechargeBonusPercent',
  'userPanelTheme', 'userPanelBg', 'userPanelBgImage',
  'appLogoUrl', 'heroBannerUrl', 'walletBannerUrl', 'teamBannerUrl', 'plansBannerUrl',
  'showLeaderboard', 'showPayoutFeed', 'showSupportTickets', 'showVipSystem', 'vipLevels',
  'showLuckySpin', 'luckySpinRewards', 'showCustomNotifications',
] as const;

export function sanitizeSettingsForFirestore(settings: SiteSettings): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    appName: clipStr(settings.appName || 'Global-Seafood-Alliance', 100),
    upiId: clipStr(settings.upiId || 'demo.fruitgo@upi', 100),
    upiMerchantName: clipStr(settings.upiMerchantName || 'Global-Seafood-Alliance Channel 1', 100),
    withdrawalFeePercent: Math.max(0, Math.min(50, Number(settings.withdrawalFeePercent) || 0)),
    minWithdrawal: Math.max(1, Number(settings.minWithdrawal) || 110),
    updatedAt: serverTimestamp(),
  };

  for (const key of ALLOWED_SETTINGS_KEYS) {
    if (key in payload) continue;
    const raw = settings[key];
    if (raw === undefined) continue;
    if (key === 'upiChannels' && Array.isArray(settings.upiChannels)) {
      payload[key] = settings.upiChannels.slice(0, 3).map((ch) => ({
        id: ch.id,
        label: clipStr(ch.label, 40),
        upiId: clipStr(ch.upiId, 100),
        displayName: clipStr(ch.displayName, 100),
        mobileNumber: clipStr(ch.mobileNumber, 20),
        scannerUrl: ch.scannerUrl && ch.scannerUrl.length <= 250000 ? ch.scannerUrl : '',
      }));
    } else if (key === 'announcementNotices' && Array.isArray(raw)) {
      payload[key] = raw.slice(0, 20).map((s) => clipStr(String(s), 400));
    } else if (key === 'vipLevels' && Array.isArray(raw)) {
      payload[key] = raw.slice(0, 5);
    } else if (key === 'luckySpinRewards' && Array.isArray(raw)) {
      payload[key] = raw.slice(0, 10).map((n) => Number(n) || 0);
    } else if (key === 'customPlanPdfDataUrl') {
      payload[key] = typeof raw === 'string' && raw.length <= 600000 ? raw : '';
    } else if (
      key === 'userPanelBgImage' ||
      key === 'heroBannerUrl' ||
      key === 'walletBannerUrl' ||
      key === 'teamBannerUrl' ||
      key === 'plansBannerUrl'
    ) {
      payload[key] = typeof raw === 'string' && raw.length <= 350000 ? raw : '';
    } else if (key === 'appLogoUrl') {
      payload[key] = typeof raw === 'string' && raw.length <= 200000 ? raw : '';
    } else if (typeof raw === 'string') {
      payload[key] = clipStr(raw, 500);
    } else {
      payload[key] = raw;
    }
  }

  return payload;
}

export async function saveSettingsToCloud(settings: SiteSettings): Promise<void> {
  const path = 'appConfig/settings';
  try {
    await setDoc(doc(db, 'appConfig', 'settings'), sanitizeSettingsForFirestore(settings));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

function buildUserDocPayload(
  u: UserAccount,
  ownerUid: string,
  phoneHash?: string
): Record<string, unknown> {
  return stripUndefined({
    id: cleanId(u.id),
    ownerUid: cleanId(ownerUid),
    userCode: (u.userCode || `PB${Math.floor(100000 + Math.random() * 900000)}`)
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, ''),
    name: clipStr(u.name || u.displayName || 'Member', 80),
    displayName: clipStr(u.displayName || u.name || 'Member', 80),
    phone: (u.phone || '0000000000').replace(/\D+/g, '').slice(0, 15) || '0000000000',
    phoneHash: phoneHash && /^[a-f0-9]{64}$/.test(phoneHash) ? phoneHash : undefined,
    password: u.password !== undefined ? clipStr(u.password, 128) : undefined,
    avatarUrl: u.avatarUrl && u.avatarUrl.length <= 200000 ? u.avatarUrl : undefined,
    city: u.city !== undefined ? clipStr(u.city, 80) : undefined,
    inviteCode: (u.inviteCode || 'FRUIT100').toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
    referredBy: u.referredBy ? clipStr(u.referredBy, 64) : undefined,
    rechargeBalance: Math.max(0, Number(u.rechargeBalance) || 0),
    withdrawableBalance: Math.max(0, Number(u.withdrawableBalance) || 0),
    todayIncome: Math.max(0, Number(u.todayIncome) || 0),
    todayIncomeDate: u.todayIncomeDate ? clipStr(u.todayIncomeDate, 20) : undefined,
    teamIncome: Math.max(0, Number(u.teamIncome) || 0),
    totalIncome: Math.max(0, Number(u.totalIncome) || 0),
    totalDeposits: Math.max(0, Number(u.totalDeposits) || 0),
    totalBankPayouts: Math.max(0, Number(u.totalBankPayouts) || 0),
    weeklySalaryEarned: u.weeklySalaryEarned !== undefined ? Number(u.weeklySalaryEarned) || 0 : undefined,
    monthlySalaryEarned: u.monthlySalaryEarned !== undefined ? Number(u.monthlySalaryEarned) || 0 : undefined,
    lastWeeklySalaryDate: u.lastWeeklySalaryDate ? clipStr(u.lastWeeklySalaryDate, 20) : undefined,
    lastMonthlySalaryDate: u.lastMonthlySalaryDate ? clipStr(u.lastMonthlySalaryDate, 20) : undefined,
    weeklySalaryUnlocked: typeof u.weeklySalaryUnlocked === 'boolean' ? u.weeklySalaryUnlocked : undefined,
    monthlySalaryUnlocked: typeof u.monthlySalaryUnlocked === 'boolean' ? u.monthlySalaryUnlocked : undefined,
    firstPlanBonusClaimed: Boolean(u.firstPlanBonusClaimed),
    pushNotifications: Boolean(u.pushNotifications),
    smsNotifications: Boolean(u.smsNotifications),
    language: u.language === 'Hindi' ? 'Hindi' : 'English',
    role: 'user',
    isBlocked: typeof u.isBlocked === 'boolean' ? u.isBlocked : undefined,
    kycStatus: u.kycStatus,
    kycFullName: u.kycFullName ? clipStr(u.kycFullName, 100) : undefined,
    kycDocumentId: u.kycDocumentId ? clipStr(u.kycDocumentId, 40) : undefined,
    lastCheckInDate: u.lastCheckInDate ? clipStr(u.lastCheckInDate, 20) : undefined,
    lastLuckySpinDate: u.lastLuckySpinDate ? clipStr(u.lastLuckySpinDate, 20) : undefined,
    luckySpinCredits: u.luckySpinCredits !== undefined ? Number(u.luckySpinCredits) || 0 : undefined,
    createdAt: clipStr(u.createdAt || new Date().toISOString().slice(0, 10), 32),
    updatedAt: serverTimestamp(),
  });
}

export async function lookupPhoneExistsInCloud(phone: string): Promise<PhoneLookupRecord | null> {
  const hash = await hashPhone(phone);
  const path = `phoneDirectory/${hash}`;
  try {
    const snap = await getDoc(doc(db, 'phoneDirectory', hash));
    if (!snap.exists()) return null;
    return snap.data() as PhoneLookupRecord;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function lookupInviteCodeInCloud(code: string): Promise<InviteLookupRecord | null> {
  const normalized = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!normalized) return null;
  const path = `inviteCodes/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'inviteCodes', normalized));
    if (!snap.exists()) return null;
    return snap.data() as InviteLookupRecord;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function registerCloudUserWithReferral(
  newUser: UserAccount,
  ownerUid: string,
  sponsorLookup: InviteLookupRecord | null
): Promise<void> {
  const pHash = await hashPhone(newUser.phone);
  const cleanUserId = cleanId(newUser.id);
  const cleanOwnerUid = cleanId(ownerUid);
  const batch = writeBatch(db);

  batch.set(
    doc(db, 'users', cleanUserId),
    buildUserDocPayload(newUser, cleanOwnerUid, pHash)
  );

  batch.set(doc(db, 'phoneDirectory', pHash), {
    phoneHash: pHash,
    ownerUid: cleanOwnerUid,
    userId: cleanUserId,
    createdAt: serverTimestamp(),
  });

  const uplinesForInvitees = [
    cleanOwnerUid,
    ...(sponsorLookup?.uplineOwnerUids || []).slice(0, 1),
  ];

  const userCodeKey = newUser.userCode.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const inviteCodeKey = newUser.inviteCode.toUpperCase().replace(/[^A-Z0-9_-]/g, '');

  batch.set(doc(db, 'inviteCodes', userCodeKey), {
    code: userCodeKey,
    ownerUid: cleanOwnerUid,
    userId: cleanUserId,
    userCode: userCodeKey,
    displayName: clipStr(newUser.displayName, 80),
    uplineOwnerUids: uplinesForInvitees,
    createdAt: serverTimestamp(),
  });

  if (inviteCodeKey !== userCodeKey) {
    batch.set(doc(db, 'inviteCodes', inviteCodeKey), {
      code: inviteCodeKey,
      ownerUid: cleanOwnerUid,
      userId: cleanUserId,
      userCode: userCodeKey,
      displayName: clipStr(newUser.displayName, 80),
      uplineOwnerUids: uplinesForInvitees,
      createdAt: serverTimestamp(),
    });
  }

  if (sponsorLookup) {
    const uplineChain = Array.from(
      new Set([
        cleanId(sponsorLookup.ownerUid),
        ...(sponsorLookup.uplineOwnerUids || []).map((id) => cleanId(id)),
      ])
    ).slice(0, 3);

    batch.set(doc(db, 'teamReferrals', `ref_${cleanUserId}`), {
      id: `ref_${cleanUserId}`,
      ownerUid: cleanOwnerUid,
      inviterOwnerUid: cleanId(sponsorLookup.ownerUid),
      inviterUserId: cleanId(sponsorLookup.userId),
      uplineOwnerUids: uplineChain,
      userId: cleanUserId,
      userCode: userCodeKey,
      name: clipStr(newUser.displayName, 80),
      phone: clipStr(newUser.phone, 20),
      joinedAt: clipStr(newUser.createdAt, 32),
      isActive: false,
      invested: 0,
      earned: 0,
      planNames: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${cleanUserId}`);
  }
}

export async function saveUserAsAdminInCloud(
  user: UserAccount,
  ownerUid: string
): Promise<void> {
  const path = `users/${cleanId(user.id)}`;
  try {
    const pHash = await hashPhone(user.phone);
    await setDoc(doc(db, 'users', cleanId(user.id)), buildUserDocPayload(user, ownerUid, pHash));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteUserFromCloud(userId: string): Promise<void> {
  const path = `users/${cleanId(userId)}`;
  try {
    await deleteDoc(doc(db, 'users', cleanId(userId)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function updateUserSelfFieldsInCloud(
  userId: string,
  fields: Record<string, unknown>
): Promise<void> {
  const path = `users/${cleanId(userId)}`;
  try {
    await updateDoc(doc(db, 'users', cleanId(userId)), {
      ...stripUndefined(fields),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateTeamReferralStatsInCloud(
  userId: string,
  invested: number,
  planNames: string[]
): Promise<void> {
  const refId = `ref_${cleanId(userId)}`;
  const path = `teamReferrals/${refId}`;
  try {
    const snap = await getDoc(doc(db, 'teamReferrals', refId));
    if (!snap.exists()) return;
    await updateDoc(doc(db, 'teamReferrals', refId), {
      isActive: true,
      invested: Math.max(0, Number(invested) || 0),
      planNames: planNames.slice(0, 20).map((p) => clipStr(p, 80)),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function savePlanToCloud(plan: FruitPlan): Promise<void> {
  const id = cleanId(plan.id);
  const path = `plans/${id}`;
  try {
    await setDoc(
      doc(db, 'plans', id),
      stripUndefined({
        id,
        name: clipStr(plan.name, 100),
        price: Number(plan.price) || 1,
        dailyIncome: Number(plan.dailyIncome) || 1,
        durationDays: Number(plan.durationDays) || 1,
        durationUnit: plan.durationUnit === 'hours' ? 'hours' : 'days',
        tier: plan.tier,
        imageUrl: plan.imageUrl && plan.imageUrl.length <= 300000 ? plan.imageUrl : undefined,
        svgKey: plan.svgKey || 'apple',
        description: clipStr(plan.description || '', 600),
        referralMilestones: [
          Number(plan.referralMilestones?.[0]) || 0,
          Number(plan.referralMilestones?.[1]) || 0,
          Number(plan.referralMilestones?.[2]) || 0,
        ],
        isActive: Boolean(plan.isActive),
        isSoldOut: Boolean(plan.isSoldOut),
        purchaseLimit: Math.max(1, Number(plan.purchaseLimit) || 1),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deletePlanFromCloud(planId: string): Promise<void> {
  const path = `plans/${cleanId(planId)}`;
  try {
    await deleteDoc(doc(db, 'plans', cleanId(planId)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveInvestmentToCloud(
  inv: UserInvestment,
  ownerUid: string
): Promise<void> {
  const id = cleanId(inv.id);
  const path = `investments/${id}`;
  try {
    await setDoc(
      doc(db, 'investments', id),
      stripUndefined({
        id,
        ownerUid: cleanId(ownerUid),
        userId: cleanId(inv.userId),
        planId: cleanId(inv.planId),
        planName: clipStr(inv.planName, 100),
        price: Number(inv.price) || 1,
        dailyIncome: Number(inv.dailyIncome) || 1,
        durationDays: Number(inv.durationDays) || 1,
        durationUnit: inv.durationUnit === 'hours' ? 'hours' : 'days',
        isFixedPlan: Boolean(inv.isFixedPlan),
        daysCredited: Math.max(0, Number(inv.daysCredited) || 0),
        totalEarned: Math.max(0, Number(inv.totalEarned) || 0),
        status: inv.status === 'completed' ? 'completed' : 'active',
        createdAt: clipStr(inv.createdAt, 40),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteInvestmentFromCloud(invId: string): Promise<void> {
  const path = `investments/${cleanId(invId)}`;
  try {
    await deleteDoc(doc(db, 'investments', cleanId(invId)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveTransactionToCloud(
  tx: WalletTransaction,
  ownerUid: string
): Promise<void> {
  const id = cleanId(tx.id);
  const path = `transactions/${id}`;
  try {
    await setDoc(
      doc(db, 'transactions', id),
      stripUndefined({
        id,
        ownerUid: cleanId(ownerUid),
        userId: cleanId(tx.userId),
        category: tx.category,
        title: clipStr(tx.title, 120),
        amount: Math.max(0.01, Number(tx.amount) || 0.01),
        fee: Math.max(0, Number(tx.fee) || 0),
        netAmount: Math.max(0, Number(tx.netAmount) || 0),
        reference: clipStr(tx.reference || '', 200),
        bankDetails: tx.bankDetails
          ? {
              bankName: clipStr(tx.bankDetails.bankName, 80),
              holderName: clipStr(tx.bankDetails.holderName, 80),
              accountNumber: tx.bankDetails.accountNumber.replace(/\D+/g, '').slice(0, 16),
              ifscCode: tx.bankDetails.ifscCode.toUpperCase().slice(0, 11),
            }
          : undefined,
        salaryPeriod: tx.salaryPeriod,
        status: tx.status,
        createdAt: clipStr(tx.createdAt, 48),
        createdDate: tx.createdDate ? clipStr(tx.createdDate, 20) : undefined,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveBankToCloud(bank: BankAccount, ownerUid: string): Promise<void> {
  const id = cleanId(bank.id);
  const path = `banks/${id}`;
  try {
    await setDoc(doc(db, 'banks', id), {
      id,
      ownerUid: cleanId(ownerUid),
      userId: cleanId(bank.userId),
      bankName: clipStr(bank.bankName, 80),
      holderName: clipStr(bank.holderName, 80),
      accountNumber: bank.accountNumber.replace(/\D+/g, '').slice(0, 16),
      ifscCode: bank.ifscCode.trim().toUpperCase().slice(0, 11),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteBankFromCloud(bankId: string): Promise<void> {
  const path = `banks/${cleanId(bankId)}`;
  try {
    await deleteDoc(doc(db, 'banks', cleanId(bankId)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveGiftCodeToCloud(gift: GiftCodeItem): Promise<void> {
  const code = gift.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const path = `giftCodes/${code}`;
  try {
    await setDoc(
      doc(db, 'giftCodes', code),
      stripUndefined({
        code,
        rewardAmount: Math.max(0, Number(gift.rewardAmount) || 0),
        distributionMode: gift.distributionMode,
        minReward: gift.minReward,
        maxReward: gift.maxReward,
        maxUses: Math.max(1, Math.min(1000, Number(gift.maxUses) || 100)),
        usedBy: (gift.usedBy || []).slice(0, 500),
        isActive: Boolean(gift.isActive),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteGiftCodeFromCloud(code: string): Promise<void> {
  const normalized = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const path = `giftCodes/${normalized}`;
  try {
    await deleteDoc(doc(db, 'giftCodes', normalized));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function lookupGiftCodeInCloud(code: string): Promise<GiftCodeItem | null> {
  const normalized = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!normalized) return null;
  const path = `giftCodes/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'giftCodes', normalized));
    if (!snap.exists()) return null;
    return snap.data() as GiftCodeItem;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function redeemGiftCodeInCloud(
  gift: GiftCodeItem,
  redemption: GiftRedemption,
  ownerUid: string
): Promise<void> {
  const code = gift.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const uid = cleanId(ownerUid);
  const redId = cleanId(redemption.id);
  const batch = writeBatch(db);
  const nextUsedBy = gift.usedBy.includes(uid) ? gift.usedBy : [...gift.usedBy, uid];
  batch.update(doc(db, 'giftCodes', code), {
    usedBy: nextUsedBy.slice(0, 500),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'redemptions', redId), {
    id: redId,
    ownerUid: uid,
    userId: cleanId(redemption.userId),
    code,
    amount: Number(redemption.amount) || 1,
    redeemedAt: clipStr(redemption.redeemedAt, 48),
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `redemptions/${redId}`);
  }
}

export async function saveNotificationToCloud(
  notif: AppNotification,
  ownerUid: string
): Promise<void> {
  const id = cleanId(notif.id);
  const path = `notifications/${id}`;
  try {
    await setDoc(doc(db, 'notifications', id), {
      id,
      ownerUid: notif.userId === 'all' ? 'all' : cleanId(ownerUid),
      userId: notif.userId === 'all' ? 'all' : cleanId(notif.userId),
      title: clipStr(notif.title, 120),
      message: clipStr(notif.message, 600),
      timestamp: clipStr(notif.timestamp, 48),
      read: Boolean(notif.read),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function markNotificationReadInCloud(notifId: string): Promise<void> {
  const id = cleanId(notifId);
  const path = `notifications/${id}`;
  try {
    await updateDoc(doc(db, 'notifications', id), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveSupportTicketToCloud(
  ticket: SupportTicket,
  ownerUid: string,
  isUpdate = false
): Promise<void> {
  const id = cleanId(ticket.id);
  const path = `supportTickets/${id}`;
  const messages = (ticket.messages || []).slice(0, 50).map((m) => ({
    id: cleanId(m.id),
    sender: m.sender,
    text: clipStr(m.text, 500),
    timestamp: clipStr(m.timestamp, 48),
  }));
  try {
    if (isUpdate) {
      await updateDoc(
        doc(db, 'supportTickets', id),
        stripUndefined({
          messages,
          status: ticket.status,
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      await setDoc(
        doc(db, 'supportTickets', id),
        stripUndefined({
          id,
          ownerUid: cleanId(ownerUid),
          userId: cleanId(ticket.userId),
          subject: clipStr(ticket.subject, 160),
          referenceCode: ticket.referenceCode ? clipStr(ticket.referenceCode, 64) : undefined,
          status: ticket.status,
          messages,
          createdAt: clipStr(ticket.createdAt, 48),
          updatedAt: serverTimestamp(),
        })
      );
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveAdminLogToCloud(entry: AdminActivityEntry): Promise<void> {
  const id = cleanId(entry.id);
  const path = `adminLogs/${id}`;
  try {
    await setDoc(doc(db, 'adminLogs', id), {
      id,
      action: clipStr(entry.action, 120),
      detail: clipStr(entry.detail, 400),
      timestamp: clipStr(entry.timestamp, 48),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function seedCloudCatalogAsAdmin(
  settings: SiteSettings,
  plans: FruitPlan[],
  giftCodes: GiftCodeItem[]
): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, 'appConfig', 'settings'), sanitizeSettingsForFirestore(settings));
  plans.slice(0, 6).forEach((plan) => {
    const id = cleanId(plan.id);
    batch.set(
      doc(db, 'plans', id),
      stripUndefined({
        id,
        name: clipStr(plan.name, 100),
        price: Number(plan.price) || 1,
        dailyIncome: Number(plan.dailyIncome) || 1,
        durationDays: Number(plan.durationDays) || 1,
        durationUnit: plan.durationUnit === 'hours' ? 'hours' : 'days',
        tier: plan.tier,
        imageUrl: plan.imageUrl && plan.imageUrl.length <= 300000 ? plan.imageUrl : undefined,
        svgKey: plan.svgKey || 'apple',
        description: clipStr(plan.description || '', 600),
        referralMilestones: [
          Number(plan.referralMilestones?.[0]) || 0,
          Number(plan.referralMilestones?.[1]) || 0,
          Number(plan.referralMilestones?.[2]) || 0,
        ],
        isActive: Boolean(plan.isActive),
        isSoldOut: Boolean(plan.isSoldOut),
        purchaseLimit: Math.max(1, Number(plan.purchaseLimit) || 1),
        updatedAt: serverTimestamp(),
      })
    );
  });
  giftCodes.slice(0, 3).forEach((g) => {
    const code = g.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    batch.set(
      doc(db, 'giftCodes', code),
      stripUndefined({
        code,
        rewardAmount: Number(g.rewardAmount) || 0,
        distributionMode: g.distributionMode,
        minReward: g.minReward,
        maxReward: g.maxReward,
        maxUses: Math.max(1, Number(g.maxUses) || 100),
        usedBy: (g.usedBy || []).slice(0, 500),
        isActive: Boolean(g.isActive),
        updatedAt: serverTimestamp(),
      })
    );
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'appConfig/settings');
  }
}

export async function fetchSeedStatus(): Promise<boolean> {
  const path = 'appConfig/settings';
  try {
    const snap = await getDoc(doc(db, 'appConfig', 'settings'));
    return snap.exists();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

function docToPlain<T>(raw: Record<string, unknown>): T {
  const copy: Record<string, unknown> = { ...raw };
  if (copy.updatedAt instanceof Timestamp) {
    delete copy.updatedAt;
  }
  return copy as unknown as T;
}

export function subscribeCloudState({
  uid,
  isAdmin,
  onPatch,
  onError,
}: {
  uid: string;
  isAdmin: boolean;
  onPatch: (patch: CloudSnapshotBundle) => void;
  onError: (error: Error) => void;
}): () => void {
  const unsubs: Unsubscribe[] = [];

  const wrapSnapshotErr = (op: OperationType, path: string) => (err: unknown) => {
    try {
      handleFirestoreError(err, op, path);
    } catch (wrapped) {
      onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  };

  // 1. Platform Settings
  unsubs.push(
    onSnapshot(
      doc(db, 'appConfig', 'settings'),
      (snap) => {
        if (snap.exists()) {
          onPatch({ settings: docToPlain<Partial<SiteSettings>>(snap.data()) });
        }
      },
      wrapSnapshotErr(OperationType.GET, 'appConfig/settings')
    )
  );

  // 2. Plans Catalog
  const plansQuery = isAdmin
    ? query(collection(db, 'plans'), limit(50))
    : query(collection(db, 'plans'), where('isActive', '==', true), limit(50));
  unsubs.push(
    onSnapshot(
      plansQuery,
      (snap) => {
        const list = snap.docs.map((d) => docToPlain<FruitPlan>(d.data()));
        if (list.length > 0 || isAdmin) {
          onPatch({ plans: list });
        }
      },
      wrapSnapshotErr(OperationType.LIST, 'plans')
    )
  );

  // 3. Users (Admin gets full directory; Member gets their own accounts)
  const usersQuery = isAdmin
    ? query(collection(db, 'users'), limit(150))
    : query(collection(db, 'users'), where('ownerUid', '==', uid), limit(10));
  unsubs.push(
    onSnapshot(
      usersQuery,
      (snap) => {
        const list = snap.docs.map((d) =>
          docToPlain<UserAccount & { ownerUid?: string }>(d.data())
        );
        if (list.length > 0 || isAdmin) {
          onPatch({ users: list });
        }
      },
      wrapSnapshotErr(OperationType.LIST, 'users')
    )
  );

  // 4. Team Referrals (Real-time invite & downline tracking across phones)
  const referralsQuery = isAdmin
    ? query(collection(db, 'teamReferrals'), limit(200))
    : query(collection(db, 'teamReferrals'), where('uplineOwnerUids', 'array-contains', uid), limit(100));
  unsubs.push(
    onSnapshot(
      referralsQuery,
      (snap) => {
        onPatch({
          teamReferrals: snap.docs.map((d) => docToPlain<CloudReferralRecord>(d.data())),
        });
      },
      wrapSnapshotErr(OperationType.LIST, 'teamReferrals')
    )
  );

  // 5. Investments
  const invQuery = isAdmin
    ? query(collection(db, 'investments'), limit(150))
    : query(collection(db, 'investments'), where('ownerUid', '==', uid), limit(100));
  unsubs.push(
    onSnapshot(
      invQuery,
      (snap) => {
        onPatch({
          investments: snap.docs.map((d) =>
            docToPlain<UserInvestment & { ownerUid?: string }>(d.data())
          ),
        });
      },
      wrapSnapshotErr(OperationType.LIST, 'investments')
    )
  );

  // 6. Transactions
  const txQuery = isAdmin
    ? query(collection(db, 'transactions'), limit(200))
    : query(collection(db, 'transactions'), where('ownerUid', '==', uid), limit(100));
  unsubs.push(
    onSnapshot(
      txQuery,
      (snap) => {
        onPatch({
          transactions: snap.docs.map((d) =>
            docToPlain<WalletTransaction & { ownerUid?: string }>(d.data())
          ),
        });
      },
      wrapSnapshotErr(OperationType.LIST, 'transactions')
    )
  );

  // 7. Banks
  const banksQuery = isAdmin
    ? query(collection(db, 'banks'), limit(150))
    : query(collection(db, 'banks'), where('ownerUid', '==', uid), limit(10));
  unsubs.push(
    onSnapshot(
      banksQuery,
      (snap) => {
        onPatch({
          banks: snap.docs.map((d) =>
            docToPlain<BankAccount & { ownerUid?: string }>(d.data())
          ),
        });
      },
      wrapSnapshotErr(OperationType.LIST, 'banks')
    )
  );

  // 8. Notifications
  if (isAdmin) {
    unsubs.push(
      onSnapshot(
        query(collection(db, 'notifications'), limit(150)),
        (snap) => {
          onPatch({
            notifications: snap.docs.map((d) =>
              docToPlain<AppNotification & { ownerUid?: string }>(d.data())
            ),
          });
        },
        wrapSnapshotErr(OperationType.LIST, 'notifications')
      )
    );
  } else {
    let personalNotifs: Array<AppNotification & { ownerUid?: string }> = [];
    let broadcastNotifs: Array<AppNotification & { ownerUid?: string }> = [];
    const emitMerged = () => {
      const mergedMap = new Map<string, AppNotification & { ownerUid?: string }>();
      for (const n of [...personalNotifs, ...broadcastNotifs]) {
        mergedMap.set(n.id, n);
      }
      onPatch({ notifications: Array.from(mergedMap.values()) });
    };
    unsubs.push(
      onSnapshot(
        query(collection(db, 'notifications'), where('ownerUid', '==', uid), limit(50)),
        (snap) => {
          personalNotifs = snap.docs.map((d) =>
            docToPlain<AppNotification & { ownerUid?: string }>(d.data())
          );
          emitMerged();
        },
        wrapSnapshotErr(OperationType.LIST, 'notifications')
      )
    );
    unsubs.push(
      onSnapshot(
        query(collection(db, 'notifications'), where('userId', '==', 'all'), limit(30)),
        (snap) => {
          broadcastNotifs = snap.docs.map((d) =>
            docToPlain<AppNotification & { ownerUid?: string }>(d.data())
          );
          emitMerged();
        },
        wrapSnapshotErr(OperationType.LIST, 'notifications')
      )
    );
  }

  // 9. Support Tickets
  const ticketsQuery = isAdmin
    ? query(collection(db, 'supportTickets'), limit(100))
    : query(collection(db, 'supportTickets'), where('ownerUid', '==', uid), limit(30));
  unsubs.push(
    onSnapshot(
      ticketsQuery,
      (snap) => {
        onPatch({
          supportTickets: snap.docs.map((d) =>
            docToPlain<SupportTicket & { ownerUid?: string }>(d.data())
          ),
        });
      },
      wrapSnapshotErr(OperationType.LIST, 'supportTickets')
    )
  );

  // 10. Redemptions
  const redemptionsQuery = isAdmin
    ? query(collection(db, 'redemptions'), limit(150))
    : query(collection(db, 'redemptions'), where('ownerUid', '==', uid), limit(50));
  unsubs.push(
    onSnapshot(
      redemptionsQuery,
      (snap) => {
        onPatch({
          redemptions: snap.docs.map((d) =>
            docToPlain<GiftRedemption & { ownerUid?: string }>(d.data())
          ),
        });
      },
      wrapSnapshotErr(OperationType.LIST, 'redemptions')
    )
  );

  // 11. Admin-only collections (Gift Codes list & Admin Logs)
  if (isAdmin) {
    unsubs.push(
      onSnapshot(
        query(collection(db, 'giftCodes'), limit(100)),
        (snap) => {
          onPatch({
            giftCodes: snap.docs.map((d) => docToPlain<GiftCodeItem>(d.data())),
          });
        },
        wrapSnapshotErr(OperationType.LIST, 'giftCodes')
      )
    );
    unsubs.push(
      onSnapshot(
        query(collection(db, 'adminLogs'), limit(100)),
        (snap) => {
          onPatch({
            adminLogs: snap.docs.map((d) => docToPlain<AdminActivityEntry>(d.data())),
          });
        },
        wrapSnapshotErr(OperationType.LIST, 'adminLogs')
      )
    );
  }

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

export async function refreshCloudPlansOnce(): Promise<FruitPlan[]> {
  const path = 'plans';
  try {
    const snap = await getDocs(query(collection(db, 'plans'), where('isActive', '==', true), limit(50)));
    return snap.docs.map((d) => docToPlain<FruitPlan>(d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}
