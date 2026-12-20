import { IncomingMessage, ServerResponse } from 'node:http';
import { getPushPublicKey } from '../../backend/push';
interface Response extends ServerResponse { status(code: number): Response; json(body: unknown): void }
export default function handler(_request: IncomingMessage, response: Response) {
  const key = getPushPublicKey();
  if (!key) { response.status(503).json({ error: 'Web Push is not configured yet.' }); return; }
  response.status(200).json({ publicKey: key });
}
