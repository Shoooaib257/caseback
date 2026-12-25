import { Collection } from '@/components/home/Library';
import { listWatches } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function Page() {
  return (
    <div className="pt-4 lg:pt-10">
      <h1 className="display mb-10 text-6xl sm:text-8xl">Collection</h1>
      <Collection watches={await listWatches()} />
    </div>
  );
}
