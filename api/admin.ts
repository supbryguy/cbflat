// Admin for the guest wall: list every pick, edit one, or delete one.
// The password matches the one the lock screen checks (src/AdminPage.tsx). ADMIN_PASSWORD on Vercel, if set, also works.
import { createHash, timingSafeEqual } from 'node:crypto';
import { clean, json, loadFavourites, MAX_NAME, MAX_NOTE, removeGuest, savePick, validItem } from './_wall.js';

const ADMIN_PASSWORD = '150723';

const digest = (text: string) => createHash('sha256').update(text).digest();

const passwordMatches = (given: unknown) => {
  if (typeof given !== 'string' || !given) return false;
  const accepted = [ADMIN_PASSWORD, process.env.ADMIN_PASSWORD?.trim()].filter(Boolean) as string[];
  return accepted.some(expected => timingSafeEqual(digest(given.trim()), digest(expected)));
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

    const favourites = await loadFavourites();
    if (body.action === 'list') return json({ favourites });

    // Edit and delete name a guest by their id, as returned by `list`
    const current = favourites.find(f => f.guest === body.guest);
    if (!current) return json({ error: 'that pick is no longer on the wall' }, 404);

    if (body.action === 'delete') {
      await removeGuest(current.guest);
      return json({ ok: true });
    }

    if (body.action === 'edit') {
      const item = clean(body.item, 40);
      const name = clean(body.name, MAX_NAME);
      const note = clean(body.note, MAX_NOTE);
      if (!validItem(item)) return json({ error: 'pick an item' }, 400);
      if (!name) return json({ error: 'the name can\'t be empty' }, 400);
      // Keep the original time so the note stays in its place on the wall
      const updated = { item, name, note, at: current.at };
      const file = await savePick(current.guest, updated);
      return json({ favourite: { ...updated, guest: current.guest, file } });
    }

    return json({ error: 'unknown action' }, 400);
  } catch (err) {
    console.error('admin failed', err);
    return json({ error: 'something went wrong, try again' }, 500);
  }
}
