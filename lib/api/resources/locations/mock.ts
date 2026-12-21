import { locations } from '@/content/mock';

export const mockLocations = {
  /** The provinces, in the backend's order. */
  async provinces(): Promise<string[]> {
    return Object.keys(locations);
  },
  /** That province's wards; an unknown province has none. */
  async wards(province: string): Promise<string[]> {
    return locations[province] ?? [];
  },
};

export type Locations = typeof mockLocations;
