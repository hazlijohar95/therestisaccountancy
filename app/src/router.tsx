import { createRouter } from '@tanstack/react-router';
import { hostRewrite } from './lib/hosts.ts';
import { routeTree } from './routeTree.gen.ts';

export function getRouter() {
  const router = createRouter({ routeTree, rewrite: hostRewrite, scrollRestoration: true, defaultPreload: 'intent' });
  /* A new page takes focus to its main region, so keyboard and screen-reader users start there, not on a link that is gone. */
  router.subscribe('onResolved', (event) => {
    if (event.fromLocation && event.pathChanged) document.getElementById('main')?.focus({ preventScroll: true });
  });
  return router;
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
