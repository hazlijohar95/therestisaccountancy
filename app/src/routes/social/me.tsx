import { createFileRoute, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { ownPath } from '../../functions/social-profiles.ts';
import { socialSignInHref } from '../../lib/links.ts';

/* Your own profile, wherever it lives: sign in first, and claim a handle if you have none. A tab carries through. */
export const Route = createFileRoute('/social/me')({
  validateSearch: z.object({ tab: z.enum(['casebook', 'shelf', 'saved']).optional().catch(undefined) }),
  beforeLoad: async ({ search }) => {
    const own = await ownPath();
    if (!own) throw redirect({ href: socialSignInHref(search.tab ? `/me?tab=${search.tab}` : '/me') });
    throw own.handle ? redirect({ to: '/social/@{$handle}', params: { handle: own.handle }, search: { tab: search.tab } }) : redirect({ to: '/social/edit' });
  },
});
