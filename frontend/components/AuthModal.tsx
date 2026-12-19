import React, { useState } from 'react';
import type { RegistrationResult } from '../api';
import { LifeProfile } from '../types';
import { LifeOSLogo } from './LifeOSLogo';

interface AuthModalProps {
  isOpen: boolean;
  sessionNotice?: string;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (name: string, email: string, password: string, profile: LifeProfile) => Promise<RegistrationResult>;
  recoveryMode?: boolean;
  onRequestPasswordReset: (email: string) => Promise<void>;
  onUpdatePassword: (password: string) => Promise<void>;
  onPasswordRecoveryComplete: () => void;
}

const emptyProfile: LifeProfile = {
  ageRange: '',
  role: '',
  primaryGoal: '',
  biggestChallenge: '',
  dailyRhythm: '',
  supportAreas: [],
  preferredCheckIn: '',
  onboardingComplete: false,
};

const createdNotice = 'Account created successfully. Sign in below with your email and password.';
const confirmationRequiredMessage = 'Supabase still requires email confirmation. Disable Confirm email under Authentication > Providers > Email to use signup without SMTP, then sign in.';

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, sessionNotice = '', onLogin, onRegister, recoveryMode = false, onRequestPasswordReset, onUpdatePassword, onPasswordRecoveryComplete }) => {
  const [mode, setMode] = useState<'login' | 'register' | 'reset-request' | 'set-password'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  React.useEffect(() => {
    if (recoveryMode) {
      setMode('set-password');
      setError('');
      setNotice('');
    }
  }, [recoveryMode]);

  const showSignInAfterRegistration = (result: RegistrationResult) => {
    setMode('login');
    setPassword('');
    if (result.kind === 'created') {
      setError('');
      setNotice(createdNotice);
    } else {
      setError(confirmationRequiredMessage);
      setNotice('');
    }
  };

  if (!isOpen) return null;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (mode === 'register') {
        const result = await onRegister(name, email, password, emptyProfile);
        showSignInAfterRegistration(result);
      } else if (mode === 'reset-request') {
        await onRequestPasswordReset(email);
        setNotice('If an account uses that email, password reset instructions have been sent.');
      } else if (mode === 'set-password') {
        await onUpdatePassword(password);
        setPassword('');
        setMode('login');
        onPasswordRecoveryComplete();
        setNotice('Your password has been updated. You can now sign in.');
      } else {
        await onLogin(email, password);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to continue.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm" role="presentation">
      <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <div className="mb-6 flex items-center gap-3">
          <LifeOSLogo size={44} className="rounded-xl shadow-sm" />
          <div>
            <h2 id="auth-title" className="text-lg font-black text-slate-900">
              {mode === 'set-password' ? 'Set a new password' : mode === 'reset-request' ? 'Reset your password' : mode === 'login' ? 'Welcome to LifeOS' : 'Create your LifeOS account'}
            </h2>
            <p className="text-xs text-slate-500">
              {mode === 'set-password' ? 'Choose a new password for your LifeOS account.' : mode === 'reset-request' ? 'We will email a secure password reset link if the address has an account.' : mode === 'register' ? 'Create an account with your name, email, and password.' : 'Secure access to your personal workspace'}
            </p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-3">
          {mode === 'register' && (
            <label className="block text-xs font-bold text-slate-600">
              Name
              <input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required />
            </label>
          )}
          {mode !== 'set-password' && <label className="block text-xs font-bold text-slate-600">
            Email
            <input type="email" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
          </label>}
          {mode !== 'reset-request' && <label className="block text-xs font-bold text-slate-600">{mode === 'set-password' ? 'New password' : 'Password'}<input type="password" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} required /></label>}

          {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}
          {(notice || sessionNotice) && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">{notice || sessionNotice}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">
            {busy ? 'Please wait...' : mode === 'set-password' ? 'Save new password' : mode === 'reset-request' ? 'Send reset link' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        {mode === 'login' && <button type="button" className="mt-3 w-full text-center text-xs font-bold text-blue-600" onClick={() => { setMode('reset-request'); setError(''); setNotice(''); }}>Forgot your password?</button>}
        {!recoveryMode && mode !== 'set-password' && <button type="button" className="mt-4 w-full text-center text-xs font-bold text-blue-600" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); setNotice(''); }}>{mode === 'login' ? 'New here? Create an account' : 'Back to sign in'}</button>}
        <p className="mt-5 text-center text-sm text-slate-500">
          © {new Date().getFullYear()} Nextmind Technologies. All rights reserved.
        </p>
      </div>
    </div>
  );
};
