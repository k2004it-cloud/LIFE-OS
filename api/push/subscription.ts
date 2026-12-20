import { IncomingMessage, ServerResponse } from 'node:http';
import { authenticatePushUser, removePushSubscription, savePushSubscription } from '../../backend/push';
interface Request extends IncomingMessage { body?: { subscription?: unknown; endpoint?: string }; method?: string }
interface Response extends ServerResponse { status(code: number): Response; json(body: unknown): void }
export default async function handler(request: Request, response: Response) {
  if (request.method !== 'POST' && request.method !== 'DELETE') { response.status(405).json({ error: 'Method not allowed.' }); return; }
  const token = request.headers.authorization?.replace(/^Bearer\s+/i, '') ?? '';
  try {
    const userId = await authenticatePushUser(token);
    if (request.method === 'POST') await savePushSubscription(userId, request.body?.subscription as never);
    else await removePushSubscription(userId, String(request.body?.endpoint ?? ''));
    response.status(200).json({ saved: true });
  } catch (error) {
    response.status(error instanceof Error && error.message === 'Authentication required.' ? 401 : 400).json({ error: error instanceof Error ? error.message : 'Unable to save push subscription.' });
  }
}
