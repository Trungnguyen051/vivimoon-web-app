import { emptyTitledPage } from '@/components/layout/empty-titled-page';

/** A stand-in for the Loyalty Lookup at its final address; the "Lookups" spec replaces it. */
const { Page, generateMetadata } = emptyTitledPage((dict) => dict.emptyPages.loyalty);

export default Page;
export { generateMetadata };
