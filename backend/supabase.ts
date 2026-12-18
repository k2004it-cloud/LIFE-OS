import { env } from 'node:process';
import { createClient } from '@supabase/supabase-js';
import {
  INITIAL_EVENTS,
  INITIAL_FINANCE,
  INITIAL_GOALS,
  INITIAL_HABITS,
  INITIAL_TASKS,
} from '../frontend/data/mockData';

export interface LifeState {
  tasks: unknown[];
  events: unknown[];
  habits: unknown[];
  goals: unknown[];
  finance: unknown;
  profile: Record<string, unknown>;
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
  if (error || !data.user) throw new Error('Authentication required.');
  return data.user.id;
}

export async function getUserState(userId: string): Promise<LifeState> {
  const { data, error } = await getAdminClient()
    .from('lifeos_user_data')
    .select('state')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  if (data?.state) return data.state as LifeState;
  return {
    tasks: INITIAL_TASKS,
    events: INITIAL_EVENTS,
    habits: INITIAL_HABITS,
    goals: INITIAL_GOALS,
    finance: INITIAL_FINANCE,
    profile: {
      ageRange: '',
      role: '',
      primaryGoal: '',
      biggestChallenge: '',
      dailyRhythm: '',
      supportAreas: [],
      preferredCheckIn: '',
      onboardingComplete: false,
    },
  };
}
