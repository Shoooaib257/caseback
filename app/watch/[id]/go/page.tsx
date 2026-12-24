import { notFound } from 'next/navigation';
import { Guide } from '@/components/go/Guide';
import { SIMS } from '@/lib/sim';
import { getWatch } from '@/lib/store';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Only watches with a simulator can have their presses planned.
  const watch = SIMS[id] && await getWatch(id);
  if (!watch) notFound();
  return <Guide key={watch.id} watch={watch} />;
}
