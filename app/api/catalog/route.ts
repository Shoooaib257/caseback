import { find } from '@/lib/find';

export async function GET(request: Request) {
  return Response.json(await find((new URL(request.url).searchParams.get('q') ?? '').slice(0, 80)));
}
