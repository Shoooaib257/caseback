import { notFound } from 'next/navigation';
import { ManualView } from '@/components/manual/ManualView';
import { getWatch, listWatches } from '@/lib/store';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const watch = await getWatch((await params).id);
  if (!watch) notFound();
  const others = (await listWatches()).filter((w) => w.id !== watch.id).slice(0, 12);
  return <ManualView key={watch.id} watch={watch} others={others} />;
}
