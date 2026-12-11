import { useEffect, type RefObject } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FAN_NAV, fanSectionIndex } from '../app/navigation';

const IGNORE = '[data-swipe-ignore], input, textarea, select, [role="slider"], [role="dialog"]';

/**
 * Horizontal swipe on touch screens moves to the neighbouring fan section, in
 * tab-bar order. Gestures that start on a horizontal scroller, a control or
 * anything marked data-swipe-ignore are left alone.
 */
export function useSectionSwipe(ref: RefObject<HTMLElement | null>) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let start: { x: number; y: number; t: number } | null = null;
    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (e.touches.length !== 1 || !t || (e.target as Element).closest?.(IGNORE)) { start = null; return; }
      start = { x: t.clientX, y: t.clientY, t: Date.now() };
    };
    const onEnd = (e: TouchEvent) => {
      const t = e.changedTouches[0];
      const s = start;
      start = null;
      if (!s || !t) return;
      const dx = t.clientX - s.x;
      const dy = t.clientY - s.y;
      if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.6 || Date.now() - s.t > 700) return;
      const i = fanSectionIndex(pathname);
      if (i < 0) return;
      const next = i + (dx < 0 ? 1 : -1);
      if (next >= 0 && next < FAN_NAV.length) navigate(FAN_NAV[next]!.to);
    };
    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchend', onEnd, { passive: true });
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchend', onEnd);
    };
  }, [ref, navigate, pathname]);
}
