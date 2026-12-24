import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { catalog } from '@/lib/api/resources/catalog';
import { KnownProvider } from '@/components/prototype/arrival';
import { COOKIE, modeOf } from '@/components/prototype/settings';

/** PROTOTYPE (#579). Above the loading screen, so an unknown lens is still answered 404, and the picture is known before the page is. */
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const product = await catalog.getProductBySlug((await params).slug);
  if (!product) notFound();
  const mode = modeOf((await cookies()).get(COOKIE)?.value);
  return (
    <KnownProvider value={{ mode, product: { id: product.id, image: product.images[0], count: product.images.length, gift: Boolean(product.giftBox) } }}>
      {children}
    </KnownProvider>
  );
}
