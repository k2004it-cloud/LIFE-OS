import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import {
  INITIAL_EVENTS,
  INITIAL_FINANCE,
  INITIAL_GOALS,
  INITIAL_HABITS,
  INITIAL_TASKS,
} from './data/mockData';
import { LifeProfile } from './types';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export type RegistrationResult =
  | { kind: 'created' }
  | { kind: 'confirmation-required' };

function getClient(): SupabaseClient {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error('Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.');
  }
  return createClient(url, anonKey, {
    auth: {
      autoRefreshToken: true,
      detectSessionInUrl: true,
      persistSession: true,
    },
  });
}

function mapUser(user: User): AuthUser {
  return {
    id: user.id,
    email: user.email ?? '',
    name: String(user.user_metadata.name ?? user.email ?? 'LifeOS user'),
  };
}

export function getStoredAuth(): Promise<{ token: string; user: AuthUser } | null> {
  return (async () => {
    const client = getClient();
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    const session = data.session;
    return session ? { token: session.access_token, user: mapUser(session.user) } : null;
  })();
}

export async function register(
  name: string,
  email: string,
  password: string,
  profile?: LifeProfile,
): Promise<RegistrationResult> {
  const client = getClient();
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { data: { name, lifeos_profile: profile } },
  });
  if (error?.code === 'over_email_send_rate_limit') {
    throw new Error('Supabase temporarily blocked signup because its email sending limit was reached. Wait before retrying, configure custom SMTP in Supabase Auth settings, or disable email confirmation if you do not need it.');
  }
  if (error) throw error;
  if (!data.user) throw new Error('Account was created, but Supabase did not return the account details.');
  if (!data.session) return { kind: 'confirmation-required' };
  const { error: signOutError } = await client.auth.signOut({ scope: 'local' });
  if (signOutError) throw signOutError;
  return { kind: 'created' };
}

export async function login(email: string, password: string) {
  const { data, error } = await getClient().auth.signInWithPassword({ email, password });
  if (error) throw error;
  return { token: data.session.access_token, user: mapUser(data.user) };
}

export async function logout(_token: string) {
  const { error } = await getClient().auth.signOut();
  if (error) throw error;
}

async function getCurrentSession() {
  const { data, error } = await getClient().auth.getSession();
  if (error) throw error;
  if (!data.session) throw new Error('Your session has expired. Please sign in again.');
  return data.session;
}

export async function getState<T>(_token: string): Promise<T> {
  const client = getClient();
  const session = await getCurrentSession();
  const { data, error } = await client
    .from('lifeos_user_data')
    .select('state')
    .eq('user_id', session.user.id)
    .maybeSingle();
  if (error) throw error;
  if (data?.state) return data.state as T;

  const profile = session.user.user_metadata.lifeos_profile as LifeProfile | undefined;
  return {
    tasks: INITIAL_TASKS,
    events: INITIAL_EVENTS,
    habits: INITIAL_HABITS,
    goals: INITIAL_GOALS,
    finance: INITIAL_FINANCE,
    profile: profile ?? {
      ageRange: '',
      role: '',
      primaryGoal: '',
      biggestChallenge: '',
      dailyRhythm: '',
      supportAreas: [],
      preferredCheckIn: '',
      onboardingComplete: false,
    },
  } as T;
}

export async function saveState<T>(_token: string, state: T): Promise<T> {
  const client = getClient();
  const session = await getCurrentSession();
  const { error } = await client.from('lifeos_user_data').upsert({
    user_id: session.user.id,
    state,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
  return state;
}

export async function aiChat(_token: string, message: string): Promise<{ answer: string }> {
  const session = await getCurrentSession();
  const response = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ message }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error((body as { error?: string }).error || `AI request failed (${response.status}).`);
  }
  return body as { answer: string };
}
