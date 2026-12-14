import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Connect, type Plugin } from 'vite';

// On Vercel, /api/favourites is a serverless function backed by Vercel Blob (see api/favourites.ts).
// Locally there is no Blob store, so `npm run dev` and `npm run preview` answer it from memory instead.
const localGuestWall = (): Plugin => {
  const picks = new Map<string, { item: string; name: string; note: string; at: number }>();
  const handler: Connect.NextHandleFunction = (req, res, next) => {
    if (!req.url?.startsWith('/api/favourites')) return next();
    const send = (status: number, body: unknown) => {
      res.statusCode = status;
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify(body));
    };
    if (req.method === 'GET') {
      return send(200, { favourites: [...picks.values()].sort((a, b) => b.at - a.at) });
    }
    if (req.method === 'POST') {
      let raw = '';
      req.on('data', chunk => (raw += chunk));
      req.on('end', () => {
        try {
          const { item, name, note = '', guestKey } = JSON.parse(raw);
          if (!item || !String(name).trim() || !guestKey) return send(400, { error: 'pick an item and add your name' });
          const favourite = { item, name: String(name).trim().slice(0, 30), note: String(note).trim().slice(0, 120), at: Date.now() };
          picks.set(guestKey, favourite);
          send(201, { favourite });
        } catch {
          send(400, { error: 'bad request' });
        }
      });
      return;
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
