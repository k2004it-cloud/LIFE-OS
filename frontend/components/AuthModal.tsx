import React, { useState } from 'react';
import { LockKeyhole, Sparkles, UserPlus } from 'lucide-react';
import type { RegistrationResult } from '../api';
import { LifeProfile } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (name: string, email: string, password: string, profile: LifeProfile) => Promise<RegistrationResult>;
}

const emptyProfile: LifeProfile = {
  ageRange: '',
  role: '',
  primaryGoal: '',
  biggestChallenge: '',
  dailyRhythm: '',
  supportAreas: [],
  preferredCheckIn: '',
  onboardingComplete: true,
};

const confirmationNotice = 'Account created successfully. Email confirmation is required before signing in. If SMTP is not configured, you will not receive the confirmation email. Configure SMTP or disable email confirmation in Supabase Auth settings, then sign in.';

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onLogin, onRegister }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [step, setStep] = useState<'account' | 'profile'>('account');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profile, setProfile] = useState<LifeProfile>(emptyProfile);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'register') {
        if (step === 'account') {
          setStep('profile');
          setBusy(false);
          return;
        }
        const result = await onRegister(name, email, password, profile);
        if (result.kind === 'confirmation-required') {
          setRegistrationComplete(true);
          setNotice(confirmationNotice);
        }
      } else {
        await onLogin(email, password);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to continue.');
    } finally {
      setBusy(false);
    }
  };

  const toggleSupportArea = (area: string) => {
    setProfile((current) => ({
      ...current,
      supportAreas: current.supportAreas.includes(area)
        ? current.supportAreas.filter((item) => item !== area)
        : [...current.supportAreas, area],
    }));
  };

  const skipProfile = async () => {
    setBusy(true);
    setError('');
    try {
      const result = await onRegister(name, email, password, { ...emptyProfile, onboardingComplete: false });
      if (result.kind === 'confirmation-required') {
        setRegistrationComplete(true);
        setNotice(confirmationNotice);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to create your account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm" role="presentation">
      <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
            {mode === 'login' ? <LockKeyhole size={21} /> : step === 'profile' ? <Sparkles size={21} /> : <UserPlus size={21} />}
          </div>
          <div>
            <h2 id="auth-title" className="text-lg font-black text-slate-900">
              {mode === 'login' ? 'Welcome to LifeOS' : step === 'account' ? 'Create your LifeOS account' : `Nice to meet you, ${name || 'friend'}`}
            </h2>
            <p className="text-xs text-slate-500">
              {mode === 'register' && step === 'profile'
                  ? 'Optional questions to personalize your experience; you can update them later in Settings.'
                : 'Secure access to your personal workspace'}
            </p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-3">
          {mode === 'register' && step === 'profile' ? (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="text-xs font-bold text-slate-600">
                  Age range
                  <select value={profile.ageRange} onChange={(event) => setProfile({ ...profile, ageRange: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm">
                    <option value="">Prefer not to say</option>
                    <option>Under 18</option>
                    <option>18-24</option>
                    <option>25-34</option>
                    <option>35-44</option>
                    <option>45-54</option>
                    <option>55+</option>
                  </select>
                </label>
                <label className="text-xs font-bold text-slate-600">
                  Your role
                  <select value={profile.role} onChange={(event) => setProfile({ ...profile, role: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm">
                    <option value="">Choose one</option>
                    <option>Student</option>
                    <option>Employee</option>
                    <option>Self-employed</option>
                    <option>Business owner</option>
                    <option>Parent or caregiver</option>
                    <option>Retired or exploring</option>
                    <option>Other</option>
                  </select>
                </label>
              </div>
              <label className="block text-xs font-bold text-slate-600">
                What is the main goal you want to improve?
                <input value={profile.primaryGoal} onChange={(event) => setProfile({ ...profile, primaryGoal: event.target.value })} placeholder="For example: finish my degree, save money, or feel more focused" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
              </label>
              <label className="block text-xs font-bold text-slate-600">
                What is your biggest challenge right now?
                <textarea value={profile.biggestChallenge} onChange={(event) => setProfile({ ...profile, biggestChallenge: event.target.value })} placeholder="Share only what you are comfortable sharing" rows={2} className="mt-1 w-full resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
              </label>
              <div>
                <span className="text-xs font-bold text-slate-600">Areas LifeOS can support</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {['Time management', 'Focus', 'Wellbeing', 'Money', 'Study', 'Career', 'Relationships'].map((area) => (
                    <button key={area} type="button" onClick={() => toggleSupportArea(area)} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${profile.supportAreas.includes(area) ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600'}`}>
                      {area}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="text-xs font-bold text-slate-600">
                  Typical day
                  <select value={profile.dailyRhythm} onChange={(event) => setProfile({ ...profile, dailyRhythm: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm">
                    <option value="">Choose one</option>
                    <option>Mostly mornings</option>
                    <option>Mostly afternoons</option>
                    <option>Mostly evenings</option>
                    <option>Varies each day</option>
                  </select>
                </label>
                <label className="text-xs font-bold text-slate-600">
                  Preferred check-in
                  <select value={profile.preferredCheckIn} onChange={(event) => setProfile({ ...profile, preferredCheckIn: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm">
                    <option value="">Choose one</option>
                    <option>Daily</option>
                    <option>Every few days</option>
                    <option>Weekly</option>
                  </select>
                </label>
              </div>
            </>
          ) : (
            <>
              {mode === 'register' && (
                <label className="block text-xs font-bold text-slate-600">
                  Name
                  <input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required />
                </label>
              )}
              <label className="block text-xs font-bold text-slate-600">
                Email
                <input type="email" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
              </label>
              <label className="block text-xs font-bold text-slate-600">
                Password
                <input type="password" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} required />
              </label>
            </>
          )}

          {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}
          {notice && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">{notice}</p>}
          <button type="submit" disabled={busy || registrationComplete} className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">
            {busy ? 'Please wait...' : registrationComplete ? 'Account created' : mode === 'login' ? 'Sign in' : step === 'account' ? 'Continue to personal questions' : 'Finish setup'}
          </button>
        </form>

        {registrationComplete ? (
          <button type="button" className="mt-4 w-full text-center text-xs font-bold text-blue-600" onClick={() => { setMode('login'); setStep('account'); setError(''); setNotice(''); setRegistrationComplete(false); }}>
            Back to sign in
          </button>
        ) : mode === 'register' && step === 'profile' ? (
          <button type="button" disabled={busy} className="mt-3 w-full text-center text-xs font-bold text-slate-500 disabled:opacity-50" onClick={() => void skipProfile()}>
            Skip for now
          </button>
        ) : (
          <button type="button" className="mt-4 w-full text-center text-xs font-bold text-blue-600" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setStep('account'); setError(''); setNotice(''); setRegistrationComplete(false); }}>
            {mode === 'login' ? 'New here? Create an account' : 'Already have an account? Sign in'}
          </button>
        )}
      </div>
    </div>
  );
};
