import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trash2, LogOut, RotateCw, Pencil } from 'lucide-react';
import { ScribbleUnderline } from './doodles';
import type { Favourite, WallItem } from './GuestWall';

type AdminEntry = Favourite & { guest: string };
type Draft = { item: string; name: string; note: string };

const MAX_NAME = 30;
const MAX_NOTE = 120;

const CREAM = { background: '#fff6e6', backgroundImage: 'linear-gradient(180deg, #fff6e6 0%, #ffe7ba 100%)' };

const formatDate = (at: number) =>
  new Date(at).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

const adminRequest = async (password: string, body: Record<string, unknown>) => {
  const res = await fetch('/api/admin', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ password, ...body }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${data.error || 'something went wrong, try again'} (${res.status})`);
  return data;
};

// Typed on the lock screen instead of the passcode to open this page (also checked by api/admin.ts)
export const ADMIN_PASSWORD = '150723';

export const AdminPage = ({ password, items, onExit }: { password: string; items: WallItem[]; onExit: () => void; key?: React.Key }) => {
  const [entries, setEntries] = useState<AdminEntry[] | null>(null);
  const [error, setError] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const byId = useMemo(() => new Map(items.map(i => [i.id, i])), [items]);

  const load = React.useCallback(() => {
    setError('');
    setEntries(null);
    adminRequest(password, { action: 'list' })
      .then(data => setEntries(data.favourites ?? []))
      .catch(err => setError(err.message));
  }, [password]);
  useEffect(load, [load]);

  const startEdit = (entry: AdminEntry) => {
    setConfirmId(null);
    setEditingId(entry.guest);
    setDraft({ item: entry.item, name: entry.name, note: entry.note });
    setError('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(null);
  };

  const saveEdit = async (guest: string) => {
    if (!draft || !draft.name.trim()) return;
    setSaving(true);
    setError('');
    try {
      const data = await adminRequest(password, { action: 'edit', guest, ...draft });
      setEntries(list => list?.map(e => (e.guest === guest ? { ...e, ...data.favourite } : e)) ?? null);
      cancelEdit();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'could not save, try again');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    setDeletingId(id);
    setError('');
    try {
      await adminRequest(password, { action: 'delete', guest: id });
      setEntries(list => list?.filter(e => e.guest !== id) ?? null);
      setConfirmId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'could not delete, try again');
    } finally {
      setDeletingId(null);
    }
  };

  const q = query.trim().toLowerCase();
  const shown = (entries ?? []).filter(
    e => !q || e.name.toLowerCase().includes(q) || e.note.toLowerCase().includes(q) || byId.get(e.item)?.title.toLowerCase().includes(q)
  );

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Guest wall admin"
      className="fixed inset-0 z-[310] overflow-y-auto overscroll-contain"
      style={CREAM}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="w-full max-w-3xl mx-auto px-5 md:px-8 pt-6 md:pt-12 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-stone-500">admin</p>
            <h1 className="text-4xl md:text-5xl font-display font-bold leading-[1.05]">guest wall notes</h1>
            <ScribbleUnderline id="admin-scribble" className="mt-1 h-3 md:h-4 w-44 md:w-64" />
          </div>
          <button
            onClick={onExit}
            className="shrink-0 flex items-center gap-2 rounded-full bg-white border-2 border-black px-4 py-2 font-bold hover:bg-stone-100 transition-colors"
          >
            <LogOut size={18} aria-hidden="true" /> lock
          </button>
        </div>

        <p className="mt-4 text-base md:text-lg text-stone-700 leading-snug">
          Edit a guest&apos;s pick, name or note, or delete it to remove the pick from the wall and the ranking. Guests see changes the next time they open the wall.
        </p>

        <div className="mt-6 flex gap-2">
          <label htmlFor="admin-search" className="sr-only">Search notes</label>
          <input
            id="admin-search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="search names, notes or items"
            className="flex-1 min-w-0 bg-white border-[3px] border-black rounded-2xl px-4 py-3 text-lg placeholder:text-stone-300 focus:outline-none focus:ring-4 focus:ring-black/10"
          />
          <button
            onClick={load}
            aria-label="Refresh"
            className="shrink-0 w-[3.25rem] rounded-2xl bg-white border-[3px] border-black flex items-center justify-center hover:bg-stone-100"
          >
            <RotateCw size={20} />
          </button>
        </div>

        <p aria-live="polite" className="mt-3 min-h-[1.5rem] text-sm">
          {error ? (
            <span className="text-red-600">{error}</span>
          ) : entries === null ? (
            'Loading…'
          ) : (
            `${entries.length} ${entries.length === 1 ? 'pick' : 'picks'} on the wall${q ? `, ${shown.length} matching` : ''}`
          )}
        </p>

        <ul className="mt-2 space-y-3">
          <AnimatePresence initial={false}>
            {shown.map(entry => {
              const item = byId.get(entry.item);
              const confirming = confirmId === entry.guest;
              const deleting = deletingId === entry.guest;
              const editing = editingId === entry.guest && draft;
              return (
                <motion.li
                  key={entry.guest}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -40, height: 0, marginTop: 0 }}
                  className="rounded-3xl border-2 border-black bg-white p-4 flex gap-3 md:gap-4"
                >
                  <span className="shrink-0 w-12 h-12 md:w-14 md:h-14 rounded-2xl border-2 border-black/10 flex items-center justify-center">
                    {(editing ? byId.get(draft.item) : item) && (
                      <img src={(editing ? byId.get(draft.item) : item)!.icon} alt="" className="w-[78%] h-[78%] object-contain" />
                    )}
                  </span>
                  {editing ? (
                    <form
                      className="flex-1 min-w-0"
                      onSubmit={e => { e.preventDefault(); saveEdit(entry.guest); }}
                      aria-label={`Edit ${entry.name}'s pick`}
                    >
                      <p className="text-sm font-bold">item</p>
                      <div className="mt-1 grid grid-cols-7 gap-1.5" role="radiogroup" aria-label="Item">
                        {items.map(option => {
                          const on = option.id === draft.item;
                          return (
                            <button
                              key={option.id}
                              type="button"
                              role="radio"
                              aria-checked={on}
                              aria-label={option.title}
                              onClick={() => setDraft(d => d && { ...d, item: option.id })}
                              className={`aspect-square rounded-xl border-2 flex items-center justify-center transition-colors ${
                                on ? 'bg-[#8CC63F] border-black' : 'bg-white border-black/10 hover:border-black/40'
                              }`}
                            >
                              <img src={option.icon} alt="" className="w-[76%] h-[76%] object-contain" />
                            </button>
                          );
                        })}
                      </div>
                      <p className="mt-1 text-sm text-stone-500">{byId.get(draft.item)?.title}</p>

                      <label htmlFor={`edit-name-${entry.guest}`} className="block mt-3 text-sm font-bold">name</label>
                      <input
                        id={`edit-name-${entry.guest}`}
                        value={draft.name}
                        maxLength={MAX_NAME}
                        onChange={e => setDraft(d => d && { ...d, name: e.target.value.slice(0, MAX_NAME) })}
                        className="mt-1 w-full bg-white border-2 border-black rounded-xl px-3 py-2 text-lg focus:outline-none focus:ring-4 focus:ring-black/10"
                      />

                      <label htmlFor={`edit-note-${entry.guest}`} className="block mt-3 text-sm font-bold">
                        note <span className="font-normal text-stone-400">{draft.note.length}/{MAX_NOTE}</span>
                      </label>
                      <textarea
                        id={`edit-note-${entry.guest}`}
                        value={draft.note}
                        maxLength={MAX_NOTE}
                        rows={2}
                        onChange={e => setDraft(d => d && { ...d, note: e.target.value.slice(0, MAX_NOTE) })}
                        className="mt-1 w-full resize-none bg-white border-2 border-black rounded-xl px-3 py-2 text-lg leading-snug focus:outline-none focus:ring-4 focus:ring-black/10"
                      />

                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="submit"
                          disabled={saving || !draft.name.trim()}
                          className="rounded-full bg-black text-white px-5 py-2 font-bold hover:bg-stone-800 disabled:opacity-50"
                        >
                          {saving ? 'saving…' : 'save'}
                        </button>
                        <button
                          type="button"
                          onClick={cancelEdit}
                          disabled={saving}
                          className="rounded-full border-2 border-black px-4 py-2 font-bold hover:bg-stone-100"
                        >
                          cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-lg leading-tight break-words">{entry.name}</p>
                    <p className="text-sm text-stone-500">
                      picked the {item?.title ?? entry.item} · {formatDate(entry.at)}
                    </p>
                    {entry.note ? (
                      <p className="mt-2 text-lg leading-snug break-words">&ldquo;{entry.note}&rdquo;</p>
                    ) : (
                      <p className="mt-2 text-sm italic text-stone-400">no note</p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {confirming ? (
                        <>
                          <button
                            onClick={() => remove(entry.guest)}
                            disabled={deleting}
                            className="rounded-full bg-red-600 text-white px-4 py-2 font-bold hover:bg-red-700 disabled:opacity-60"
                          >
                            {deleting ? 'deleting…' : 'yes, delete it'}
                          </button>
                          <button
                            onClick={() => setConfirmId(null)}
                            disabled={deleting}
                            className="rounded-full border-2 border-black px-4 py-2 font-bold hover:bg-stone-100"
                          >
                            cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => startEdit(entry)}
                            className="flex items-center gap-1.5 rounded-full border-2 border-black px-4 py-2 font-bold hover:bg-stone-100 transition-colors"
                          >
                            <Pencil size={16} aria-hidden="true" /> edit
                          </button>
                          <button
                            onClick={() => { cancelEdit(); setConfirmId(entry.guest); }}
                            className="flex items-center gap-1.5 rounded-full border-2 border-black px-4 py-2 font-bold hover:bg-red-50 hover:border-red-600 hover:text-red-700 transition-colors"
                          >
                            <Trash2 size={16} aria-hidden="true" /> delete
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  )}
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>

        {entries && entries.length === 0 && !error && (
          <p className="mt-6 text-center text-stone-500">No picks yet.</p>
        )}
      </div>
    </motion.div>
  );
};
