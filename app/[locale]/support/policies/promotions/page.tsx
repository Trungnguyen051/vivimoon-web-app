import { emptyTitledPage } from '@/components/layout/empty-titled-page';

/** The footer's "Chính sách khuyến mãi", until the Policy pages are built. */
const { Page, generateMetadata } = emptyTitledPage((dict) => dict.emptyPages.promotions);

export default Page;
export { generateMetadata };
