import { Collection } from '@/components/home/Library';
import { summarize } from '@/lib/search';
import { listWatches } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function Page() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="display mb-8 text-5xl">Collection</h1>
      <Collection watches={(await listWatches()).map(summarize)} />
    </div>
  );
}
