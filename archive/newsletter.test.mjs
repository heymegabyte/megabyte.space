import assert from 'node:assert/strict';
import test from 'node:test';
import app from './claude-skills/src/index.ts';
import { containerEnvironment } from './listmonk/src/settings.ts';

test('no connection or credentials are configured by default', async () => {
  const response = await app.request('/api/subscribe', { method: 'POST' }, {});
  assert.equal(response.status, 503);
  assert.throws(() => containerEnvironment({}), /Missing binding/);
  const settings = {
    ADMIN_USER: 'fixture', ADMIN_PASSWORD: 'placeholder', DB_HOST: 'database.invalid',
    DB_USER: 'fixture', DB_PASSWORD: 'placeholder', DB_NAME: 'fixture',
  };
  assert.equal(containerEnvironment(settings).LISTMONK_db__ssl_mode, 'require');
  assert.throws(() => containerEnvironment({ ...settings, DB_PASSWORD: '' }), /Missing binding: DB_PASSWORD/);
});

test('subscription validation and errors stay local to a supplied fake binding', async () => {
  const sent = [];
  const env = {
    LIST_ID: 'fixture',
    LISTMONK: {
      async fetch(url, init) {
        sent.push([new URL(url).pathname, JSON.parse(init.body)]);
        return new Response('private upstream detail', { status: sent.length === 1 ? 200 : 500 });
      },
    },
  };
  const submit = (email) => app.request('/api/subscribe', { method: 'POST', body: new URLSearchParams({ email }) }, env);
  assert.equal((await submit('invalid')).status, 400);
  assert.equal(sent.length, 0);
  const email = 'reader@example.invalid';
  assert.equal((await submit(email)).status, 200);
  assert.deepEqual(sent, [['/api/public/subscription', { email, name: '', list_uuids: ['fixture'] }]]);
  const error = await submit(email);
  assert.equal(error.status, 502);
  assert.doesNotMatch(await error.text(), /private upstream detail/);
});
