import { notFound } from 'next/navigation';
import { ManualView } from '@/components/manual/ManualView';
import { getWatch, listWatches } from '@/lib/store';

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ for?: string }> }) {
  const watch = await getWatch((await params).id);
  if (!watch) notFound();
  const others = (await listWatches()).filter((w) => w.id !== watch.id).slice(0, 12);
  const { for: like } = await searchParams;
  return <ManualView key={watch.id} watch={watch} others={others} like={typeof like === 'string' ? like.slice(0, 40) : ''} />;
}
