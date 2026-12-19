import assert from 'node:assert/strict';
import test from 'node:test';
import { isOfflineChangePending } from './offlineStore';

test('offline sync remains pending for edits and previous unsynced changes', () => {
  assert.equal(isOfflineChangePending('{"tasks":[1]}', '{"tasks":[]}', false), true);
  assert.equal(isOfflineChangePending('{"tasks":[]}', '{"tasks":[]}', true), true);
  assert.equal(isOfflineChangePending('{"tasks":[]}', '{"tasks":[]}', false), false);
});
