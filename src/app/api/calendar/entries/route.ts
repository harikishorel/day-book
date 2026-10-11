import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/session';
import { daysBetween, isValidISODate } from '@/lib/utils';
import { getWorkspaceState } from '@/lib/workspace';
import { getEntriesInRange } from '@/services/entryService';

export const dynamic = 'force-dynamic';

// A month-aligned window of up to four months. Anything wider is not something the UI asks for.
const MAX_SPAN_DAYS = 125;
const NO_STORE = { 'Cache-Control': 'private, no-store' };

const schema = z
  .object({
    ws: z.string().min(1),
    from: z.string().refine(isValidISODate),
    to: z.string().refine(isValidISODate),
  })
  .refine((value) => value.from <= value.to && daysBetween(value.from, value.to) <= MAX_SPAN_DAYS);

export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE });

  const query = request.nextUrl.searchParams;
  const parsed = schema.safeParse({ ws: query.get('ws'), from: query.get('from'), to: query.get('to') });
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400, headers: NO_STORE });

  // The workspace cookie is shared by every tab. If it moved, the client's cache belongs to another log.
  const { current } = await getWorkspaceState(user.id);
  if (current.id !== parsed.data.ws) {
    return NextResponse.json({ error: 'Workspace changed' }, { status: 409, headers: NO_STORE });
  }

  const entries = await getEntriesInRange(user.id, current, parsed.data.from, parsed.data.to);
  return NextResponse.json({ entries }, { headers: NO_STORE });
}
