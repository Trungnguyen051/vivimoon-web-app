import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { catalog } from '@/lib/api/resources/catalog';
import { KnownProvider } from '@/components/prototype/arrival';
import { COOKIE, modeOf } from '@/components/prototype/settings';

/** PROTOTYPE (#579). Above the loading screen, so an unknown list is still answered 404. */
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  if (!(await catalog.getCollection((await params).slug))) notFound();
  return <KnownProvider value={{ mode: modeOf((await cookies()).get(COOKIE)?.value) }}>{children}</KnownProvider>;
}
