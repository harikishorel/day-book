import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/session';

export default async function AdminIndexPage() {
  const user = await requireUser();
  redirect(user.role === 'SUPER_ADMIN' ? '/admin/super' : '/dashboard');
}
