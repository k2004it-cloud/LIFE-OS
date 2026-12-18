import { IncomingMessage, ServerResponse } from 'node:http';

interface ApiResponse extends ServerResponse {
  status(code: number): ApiResponse;
  json(body: unknown): void;
}

export default function health(_request: IncomingMessage, response: ApiResponse) {
  response.status(200).json({
    status: 'ok',
    service: 'LifeOS',
    timestamp: new Date().toISOString(),
  });
}
