// Shared by api/favourites.ts and api/admin.ts (files starting with _ are not routes).
//
// Each guest's pick is one JSON file in Vercel Blob, named after the guest:
//   favourites/<guest id>-<random suffix>.json
// The guest id is a hash of a random key kept in the guest's browser (a long-lived cookie,
// with localStorage as a backup), so a guest can change their pick but can't touch anyone else's.
// A new version of a pick is a new file (fresh URL, nothing stale in caches); older files for
// the same guest are removed, and listing always keeps only the newest file per guest.
import { del, list, put, type ListBlobResultBlob } from '@vercel/blob';

// Preview deployments keep their own picks, so testing a branch never touches the live wall
export const PREFIX = process.env.VERCEL_ENV === 'production' ? 'favourites/' : 'preview-favourites/';

export const MAX_NAME = 30;
export const MAX_NOTE = 120;
const MAX_ENTRIES = 2000;
const GUEST_ID_LENGTH = 32;

export interface Favourite {
  item: string;
  name: string;
  note: string;
  at: number;
}

export interface StoredFavourite extends Favourite {
  /** Stable per guest; safe to show (it's a hash) */
  guest: string;
  /** Blob pathname of the current version */
  file: string;
}

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers },
  });

// Collapse whitespace, drop control characters and trim to a length limit
export const clean = (value: unknown, max: number) =>
  typeof value === 'string'
    ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
    : '';

export const validItem = (item: string) => /^[a-z0-9 -]{1,40}$/.test(item);

export const guestIdFromKey = async (key: string) => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('').slice(0, GUEST_ID_LENGTH);
};

export const guestIdFromFile = (pathname: string) => pathname.slice(PREFIX.length, PREFIX.length + GUEST_ID_LENGTH);

const listAll = async (prefix: string) => {
  const blobs: ListBlobResultBlob[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor && blobs.length < MAX_ENTRIES * 2);
  return blobs;
};

// Newest file per guest, read and parsed. Older duplicates are cleaned up in the background.
export const loadFavourites = async (): Promise<StoredFavourite[]> => {
  const newest = new Map<string, ListBlobResultBlob>();
  const stale: string[] = [];
  for (const blob of await listAll(PREFIX)) {
    const guest = guestIdFromFile(blob.pathname);
    const current = newest.get(guest);
    if (!current) newest.set(guest, blob);
    else if (new Date(blob.uploadedAt) > new Date(current.uploadedAt)) {
      stale.push(current.url);
      newest.set(guest, blob);
    } else stale.push(blob.url);
  }
  if (stale.length) del(stale).catch(err => console.error('cleanup failed', err));

  const entries = await Promise.all(
    [...newest.entries()].slice(0, MAX_ENTRIES).map(async ([guest, blob]) => {
      try {
        const res = await fetch(blob.url);
        const data = res.ok ? ((await res.json()) as Favourite) : null;
        if (!data || typeof data.item !== 'string') return null;
        return { item: data.item, name: data.name, note: data.note ?? '', at: data.at, guest, file: blob.pathname };
      } catch {
        return null;
      }
    })
  );
  return entries.filter((e): e is StoredFavourite => !!e).sort((a, b) => b.at - a.at);
};

// Write a guest's pick as a new file, then remove every older file of theirs
export const savePick = async (guest: string, entry: Favourite) => {
  const { pathname } = await put(`${PREFIX}${guest}.json`, JSON.stringify(entry), {
    access: 'public',
    addRandomSuffix: true,
    contentType: 'application/json',
  });
  await removeGuest(guest, pathname);
  return pathname;
};

// Remove all of a guest's files, except `keep` if given
export const removeGuest = async (guest: string, keep?: string) => {
  const old = (await listAll(`${PREFIX}${guest}`)).filter(b => b.pathname !== keep).map(b => b.url);
  if (old.length) await del(old);
};
