import type { BodyId } from '../../../../src/data/social.ts';
import acca from '../../assets/bodies/acca.svg?url';
import caanz from '../../assets/bodies/caanz.png?url';
import cima from '../../assets/bodies/cima.svg?url';
import cipfa from '../../assets/bodies/cipfa.png?url';
import cpaa from '../../assets/bodies/cpaa.svg?url';
import ctim from '../../assets/bodies/ctim.jpg?url';
import icaew from '../../assets/bodies/icaew.svg?url';
import isca from '../../assets/bodies/isca.png?url';
import maicsa from '../../assets/bodies/maicsa.png?url';
import mia from '../../assets/bodies/mia.svg?url';
import micpa from '../../assets/bodies/micpa.png?url';

/** Each body's own logo, as published on its website, with its natural size so the page keeps its shape while it loads. */
const LOGOS: Record<Exclude<BodyId, 'other'>, readonly [src: string, width: number, height: number]> = {
  mia: [mia, 204, 74],
  micpa: [micpa, 176, 80],
  ctim: [ctim, 1008, 576],
  maicsa: [maicsa, 200, 80],
  isca: [isca, 319, 68],
  acca: [acca, 112, 112],
  cpaa: [cpaa, 121, 52],
  icaew: [icaew, 143, 49],
  cima: [cima, 288, 48],
  caanz: [caanz, 1737, 799],
  cipfa: [cipfa, 168, 68],
};

/** A body's logo on a white tile, so it reads in dark mode too. The body's name is always written beside it, so the image says nothing more. */
export function BodyLogo({ id, size = 'sm' }: { id: BodyId; size?: 'sm' | 'md' }) {
  if (id === 'other') return null;
  const [src, width, height] = LOGOS[id];
  return (
    <span className={`body-logo ${size}`} aria-hidden="true">
      <img src={src} width={width} height={height} alt="" loading="lazy" decoding="async" />
    </span>
  );
}
