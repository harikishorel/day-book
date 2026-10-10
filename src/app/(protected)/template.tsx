import type { ReactNode } from 'react';
import { PageReveal } from '@/components/page-reveal';

export default function ProtectedTemplate({ children }: { children: ReactNode }) {
  return <PageReveal>{children}</PageReveal>;
}
