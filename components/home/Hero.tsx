'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { Camera } from 'lucide-react';
import { LiveF91 } from '../watch/LiveF91';

const step = (p: number, from: number) => Math.max(0, Math.min(1, (p - from) / 0.25));

/** One working watch that stays put while the page talks. Scrolling turns it over and back. */
export function Hero() {
  const section = useRef<HTMLElement>(null);
  const turn = useRef(0);
  useEffect(() => {
    const scroll = () => {
      const box = section.current!.getBoundingClientRect();
      const p = -box.top / Math.max(1, box.height - window.innerHeight);
      turn.current = Math.PI * (step(p, 0.15) + step(p, 0.65));
    };
    scroll();
    window.addEventListener('scroll', scroll, { passive: true });
    return () => window.removeEventListener('scroll', scroll);
  }, []);

  const panel = 'flex min-h-[55vh] flex-col justify-center lg:min-h-[88vh]';
  return (
    <section ref={section} className="relative lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-8">
      <div className="sticky top-0 z-10 h-[52vh] bg-bg lg:order-2 lg:h-screen lg:py-6">
        <LiveF91 turn={turn} />
      </div>
      <div className="lg:-mt-6">
        <div className={panel}>
          <h1 className="display text-[clamp(4rem,9vw,8.5rem)]">Every button, explained</h1>
          <p className="mt-6 max-w-md text-xl text-ink-2">Show us your watch. You get its own manual from the maker, taught one press at a time.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/identify?mode=photo" className="btn btn-primary"><Camera size={16} /> Upload a picture</Link>
            <Link href="/identify?mode=describe" className="btn">Describe my watch</Link>
          </div>
        </div>
        <div className={panel}>
          <h2 className="display text-6xl sm:text-7xl">Look at the back</h2>
          <p className="mt-5 max-w-md text-xl text-ink-2">The number stamped there names your manual. This F-91W is a 593.</p>
          <p className="mt-6"><a href="#find" className="btn">Find my number</a></p>
        </div>
        <div className={panel}>
          <h2 className="display text-6xl sm:text-7xl">Then press what it presses</h2>
          <p className="mt-5 max-w-md text-xl text-ink-2">Tell us what your watch shows and what you want. You get the fewest presses that take you there.</p>
          <p className="mt-6"><Link href="/watch/casio-593/go" className="btn">Set this watch</Link></p>
        </div>
      </div>
    </section>
  );
}
