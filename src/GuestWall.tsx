import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { X, Crown, ArrowLeft } from 'lucide-react';
import { ScribbleUnderline } from './doodles';

// One doodle from the floor plan, as the guest wall shows it
export interface WallItem {
  id: string;
  title: string;
  icon: string;
}

export interface Favourite {
  item: string;
  name: string;
  note: string;
  at: number;
  /** Stable id for the guest who made the pick (set by the server) */
  guest?: string;
}

interface WallResponse {
  favourites: Favourite[];
  /** The id of the guest asking, if the server recognises them */
  mine: string | null;
}

const API = '/api/favourites';
const OWN_KEY = 'cbflat_favourite';
const GUEST_KEY = 'cbflat_guest_key';
const MAX_NAME = 30;
const MAX_NOTE = 120;
const TOP_RANKS = 5;

const CREAM = { background: '#fff6e6', backgroundImage: 'linear-gradient(180deg, #fff6e6 0%, #ffe7ba 100%)' };

export const loadOwnFavourite = (): Favourite | null => {
  try {
    const saved = localStorage.getItem(OWN_KEY);
    return saved ? (JSON.parse(saved) as Favourite) : null;
  } catch {
    return null;
  }
};

const fetchWall = async (): Promise<WallResponse> => {
  const res = await fetch(API, { cache: 'no-store', credentials: 'same-origin' });
  if (!res.ok) throw new Error('could not load the guest wall');
  const data = await res.json();
  return { favourites: Array.isArray(data.favourites) ? data.favourites : [], mine: data.mine ?? null };
};

const saveOwn = (favourite: Favourite | null) => {
  if (favourite) localStorage.setItem(OWN_KEY, JSON.stringify(favourite));
  else localStorage.removeItem(OWN_KEY);
};

// Ask the server for this guest's current pick, so a guest is recognised on any later visit.
// Returns null if they haven't picked (or their pick was removed), undefined if the server can't be reached.
export const syncOwnFavourite = async (): Promise<Favourite | null | undefined> => {
  try {
    const { favourites, mine } = await fetchWall();
    if (!mine) return loadOwnFavourite();
    const own = favourites.find(f => f.guest === mine) ?? null;
    saveOwn(own);
    return own;
  } catch {
    return undefined;
  }
};

// A random id kept in this browser (the server also keeps it in a cookie), so a guest can change their own pick later
const guestKey = () => {
  let key = localStorage.getItem(GUEST_KEY);
  if (!key) {
    key = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
    localStorage.setItem(GUEST_KEY, key);
  }
  return key;
};

const timeAgo = (at: number) => {
  const s = Math.max(0, (Date.now() - at) / 1000);
  if (s < 60) return 'just now';
  const units: [number, string][] = [[31536000, 'y'], [2592000, 'mo'], [604800, 'w'], [86400, 'd'], [3600, 'h'], [60, 'm']];
  for (const [size, label] of units) if (s >= size) return `${Math.floor(s / size)}${label} ago`;
  return 'just now';
};

// Small tilt per note so the wall feels pinned up by hand
const tilt = (seed: string) => {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0;
  return ((Math.abs(h) % 5) - 2) * 0.8;
};

const useEscape = (onEscape: () => void) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onEscape(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onEscape]);
};

const Sticker = ({ item, className = '' }: { item: WallItem; className?: string }) => (
  <span className={`flex items-center justify-center rounded-2xl bg-white border-2 border-black ${className}`}>
    <img src={item.icon} alt="" className="w-[78%] h-[78%] object-contain" />
  </span>
);

// Speech bubble with a little tail pointing down at the sticker below it
const Bubble = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <div className={`relative rounded-2xl border-2 border-black bg-white px-4 py-3 ${className}`}>
    {children}
    <span
      aria-hidden="true"
      className="absolute left-7 -bottom-[9px] w-4 h-4 bg-white border-b-2 border-r-2 border-black rotate-45"
    />
  </div>
);

const Overlay = ({ children, label, z = 'z-[220]' }: { children: React.ReactNode; label: string; z?: string }) => (
  <motion.div
    role="dialog"
    aria-modal="true"
    aria-label={label}
    className={`fixed inset-0 ${z} overflow-y-auto overscroll-contain`}
    style={CREAM}
    initial={{ opacity: 0, y: 24 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: 24 }}
    transition={{ type: 'spring', stiffness: 260, damping: 26 }}
  >
    {children}
  </motion.div>
);

const CloseButton = ({ onClick, label = 'Close' }: { onClick: () => void; label?: string }) => (
  <button
    onClick={onClick}
    aria-label={label}
    className="w-11 h-11 md:w-12 md:h-12 shrink-0 rounded-full bg-white border-2 border-black flex items-center justify-center hover:bg-stone-100 transition-colors"
  >
    <X size={22} />
  </button>
);

// ---------------------------------------------------------------------------
// Pick a favourite and leave a note
// ---------------------------------------------------------------------------

export const GuestPicker = ({
  items,
  onClose,
  onPosted,
}: {
  items: WallItem[];
  onClose: () => void;
  onPosted: (favourite: Favourite) => void;
  key?: React.Key;
}) => {
  const reduce = useReducedMotion();
  const previous = useMemo(loadOwnFavourite, []);
  const [itemId, setItemId] = useState<string | null>(previous?.item ?? null);
  const [name, setName] = useState(previous?.name ?? '');
  const [note, setNote] = useState(previous?.note ?? '');
  const [honeypot, setHoneypot] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const [errorText, setErrorText] = useState('');
  const touched = React.useRef(false);
  const [hasPick, setHasPick] = useState(!!previous);
  useEscape(onClose);

  // Fill in the guest's current pick from the server, in case this browser forgot it
  useEffect(() => {
    syncOwnFavourite().then(own => {
      if (!own || touched.current) return;
      setItemId(own.item);
      setName(own.name);
      setNote(own.note);
      setHasPick(true);
    });
  }, []);

  const selected = items.find(i => i.id === itemId) ?? null;
  const canPost = !!selected && name.trim().length > 0 && status !== 'saving';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canPost || !selected) return;
    setStatus('saving');
    try {
      const res = await fetch(API, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ item: selected.id, name, note, guestKey: guestKey(), website: honeypot }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.favourite) throw new Error(data.error || 'could not save, try again');
      if (typeof data.guestKey === 'string') localStorage.setItem(GUEST_KEY, data.guestKey);
      saveOwn(data.favourite);
      onPosted(data.favourite as Favourite);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'could not save, try again');
      setStatus('error');
    }
  };

  return (
    <Overlay label="Pick your favourite">
      <form
        onSubmit={submit}
        className="min-h-full w-full max-w-xl mx-auto flex flex-col px-5 md:px-8 pt-5 md:pt-10 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-3xl md:text-5xl font-display font-bold leading-[1.05]">which one&apos;s your favourite?</h2>
            <ScribbleUnderline id="picker-scribble" draw={!reduce} delay={0.2} className="mt-1 h-3 md:h-4 w-40 md:w-56" />
          </div>
          <CloseButton onClick={onClose} />
        </div>

        <p className="mt-3 text-base md:text-lg text-stone-700 leading-snug">
          Pick the one thing you&apos;d take home. It goes on the guest wall for everyone who finishes the hunt.
        </p>

        <ul className="mt-5 grid grid-cols-5 sm:grid-cols-7 gap-2" role="radiogroup" aria-label="Items">
          {items.map((item, i) => {
            const isOn = item.id === itemId;
            return (
              <motion.li
                key={item.id}
                initial={reduce ? false : { opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.05 + i * 0.03, type: 'spring', stiffness: 400, damping: 20 }}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={isOn}
                  aria-label={item.title}
                  onClick={() => { touched.current = true; setItemId(item.id); setStatus('idle'); }}
                  className={`w-full aspect-square rounded-2xl border-[3px] flex items-center justify-center transition-all ${
                    isOn
                      ? 'bg-[#8CC63F] border-black -rotate-3 scale-105 shadow-[3px_3px_0_0_#000]'
                      : itemId
                      ? 'bg-white border-black/10 opacity-60 hover:opacity-100'
                      : 'bg-white border-black/10 hover:border-black/40'
                  }`}
                >
                  <img src={item.icon} alt="" className="w-[76%] h-[76%] object-contain" />
                </button>
              </motion.li>
            );
          })}
        </ul>

        <AnimatePresence initial={false}>
          {selected && (
            <motion.div
              key="compose"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              {/* Preview of how the post will look on the wall */}
              <div className="pt-6">
                <Bubble>
                  <label htmlFor="guest-note" className="sr-only">Add a thought</label>
                  <textarea
                    id="guest-note"
                    value={note}
                    onChange={e => { touched.current = true; setNote(e.target.value.slice(0, MAX_NOTE)); }}
                    placeholder="add a thought…"
                    rows={2}
                    maxLength={MAX_NOTE}
                    className="w-full resize-none bg-transparent text-lg leading-snug placeholder:text-stone-400 focus:outline-none"
                  />
                  <span className="block text-right text-xs text-stone-400">{note.length}/{MAX_NOTE}</span>
                </Bubble>
                <div className="mt-4 flex items-center gap-3">
                  <Sticker item={selected} className="w-16 h-16 -rotate-3 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm text-stone-500 leading-none">your favourite</p>
                    <p className="text-2xl font-bold leading-tight truncate">{selected.title}</p>
                  </div>
                </div>
              </div>

              <label htmlFor="guest-name" className="block mt-5 text-sm font-bold">your name</label>
              <input
                id="guest-name"
                value={name}
                onChange={e => { touched.current = true; setName(e.target.value.slice(0, MAX_NAME)); }}
                maxLength={MAX_NAME}
                autoComplete="given-name"
                placeholder="so we know who you are"
                className="mt-1 w-full bg-white border-[3px] border-black rounded-2xl px-4 py-3 text-lg placeholder:text-stone-300 focus:outline-none focus:ring-4 focus:ring-black/10"
              />
              {/* Honeypot for bots: hidden from people and screen readers */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={honeypot}
                onChange={e => setHoneypot(e.target.value)}
                className="hidden"
                name="website"
              />
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-auto pt-6">
          <p aria-live="polite" className="min-h-[1.25rem] text-sm text-red-600 mb-1">
            {status === 'error' ? errorText : ''}
          </p>
          <motion.button
            type="submit"
            whileTap={{ scale: 0.98 }}
            disabled={!canPost}
            className="w-full py-4 bg-black text-white rounded-[2rem] text-lg md:text-xl font-bold hover:bg-stone-800 transition-colors disabled:bg-black/30"
          >
            {status === 'saving' ? 'posting…' : !selected ? 'pick one above' : !name.trim() ? 'add your name' : hasPick ? 'update my pick' : 'post to the guest wall'}
          </motion.button>
          <p className="mt-3 text-xs text-stone-500 text-center">
            Your name and note can be seen by anyone who finishes the hunt.
          </p>
        </div>
      </form>
    </Overlay>
  );
};

// ---------------------------------------------------------------------------
// The wall: what guests picked, and what they said
// ---------------------------------------------------------------------------

export const GuestWall = ({
  items,
  justPosted,
  onClose,
  onChangePick,
}: {
  items: WallItem[];
  justPosted: Favourite | null;
  onClose: () => void;
  onChangePick: () => void;
  key?: React.Key;
}) => {
  const reduce = useReducedMotion();
  const [favourites, setFavourites] = useState<Favourite[] | null>(null);
  const [mine, setMine] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<string | null>(null);
  const [showAllRanks, setShowAllRanks] = useState(false);
  useEscape(onClose);

  const load = React.useCallback(() => {
    setFailed(false);
    fetchWall()
      .then(data => {
        setFavourites(data.favourites);
        setMine(data.mine);
      })
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const byId = useMemo(() => new Map(items.map(i => [i.id, i])), [items]);

  // Each guest appears once. A pick made just now replaces whatever the server listed for that guest,
  // in case storage hasn't caught up yet.
  const ownId = mine ?? justPosted?.guest ?? loadOwnFavourite()?.guest ?? null;
  const entries = useMemo(() => {
    let list = (favourites ?? []).filter(f => byId.has(f.item));
    if (justPosted?.guest && byId.has(justPosted.item)) {
      list = [justPosted, ...list.filter(f => f.guest !== justPosted.guest)];
    }
    return list;
  }, [favourites, justPosted, byId]);
  const own = ownId ? entries.find(f => f.guest === ownId) ?? null : null;

  const ranking = useMemo(() => {
    const counts = new Map<string, number>();
    entries.forEach(f => counts.set(f.item, (counts.get(f.item) ?? 0) + 1));
    return [...counts.entries()]
      .map(([id, count]) => ({ item: byId.get(id)!, count }))
      .sort((a, b) => b.count - a.count || a.item.title.localeCompare(b.item.title));
  }, [entries, byId]);

  const top = ranking[0]?.count ?? 0;
  const shown = filter ? entries.filter(f => f.item === filter) : entries;
  const isOwn = (f: Favourite) => !!ownId && f.guest === ownId;
  const loading = favourites === null && !failed;

  return (
    <Overlay label="Guest favourites">
      <div className="w-full max-w-6xl mx-auto px-5 md:px-10 lg:px-16 pt-5 md:pt-10 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-4xl md:text-6xl font-display font-bold leading-[1.05]">guest favourites</h2>
            <ScribbleUnderline id="wall-scribble" draw={!reduce} delay={0.2} className="mt-1 h-3 md:h-5 w-44 md:w-80" />
            <p className="mt-3 text-base md:text-lg text-stone-700">
              {loading
                ? 'Loading the wall…'
                : entries.length === 0
                ? 'Nobody has picked yet. You could be first!'
                : `${entries.length} ${entries.length === 1 ? 'guest has' : 'guests have'} picked their favourite thing in the cb flat.`}
            </p>
          </div>
          <CloseButton onClick={onClose} />
        </div>

        {failed && (
          <div className="mt-8 rounded-3xl border-2 border-black bg-white p-6 text-center">
            <p className="text-lg">Couldn&apos;t load the wall just now.</p>
            <button onClick={load} className="mt-3 underline font-bold">try again</button>
          </div>
        )}

        <div className="mt-6 md:mt-10 lg:grid lg:grid-cols-12 lg:gap-12">
          {/* Ranking */}
          <section className="lg:col-span-5" aria-label="Most loved">
            <div className="lg:sticky lg:top-6">
              <h3 className="text-xl md:text-2xl font-bold mb-3">most loved</h3>
              {loading ? (
                <div className="space-y-2" aria-hidden="true">
                  {[0, 1, 2].map(i => <div key={i} className="h-16 rounded-2xl bg-black/5 animate-pulse" />)}
                </div>
              ) : ranking.length === 0 ? (
                <p className="text-stone-500">The ranking shows up once guests start picking.</p>
              ) : (
                <ol className="space-y-2">
                  {(showAllRanks ? ranking : ranking.slice(0, TOP_RANKS)).map(({ item, count }, i) => {
                    const active = filter === item.id;
                    return (
                      <motion.li
                        key={item.id}
                        layout={!reduce}
                        initial={reduce ? false : { opacity: 0, x: -16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: Math.min(i, 8) * 0.05 }}
                      >
                        <button
                          onClick={() => setFilter(active ? null : item.id)}
                          aria-pressed={active}
                          aria-label={`${item.title}: ${count} ${count === 1 ? 'pick' : 'picks'}${i === 0 && count === top ? ', top pick' : ''}`}
                          className={`w-full flex items-center gap-3 rounded-2xl border-2 p-2 pr-4 text-left transition-colors ${
                            active ? 'border-black bg-[#8CC63F]/30' : 'border-black/10 bg-white/70 hover:border-black/40'
                          }`}
                        >
                          <span className="relative shrink-0">
                            <Sticker item={item} className="w-12 h-12 md:w-14 md:h-14" />
                            {i === 0 && count === top && (
                              <Crown size={20} className="absolute -top-3 -left-2 -rotate-12 fill-[#FFD84D] text-black" aria-hidden="true" />
                            )}
                          </span>
                          <span className="flex-1 min-w-0">
                            <span className="flex items-baseline justify-between gap-2">
                              <span className="font-bold text-lg leading-tight truncate">{item.title}</span>
                              <span className="font-bold text-lg tabular-nums">{count}</span>
                            </span>
                            <span className="mt-1.5 block h-2.5 rounded-full bg-black/10 overflow-hidden">
                              <motion.span
                                className="block h-full rounded-full bg-black"
                                initial={reduce ? false : { width: 0 }}
                                animate={{ width: `${(count / top) * 100}%` }}
                                transition={{ delay: 0.2 + Math.min(i, 8) * 0.05, duration: 0.6, ease: 'easeOut' }}
                              />
                            </span>
                          </span>
                        </button>
                      </motion.li>
                    );
                  })}
                </ol>
              )}
              {ranking.length > TOP_RANKS && (
                <button onClick={() => setShowAllRanks(v => !v)} className="mt-2 text-sm font-bold underline">
                  {showAllRanks ? 'show top 5' : `show all ${ranking.length}`}
                </button>
              )}
              <button
                onClick={onChangePick}
                className="mt-4 w-full py-3 rounded-[2rem] border-[3px] border-black bg-white font-bold text-lg hover:bg-stone-100 transition-colors"
              >
                {own ? 'change my pick' : 'pick your favourite'}
              </button>
            </div>
          </section>

          {/* Notes */}
          <section className="lg:col-span-7 mt-10 lg:mt-0" aria-label="Notes from guests">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="text-xl md:text-2xl font-bold">
                {filter ? <>notes on the {byId.get(filter)?.title}</> : 'notes from guests'}
              </h3>
              {filter && (
                <button onClick={() => setFilter(null)} className="flex items-center gap-1 text-sm font-bold underline shrink-0">
                  <ArrowLeft size={16} /> show all
                </button>
              )}
            </div>
            {!loading && shown.length === 0 && <p className="text-stone-500">No notes yet.</p>}
            <ul className="columns-1 sm:columns-2 gap-4">
              {shown.map((f, i) => {
                const item = byId.get(f.item)!;
                const mine = isOwn(f);
                return (
                  <motion.li
                    key={f.guest ?? `${f.at}-${f.name}`}
                    className="break-inside-avoid mb-5"
                    initial={reduce ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i, 10) * 0.04 }}
                    style={{ rotate: reduce ? 0 : tilt(`${f.name}${f.at}`) }}
                  >
                    {f.note && (
                      <Bubble className={mine ? 'bg-[#f3fbe9]' : ''}>
                        <p className="text-lg leading-snug break-words">{f.note}</p>
                      </Bubble>
                    )}
                    <div className={`flex items-center gap-3 ${f.note ? 'mt-3' : ''}`}>
                      <button
                        onClick={() => setFilter(item.id)}
                        aria-label={`Show notes on the ${item.title}`}
                        className="shrink-0"
                      >
                        <Sticker item={item} className="w-12 h-12" />
                      </button>
                      <div className="min-w-0 leading-tight">
                        <p className="font-bold truncate">
                          {f.name}
                          {mine && <span className="ml-2 align-middle text-xs font-bold bg-black text-white rounded-full px-2 py-0.5">you</span>}
                        </p>
                        <p className="text-sm text-stone-500 truncate">
                          picked the {item.title} · {timeAgo(f.at)}
                        </p>
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </Overlay>
  );
};
