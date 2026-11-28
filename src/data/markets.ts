/* The countries the club serves. Codes follow the Floor's jurisdictions, so the United Kingdom is "UK", not ISO's "GB". */

export const MARKET_CODES = ['MY', 'SG', 'AU', 'UK'] as const;
export type Market = (typeof MARKET_CODES)[number];

interface MarketInfo {
  /** As a label: "United Kingdom". */
  readonly name: string;
  /** As a sentence names it: "anywhere in the United Kingdom". */
  readonly called: string;
  /** Its states, territories or nations, in alphabetical order. Stored as written, so a name never changes once used. */
  readonly regions: readonly [string, ...string[]];
}

export const MARKETS = {
  MY: {
    name: 'Malaysia',
    called: 'Malaysia',
    regions: ['Johor', 'Kedah', 'Kelantan', 'Kuala Lumpur', 'Labuan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Perak', 'Perlis', 'Pulau Pinang', 'Putrajaya', 'Sabah', 'Sarawak', 'Selangor', 'Terengganu'],
  },
  SG: { name: 'Singapore', called: 'Singapore', regions: ['Singapore'] },
  AU: {
    name: 'Australia',
    called: 'Australia',
    regions: ['Australian Capital Territory', 'New South Wales', 'Northern Territory', 'Queensland', 'South Australia', 'Tasmania', 'Victoria', 'Western Australia'],
  },
  UK: { name: 'United Kingdom', called: 'the United Kingdom', regions: ['England', 'Northern Ireland', 'Scotland', 'Wales'] },
} as const satisfies Record<Market, MarketInfo>;

export type Region<M extends Market = Market> = (typeof MARKETS)[M]['regions'][number];

/** Where something is: a country, and a region that country has. A region from another country cannot be written. */
export type Place = { [M in Market]: { readonly country: M; readonly region: Region<M> } }[Market];

export const isMarket = (value: string): value is Market => MARKET_CODES.some((code) => code === value);

const inMarket = <M extends Market>(country: M, region: string): { readonly country: M; readonly region: Region<M> } | null => {
  const regions: readonly Region<M>[] = MARKETS[country].regions;
  const found = regions.find((r) => r === region);
  return found === undefined ? null : { country, region: found };
};

const parsers: { readonly [M in Market]: (region: string) => Extract<Place, { readonly country: M }> | null } = {
  MY: (region) => inMarket('MY', region),
  SG: (region) => inMarket('SG', region),
  AU: (region) => inMarket('AU', region),
  UK: (region) => inMarket('UK', region),
};

/** The place a country code and region name name together, or null when the country has no such region. */
export const placeOf = (country: string, region: string): Place | null => (isMarket(country) ? parsers[country](region) : null);

/** Every place, country by country in the order above. */
export const PLACES: readonly Place[] = MARKET_CODES.flatMap((code) => MARKETS[code].regions.flatMap((region) => placeOf(code, region) ?? []));

/** "Selangor, Malaysia", or just "Singapore" where the country is its one region. */
export const placeName = ({ country, region }: Place): string => (region === MARKETS[country].name ? region : `${region}, ${MARKETS[country].name}`);
