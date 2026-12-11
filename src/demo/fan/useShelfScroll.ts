import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * A horizontal shelf you slide along: native momentum on touch, mouse-drag with
 * inertia and vertical wheel on desktop. Reports which item sits nearest the
 * middle and whether the shelf has come to rest.
 */
export function useShelfScroll(count: number) {
  const scroller = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLElement | null)[]>([]);
  const [focus, setFocus] = useState(0);
  const [settled, setSettled] = useState(true);
  const dragged = useRef(false);

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0, dist = Infinity;
    items.current.forEach((it, i) => {
      if (!it) return;
      const d = Math.abs(it.offsetLeft + it.offsetWidth / 2 - mid);
      if (d < dist) { dist = d; best = i; }
    });
    setFocus(best);
  }, []);

  const scrollToItem = useCallback((i: number, smooth = true) => {
    const el = scroller.current;
    const it = items.current[i];
    if (!el || !it) return;
    el.scrollTo({ left: it.offsetLeft + it.offsetWidth / 2 - el.clientWidth / 2, behavior: smooth ? 'smooth' : 'auto' });
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    let frame = 0;
    let rest = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
      setSettled(false);
      window.clearTimeout(rest);
      rest = window.setTimeout(() => setSettled(true), 180);
    };
    // Vertical wheel slides the shelf sideways.
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    // Mouse: grab and throw.
    let drag: { x: number; left: number; v: number; t: number; lastX: number } | null = null;
    let glide = 0;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      cancelAnimationFrame(glide);
      dragged.current = false;
      drag = { x: e.clientX, left: el.scrollLeft, v: 0, t: performance.now(), lastX: e.clientX };
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!dragged.current && Math.abs(dx) > 5) { dragged.current = true; el.setPointerCapture(e.pointerId); el.classList.add('is-grabbing'); }
      if (!dragged.current) return;
      const now = performance.now();
      drag.v = (e.clientX - drag.lastX) / Math.max(1, now - drag.t);
      drag.t = now;
      drag.lastX = e.clientX;
      el.scrollLeft = drag.left - dx;
    };
    const onUp = () => {
      if (!drag) return;
      let v = -drag.v * 16;
      drag = null;
      el.classList.remove('is-grabbing');
      const step = () => {
        if (Math.abs(v) < 0.4) return;
        el.scrollLeft += v;
        v *= 0.94;
        glide = requestAnimationFrame(step);
      };
      glide = requestAnimationFrame(step);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    window.addEventListener('resize', measure);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(glide);
      window.clearTimeout(rest);
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      window.removeEventListener('resize', measure);
    };
  }, [measure, count]);

  /** True once if the last pointer interaction was a drag (so the click is not a tap). */
  const consumeDrag = useCallback(() => {
    const d = dragged.current;
    dragged.current = false;
    return d;
  }, []);

  return { scroller, items, focus, settled, scrollToItem, consumeDrag, measure };
}
