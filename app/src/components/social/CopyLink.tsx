import type { ReactNode } from 'react';
import { CopyStatus } from './CopyStatus.tsx';
import { useCopy } from './useCopy.ts';

/** A link shown once, in a read-only field, with a button that copies it. */
export function CopyLink({ id, link, children }: { id: string; link: string; children?: ReactNode }) {
  const { ready, status, copies, copy } = useCopy();
  return (
    <>
      <label className="label-text" htmlFor={id}>
        Invite link
      </label>
      <input className="input" id={id} readOnly value={link} autoFocus />
      <div className="actions">
        <button className="btn sm" type="button" hidden={!ready} onClick={() => copy(id)}>
          Copy link
        </button>
        {children}
      </div>
      <CopyStatus status={status} copies={copies} />
    </>
  );
}
