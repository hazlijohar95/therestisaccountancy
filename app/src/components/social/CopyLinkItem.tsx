import { socialHref } from '../../lib/links.ts';
import { MenuButton } from './Menu.tsx';
import { useSay } from './Notice.tsx';

/** A menu item that copies the address of a Social page, such as a post, to share it elsewhere. */
export function CopyLinkItem({ path }: { path: string }) {
  const say = useSay();
  const copy = async () => {
    const link = new URL(socialHref(path), window.location.href).href;
    try {
      await navigator.clipboard.writeText(link);
      say({ tone: 'note', text: 'Link copied.' });
    } catch {
      say({ tone: 'error', text: `Couldn’t copy. The link is ${link}` });
    }
  };
  return (
    <MenuButton icon="i-link" onClick={copy}>
      Copy link
    </MenuButton>
  );
}
