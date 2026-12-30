'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, Check } from 'lucide-react';
import type { Lesson, Watch } from '@/lib/schema';
import { toggleBookmark, useSaved } from '@/lib/collection';
import { WatchView } from '../watch/WatchView';
import { Cite } from './Cited';
import { ManualPage } from './ManualPage';
import { TypeNote } from './TypeNote';

export function LessonView({ watch, lesson, like }: { watch: Watch; lesson: Lesson; like: string }) {
  const [at, setAt] = useState(0);
  const [presses, setPresses] = useState(0);
  const [hint, setHint] = useState('');
  const saved = useSaved().bookmarks.some((b) => b.watch === watch.id && b.lesson === lesson.id);
  const last = lesson.steps.length - 1;
  // `at` runs one past the end for the finished state; keep the final step on hand for it.
  const step = lesson.steps[Math.min(at, last)]!;
  const go = useCallback((n: number) => { setAt(Math.max(0, Math.min(n, lesson.steps.length))); setPresses(0); setHint(''); }, [lesson]);
  const done = at > last;

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(at + 1);
      if (e.key === 'ArrowLeft') go(at - 1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [at, go]);

  // The screen on the diagram is what the previous press left behind, then what this one produces.
  const before = lesson.steps[at - 1]?.screen ?? null;
  const screen = done ? step.screen : presses > 0 ? step.screen : before ?? step.screen;
  // A crown stays where the last pull left it until a step pushes it back.
  const moved = lesson.steps.slice(0, at + 1).findLast((x) => x.press === 'pull' || x.press === 'push');
  const crown = !done && moved?.press === 'pull' ? (Math.min(moved.times, 2) as 1 | 2) : 0;

  function onPress(id: string, held: boolean) {
    if (done) return;
    if (id !== step.button) return setHint(`Not that one. Use ${watch.buttons.find((b) => b.id === step.button)?.label ?? 'Next'}.`);
    if (step.press === 'hold' && !held) return setHint('Hold it down a moment longer.');
    const need = step.press === 'tap' ? step.times : 1;
    if (presses + 1 >= need) go(at + 1);
    else { setPresses(presses + 1); setHint(`${need - presses - 1} more`); }
  }

  const verb = { tap: 'Press', hold: 'Press and hold', turn: 'Turn', pull: 'Pull out', push: 'Push in', none: '' }[step.press];
  const label = watch.buttons.find((b) => b.id === step.button)?.label;

  return (
    <div className="teach">
      <div className="teach-stage">
        <div className="teach-watch">
          {watch.unplaced
            ? <ManualPage id={watch.id} url={watch.source.url} page={step.cite.page} />
            : <WatchView watch={watch} screen={screen ?? null} target={done ? null : step.button} onPress={onPress} crown={crown} />}
        </div>
      </div>
      <div className="teach-text">
        <div className="flex items-center justify-between gap-3">
          <Link href={`/watch/${watch.id}${like && `?for=${encodeURIComponent(like)}`}`} className="btn btn-quiet -ml-4"><ArrowLeft size={16} /> {watch.model}</Link>
          <button type="button" className="btn btn-quiet" aria-pressed={saved} onClick={() => toggleBookmark(watch.id, lesson.id)}>
            <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Bookmarked' : 'Bookmark'}
          </button>
        </div>
        <h1 className="display mt-2 text-5xl sm:text-7xl">{lesson.title}</h1>
        {like && <TypeNote brand={like} />}
        {!!lesson.cautions?.length && (
          <div className="card mt-4 p-4" role="note">
            <p className="font-semibold">Before you start</p>
            <ul className="mt-1 space-y-1">{lesson.cautions.map((c) => <li key={c.text}>{c.text} <Cite cite={c.cite} source={watch.source} /></li>)}</ul>
          </div>
        )}
        <ol className="mt-5 flex gap-1" aria-label="Steps">
          {lesson.steps.map((_, i) => (
            <li key={i} className="flex-1">
              <button type="button" className="block h-6 w-full" onClick={() => go(i)} aria-label={`Step ${i + 1}`} aria-current={i === at ? 'step' : undefined}>
                <span className={`block h-1.5 rounded-full ${i < at ? 'bg-ink' : i === at ? 'bg-accent' : 'bg-line'}`} />
              </button>
            </li>
          ))}
        </ol>
        <div key={at} className="enter min-h-48" aria-live="polite">
          {done ? (
            <>
              <p className="mt-6 flex items-center gap-2 text-2xl font-medium"><Check /> Done</p>
              <p className="mt-2 text-ink-2">That is the whole procedure. Try it on your wrist.</p>
            </>
          ) : (
            <>
              <p className="mt-4 text-muted">Step {at + 1} of {lesson.steps.length}{label && ` · ${step.press === 'tap' && step.times > 1 ? `Press ${label} ${step.times} times` : `${verb} ${label}`}`}</p>
              <p className="mt-2 text-2xl leading-snug font-medium">{step.text}</p>
              <p className="mt-3"><Cite cite={step.cite} source={watch.source} /> <span className="cite">“{step.cite.quote}”</span></p>
              <p className="mt-2 min-h-6 text-accent" role="status">{hint}</p>
            </>
          )}
        </div>
        <div className="mt-4 flex gap-2">
          <button type="button" className="btn flex-1" disabled={at === 0} onClick={() => go(at - 1)}><ArrowLeft size={16} /> Previous</button>
          {done
            ? <button type="button" className="btn btn-primary flex-1" onClick={() => go(0)}>Start again</button>
            : <button type="button" className="btn btn-primary flex-1" onClick={() => go(at + 1)}>{at === last ? 'Finish' : 'Next'} <ArrowRight size={16} /></button>}
        </div>
        {!done && step.button && !watch.unplaced && <p className="mt-3 text-sm text-muted">Or press the highlighted button on the watch</p>}
      </div>
    </div>
  );
}
