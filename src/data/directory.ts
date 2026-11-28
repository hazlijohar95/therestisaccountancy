import { isMarket, MARKETS, placeOf, type Market, type Place } from './markets.ts';

/* The directory's fixed lists. Listings store the slugs, so a slug never changes once listings use it. */

export const services = [
  { slug: 'bookkeeping', label: 'Bookkeeping' },
  { slug: 'management-accounts', label: 'Management accounts' },
  { slug: 'payroll', label: 'Payroll' },
  { slug: 'company-tax', label: 'Company tax' },
  { slug: 'personal-tax', label: 'Personal tax' },
  { slug: 'sst', label: 'SST' },
  { slug: 'e-invoicing', label: 'e-Invoicing' },
  { slug: 'audit', label: 'Audit' },
  { slug: 'secretarial', label: 'Company secretarial' },
  { slug: 'advisory', label: 'Advisory and forecasting' },
  { slug: 'setup', label: 'Starting a business' },
] as const;
export type Service = (typeof services)[number];
export type ServiceSlug = Service['slug'];

export const serviceBySlug = (slug: string): Service | undefined => services.find((service) => service.slug === slug);
export const isServiceSlug = (value: string): value is ServiceSlug => serviceBySlug(value) !== undefined;

export const LISTING_LIMITS = {
  practice: 80,
  town: 60,
  niche: 80,
  bio: 500,
  qualifications: 160,
  website: 200,
  note: 500,
} as const;

/** What the directory is filtered to: a whole country, or one region of it. */
export type Area = Market | Place;

/** "MY/Selangor": a place as a form sends it. */
export const placeParam = ({ country, region }: Place) => `${country}/${region}`;

/** The filter's value in a link: "MY" for a country, "MY/Selangor" for a region, "SG" for a country that is its one region. */
export const areaParam = (area: Area) => (typeof area === 'string' ? area : MARKETS[area.country].regions.length === 1 ? area.country : placeParam(area));

/** The area a filter or form value names, or undefined when it names none. */
export function parseArea(value: string): Area | undefined {
  const [country = '', region, ...rest] = value.split('/');
  if (rest.length > 0) return undefined;
  if (region === undefined) return isMarket(country) ? country : undefined;
  return placeOf(country, region) ?? undefined;
}

/** As a sentence names it: "the United Kingdom" for a country, "Selangor" for a region. */
export const areaName = (area: Area) => (typeof area === 'string' ? MARKETS[area].called : area.region);

/** Where a listing sits in the public directory: its region's page, scrolled to the entry. */
export const listingPath = (listing: { readonly memberId: number; readonly place: Place }) =>
  `/directory?${new URLSearchParams({ area: areaParam(listing.place) })}#listing-${listing.memberId}`;
