import { emptyTitledPage } from '@/components/layout/empty-titled-page';

/** Where "Xem tất cả video" leads until the page is designed (spec #499, Departs from Figma row 11). A fixed route beside `[slug]`. */
const { Page, generateMetadata } = emptyTitledPage('/articles/makeup-looks', (dict) => dict.articles.makeupLooks.title);

export default Page;
export { generateMetadata };
