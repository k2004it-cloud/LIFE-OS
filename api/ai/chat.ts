import { IncomingMessage, ServerResponse } from 'node:http';
import { AIServiceError, getLifeOsAnswer, MAX_AI_MESSAGE_LENGTH } from '../../backend/ai';
import { AuthenticationError, getAuthenticatedUserId, getUserState } from '../../backend/supabase';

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
  if (message.length > MAX_AI_MESSAGE_LENGTH) {
    response.status(400).json({ error: `Message must be ${MAX_AI_MESSAGE_LENGTH} characters or fewer.` });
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
    response.status(200).json({ answer: await getLifeOsAnswer(state, message) });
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
}
