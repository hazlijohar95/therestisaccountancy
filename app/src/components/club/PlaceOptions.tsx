import { areaParam, placeParam } from '../../../../src/data/directory.ts';
import { MARKET_CODES, MARKETS, PLACES } from '../../../../src/data/markets.ts';

/**
 * Every country's regions as option groups. For a listing, each is a place ("MY/Selangor"). For the directory filter,
 * each is an area: a country of several regions opens with all of it ("MY"), and a country that is its one region is
 * the country itself ("SG"). One select that works as a plain form before the page's script runs.
 */
export function PlaceOptions({ areas = false }: { areas?: boolean }) {
  return MARKET_CODES.map((code) => {
    const { name, called, regions } = MARKETS[code];
    return (
      <optgroup key={code} label={name}>
        {areas && regions.length > 1 && <option value={code}>All of {called}</option>}
        {PLACES.filter((place) => place.country === code).map((place) => (
          <option key={place.region} value={areas ? areaParam(place) : placeParam(place)}>
            {place.region}
          </option>
        ))}
      </optgroup>
    );
  });
}
