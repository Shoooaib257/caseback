import { notFound } from 'next/navigation';
import { ManualView } from '@/components/manual/ManualView';
import { getWatch } from '@/lib/store';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const watch = await getWatch((await params).id);
  if (!watch) notFound();
  return <ManualView key={watch.id} watch={watch} />;
}
