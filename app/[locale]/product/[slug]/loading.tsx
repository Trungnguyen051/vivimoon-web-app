'use client';
import { usePageOutline } from '@/components/layout/page-outline';
import { PageTop } from '@/components/layout/page-top';
import { PageTransition } from '@/components/layout/page-transition';

export default function Loading() {
  return (
    <PageTransition>
      <PageTop />
      {usePageOutline()}
    </PageTransition>
  );
}
