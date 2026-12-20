import { env } from 'node:process';
import { createClient } from '@supabase/supabase-js';
import webpush, { PushSubscription } from 'web-push';

type SubscriptionInput = PushSubscription;
type PushPayload = { title: string; body: string; reminderId?: string; url?: string };

function admin() {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('Push delivery is not configured.');
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });
}

function configurePush() {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY || !env.VAPID_SUBJECT) throw new Error('Web Push is not configured. Set VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, and VAPID_SUBJECT.');
  webpush.setVapidDetails(env.VAPID_SUBJECT, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
}

export function getPushPublicKey() {
  return env.VAPID_PUBLIC_KEY ?? '';
}

export async function authenticatePushUser(token: string): Promise<string> {
  if (!token) throw new Error('Authentication required.');
  const { data, error } = await admin().auth.getUser(token);
  if (error || !data.user) throw new Error('Authentication required.');
  return data.user.id;
}

export async function savePushSubscription(userId: string, subscription: SubscriptionInput) {
  if (!subscription?.endpoint || !subscription.keys?.auth || !subscription.keys?.p256dh) throw new Error('A valid browser push subscription is required.');
  const { error } = await admin().from('user_devices').upsert({ user_id: userId, endpoint: subscription.endpoint, subscription, last_seen_at: new Date().toISOString() }, { onConflict: 'endpoint' });
  if (error) throw error;
}

export async function removePushSubscription(userId: string, endpoint: string) {
  const { error } = await admin().from('user_devices').delete().eq('user_id', userId).eq('endpoint', endpoint);
  if (error) throw error;
}

export async function queueTestReminder(userId: string) {
  const client = admin();
  const { count, error: deviceError } = await client.from('user_devices').select('endpoint', { count: 'exact', head: true }).eq('user_id', userId);
  if (deviceError) throw deviceError;
  if (!count) throw new Error('Enable push on this device before scheduling a test reminder.');
  const now = new Date();
  const { data, error } = await client.from('push_reminders').insert({
    user_id: userId,
    title: 'LifeOS push test',
    body: 'Your browser received a scheduled reminder.',
    scheduled_for: new Date(now.getTime() + 60_000).toISOString(),
    status: 'pending',
  }).select('id,scheduled_for').single();
  if (error) throw error;
  return data;
}

export async function dispatchDueReminders() {
  configurePush();
  const client = admin();
  const cutoff = new Date().toISOString();
  const { data: due, error } = await client.from('push_reminders').select('id,user_id,title,body').eq('status', 'pending').lte('scheduled_for', cutoff).order('scheduled_for').limit(100);
  if (error) throw error;
  let delivered = 0;
  let failed = 0;
  for (const reminder of due ?? []) {
    const { data: claim } = await client.from('push_reminders').update({ status: 'sending' }).eq('id', reminder.id).eq('status', 'pending').select('id').maybeSingle();
    if (!claim) continue;
    const { data: devices, error: deviceError } = await client.from('user_devices').select('endpoint,subscription').eq('user_id', reminder.user_id);
    if (deviceError) {
      await client.from('push_reminders').update({ status: 'pending' }).eq('id', reminder.id);
      failed++;
      continue;
    }
    const results = await Promise.all((devices ?? []).map(async (device) => {
      try {
        await webpush.sendNotification(device.subscription as PushSubscription, JSON.stringify({ title: reminder.title, body: reminder.body, reminderId: reminder.id, url: '/' } satisfies PushPayload));
        return true;
      } catch (error) {
        if (typeof error === 'object' && error && 'statusCode' in error && ((error as { statusCode: number }).statusCode === 404 || (error as { statusCode: number }).statusCode === 410)) {
          await client.from('user_devices').delete().eq('endpoint', device.endpoint);
        }
        return false;
      }
    }));
    const ok = results.some(Boolean);
    await client.from('push_reminders').update({ status: ok ? 'delivered' : 'failed', delivered_at: ok ? new Date().toISOString() : null }).eq('id', reminder.id);
    if (ok) delivered++; else failed++;
  }
  return { processed: (due ?? []).length, delivered, failed };
}
