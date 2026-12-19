import { env } from 'node:process';
import { createClient } from '@supabase/supabase-js';
import { createEmptyWorkspaceState } from '../frontend/data/emptyState';

export interface LifeState {
  tasks: unknown[];
  events: unknown[];
  habits: unknown[];
  goals: unknown[];
  finance: unknown;
  profile: Record<string, unknown>;
  activityEvents?: unknown[];
  intelligence?: { aiEnabled?: boolean };
  personalization?: unknown;
}

export class AuthenticationError extends Error {
  constructor() {
    super('Authentication required.');
    this.name = 'AuthenticationError';
  }
}

function getAdminClient() {
  const url = env.SUPABASE_URL;
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error('Server configuration is missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
  }
  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function getAuthenticatedUserId(accessToken: string): Promise<string> {
  const { data, error } = await getAdminClient().auth.getUser(accessToken);
  if (error || !data.user) throw new AuthenticationError();
  return data.user.id;
}

export async function deleteAuthenticatedUser(accessToken: string): Promise<void> {
  const userId = await getAuthenticatedUserId(accessToken);
  const { error } = await getAdminClient().auth.admin.deleteUser(userId);
  if (error) throw error;
}

export async function getUserState(userId: string): Promise<LifeState> {
  const { data, error } = await getAdminClient()
    .from('lifeos_user_data')
    .select('state')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  if (data?.state) return data.state as LifeState;
  const emptyState = createEmptyWorkspaceState();
  return {
    ...emptyState,
    profile: { ...emptyState.profile },
  };
}
