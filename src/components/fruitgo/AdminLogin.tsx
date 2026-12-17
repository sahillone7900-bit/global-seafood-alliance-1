import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Cloud, Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react';

interface AdminLoginProps {
  expectedUsername: string;
  expectedPassword: string;
  brandName: string;
  cloudEmail?: string | null;
  isCloudAdmin?: boolean;
  onGoogleCloudSignIn?: () => Promise<boolean>;
  onAuthenticated: () => void;
  onBackToUserApp: () => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({
  expectedUsername,
  expectedPassword,
  brandName,
  cloudEmail,
  isCloudAdmin,
  onGoogleCloudSignIn,
  onAuthenticated,
  onBackToUserApp,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [cloudBusy, setCloudBusy] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      username.trim().toLowerCase() === expectedUsername.trim().toLowerCase() &&
      password === expectedPassword
    ) {
      setError('');
      onAuthenticated();
    } else {
      setError('Invalid admin username or password.');
    }
  };

  const handleGoogleAdmin = async () => {
    if (!onGoogleCloudSignIn) return;
    setCloudBusy(true);
    setError('');
    try {
      const ok = await onGoogleCloudSignIn();
      if (!ok) {
        setError('Google sign-in could not verify Admin cloud access.');
      }
    } finally {
      setCloudBusy(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-slate-950 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden">
        <div
          className="px-6 py-7 text-white text-center"
          style={{
            background: 'linear-gradient(135deg, #1e293b 0%, #7f0d20 55%, #4a0413 100%)',
          }}
        >
          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 mx-auto flex items-center justify-center mb-3">
            <ShieldCheck className="w-6 h-6 text-amber-300" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">{brandName} Admin Panel</h1>
          <p className="text-xs text-white/80 mt-1">
            Separate Admin Console · Sign in with your Admin credentials
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          {onGoogleCloudSignIn && (
            <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <Cloud className="w-4 h-4 text-sky-600" />
                  <span>Firebase Cloud Sync</span>
                </div>
                {isCloudAdmin ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3" />
                    Verified Admin
                  </span>
                ) : cloudEmail ? (
                  <span className="text-[11px] font-medium text-amber-700 truncate max-w-[160px]">
                    {cloudEmail}
                  </span>
                ) : null}
              </div>
              <button
                type="button"
                disabled={cloudBusy}
                onClick={handleGoogleAdmin}
                className="w-full h-10 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
              >
                <Cloud className="w-3.5 h-3.5 text-sky-600" />
                {cloudBusy
                  ? 'Connecting...'
                  : isCloudAdmin
                    ? 'Enter Cloud Admin Panel (Verified)'
                    : 'Connect Admin Google Cloud Sync'}
              </button>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Admin Username
            </label>
            <div className="h-11 px-3.5 rounded-xl border border-slate-300 flex items-center gap-2.5 bg-white focus-within:border-rose-700">
              <User className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter admin username"
                required
                autoComplete="username"
                className="w-full text-sm focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Admin Password
            </label>
            <div className="h-11 px-3.5 rounded-xl border border-slate-300 flex items-center gap-2.5 bg-white focus-within:border-rose-700">
              <Lock className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                required
                autoComplete="current-password"
                className="w-full text-sm focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Toggle admin password visibility"
              >
                {showPass ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-full text-sm font-semibold text-white shadow-md cursor-pointer"
            style={{
              background: 'linear-gradient(90deg, #dc2626 0%, #4a0413 100%)',
            }}
          >
            Login to Admin Panel
          </button>

          <p className="text-[11px] text-center text-slate-500">
            Authorized Admin access only. Credentials can be updated inside Admin Settings.
          </p>

          <button
            type="button"
            onClick={onBackToUserApp}
            className="w-full h-10 rounded-full border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to User Panel
          </button>
        </form>
      </div>
    </div>
  );
};
