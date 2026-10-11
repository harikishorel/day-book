import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/session';
import { getWorkspaceState } from '@/lib/workspace';
import { getActivityInRange } from '@/services/entryService';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'private, no-store' };

const schema = z.object({
  ws: z.string().min(1),
  year: z.coerce.number().int().min(1970).max(2100),
});

export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE });

  const query = request.nextUrl.searchParams;
  const parsed = schema.safeParse({ ws: query.get('ws'), year: query.get('year') });
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400, headers: NO_STORE });

  const { current } = await getWorkspaceState(user.id);
  if (current.id !== parsed.data.ws) {
    return NextResponse.json({ error: 'Workspace changed' }, { status: 409, headers: NO_STORE });
  }

  const { year } = parsed.data;
  const rows = await getActivityInRange(user.id, current, `${year}-01-01`, `${year}-12-31`);
  return NextResponse.json({ rows }, { headers: NO_STORE });
}
