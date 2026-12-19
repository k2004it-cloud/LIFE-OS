import { IncomingMessage, ServerResponse } from 'node:http';
import { AuthenticationError, deleteAuthenticatedUser } from '../../backend/supabase';

interface ApiRequest extends IncomingMessage {}
interface ApiResponse extends ServerResponse {
  status(code: number): ApiResponse;
  json(body: unknown): void;
}

export default async function deleteAccount(request: ApiRequest, response: ApiResponse) {
  if (request.method !== 'POST') {
    response.status(405).json({ error: 'Method not allowed.' });
    return;
  }
  const authorization = request.headers.authorization ?? '';
  const accessToken = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!accessToken) {
    response.status(401).json({ error: 'Authentication required.' });
    return;
  }
  try {
    await deleteAuthenticatedUser(accessToken);
    response.status(200).json({ deleted: true });
  } catch (error) {
    const authenticationFailed = error instanceof AuthenticationError;
    if (!authenticationFailed) console.error('LifeOS account deletion failed.');
    response.status(authenticationFailed ? 401 : 500).json({ error: authenticationFailed ? error.message : 'Unable to delete this account right now.' });
  }
}
