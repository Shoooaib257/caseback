import { notFound } from 'next/navigation';
import { ManualView } from '@/components/manual/ManualView';
import { covers } from '@/lib/calibres';
import { modelNamed } from '@/lib/catalog';
import { getWatch, listWatches } from '@/lib/store';

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ for?: string; model?: string }> }) {
  const watch = await getWatch((await params).id);
  if (!watch) notFound();
  const others = (await listWatches()).filter((w) => w.id !== watch.id).slice(0, 12);
  const { for: like, model: ref } = await searchParams;
  const named = typeof ref === 'string' ? await modelNamed(ref, watch.brand) : undefined;
  // Only a model whose maker names this very movement is mentioned.
  const model = named?.calibre && (watch.module === named.calibre || covers(watch.module, named.calibre)) ? named : undefined;
  return <ManualView key={watch.id} watch={watch} others={others} like={typeof like === 'string' ? like.slice(0, 40) : ''} model={model} />;
}
