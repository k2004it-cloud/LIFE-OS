import { IncomingMessage, ServerResponse } from 'node:http';
import { getLifeOsAnswer } from '../../backend/ai';
import { getAuthenticatedUserId, getUserState } from '../../backend/supabase';

interface ApiRequest extends IncomingMessage {
  body?: { message?: unknown };
}

interface ApiResponse extends ServerResponse {
  status(code: number): ApiResponse;
  json(body: unknown): void;
}

export default async function chat(request: ApiRequest, response: ApiResponse) {
  if (request.method !== 'POST') {
    response.status(405).json({ error: 'Method not allowed.' });
    return;
  }
  const message = String(request.body?.message ?? '').trim();
  if (!message) {
    response.status(400).json({ error: 'Enter a message.' });
    return;
  }
  const authorization = request.headers.authorization ?? '';
  const accessToken = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!accessToken) {
    response.status(401).json({ error: 'Authentication required.' });
    return;
  }
  try {
    const userId = await getAuthenticatedUserId(accessToken);
    const state = await getUserState(userId);
    response.status(200).json({ answer: getLifeOsAnswer(state, message) });
  } catch (error) {
    console.error('LifeOS AI request failed:', error);
    response.status(500).json({
      error: error instanceof Error ? error.message : 'Unable to process the AI request.',
    });
  }
}
