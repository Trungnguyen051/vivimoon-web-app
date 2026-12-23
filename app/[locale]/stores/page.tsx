import { emptyTitledPage } from '@/components/layout/empty-titled-page';

/** Where "Xem tất cả cửa hàng" leads until the store list is designed. */
const { Page, generateMetadata } = emptyTitledPage('/stores', (dict) => dict.emptyPages.stores);

export default Page;
export { generateMetadata };
