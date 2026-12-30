import type { Cite as C, Watch } from '@/lib/schema';

export function Cite({ cite, source }: { cite: C; source: Watch['source'] }) {
  return (
    <span className="cite">
      <a href={`${source.url}#page=${cite.page}`} target="_blank" rel="noreferrer" title={`Manual says: “${cite.quote}”`}>
        Manual p. {cite.page}
      </a>
      {cite.picture && ' · number read from the page picture, check it there'}
    </span>
  );
}
