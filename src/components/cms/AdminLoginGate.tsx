import { FormEvent, useState } from 'react';
import { ArrowLeft, LockKeyhole, ShieldCheck } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site.config';
import { AdminUser } from '../../data/types';
import { BackendMode, loginAdmin, setupPreviewAdmin } from '../../utils/api';

interface AdminLoginGateProps {
  authMode: BackendMode;
  previewClaimed: boolean;
  apiReachable?: boolean;
  onAuthenticated: (token: string, user: AdminUser, mode: BackendMode) => void;
  onBackToPortal: () => void;
}

export function AdminLoginGate({
  authMode,
  previewClaimed,
  apiReachable = true,
  onAuthenticated,
  onBackToPortal,
}: AdminLoginGateProps) {
  const isFirstRunSetup =
    apiReachable && (authMode === 'mongodb' || authMode === 'preview') && !previewClaimed;
  const [displayName, setDisplayName] = useState('Gramsevak (Admin)');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = isFirstRunSetup
        ? await setupPreviewAdmin(email.trim(), password, displayName.trim())
        : await loginAdmin(email.trim(), password);
      onAuthenticated(res.token, res.user, res.mode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-light-background flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-light-surface border border-light-outline-variant rounded-[16px] overflow-hidden shadow-md">
        <div className="bg-light-primary text-light-on-primary px-6 py-6 border-b-4 border-accent flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 rounded-[10px] bg-accent text-on-accent flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-headline text-[20px] font-bold">
            {SITE_CONFIG.admin.title}
          </h1>
          <p className="text-[12px] text-light-primary-container">
            {isFirstRunSetup
              ? authMode === 'mongodb'
                ? 'Create your administrator login for MongoDB Atlas'
                : 'Create your administrator password for this preview session'
              : `Authorized Gram Panchayat Staff Sign-In • ${SITE_CONFIG.admin.subtitleMr}`}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
          {error && (
            <div className="p-3 rounded-[8px] bg-light-error-container text-on-error-container text-[13px]">
              {error}
            </div>
          )}

          {!apiReachable && (
            <div className="p-3.5 rounded-[8px] bg-light-error-container text-on-error-container text-[12px] leading-relaxed">
              Unable to reach the backend API (<span className="font-mono">/api/auth/status</span>).
              Make sure this deployment includes the <span className="font-mono">api/index.ts</span>{' '}
              serverless function and <span className="font-mono">vercel.json</span>, then redeploy.
            </div>
          )}

          {isFirstRunSetup && (
            <div className="p-3.5 rounded-[8px] bg-light-primary-container border border-light-outline-variant text-[12px] text-light-on-primary-container leading-relaxed">
              {authMode === 'mongodb' ? (
                <>
                  MongoDB Atlas is connected. Set your first administrator email and password below
                  to secure the CMS (stored as a salted password hash in MongoDB).
                </>
              ) : (
                <>
                  Database credentials are not configured yet in your hosting environment variables
                  (e.g. Vercel Project Settings → Environment Variables or Settings → Secrets). Set
                  an admin login below for preview mode, or add{' '}
                  <span className="font-mono">MONGODB_URI</span> (recommended) or{' '}
                  <span className="font-mono">SUPABASE_URL</span> &amp;{' '}
                  <span className="font-mono">SUPABASE_ANON_KEY</span> to save records permanently.
                </>
              )}
            </div>
          )}

          {isFirstRunSetup && (
            <label className="flex flex-col gap-1 text-[12px] font-semibold text-light-primary">
              Display Name
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="px-3.5 py-2 rounded-[8px] border border-light-outline-variant text-[14px] font-normal text-light-on-surface"
              />
            </label>
          )}

          <label className="flex flex-col gap-1 text-[12px] font-semibold text-light-primary">
            Admin Email
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={SITE_CONFIG.admin.emailPlaceholder}
              className="px-3.5 py-2 rounded-[8px] border border-light-outline-variant text-[14px] font-normal text-light-on-surface"
            />
          </label>

          <label className="flex flex-col gap-1 text-[12px] font-semibold text-light-primary">
            Password
            <input
              type="password"
              required
              minLength={6}
              autoComplete={isFirstRunSetup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="px-3.5 py-2 rounded-[8px] border border-light-outline-variant text-[14px] font-normal text-light-on-surface"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            <LockKeyhole className="w-4 h-4" aria-hidden="true" />
            <span>
              {submitting
                ? 'Verifying...'
                : isFirstRunSetup
                ? 'Create Admin Login'
                : 'Sign In'}
            </span>
          </button>

          <button
            type="button"
            onClick={onBackToPortal}
            className="inline-flex items-center justify-center gap-1.5 text-[13px] font-semibold text-light-secondary hover:underline cursor-pointer pt-1"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Return to Public Portal</span>
          </button>
        </form>
      </div>
    </div>
  );
}
