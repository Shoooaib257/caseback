import Link from 'next/link';
import { Camera, PenLine } from 'lucide-react';
import { LiveF91 } from '@/components/watch/LiveF91';
import { Search } from '@/components/home/Library';
import { summarize } from '@/lib/search';
import { listWatches } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const watches = (await listWatches()).map(summarize);
  return (
    <div className="space-y-16">
      <section className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-4">
        <h1 className="display text-7xl sm:text-8xl lg:text-right lg:text-[clamp(4rem,7.2vw,7.5rem)]">Every<br />button,<span className="sr-only"> explained.</span></h1>
        <div className="w-full lg:w-[22rem]"><LiveF91 /></div>
        <p className="display text-7xl sm:text-8xl lg:text-[clamp(4rem,7.2vw,7.5rem)]" aria-hidden>explained.</p>
      </section>

      <section>
        <p className="max-w-xl text-lg text-ink-2">Show us your watch or describe it. You get its own manual, taken from the maker, taught one press at a time.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {([['photo', Camera, 'Upload a picture', 'Front, back and side. The caseback helps most.'],
             ['describe', PenLine, 'Describe my watch', 'Brand, dial, buttons, anything you can see.']] as const).map(([mode, Icon, title, text]) => (
            <Link key={mode} href={`/identify?mode=${mode}`} className="card flex items-start gap-4 p-6 transition-colors hover:border-accent">
              <Icon size={28} strokeWidth={1.5} />
              <span><span className="block text-xl font-semibold">{title}</span><span className="text-ink-2">{text}</span></span>
            </Link>
          ))}
        </div>
      </section>

      <Search watches={watches} />
    </div>
  );
}
