import { useState, useSyncExternalStore } from 'react';

const preference = '(prefers-reduced-motion: reduce)';
function subscribe(listener: () => void) {
  const media = window.matchMedia(preference);
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
}
function reducedMotion() { return window.matchMedia(preference).matches; }

/** Animate only the initial dataset; background polling must not restart chart drawing. */
export function useChartMotion(data: unknown) {
  const [initialData] = useState(() => data);
  const reduced = useSyncExternalStore(subscribe, reducedMotion, () => true);
  return { isAnimationActive: !reduced && data === initialData, animationDuration: 650, animationEasing: 'ease-out' as const };
}
