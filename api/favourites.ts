// Guest wall: every guest who finds all the items can pick a favourite and leave a short note.
// Each pick is one small JSON file in the project's Vercel Blob store (BLOB_READ_WRITE_TOKEN).
import { del, list, put } from '@vercel/blob';

// Preview deployments keep their own picks, so testing a branch never touches the live wall
const PREFIX = process.env.VERCEL_ENV === 'production' ? 'favourites/' : 'preview-favourites/';
const MAX_NAME = 30;
const MAX_NOTE = 120;
const MAX_ENTRIES = 1000;

export interface Favourite {
  item: string;
  name: string;
  note: string;
  at: number;
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });

// Collapse whitespace, drop control characters and trim to a length limit
const clean = (value: unknown, max: number) =>
  typeof value === 'string'
    ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
    : '';

const sha256 = async (text: string) => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
};

export async function GET() {
  try {
    const blobs = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: PREFIX, cursor, limit: 1000 });
      blobs.push(...page.blobs);
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor && blobs.length < MAX_ENTRIES);

    const entries = await Promise.all(
      blobs.slice(0, MAX_ENTRIES).map(async blob => {
        try {
          // The pathname changes when a guest changes their pick, so the URL can be cached
          const res = await fetch(blob.url);
          return res.ok ? ((await res.json()) as Favourite) : null;
        } catch {
          return null;
        }
      })
    );

    const favourites = entries
      .filter((e): e is Favourite => !!e && typeof e.item === 'string')
      .map(({ item, name, note, at }) => ({ item, name, note, at }))
      .sort((a, b) => b.at - a.at);

    return json({ favourites }, 200, {
      'cache-control': 'public, s-maxage=10, stale-while-revalidate=60',
    });
  } catch (err) {
    console.error('favourites GET failed', err);
    return json({ error: 'could not load the guest wall' }, 500);
  }
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad request' }, 400);
  }

  // Honeypot field: real visitors never see or fill it
  if (body.website) return json({ ok: true });

  const item = clean(body.item, 40);
  const name = clean(body.name, MAX_NAME);
  const note = clean(body.note, MAX_NOTE);
  const guestKey = clean(body.guestKey, 64);

  if (!/^[a-z0-9 -]{1,40}$/.test(item)) return json({ error: 'pick an item' }, 400);
  if (!name) return json({ error: 'add your name' }, 400);
  if (!/^[a-f0-9-]{32,64}$/.test(guestKey)) return json({ error: 'bad request' }, 400);

  const entry: Favourite = { item, name, note, at: Date.now() };

  try {
    // One file per guest: the key is a random id kept in the guest's browser and hashed here,
    // so the same guest can change their pick but nobody can overwrite someone else's.
    const owner = (await sha256(guestKey)).slice(0, 32);
    const existing = await list({ prefix: `${PREFIX}${owner}`, limit: 10 });

    const { pathname } = await put(`${PREFIX}${owner}.json`, JSON.stringify(entry), {
      access: 'public',
      addRandomSuffix: true,
      contentType: 'application/json',
    });

    // Remove the guest's older pick, if any
    const stale = existing.blobs.filter(b => b.pathname !== pathname).map(b => b.url);
    if (stale.length) await del(stale);

    return json({ favourite: entry }, 201);
  } catch (err) {
    console.error('favourites POST failed', err);
    return json({ error: 'could not save, try again' }, 500);
  }
}
