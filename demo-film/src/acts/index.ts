import type React from 'react';
import type { ACT } from '../timeline';
import { Care } from './Care';
import { Home } from './Home';
import { Lockup } from './Lockup';
import { Open } from './Open';
import { Pets } from './Pets';
import { Share } from './Share';
import { Vet } from './Vet';

/** The acts in film order (the same order as ACT: scripts/layout-audit.sh relies on it). */
export const ACTS: { key: keyof typeof ACT; Act: React.FC }[] = [
  { key: 'open', Act: Open },
  { key: 'pets', Act: Pets },
  { key: 'care', Act: Care },
  { key: 'share', Act: Share },
  { key: 'vet', Act: Vet },
  { key: 'home', Act: Home },
  { key: 'lockup', Act: Lockup },
];
