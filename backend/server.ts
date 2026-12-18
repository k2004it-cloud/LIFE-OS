import dotenv from 'dotenv';
import express from 'express';
import { getLifeOsAnswer } from './ai';
import { getAuthenticatedUserId, getUserState } from './supabase';

dotenv.config({ path: '.env.local' });
dotenv.config();

const app = express();
const port = Number(process.env.PORT ?? 4000);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok', service: 'LifeOS', timestamp: new Date().toISOString() });
});

app.post('/api/ai/chat', async (request, response) => {
  try {
    const message = String(request.body?.message ?? '').trim();
    if (!message) {
      response.status(400).json({ error: 'Enter a message.' });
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
    response.json({ answer: getLifeOsAnswer(state, message) });
  } catch (error) {
    console.error('LifeOS AI request failed:', error);
    response.status(500).json({
      error: error instanceof Error ? error.message : 'Unable to process the AI request.',
    });
  }
});

app.listen(port, () => {
  console.log(`LifeOS local API listening on port ${port}`);
});
