import { Identify } from '@/components/identify/Identify';

export default async function Page({ searchParams }: { searchParams: Promise<{ mode?: string; text?: string }> }) {
  const { mode, text } = await searchParams;
  return <Identify mode={mode === 'describe' || mode === 'type' ? mode : 'photo'} text={(text ?? '').slice(0, 200)} />;
}
