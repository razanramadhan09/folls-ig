import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let activeLenis: Lenis | null = null;

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function initLenisSmoothScroll(): () => void {
  if (typeof window === 'undefined' || prefersReducedMotion()) {
    return () => {};
  }

  const lenis = new Lenis({
    duration: 1.05,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    touchMultiplier: 1.4,
  });

  activeLenis = lenis;

  const onScroll = () => {
    ScrollTrigger.update();
  };
  lenis.on('scroll', onScroll);

  const onTick = (time: number) => {
    lenis.raf(time * 1000);
  };
  gsap.ticker.add(onTick);
  gsap.ticker.lagSmoothing(0);

  return () => {
    gsap.ticker.remove(onTick);
    lenis.off('scroll', onScroll);
    lenis.destroy();
    if (activeLenis === lenis) {
      activeLenis = null;
    }
  };
}

export function smoothScrollTo(
  target: number | string | HTMLElement,
  options?: { immediate?: boolean; offset?: number }
): void {
  if (typeof window === 'undefined') return;

  const immediate = options?.immediate ?? prefersReducedMotion();

  if (activeLenis) {
    activeLenis.scrollTo(target, {
      immediate,
      offset: options?.offset ?? 0,
    });
    return;
  }

  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: immediate ? 'auto' : 'smooth' });
    return;
  }

  const el =
    typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
  el?.scrollIntoView({ behavior: immediate ? 'auto' : 'smooth' });
}

export function refreshScrollTriggers(): void {
  if (typeof window === 'undefined') return;
  requestAnimationFrame(() => {
    ScrollTrigger.refresh();
  });
}
