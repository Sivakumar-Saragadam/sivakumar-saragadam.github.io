import Lenis from './vendor/lenis.js';
import { still } from './util.js';
// Smooth wheel scrolling. Touch and reduced-motion visitors keep native scrolling.
export const lenis = still ? null : new Lenis({ autoRaf: true, lerp: .1, anchors: true });
export const toY = y => lenis ? lenis.scrollTo(y, { duration: 1.2 }) : scrollTo(0, y);
export const speed = () => lenis ? Math.abs(lenis.velocity) : 0;
