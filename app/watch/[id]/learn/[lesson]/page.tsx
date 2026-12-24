import { notFound } from 'next/navigation';
import { LessonView } from '@/components/manual/Lesson';
import { getWatch } from '@/lib/store';

export default async function Page({ params }: { params: Promise<{ id: string; lesson: string }> }) {
  const { id, lesson } = await params;
  const watch = await getWatch(id);
  const found = watch?.lessons.find((l) => l.id === lesson);
  if (!watch || !found) notFound();
  return <LessonView key={found.id} watch={watch} lesson={found} />;
}
