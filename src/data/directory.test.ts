import assert from 'node:assert/strict';
import { test } from 'node:test';
import { areaName, areaParam, listingPath, parseArea } from './directory.ts';

test('a filter value names a whole country or one of its regions, and nothing else', () => {
  assert.equal(parseArea('MY'), 'MY');
  assert.deepEqual(parseArea('MY/Selangor'), { country: 'MY', region: 'Selangor' });
  assert.equal(parseArea('SG/Selangor'), undefined, 'a region from another country');
  assert.equal(parseArea('MY/Selangor/Klang'), undefined);
  assert.equal(parseArea('XX'), undefined);
  assert.equal(parseArea(''), undefined);
});

test('a link names the area the way the filter offers it', () => {
  assert.equal(areaParam({ country: 'MY', region: 'Kuala Lumpur' }), 'MY/Kuala Lumpur');
  assert.equal(areaParam({ country: 'SG', region: 'Singapore' }), 'SG', 'a country that is its one region is the country');
  assert.equal(listingPath({ memberId: 7, place: { country: 'SG', region: 'Singapore' } }), '/directory?area=SG#listing-7');
  assert.equal(areaName('UK'), 'the United Kingdom');
  assert.equal(areaName({ country: 'UK', region: 'Wales' }), 'Wales');
});
