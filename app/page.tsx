import { Hero } from '@/components/home/Hero';
import { Search } from '@/components/home/Library';
import { Rail } from '@/components/home/Tiles';
import { summarize } from '@/lib/search';
import { listWatches } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const watches = await listWatches();
  return (
    <div className="space-y-24">
      <Hero />
      <Rail title="In the library" watches={watches} />
      <div id="find" className="scroll-mt-8"><Search watches={watches.map(summarize)} /></div>
    </div>
  );
}
