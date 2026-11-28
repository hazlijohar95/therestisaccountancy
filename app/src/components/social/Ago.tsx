import { getRouteApi } from '@tanstack/react-router';
import { formatAgo, formatMoment } from '../../../../src/lib/format.ts';

const social = getRouteApi('/social');

/** When something happened, as a feed says it (3h), with the full Malaysian time on hover and for machines. */
export function Ago({ at }: { at: string }) {
  const now = social.useLoaderData({ select: (chrome) => chrome.now });
  return (
    <time dateTime={at} title={formatMoment(at)}>
      <span aria-hidden="true">{formatAgo(at, now)}</span>
      <span className="sr-only">{formatMoment(at)}</span>
    </time>
  );
}
