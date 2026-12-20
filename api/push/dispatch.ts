import { IncomingMessage, ServerResponse } from 'node:http';
import { dispatchDueReminders } from '../../backend/push';
interface Request extends IncomingMessage { method?: string }
interface Response extends ServerResponse { status(code: number): Response; json(body: unknown): void }
export default async function handler(request: Request, response: Response) {
  if (request.method !== 'GET') { response.status(405).json({ error: 'Method not allowed.' }); return; }
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.authorization !== `Bearer ${secret}`) { response.status(401).json({ error: 'Unauthorized.' }); return; }
  try { response.status(200).json(await dispatchDueReminders()); }
  catch { response.status(500).json({ error: 'Reminder dispatch failed.' }); }
}
