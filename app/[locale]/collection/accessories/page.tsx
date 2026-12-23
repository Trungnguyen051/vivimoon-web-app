import { emptyTitledPage } from '@/components/layout/empty-titled-page';
import { isAccessoryCategory } from '@/lib/products/accessory-categories';
import { soleParam } from '@/lib/utils/search-params';

/**
 * Where the Phụ kiện menu values lead. A fixed route beside `[slug]`, so the catalogue
 * needs no "accessories" Collection. A missing, unknown or repeated `category` titles it
 * "Phụ kiện".
 */
const { Page, generateMetadata } = emptyTitledPage(
  '/collection/accessories',
  (dict, searchParams) => {
    const category = soleParam(searchParams.category);
    return isAccessoryCategory(category) ? dict.accessoryCategories[category] : dict.emptyPages.accessories;
  },
);

export default Page;
export { generateMetadata };
