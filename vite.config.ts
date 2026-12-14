import { createHash, randomUUID } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Connect, type Plugin } from 'vite';

// On Vercel, /api/favourites and /api/admin are serverless functions backed by Vercel Blob (see api/).
// Locally there is no Blob store, so `npm run dev` and `npm run preview` answer them from memory instead,
// following the same rules: one pick per guest, recognised by a cookie.
const localGuestWall = (): Plugin => {
  type Pick = { item: string; name: string; note: string; at: number; guest: string };
  const picks = new Map<string, Pick>();
  const guestId = (key: string) => createHash('sha256').update(key).digest('hex').slice(0, 32);
  const cookieKey = (req: IncomingMessage) => req.headers.cookie?.match(/(?:^|;\s*)cbflat_guest=([a-f0-9]{32,64})/)?.[1] ?? null;
  const readBody = (req: IncomingMessage) =>
    new Promise<Record<string, any>>(resolve => {
      let raw = '';
      req.on('data', chunk => (raw += chunk));
      req.on('end', () => {
        try { resolve(JSON.parse(raw)); } catch { resolve({}); }
      });
    });
  const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
  const sorted = () => [...picks.values()].sort((a, b) => b.at - a.at);

  const handler: Connect.NextHandleFunction = async (req, res, next) => {
    const url = req.url ?? '';
    if (!url.startsWith('/api/favourites') && !url.startsWith('/api/admin')) return next();
    const send = (status: number, body: unknown, headers: Record<string, string> = {}) => {
      res.statusCode = status;
      res.setHeader('content-type', 'application/json');
      for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
      res.end(JSON.stringify(body));
    };

    if (url.startsWith('/api/admin')) {
      const { password, action, guest, ...fields } = await readBody(req);
      if (password !== '150723') return send(401, { error: 'wrong password' });
      if (action === 'check') return send(200, { ok: true });
      if (action === 'list') return send(200, { favourites: sorted() });
      const current = picks.get(guest);
      if (!current) return send(404, { error: 'that pick is no longer on the wall' });
      if (action === 'delete') { picks.delete(guest); return send(200, { ok: true }); }
      if (action === 'edit') {
        const updated = { ...current, item: clean(fields.item, 40), name: clean(fields.name, 30), note: clean(fields.note, 120) };
        if (!updated.item || !updated.name) return send(400, { error: 'pick an item and add a name' });
        picks.set(guest, updated);
        return send(200, { favourite: updated });
      }
      return send(400, { error: 'unknown action' });
    }

    if (req.method === 'GET') {
      const key = cookieKey(req);
      return send(200, { favourites: sorted(), mine: key ? guestId(key) : null });
    }
    if (req.method === 'POST') {
      const body = await readBody(req);
      const item = clean(body.item, 40);
      const name = clean(body.name, 30);
      if (!item || !name) return send(400, { error: 'pick an item and add your name' });
      const bodyKey = /^[a-f0-9]{32,64}$/.test(body.guestKey ?? '') ? body.guestKey : null;
      const key = cookieKey(req) ?? bodyKey ?? randomUUID().replace(/-/g, '');
      const favourite = { item, name, note: clean(body.note, 120), at: Date.now(), guest: guestId(key) };
      picks.set(favourite.guest, favourite);
      return send(201, { favourite, guestKey: key }, { 'set-cookie': `cbflat_guest=${key}; Path=/; Max-Age=34560000; HttpOnly; SameSite=Lax` });
    }
    next();
  };
  return {
    name: 'local-guest-wall',
    configureServer: server => void server.middlewares.use(handler),
    configurePreviewServer: server => void server.middlewares.use(handler),
  };
};

export default defineConfig({
  plugins: [react(), tailwindcss(), localGuestWall()],
});
