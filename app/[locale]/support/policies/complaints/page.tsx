import { emptyTitledPage } from '@/components/layout/empty-titled-page';

/** The footer's "Tiếp nhận & xử lý khiếu nại", until the Policy pages are built. */
const { Page, generateMetadata } = emptyTitledPage((dict) => dict.emptyPages.complaints);

export default Page;
export { generateMetadata };
