import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { createEmptyWorkspaceState } from './data/emptyState';
import { normalizeWorkspaceState } from './data/workspaceState';
import { LifeProfile, WorkspaceState } from './types';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export type RegistrationResult =
  | { kind: 'created' }
  | { kind: 'confirmation-required' };

let supabaseClient: SupabaseClient | null = null;

function getClient(): SupabaseClient {
  if (supabaseClient) return supabaseClient;
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error('Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.');
  }
  supabaseClient = createClient(url, anonKey, {
    auth: {
      autoRefreshToken: true,
      detectSessionInUrl: true,
      persistSession: true,
    },
  });
  return supabaseClient;
}

export function subscribeToAuthChanges(listener: (signedIn: boolean, accessToken?: string, event?: string) => void): () => void {
  const { data: { subscription } } = getClient().auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT') listener(false);
    if (event === 'PASSWORD_RECOVERY' && session?.access_token) listener(true, session.access_token, event);
    if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session?.access_token) listener(true, session.access_token, event);
  });
  return () => subscription.unsubscribe();
}

function mapUser(user: User): AuthUser {
  const metadataName = user.user_metadata.name
    ?? user.user_metadata.full_name
    ?? user.user_metadata.display_name;
  const emailName = user.email?.split('@')[0]?.trim();
  return {
    id: user.id,
    email: user.email ?? '',
    name: typeof metadataName === 'string' && metadataName.trim()
      ? metadataName.trim()
      : emailName || 'LifeOS user',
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

export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await getClient().auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/#reset-password` });
  if (error) throw error;
}

export async function updateAccountPassword(password: string): Promise<void> {
  if (password.length < 8) throw new Error('Use at least 8 characters for your new password.');
  const { error } = await getClient().auth.updateUser({ password });
  if (error) throw error;
}

export async function login(email: string, password: string) {
  const { data, error } = await getClient().auth.signInWithPassword({ email, password });
  if (error) throw error;
  return { token: data.session.access_token, user: mapUser(data.user) };
}

export async function logout(_token: string) {
  await getCurrentSession(_token);
  const { error } = await getClient().auth.signOut();
  if (error) throw error;
}

async function getCurrentSession(expectedToken?: string) {
  const { data, error } = await getClient().auth.getSession();
  if (error) throw error;
  if (!data.session) throw new Error('Your session has expired. Please sign in again.');
  if (expectedToken && expectedToken !== data.session.access_token) {
    const { data: expected, error: tokenError } = await getClient().auth.getUser(expectedToken);
    if (tokenError || expected.user?.id !== data.session.user.id) throw new Error('The signed-in account changed. Reload LifeOS before continuing.');
  }
  return data.session;
}

export async function getState(_token: string): Promise<{ state: WorkspaceState; revision: string | null }> {
  const client = getClient();
  const session = await getCurrentSession(_token);
  const { data, error } = await client
    .from('lifeos_user_data')
    .select('state, updated_at')
    .eq('user_id', session.user.id)
    .maybeSingle();
  if (error) throw error;
  const profile = session.user.user_metadata.lifeos_profile as LifeProfile | undefined;
  return { state: normalizeWorkspaceState(data?.state ?? createEmptyWorkspaceState(profile), profile), revision: data?.updated_at ?? null };
}

export class WorkspaceConflictError extends Error {
  constructor() { super('This workspace changed on another device. Reload the latest version before saving more changes.'); this.name = 'WorkspaceConflictError'; }
}

export async function saveState<T>(_token: string, state: T, expectedRevision: string | null): Promise<string> {
  const client = getClient();
  const session = await getCurrentSession(_token);
  const currentTime = Date.now();
  const previousTime = expectedRevision ? Date.parse(expectedRevision) : 0;
  const updatedAt = new Date(Math.max(currentTime, Number.isFinite(previousTime) ? previousTime + 1 : 0)).toISOString();
  const query = expectedRevision
    ? client.from('lifeos_user_data').update({ state, updated_at: updatedAt }).eq('user_id', session.user.id).eq('updated_at', expectedRevision)
    : client.from('lifeos_user_data').insert({ user_id: session.user.id, state, updated_at: updatedAt });
  const { data, error } = await query.select('updated_at').maybeSingle();
  if (error) {
    if (!expectedRevision && error.code === '23505') throw new WorkspaceConflictError();
    throw error;
  }
  if (!data?.updated_at) throw new WorkspaceConflictError();
  return data.updated_at as string;
}

export async function aiChat(_token: string, message: string): Promise<{ answer: string }> {
  const session = await getCurrentSession(_token);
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

export async function deleteAccount(_token: string): Promise<void> {
  const session = await getCurrentSession(_token);
  const response = await fetch('/api/account/delete', {
    method: 'POST',
    headers: { Authorization: `Bearer ${session.access_token}` },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((body as { error?: string }).error || `Account deletion failed (${response.status}).`);
  const { error } = await getClient().auth.signOut({ scope: 'local' });
  if (error) throw error;
}

export async function getWebPushKey(): Promise<string> {
  const response = await fetch('/api/push/key');
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((body as { error?: string }).error || 'Web Push is not configured.');
  return (body as { publicKey: string }).publicKey;
}

export async function saveWebPushSubscription(subscription: PushSubscription): Promise<void> {
  const session = await getCurrentSession();
  const response = await fetch('/api/push/subscription', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ subscription: subscription.toJSON() }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((body as { error?: string }).error || 'Could not register this device for push notifications.');
}

export async function schedulePushTest(): Promise<string> {
  const session = await getCurrentSession();
  const response = await fetch('/api/push/test', { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}` } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((body as { error?: string }).error || 'Could not schedule the test reminder.');
  return (body as { scheduledFor: string }).scheduledFor;
}
