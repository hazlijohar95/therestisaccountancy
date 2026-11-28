import { createServerFn } from '@tanstack/react-start';
import { areaName, areaParam, isServiceSlug, parseArea, type ServiceSlug } from '../../../src/data/directory.ts';
import { MARKETS } from '../../../src/data/markets.ts';
import { directorySummary, type Directory } from '../../../src/server/listings.ts';
import { withStore } from '../lib/store.server.ts';

/**
 * The public directory, filtered by area and service. A value the lists do not hold is ignored, not an error. The area
 * goes back as its filter value, and the country it is in, for the page to name.
 */
export const directoryPage = createServerFn({ method: 'GET' })
  .validator((input: { area: string; service: string }) => input)
  .handler(async ({ data }): Promise<Directory & { summary: string; area: string | null; areaName: string | null; country: string | null; service: ServiceSlug | null }> => {
    const area = parseArea(data.area);
    const service = isServiceSlug(data.service) ? data.service : undefined;
    const found = await withStore(async (store) => await store.listings.directory({ area, service }));
    return {
      total: found.total,
      matches: found.matches,
      anywhere: found.anywhere,
      summary: directorySummary(found, { area, service }),
      area: area ? areaParam(area) : null,
      areaName: area ? areaName(area) : null,
      country: area ? MARKETS[typeof area === 'string' ? area : area.country].called : null,
      service: service ?? null,
    };
  });
