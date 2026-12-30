import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';

interface Env {
  ENVIRONMENT: string;
  ASSETS: Fetcher;
  LISTMONK?: Fetcher;
  LIST_ID?: string;
}

const app = new Hono<{ Bindings: Env }>();

app.use(
  secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'https://img.shields.io', 'data:'],
      connectSrc: ["'self'", 'https://listmonk.megabyte.space'],
      frameAncestors: ["'none'"],
    },
    referrerPolicy: 'strict-origin-when-cross-origin',
    permissionsPolicy: {
      camera: [],
      microphone: [],
      geolocation: [],
    },
  })
);

app.get('/health', (c) =>
  c.json({ status: 'ok', version: '1.0.0', timestamp: new Date().toISOString() })
);

app.get('/api/skills', (c) =>
  c.json({
    categories: 14,
    agents: 18,
    platforms: 32,
    referenceDocs: 94,
    version: '7.2.1',
    repo: 'https://github.com/megabytespace/claude-skills',
  })
);

// The reference has no service binding or destination list by default.
app.post('/api/subscribe', async (c) => {
  const { LISTMONK, LIST_ID } = c.env;
  if (!LISTMONK || !LIST_ID) return c.json({ error: 'Subscriptions are disabled' }, 503);
  const { email } = await c.req.parseBody();
  if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return c.json({ error: 'Valid email required' }, 400);
  }
  const res = await LISTMONK.fetch('https://newsletter.invalid/api/public/subscription', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim(), name: '', list_uuids: [LIST_ID] }),
  });
  if (!res.ok) return c.json({ error: 'Subscription failed' }, 502);
  return c.json({ ok: true, message: 'Check your inbox to confirm your subscription.' });
});

app.notFound((c) => c.env.ASSETS.fetch(c.req.raw));

app.onError((_err, c) => {
  return c.json({ error: 'Internal Server Error', code: 'INTERNAL_ERROR' }, 500);
});

export default app;
