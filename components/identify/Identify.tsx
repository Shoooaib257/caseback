'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ImagePlus, LoaderCircle, X } from 'lucide-react';
import type { Candidate, IdentifyResult } from '@/app/api/identify/route';
import { ByType } from './ByType';
import { preparePhoto, type Photo } from '@/lib/photo';

const VIEWS = [['front', 'Front', 'The dial or display'], ['back', 'Back', 'The number is printed here'], ['side', 'Side', 'Buttons and crown']] as const;
type View = (typeof VIEWS)[number][0];
const LEVEL = { exact: 'Exact: the number matches', likely: 'Likely: it looks the same', unsure: 'Unsure: check before trusting' };
const STAGE = { finding: 'Looking for the official manual', downloading: 'Downloading the manual', reading: 'Reading the manual. A new one takes a minute or two', checking: 'Checking every instruction against the text' };

export function Identify({ mode: initial, text }: { mode: 'photo' | 'describe' | 'type'; text: string }) {
  const router = useRouter();
  const [mode, setMode] = useState(initial);
  const [photos, setPhotos] = useState<Partial<Record<View, Photo>>>({});
  const [form, setForm] = useState({ brand: '', model: '', details: text });
  const [answers, setAnswers] = useState<string[]>([]);
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<IdentifyResult | null>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [dive, setDive] = useState(false);
  /** Photos cannot be read right now, so the owner reads the number off the back instead. */
  const [byHand, setByHand] = useState(false);

  async function add(view: View, file: File | undefined) {
    if (!file) return;
    setError('');
    try {
      const photo = await preparePhoto(file);
      setPhotos((p) => ({ ...p, [view]: photo }));
      setResult(null);
    } catch (e) { setError((e as Error).message); }
  }

  useEffect(() => {
    if (mode !== 'photo') return;
    const paste = (e: ClipboardEvent) => {
      const file = [...(e.clipboardData?.files ?? [])][0];
      const free = VIEWS.find(([v]) => !photos[v])?.[0];
      if (file && free) add(free, file);
    };
    window.addEventListener('paste', paste);
    return () => window.removeEventListener('paste', paste);
  }, [mode, photos]);

  const images = VIEWS.flatMap(([view]) => (photos[view] ? [{ view, data: photos[view].data, width: photos[view].width, height: photos[view].height }] : []));

  async function ask(extra = answers) {
    setError(''); setResult(null); setBusy(mode === 'photo' ? 'Looking at your watch' : 'Matching your description');
    const description = [form.brand && `Brand: ${form.brand}`, form.model && `Model or number: ${form.model}`, form.details, ...extra]
      .filter(Boolean).join('\n');
    try {
      const res = await fetch('/api/identify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ images: mode === 'photo' ? images : [], description }) });
      const data = await res.json().catch(() => ({ error: 'The server did not answer.' }));
      if (!res.ok) { setError(data.error); setByHand(data.code === 'no-key' || data.code === 'busy'); }
      else setResult(data);
    } catch { setError('Could not reach the server. Check your connection.'); }
    setBusy('');
  }

  async function open(id: string, like: string, model: string) {
    // Keep the owner's photo so the manual can put buttons on it.
    const front = mode === 'photo' ? photos.front : undefined;
    if (front && result?.buttons.length) {
      try { localStorage.setItem(`photo:${id}`, JSON.stringify({ url: front.url, spots: result.buttons })); } catch {}
    }
    setDive(true);
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => router.push(`/watch/${id}?${new URLSearchParams(like ? { for: like } : { model })}`), calm ? 0 : 700);
  }

  async function confirm(c: Pick<Candidate, 'brand' | 'model' | 'module' | 'id'>, like = '') {
    if (c.id) return open(c.id, like, c.model);
    setError(''); setBusy(STAGE.finding);
    try {
      const res = await fetch('/api/manual', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ brand: c.brand, model: c.model, module: c.module }) });
      if (!res.ok || !res.body) throw new Error((await res.json()).error);
      let buffer = '';
      for await (const chunk of res.body.pipeThrough(new TextDecoderStream()) as unknown as AsyncIterable<string>) {
        buffer += chunk;
        const lines = buffer.split('\n');
        buffer = lines.pop()!;
        for (const line of lines) {
          const msg = JSON.parse(line);
          if (msg.error) throw new Error(msg.error);
          if (msg.stage) setBusy(STAGE[msg.stage as keyof typeof STAGE]);
          if (msg.id) { setBusy(''); return open(msg.id, like, c.model); }
        }
      }
      throw new Error('The connection dropped. Try again.');
    } catch (e) { setError((e as Error).message); setBusy(''); }
  }

  const ready = mode === 'photo' ? images.length > 0 : !!(form.brand || form.model || form.details).trim();

  return (
    <div className="mx-auto max-w-4xl pt-4 lg:pt-10">
      {dive && <div className="dive" />}
      <h1 className="display text-6xl sm:text-8xl">Which watch is it?</h1>
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="How to identify">
        {(['photo', 'describe', 'type'] as const).map((m) => (
          <button key={m} type="button" className={`btn ${mode === m ? 'btn-primary' : ''}`} aria-pressed={mode === m} onClick={() => { setMode(m); setResult(null); setError(''); }}>
            {{ photo: 'Upload a picture', describe: 'Describe it', type: 'Titan, Fossil and others' }[m]}
          </button>
        ))}
      </div>

      {mode === 'type' ? (
        <ByType brand={form.brand} busy={!!busy} onOpen={(calibre, brand) => confirm({ brand: 'Miyota', model: `Calibre ${calibre}`, module: calibre, id: null }, brand || 'watch')} />
      ) : (
      <form className="mt-6" onSubmit={(e) => { e.preventDefault(); setAnswers([]); ask([]); }}>
        {mode === 'photo' ? (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              {VIEWS.map(([view, label, hint]) => (
                <div key={view} className="relative">
                  <label className="card flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden border-dashed p-4 text-center focus-within:border-accent hover:border-accent"
                    onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); add(view, e.dataTransfer.files[0]); }}>
                    {photos[view]
                      ? <img src={photos[view].url} alt={`${label} of your watch`} className="absolute inset-0 h-full w-full object-cover" />
                      : <><ImagePlus strokeWidth={1.5} /><span className="font-medium">{label}</span><span className="text-sm text-muted">{hint}</span></>}
                    <input type="file" accept="image/*" className="sr-only" onChange={(e) => { add(view, e.target.files?.[0]); e.target.value = ''; }} />
                  </label>
                  {photos[view] && (
                    <button type="button" className="btn absolute top-2 right-2 !px-3" aria-label={`Remove ${label} photo`} onClick={() => { setPhotos((p) => ({ ...p, [view]: undefined })); setResult(null); }}><X size={16} /></button>
                  )}
                </div>
              ))}
            </div>
            <p className="mt-2 text-sm text-muted">Drag, paste or tap to add. Photos are resized here, then sent to Groq for recognition.</p>
            {byHand && (
              <div className="card enter mt-4 grid gap-4 p-4 sm:grid-cols-2">
                {photos.back && <img src={photos.back.url} alt="The back of your watch" className="max-h-80 w-full rounded-lg object-contain" />}
                <div className="space-y-3">
                  <p className="font-medium">Read the number off the back</p>
                  <label className="block text-sm text-ink-2">Brand<input className="field mt-1" name="brand" autoComplete="off" value={form.brand} maxLength={60} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="Casio…" /></label>
                  <label className="block text-sm text-ink-2">Number<input className="field mt-1" name="number" autoComplete="off" spellCheck={false} value={form.model} maxLength={80} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="593…" /></label>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-ink-2">Brand<input className="field mt-1" value={form.brand} maxLength={60} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="Casio" /></label>
            <label className="text-sm text-ink-2">Model or caseback number<input className="field mt-1" value={form.model} maxLength={80} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="F-91W or 593" /></label>
            <label className="text-sm text-ink-2 sm:col-span-2">What it looks like
              <textarea className="field mt-1" rows={4} maxLength={1500} value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} placeholder="Square black resin, digital display, one button on the right and two on the left" />
            </label>
          </div>
        )}
        <button type="submit" className="btn btn-primary mt-4" disabled={!ready || !!busy}>Identify my watch</button>
      </form>
      )}

      <div role="status" aria-live="polite">
        {busy && <p className="mt-6 flex items-center gap-3"><LoaderCircle className="animate-spin" size={20} /> {busy}…</p>}
      </div>
      {error && (
        <p className="card enter mt-6 p-4" role="alert">
          {error.split(/(https:\/\/\S+)/).map((part, i) => (i % 2 ? <a key={i} className="break-all underline" href={part} target="_blank" rel="noreferrer">{part}</a> : part))}
          {mode !== 'type' && !byHand && <> <button type="button" className="underline" onClick={() => { setMode('type'); setError(''); setResult(null); }}>Find a guide by type</button></>}
        </p>
      )}

      {result && !busy && (
        <section className="enter mt-8" aria-label="Matches">
          {result.problem && <p className="card mb-3 p-4">{result.problem}</p>}
          <h2 className="text-2xl font-semibold">{result.candidates.length ? 'Is this your watch?' : 'No match yet'}</h2>
          {result.local && <p className="text-sm text-muted">Photos could not be read, so this comes from the words and numbers you typed.</p>}
          <ul className="mt-3 space-y-3">
            {result.candidates.map((c) => (
              <li key={c.brand + c.model} className="card flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className={`display text-4xl ${c.level === 'exact' ? 'stretch' : ''}`}>{c.model}</p>
                  <p className="text-ink-2">{c.brand}{c.module && ` · number ${c.module}`}</p>
                  <p className={`text-sm font-semibold ${c.level === 'exact' ? 'text-accent' : 'text-muted'}`}>{LEVEL[c.level]}</p>
                  <ul className="mt-1 text-sm text-muted">{c.evidence.map((e) => <li key={e}>{e}</li>)}</ul>
                </div>
                <button type="button" className="btn btn-primary" onClick={(e) => {
                  document.documentElement.style.setProperty('--x', `${e.clientX}px`);
                  document.documentElement.style.setProperty('--y', `${e.clientY}px`);
                  confirm(c);
                }}>Yes, this one</button>
              </li>
            ))}
          </ul>
          {result.wantPhoto && <p className="mt-3 text-ink-2">To be surer: {result.wantPhoto}</p>}
          {result.question && answers.length < 3 && (
            <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => {
              e.preventDefault();
              const next = [...answers, `Q: ${result.question} A: ${answer}`];
              setAnswers(next); setAnswer(''); ask(next);
            }}>
              <label className="min-w-64 flex-1">{result.question}<input className="field mt-1" value={answer} maxLength={200} onChange={(e) => setAnswer(e.target.value)} /></label>
              <button type="submit" className="btn" disabled={!answer.trim()}>Answer</button>
            </form>
          )}
          <p className="mt-4 text-sm text-muted">None of these? Add the caseback number and identify again, or <button type="button" className="underline" onClick={() => { setMode('type'); setResult(null); }}>find a guide by type</button>.</p>
        </section>
      )}
    </div>
  );
}
