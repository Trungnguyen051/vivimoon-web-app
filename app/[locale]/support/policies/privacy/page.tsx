import { emptyTitledPage } from '@/components/layout/empty-titled-page';

/** "Chính sách bảo mật", linked from the sign-in pop-up (spec #343), until its Policy page is built (ADR 0032). */
const { Page, generateMetadata } = emptyTitledPage((dict) => dict.emptyPages.privacy);

export default Page;
export { generateMetadata };
