interface Env {
  DB: D1Database;
  EVENT_LIMIT: RateLimit;
  REPORT_LIMIT: RateLimit;
}

const EVENTS = new Set([
  'session_started', 'deck_shown', 'card_liked', 'card_passed', 'swipe_undone', 'details_opened', 'pick_requested',
  'dish_chosen', 'contact_tapped', 'followup_answered', 'mistake_reported',
]);
const REASONS = new Set(['price', 'photo', 'gone', 'other']);
const UUID = /^[0-9a-f-]{36}$/;
const ID = /^[\w-]{1,60}$/;
const MAX_BODY = 32_768;

const reply = (status: number) => new Response(null, { status });

async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  const body = await req.text();
  if (body.length > MAX_BODY) return null;
  try {
    const x: unknown = JSON.parse(body);
    return x && typeof x === 'object' ? (x as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

async function saveEvents(req: Request, env: Env): Promise<Response> {
  const data = await readJson(req);
  if (!data || typeof data.anon !== 'string' || !UUID.test(data.anon) || !Array.isArray(data.events) || data.events.length > 50) return reply(400);
  const insert = env.DB.prepare('INSERT INTO events (at, anon, session, type, lang, dish, value, filters) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  const now = Date.now();
  const rows = [];
  for (const e of data.events as Record<string, unknown>[]) {
    if (!e || !EVENTS.has(e.type as string) || typeof e.session !== 'string' || !UUID.test(e.session)) return reply(400);
    // Trust the browser's clock only for the few minutes an event can wait in its queue.
    const at = typeof e.at === 'number' && e.at <= now && now - e.at < 600_000 ? Math.floor(e.at) : now;
    const dish = typeof e.dish === 'string' && ID.test(e.dish) ? e.dish : null;
    const value = typeof e.value === 'string' ? e.value.slice(0, 40) : null;
    const filters = e.filters && typeof e.filters === 'object' ? JSON.stringify(e.filters).slice(0, 400) : null;
    rows.push(insert.bind(at, data.anon, e.session, e.type, e.lang === 'ar' ? 'ar' : 'en', dish, value, filters));
  }
  if (rows.length) await env.DB.batch(rows);
  return reply(204);
}

async function saveReport(req: Request, env: Env): Promise<Response> {
  const data = await readJson(req);
  if (!data || typeof data.dish !== 'string' || !ID.test(data.dish) || !REASONS.has(data.reason as string)) return reply(400);
  const note = typeof data.note === 'string' ? data.note.trim().slice(0, 300) : '';
  await env.DB.prepare('INSERT INTO reports (at, dish, reason, note) VALUES (?, ?, ?, ?)').bind(Date.now(), data.dish, data.reason, note).run();
  return reply(204);
}

export default {
  async fetch(req, env) {
    const { pathname, origin } = new URL(req.url);
    const route = {
      // Generous: many phones on one mobile network share an IP address.
      '/api/events': { handler: saveEvents, limit: env.EVENT_LIMIT },
      '/api/report': { handler: saveReport, limit: env.REPORT_LIMIT },
    }[pathname];
    if (!route) return reply(404);
    if (req.method !== 'POST') return reply(405);
    const from = req.headers.get('origin');
    if (from && from !== origin) return reply(403);
    const { success } = await route.limit.limit({ key: req.headers.get('cf-connecting-ip') ?? 'local' });
    if (!success) return reply(429);
    return route.handler(req, env);
  },
  // Privacy promise: raw usage data is deleted after 12 months.
  async scheduled(_event, env) {
    await env.DB.prepare('DELETE FROM events WHERE at < ?').bind(Date.now() - 365 * 86_400_000).run();
  },
} satisfies ExportedHandler<Env>;
