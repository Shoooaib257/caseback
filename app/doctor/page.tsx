import type { Metadata } from 'next';
import { Doctor } from '@/components/doctor/Doctor';

export const metadata: Metadata = { title: 'Watch doctor · Caseback' };

export default async function Page({ searchParams }: { searchParams: Promise<{ calibre?: string }> }) {
  const { calibre } = await searchParams;
  return <Doctor calibre={typeof calibre === 'string' ? calibre : ''} />;
}
