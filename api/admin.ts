// Admin for the guest wall: list every pick with its file id, and delete one.
// The password lives only in the ADMIN_PASSWORD environment variable on Vercel, never in the site's code.
import { createHash, timingSafeEqual } from 'node:crypto';
import { del, list } from '@vercel/blob';

// Same folders as api/favourites.ts
const PREFIX = process.env.VERCEL_ENV === 'production' ? 'favourites/' : 'preview-favourites/';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

const digest = (text: string) => createHash('sha256').update(text).digest();

const passwordMatches = (given: unknown) => {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || typeof given !== 'string' || !given) return false;
  return timingSafeEqual(digest(given), digest(expected));
};

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad request' }, 400);
  }

  if (!passwordMatches(body.password)) {
    // Slow down guessing
    await new Promise(resolve => setTimeout(resolve, 1500));
    return json({ error: 'wrong password' }, 401);
  }

  try {
    if (body.action === 'check') return json({ ok: true });

    if (body.action === 'list') {
      const blobs = [];
      let cursor: string | undefined;
      do {
        const page = await list({ prefix: PREFIX, cursor, limit: 1000 });
        blobs.push(...page.blobs);
        cursor = page.hasMore ? page.cursor : undefined;
      } while (cursor);

      const entries = await Promise.all(
        blobs.map(async blob => {
          try {
            const res = await fetch(blob.url);
            const data = res.ok ? await res.json() : null;
            return data ? { id: blob.pathname, ...data } : null;
          } catch {
            return null;
          }
        })
      );
      const favourites = entries.filter(Boolean).sort((a, b) => b.at - a.at);
      return json({ favourites });
    }

    if (body.action === 'delete') {
      const id = typeof body.id === 'string' ? body.id : '';
      if (!id.startsWith(PREFIX) || id.includes('..')) return json({ error: 'bad id' }, 400);
      const match = (await list({ prefix: id, limit: 1 })).blobs.find(b => b.pathname === id);
      if (match) await del(match.url);
      return json({ ok: true });
    }

    return json({ error: 'unknown action' }, 400);
  } catch (err) {
    console.error('admin failed', err);
    return json({ error: 'something went wrong, try again' }, 500);
  }
}
