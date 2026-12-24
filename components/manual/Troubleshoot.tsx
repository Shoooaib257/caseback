'use client';
import { useState } from 'react';
import type { Watch } from '@/lib/schema';
import { matchProblems } from '@/lib/troubleshoot';
import { Cite } from './Cited';

export function Troubleshoot({ watch }: { watch: Watch }) {
  const [query, setQuery] = useState('');
  const matches = matchProblems(watch.troubleshooting, query);
  return (
    <div>
      <label className="block text-sm text-ink-2" htmlFor="problem">What is it doing?</label>
      <input id="problem" className="field mt-1" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="The alarm is not ringing" />
      {query && !matches.length && (
        <p className="mt-3 text-ink-2" role="status">
          The {watch.model} manual has nothing on that. Contact an authorised {watch.brand} service centre, or{' '}
          <a className="underline" href={watch.source.url} target="_blank" rel="noreferrer">read the original manual</a>.
        </p>
      )}
      <ul className="mt-3 space-y-2">
        {matches.map((t) => (
          <li key={t.problem} className="card">
            <details open={matches.length === 1}>
              <summary className="cursor-pointer p-4 font-medium">{t.problem}</summary>
              <ol className="space-y-3 px-4 pb-4">
                {t.steps.map((s) => <li key={s.text}>{s.text} <Cite cite={s.cite} source={watch.source} /></li>)}
              </ol>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
