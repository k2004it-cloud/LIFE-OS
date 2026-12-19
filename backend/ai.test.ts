import assert from 'node:assert/strict';
import test from 'node:test';
import { AIServiceError, getLifeOsAnswer } from './ai';
import type { LifeState } from './supabase';

const emptyState: LifeState = {
  tasks: [],
  events: [],
  habits: [],
  goals: [],
  finance: {
    currency: 'KSh',
    income: '0',
    expenses: '0',
    savings: '0',
    chartPoints: [],
  },
  profile: {},
};

test('requires a server-side Gemini key before making a model request', async () => {
  const originalKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  try {
    await assert.rejects(
      getLifeOsAnswer(emptyState, 'Hello'),
      (error: unknown) => error instanceof AIServiceError && error.statusCode === 503,
    );
  } finally {
    if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalKey;
  }
});

test('rejects oversized prompts before contacting Gemini', async () => {
  await assert.rejects(
    getLifeOsAnswer(emptyState, 'x'.repeat(2001)),
    (error: unknown) => error instanceof AIServiceError && error.statusCode === 400,
  );
});

test('respects a user turning off the AI assistant before contacting Gemini', async () => {
  await assert.rejects(
    getLifeOsAnswer({ ...emptyState, intelligence: { aiEnabled: false } }, 'Help me plan my day'),
    (error: unknown) => error instanceof AIServiceError && error.statusCode === 403,
  );
});
