import { emptyTitledPage } from '@/components/layout/empty-titled-page';

/** The footer's "Tiếp nhận & xử lý khiếu nại", until its page is designed. */
const { Page, generateMetadata } = emptyTitledPage((dict) => dict.emptyPages.complaints);

export default Page;
export { generateMetadata };
