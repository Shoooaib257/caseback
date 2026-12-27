import Link from 'next/link';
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
      <section>
        <h2 className="display text-6xl sm:text-7xl">Is it running fast?</h2>
        <p className="mt-4 max-w-md text-xl text-ink-2">Hold a mechanical watch to the microphone and hear how many seconds a day it gains or loses.</p>
        <p className="mt-6"><Link href="/doctor" className="btn">Open watch doctor</Link></p>
      </section>
      <div id="find" className="scroll-mt-8"><Search watches={watches.map(summarize)} /></div>
    </div>
  );
}
