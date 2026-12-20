import dotenv from 'dotenv';
import express from 'express';
import { AIServiceError, getLifeOsAnswer, MAX_AI_MESSAGE_LENGTH } from './ai';
import { AuthenticationError, deleteAuthenticatedUser, getAuthenticatedUserId, getUserState } from './supabase';
import { dispatchDueReminders, getPushPublicKey, queueTestReminder, removePushSubscription, savePushSubscription } from './push';

dotenv.config({ path: '.env.local' });
dotenv.config();

const app = express();
const port = Number(process.env.PORT ?? 4000);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok', service: 'LifeOS', timestamp: new Date().toISOString() });
});

app.get('/api/push/key', (_request, response) => {
  const publicKey = getPushPublicKey();
  if (!publicKey) { response.status(503).json({ error: 'Web Push is not configured yet.' }); return; }
  response.json({ publicKey });
});

app.post('/api/push/subscription', async (request, response) => {
  try {
    const token = String(request.header('authorization') ?? '').replace(/^Bearer\s+/i, '');
    const userId = await getAuthenticatedUserId(token);
    if (request.body?.subscription) await savePushSubscription(userId, request.body.subscription);
    else await removePushSubscription(userId, String(request.body?.endpoint ?? ''));
    response.json({ saved: true });
  } catch (error) {
    response.status(error instanceof AuthenticationError ? 401 : 400).json({ error: error instanceof Error ? error.message : 'Unable to save push subscription.' });
  }
});

app.post('/api/push/test', async (request, response) => {
  try {
    const token = String(request.header('authorization') ?? '').replace(/^Bearer\s+/i, '');
    const userId = await getAuthenticatedUserId(token);
    response.status(202).json({ scheduledFor: (await queueTestReminder(userId)).scheduled_for });
  } catch (error) {
    response.status(error instanceof AuthenticationError ? 401 : 400).json({ error: error instanceof Error ? error.message : 'Unable to schedule test reminder.' });
  }
});

app.get('/api/push/dispatch', async (request, response) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.header('authorization') !== `Bearer ${secret}`) { response.status(401).json({ error: 'Unauthorized.' }); return; }
  try { response.json(await dispatchDueReminders()); }
  catch { response.status(500).json({ error: 'Reminder dispatch failed.' }); }
});

app.post('/api/ai/chat', async (request, response) => {
  try {
    const message = String(request.body?.message ?? '').trim();
    if (!message) {
      response.status(400).json({ error: 'Enter a message.' });
      return;
    }
    if (message.length > MAX_AI_MESSAGE_LENGTH) {
      response.status(400).json({ error: `Message must be ${MAX_AI_MESSAGE_LENGTH} characters or fewer.` });
      return;
    }
    const authorization = request.header('authorization') ?? '';
    const accessToken = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
    if (!accessToken) {
      response.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const userId = await getAuthenticatedUserId(accessToken);
    const state = await getUserState(userId);
    response.json({ answer: await getLifeOsAnswer(state, message) });
  } catch (error) {
    console.error('LifeOS AI request failed:', {
      name: error instanceof Error ? error.name : 'UnknownError',
      statusCode: error instanceof AIServiceError ? error.statusCode : undefined,
    });
    const statusCode = error instanceof AIServiceError
      ? error.statusCode
      : error instanceof AuthenticationError
        ? 401
        : 500;
    const message = error instanceof AIServiceError || error instanceof AuthenticationError
      ? error.message
      : 'Unable to process the AI request.';
    response.status(statusCode).json({ error: message });
  }
});

app.post('/api/account/delete', async (request, response) => {
  try {
    const authorization = request.header('authorization') ?? '';
    const accessToken = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
    if (!accessToken) { response.status(401).json({ error: 'Authentication required.' }); return; }
    await deleteAuthenticatedUser(accessToken);
    response.json({ deleted: true });
  } catch (error) {
    const authenticationFailed = error instanceof AuthenticationError;
    if (!authenticationFailed) console.error('LifeOS account deletion failed.');
    response.status(authenticationFailed ? 401 : 500).json({ error: authenticationFailed ? error.message : 'Unable to delete this account right now.' });
  }
});

app.listen(port, () => {
  console.log(`LifeOS local API listening on port ${port}`);
});

if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT) {
  const pollLocalReminders = () => void dispatchDueReminders().catch(() => console.error('Local push reminder dispatch failed.'));
  pollLocalReminders();
  setInterval(pollLocalReminders, 15_000);
}
