// Guest wall: every guest who finds all the items can pick one favourite and leave a short note.
// Storage and the one-pick-per-guest rules live in api/_wall.ts.
import { clean, guestIdFromKey, json, loadFavourites, MAX_NAME, MAX_NOTE, savePick, validItem } from './_wall.js';

const COOKIE = 'cbflat_guest';
const KEY_PATTERN = /^[a-f0-9]{32,64}$/;

const cookieKey = (request: Request) => {
  const match = (request.headers.get('cookie') ?? '').match(/(?:^|;\s*)cbflat_guest=([a-f0-9]{32,64})/);
  return match?.[1] ?? null;
};

// Long-lived, server-set cookie: survives refreshes, later visits, and Safari clearing localStorage
const keyCookie = (key: string) =>
  `${COOKIE}=${key}; Path=/; Max-Age=${60 * 60 * 24 * 400}; HttpOnly; Secure; SameSite=Lax`;

const newKey = () => crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');

export async function GET(request: Request) {
  try {
    const favourites = await loadFavourites();
    const key = cookieKey(request);
    const mine = key ? await guestIdFromKey(key) : null;
    return json({
      favourites: favourites.map(({ item, name, note, at, guest }) => ({ item, name, note, at, guest })),
      mine,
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
  if (!validItem(item)) return json({ error: 'pick an item' }, 400);
  if (!name) return json({ error: 'add your name' }, 400);

  // Which guest is this? The cookie wins; the browser's saved key covers guests from before the cookie
  const bodyKey = clean(body.guestKey, 64);
  const key = cookieKey(request) ?? (KEY_PATTERN.test(bodyKey) ? bodyKey : newKey());

  try {
    const guest = await guestIdFromKey(key);
    const favourite = { item, name, note, at: Date.now() };
    await savePick(guest, favourite);
    return json({ favourite: { ...favourite, guest }, guestKey: key }, 201, { 'set-cookie': keyCookie(key) });
  } catch (err) {
    console.error('favourites POST failed', err);
    return json({ error: 'could not save, try again' }, 500);
  }
}
