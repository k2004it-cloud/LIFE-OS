import { IncomingMessage, ServerResponse } from 'node:http';
import { authenticatePushUser, queueTestReminder } from '../../backend/push';
interface Request extends IncomingMessage { method?: string }
interface Response extends ServerResponse { status(code: number): Response; json(body: unknown): void }
export default async function handler(request: Request, response: Response) {
  if (request.method !== 'POST') { response.status(405).json({ error: 'Method not allowed.' }); return; }
  const token = request.headers.authorization?.replace(/^Bearer\s+/i, '') ?? '';
  try {
    const userId = await authenticatePushUser(token);
    const reminder = await queueTestReminder(userId);
    response.status(202).json({ scheduledFor: reminder.scheduled_for });
  } catch (error) {
    response.status(error instanceof Error && error.message === 'Authentication required.' ? 401 : 400).json({ error: error instanceof Error ? error.message : 'Unable to schedule the test reminder.' });
  }
}
