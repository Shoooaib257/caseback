'use client';
import { useSyncExternalStore } from 'react';

export interface Saved { watches: string[]; bookmarks: { watch: string; lesson: string }[] }
const KEY = 'caseback';
const EMPTY: Saved = { watches: [], bookmarks: [] };
let raw: string | null = null;
let value: Saved = EMPTY;

function read(): Saved {
  const next = localStorage.getItem(KEY);
  if (next === raw) return value;
  raw = next;
  try {
    const v = JSON.parse(next ?? '{}');
    value = { watches: Array.isArray(v.watches) ? v.watches : [], bookmarks: Array.isArray(v.bookmarks) ? v.bookmarks : [] };
  } catch { value = EMPTY; }
  return value;
}
const listeners = new Set<() => void>();
function write(next: Saved) {
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  window.addEventListener('storage', l);
  return () => { listeners.delete(l); window.removeEventListener('storage', l); };
}

export const useSaved = () => useSyncExternalStore(subscribe, read, () => EMPTY);

export function toggleWatch(id: string) {
  const s = read();
  write({ ...s, watches: s.watches.includes(id) ? s.watches.filter((w) => w !== id) : [...s.watches, id] });
}
export function toggleBookmark(watch: string, lesson: string) {
  const s = read();
  const has = s.bookmarks.some((b) => b.watch === watch && b.lesson === lesson);
  write({ ...s, bookmarks: has ? s.bookmarks.filter((b) => !(b.watch === watch && b.lesson === lesson)) : [...s.bookmarks, { watch, lesson }] });
}
