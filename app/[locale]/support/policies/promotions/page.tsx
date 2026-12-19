import { emptyTitledPage } from '@/components/layout/empty-titled-page';

/** The footer's "Chính sách khuyến mãi", until its page is designed. */
const { Page, generateMetadata } = emptyTitledPage((dict) => dict.emptyPages.promotions);

export default Page;
export { generateMetadata };
