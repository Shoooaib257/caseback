import { Speedrun } from '@/components/play/Speedrun';
import { bundled } from '@/data/watches';
import { SIMS } from '@/lib/sim';

export default function Page() {
  return <Speedrun watches={bundled.filter((w) => SIMS[w.id])} />;
}
