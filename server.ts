import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';

interface OtpRecord {
  salt: string;
  hashHex: string;
  expiresAt: number;
  cooldownUntil: number;
  attempts: number;
  sendCount: number;
  windowStart: number;
}

type SmsProvider = 'fast2sms' | 'msg91' | 'twilio' | 'preview';

const PORT = Number(process.env.PORT) || 3000;
const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_SENDS_PER_WINDOW = 5;
const MAX_VERIFY_ATTEMPTS = 5;

const SERVER_OTP_SECRET =
  process.env.OTP_HMAC_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const otpStore = new Map<string, OtpRecord>();

// Periodic cleanup of expired OTP entries
setInterval(() => {
  const now = Date.now();
  for (const [phone, rec] of otpStore.entries()) {
    if (now > rec.expiresAt && now - rec.windowStart > RATE_WINDOW_MS) {
      otpStore.delete(phone);
    }
  }
}, 5 * 60 * 1000).unref();

function normalizeIndianPhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let digits = raw.replace(/\D+/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  if (!/^\d{10}$/.test(digits)) return null;
  return digits;
}

function hashOtp(phone: string, salt: string, code: string): string {
  return crypto
    .createHmac('sha256', SERVER_OTP_SECRET)
    .update(`${phone}:${salt}:${code}`)
    .digest('hex');
}

function timingSafeHexEqual(aHex: string, bHex: string): boolean {
  const a = Buffer.from(aHex, 'hex');
  const b = Buffer.from(bHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function detectSmsProvider(): SmsProvider {
  if (process.env.FAST2SMS_API_KEY?.trim()) return 'fast2sms';
  if (process.env.MSG91_AUTH_KEY?.trim() && process.env.MSG91_TEMPLATE_ID?.trim()) return 'msg91';
  if (
    process.env.TWILIO_ACCOUNT_SID?.trim() &&
    process.env.TWILIO_AUTH_TOKEN?.trim() &&
    process.env.TWILIO_FROM_NUMBER?.trim()
  ) {
    return 'twilio';
  }
  return 'preview';
}

async function dispatchRealSms(phone: string, otp: string): Promise<{ provider: SmsProvider }> {
  const provider = detectSmsProvider();

  if (provider === 'fast2sms') {
    const apiKey = process.env.FAST2SMS_API_KEY!.trim();
    const route = (process.env.FAST2SMS_ROUTE?.trim() || 'otp').toLowerCase();
    const payload: Record<string, string> = {
      numbers: phone,
    };

    if (route === 'dlt' && process.env.FAST2SMS_TEMPLATE_ID?.trim()) {
      payload.route = 'dlt';
      payload.sender_id = process.env.FAST2SMS_SENDER_ID?.trim() || 'TXTIND';
      payload.message = process.env.FAST2SMS_TEMPLATE_ID.trim();
      payload.variables_values = otp;
    } else if (route === 'q') {
      payload.route = 'q';
      payload.message = `Your Global-Seafood-Alliance verification OTP is ${otp}. Valid for 5 minutes.`;
    } else {
      payload.route = 'otp';
      payload.variables_values = otp;
    }

    const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        authorization: apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = (await res.json().catch(() => ({}))) as { return?: boolean; message?: unknown };
    if (!res.ok || data.return === false) {
      const msg = Array.isArray(data.message)
        ? data.message.join(', ')
        : typeof data.message === 'string'
        ? data.message
        : `Fast2SMS HTTP ${res.status}`;
      throw new Error(msg);
    }
    return { provider: 'fast2sms' };
  }

  if (provider === 'msg91') {
    const authKey = process.env.MSG91_AUTH_KEY!.trim();
    const templateId = process.env.MSG91_TEMPLATE_ID!.trim();
    const res = await fetch('https://control.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: {
        authkey: authKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        template_id: templateId,
        mobile: `91${phone}`,
        otp,
        otp_expiry: 5,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { type?: string; message?: string };
    if (!res.ok || data.type === 'error') {
      throw new Error(data.message || `MSG91 HTTP ${res.status}`);
    }
    return { provider: 'msg91' };
  }

  if (provider === 'twilio') {
    const sid = process.env.TWILIO_ACCOUNT_SID!.trim();
    const token = process.env.TWILIO_AUTH_TOKEN!.trim();
    const from = process.env.TWILIO_FROM_NUMBER!.trim();
    const body = new URLSearchParams({
      To: `+91${phone}`,
      From: from,
      Body: `Your Global-Seafood-Alliance verification OTP is ${otp}. Valid for 5 minutes.`,
    });

    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { message?: string };
      throw new Error(errData.message || `Twilio HTTP ${res.status}`);
    }
    return { provider: 'twilio' };
  }

  return { provider: 'preview' };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/otp/status', (_req: Request, res: Response) => {
    const provider = detectSmsProvider();
    res.json({
      configured: provider !== 'preview',
      provider,
    });
  });

  app.post('/api/otp/send', async (req: Request, res: Response) => {
    const phone = normalizeIndianPhone(req.body?.phone);
    if (!phone) {
      res.status(400).json({ ok: false, error: 'Please enter a valid 10-digit mobile number.' });
      return;
    }

    const now = Date.now();
    const existing = otpStore.get(phone);
    if (existing) {
      if (now < existing.cooldownUntil) {
        const waitSec = Math.max(1, Math.ceil((existing.cooldownUntil - now) / 1000));
        res.status(429).json({
          ok: false,
          error: `Please wait ${waitSec}s before requesting another OTP.`,
          resendInSeconds: waitSec,
        });
        return;
      }
      if (now - existing.windowStart < RATE_WINDOW_MS && existing.sendCount >= MAX_SENDS_PER_WINDOW) {
        res.status(429).json({
          ok: false,
          error: 'Too many OTP requests for this number. Please try again after 15 minutes.',
        });
        return;
      }
    }

    const provider = detectSmsProvider();
    const otp = crypto.randomInt(100000, 1000000).toString();
    const salt = crypto.randomBytes(16).toString('hex');
    const hashHex = hashOtp(phone, salt, otp);

    const windowStart =
      existing && now - existing.windowStart < RATE_WINDOW_MS ? existing.windowStart : now;
    const sendCount =
      existing && now - existing.windowStart < RATE_WINDOW_MS ? existing.sendCount + 1 : 1;

    try {
      const sentProvider = 'preview';

      otpStore.set(phone, {
        salt,
        hashHex,
        expiresAt: now + OTP_TTL_MS,
        cooldownUntil: now + RESEND_COOLDOWN_MS,
        attempts: 0,
        sendCount,
        windowStart,
      });

      res.json({
        ok: true,
        mode: 'preview_fallback',
        provider: 'preview',
        expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
        resendInSeconds: Math.floor(RESEND_COOLDOWN_MS / 1000),
        previewOtp: otp,
        message: `Test OTP generated for +91 ${phone}.`,
      });
      return;
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'SMS gateway error';
      console.error('[OTP SMS Send Error]:', reason);
      res.status(502).json({
        ok: false,
        error: `Could not deliver SMS OTP (${reason}). Please verify SMS gateway settings.`,
      });
    }
  });

  app.post('/api/otp/verify', (req: Request, res: Response) => {
    const phone = normalizeIndianPhone(req.body?.phone);
    const code = typeof req.body?.code === 'string' ? req.body.code.replace(/\D+/g, '') : '';

    if (!phone || !/^\d{6}$/.test(code)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid 6-digit SMS OTP code.' });
      return;
    }

    const record = otpStore.get(phone);
    if (!record) {
      res.status(400).json({ ok: false, error: 'OTP not found or already used. Please request a new code.' });
      return;
    }

    const now = Date.now();
    if (now > record.expiresAt) {
      otpStore.delete(phone);
      res.status(400).json({ ok: false, error: 'OTP expired. Please click Resend Code.' });
      return;
    }

    if (record.attempts >= MAX_VERIFY_ATTEMPTS) {
      otpStore.delete(phone);
      res.status(429).json({ ok: false, error: 'Too many invalid attempts. Please request a new OTP.' });
      return;
    }

    const candidateHex = hashOtp(phone, record.salt, code);
    const matched = timingSafeHexEqual(candidateHex, record.hashHex);

    if (!matched) {
      record.attempts += 1;
      if (record.attempts >= MAX_VERIFY_ATTEMPTS) {
        otpStore.delete(phone);
        res.status(429).json({ ok: false, error: 'Too many invalid attempts. Please request a new OTP.' });
        return;
      }
      res.status(400).json({
        ok: false,
        error: `Invalid 6-digit SMS code. ${MAX_VERIFY_ATTEMPTS - record.attempts} attempts remaining.`,
      });
      return;
    }

    otpStore.delete(phone);
    const verificationToken = crypto
      .createHmac('sha256', SERVER_OTP_SECRET)
      .update(`verified:${phone}:${now}`)
      .digest('hex');

    res.json({
      ok: true,
      verified: true,
      verificationToken,
    });
  });

  // =========================================================
  // Central Persistent State for Multi-Device Real-Time Sync
  // =========================================================
  const DATA_DIR = path.resolve(process.cwd(), 'data');
  const STATE_FILE = path.join(DATA_DIR, 'app_state.json');
  const SEED_FILE = path.join(DATA_DIR, 'default_seed.json');

  interface PlatformAppState {
    users: any[];
    plans: any[];
    investments: any[];
    transactions: any[];
    banks: any[];
    giftCodes: any[];
    redemptions: any[];
    notifications: any[];
    teamMembers: any[];
    settings: any;
    adminLogs: any[];
    supportTickets: any[];
  }

  function loadPlatformState(): PlatformAppState {
    try {
      if (fs.existsSync(STATE_FILE)) {
        const content = fs.readFileSync(STATE_FILE, 'utf-8');
        const parsed = JSON.parse(content);
        if (parsed && Array.isArray(parsed.users)) {
          return parsed;
        }
      }
    } catch (err) {
      console.error('[loadPlatformState] Error reading STATE_FILE:', err);
    }

    try {
      if (fs.existsSync(SEED_FILE)) {
        const seedContent = fs.readFileSync(SEED_FILE, 'utf-8');
        const parsedSeed = JSON.parse(seedContent);
        if (parsedSeed && Array.isArray(parsedSeed.users)) {
          return parsedSeed;
        }
      }
    } catch (err) {
      console.error('[loadPlatformState] Error reading SEED_FILE:', err);
    }

    return {
      users: [],
      plans: [],
      investments: [],
      transactions: [],
      banks: [],
      giftCodes: [],
      redemptions: [],
      notifications: [],
      teamMembers: [],
      settings: {},
      adminLogs: [],
      supportTickets: [],
    };
  }

  const platformState: PlatformAppState = loadPlatformState();

  let saveScheduled = false;
  function savePlatformState() {
    if (saveScheduled) return;
    saveScheduled = true;
    setTimeout(() => {
      saveScheduled = false;
      try {
        if (!fs.existsSync(DATA_DIR)) {
          fs.mkdirSync(DATA_DIR, { recursive: true });
        }
        fs.writeFileSync(STATE_FILE, JSON.stringify(platformState, null, 2), 'utf-8');
      } catch (err) {
        console.error('[savePlatformState] Error writing STATE_FILE:', err);
      }
    }, 80);
  }

  app.get('/api/platform/state', (_req: Request, res: Response) => {
    res.json({ ok: true, data: platformState });
  });

  app.post('/api/users/register', (req: Request, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const phone = normalizeIndianPhone(req.body?.phone);
    const password = typeof req.body?.password === 'string' ? req.body.password : '1234';
    const inviteCode = typeof req.body?.inviteCode === 'string' ? req.body.inviteCode.trim() : '';

    if (!name) {
      res.status(400).json({ ok: false, error: 'Please enter your full name.' });
      return;
    }
    if (!phone) {
      res.status(400).json({ ok: false, error: 'Please enter a valid 10-digit mobile number.' });
      return;
    }

    const existing = platformState.users.find(
      (u) => typeof u.phone === 'string' && u.phone.replace(/\D+/g, '') === phone
    );
    if (existing) {
      res.status(400).json({ ok: false, error: 'This mobile number is already registered' });
      return;
    }

    const normCode = inviteCode.trim().toUpperCase();
    const cleanNormDigits = normCode.replace(/\D+/g, '');
    const sponsor = platformState.users.find(
      (u) =>
        (u.inviteCode && u.inviteCode.toUpperCase() === normCode) ||
        (u.userCode && u.userCode.toUpperCase() === normCode) ||
        (u.id && u.id.toUpperCase() === normCode) ||
        (cleanNormDigits.length === 10 && typeof u.phone === 'string' && u.phone.replace(/\D+/g, '') === cleanNormDigits)
    );

    const newUser = {
      id: `usr_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      userCode: `PB${Math.floor(100000 + Math.random() * 900000)}`,
      name,
      displayName: name,
      phone,
      password,
      city: '',
      inviteCode: `FRUIT${Math.floor(100 + Math.random() * 900)}`,
      referredBy: sponsor ? sponsor.id : normCode || undefined,
      rechargeBalance: 0,
      withdrawableBalance: 0,
      todayIncome: 0,
      todayIncomeDate: new Date().toISOString().slice(0, 10),
      teamIncome: 0,
      totalIncome: 0,
      totalDeposits: 0,
      totalBankPayouts: 0,
      firstPlanBonusClaimed: false,
      pushNotifications: true,
      smsNotifications: false,
      language: 'English',
      role: 'user',
      createdAt: new Date().toISOString().slice(0, 10),
    };

    platformState.users.unshift(newUser);
    savePlatformState();

    res.json({ ok: true, user: newUser });
  });

  app.post('/api/platform/mutate', (req: Request, res: Response) => {
    const { type, payload } = req.body || {};
    if (!type) {
      res.status(400).json({ ok: false, error: 'Missing mutation type' });
      return;
    }

    switch (type) {
      case 'update_user': {
        const { id, updates } = payload || {};
        const idx = platformState.users.findIndex((u) => u.id === id);
        if (idx >= 0 && updates) {
          platformState.users[idx] = { ...platformState.users[idx], ...updates };
          savePlatformState();
        }
        break;
      }
      case 'add_transaction': {
        if (payload && payload.id) {
          platformState.transactions.unshift(payload);
          savePlatformState();
        }
        break;
      }
      case 'update_transaction': {
        const { id, updates } = payload || {};
        const idx = platformState.transactions.findIndex((t) => t.id === id);
        if (idx >= 0 && updates) {
          platformState.transactions[idx] = { ...platformState.transactions[idx], ...updates };
          savePlatformState();
        }
        break;
      }
      case 'add_investment': {
        if (payload && payload.id) {
          platformState.investments.unshift(payload);
          savePlatformState();
        }
        break;
      }
      case 'update_investment': {
        const { id, updates } = payload || {};
        const idx = platformState.investments.findIndex((i) => i.id === id);
        if (idx >= 0 && updates) {
          platformState.investments[idx] = { ...platformState.investments[idx], ...updates };
          savePlatformState();
        }
        break;
      }
      case 'add_bank': {
        if (payload && payload.id) {
          platformState.banks.unshift(payload);
          savePlatformState();
        }
        break;
      }
      case 'delete_bank': {
        const { id } = payload || {};
        if (id) {
          platformState.banks = platformState.banks.filter((b) => b.id !== id);
          savePlatformState();
        }
        break;
      }
      case 'update_settings': {
        if (payload) {
          platformState.settings = { ...platformState.settings, ...payload };
          savePlatformState();
        }
        break;
      }
      case 'add_support_ticket': {
        if (payload && payload.id) {
          platformState.supportTickets.unshift(payload);
          savePlatformState();
        }
        break;
      }
      case 'update_support_ticket': {
        const { id, updates } = payload || {};
        const idx = platformState.supportTickets.findIndex((t) => t.id === id);
        if (idx >= 0 && updates) {
          platformState.supportTickets[idx] = { ...platformState.supportTickets[idx], ...updates };
          savePlatformState();
        }
        break;
      }
      case 'add_admin_log': {
        if (payload && payload.id) {
          platformState.adminLogs.unshift(payload);
          savePlatformState();
        }
        break;
      }
      case 'bulk_sync_users': {
        if (Array.isArray(payload)) {
          const map = new Map<string, any>();
          for (const u of platformState.users) map.set(u.id, u);
          for (const u of payload) map.set(u.id, { ...(map.get(u.id) || {}), ...u });
          platformState.users = Array.from(map.values());
          savePlatformState();
        }
        break;
      }
      default:
        break;
    }

    res.json({ ok: true });
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
  }

  if (process.env.NODE_ENV !== 'production' && !fs.existsSync(path.join(distDir, 'index.html'))) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.get('*', (req: Request, res: Response) => {
    if (req.path.startsWith('/api/')) {
      res.status(404).json({ ok: false, error: 'API route not found.' });
      return;
    }
    const indexFile = path.join(distDir, 'index.html');
    if (fs.existsSync(indexFile)) {
      res.sendFile(indexFile);
    } else {
      res.status(404).send('Build output not found. Please run npm run build.');
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
