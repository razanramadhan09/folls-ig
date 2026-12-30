import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../lib/lenis';

gsap.registerPlugin(ScrollTrigger);

interface WordRevealProps {
  text: string;
  as?: 'h1' | 'h2' | 'h3';
  id?: string;
  className?: string;
  delay?: number;
}

export function WordReveal({
  text,
  as = 'h2',
  id,
  className = '',
  delay = 0,
}: WordRevealProps) {
  const containerRef = useRef<HTMLHeadingElement>(null);
  const words = text.trim().split(/\s+/).filter(Boolean);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const wordInners = el.querySelectorAll<HTMLElement>('.wf-word-inner');
      if (wordInners.length === 0) return;

      gsap.fromTo(
        wordInners,
        {
          yPercent: 108,
          opacity: 0,
        },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.72,
          stagger: 0.045,
          delay,
          ease: 'power3.out',
          clearProps: 'transform,opacity,willChange',
          scrollTrigger: {
            trigger: el,
            start: 'top 92%',
            once: true,
          },
        }
      );
    }, el);

    return () => {
      ctx.revert();
    };
  }, [text, delay]);

  const Tag = as;

  return (
    <Tag ref={containerRef} id={id} className={className} aria-label={text}>
      {words.map((word, index) => (
        <span key={`${word}-${index}`} aria-hidden="true">
          <span className="inline-block overflow-hidden align-top pb-[0.09em] -mb-[0.09em]">
            <span className="wf-word-inner inline-block will-change-transform">
              {word}
            </span>
          </span>
          {index < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </Tag>
  );
}
