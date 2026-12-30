import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let activeLenis: Lenis | null = null;
let pauseDepth = 0;

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function initLenisSmoothScroll(): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
  let teardownCurrent: (() => void) | null = null;

  const startInstance = () => {
    if (teardownCurrent || mql.matches) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });

    activeLenis = lenis;
    if (pauseDepth > 0) {
      lenis.stop();
    }

    const onScroll = () => {
      ScrollTrigger.update();
    };
    lenis.on('scroll', onScroll);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    teardownCurrent = () => {
      gsap.ticker.remove(onTick);
      lenis.off('scroll', onScroll);
      lenis.destroy();
      if (activeLenis === lenis) {
        activeLenis = null;
      }
      teardownCurrent = null;
    };
  };

  const stopInstance = () => {
    teardownCurrent?.();
  };

  const handlePreferenceChange = (e: MediaQueryListEvent) => {
    if (e.matches) {
      stopInstance();
    } else {
      startInstance();
    }
  };

  startInstance();
  mql.addEventListener('change', handlePreferenceChange);

  return () => {
    mql.removeEventListener('change', handlePreferenceChange);
    stopInstance();
  };
}

export function pauseLenis(): void {
  pauseDepth += 1;
  activeLenis?.stop();
}

export function resumeLenis(): void {
  pauseDepth = Math.max(0, pauseDepth - 1);
  if (pauseDepth === 0) {
    activeLenis?.start();
  }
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
