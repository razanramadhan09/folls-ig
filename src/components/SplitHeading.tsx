import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface SplitHeadingProps {
  text: string;
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
  highlightWords?: string[];
  highlightClassName?: string;
  immediate?: boolean;
}

/**
 * Splits a heading into individual masked word spans and reveals them
 * word-by-word using GSAP + ScrollTrigger when entering the viewport.
 */
export function SplitHeading({
  text,
  as: Tag = 'h2',
  className = '',
  highlightWords = [],
  highlightClassName = 'text-[#FD550A]',
  immediate = false,
}: SplitHeadingProps) {
  const containerRef = useRef<HTMLHeadingElement | null>(null);
  const highlightSet = new Set(
    highlightWords.map((w) => w.replace(/[.,?!:;]/g, '').toLowerCase())
  );
  const words = text.split(' ');

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const wordEls = el.querySelectorAll<HTMLElement>('.split-word-inner');
      if (wordEls.length === 0) return;

      const animProps: gsap.TweenVars = {
        yPercent: 0,
        opacity: 1,
        rotate: 0,
        duration: 0.72,
        stagger: 0.055,
        ease: 'power3.out',
        clearProps: 'transform',
      };

      if (!immediate) {
        animProps.scrollTrigger = {
          trigger: el,
          start: 'top 88%',
          once: true,
        };
      }

      gsap.fromTo(
        wordEls,
        {
          yPercent: 115,
          opacity: 0,
          rotate: 1.5,
        },
        animProps
      );
    }, el);

    return () => ctx.revert();
  }, [text, immediate]);

  return (
    <Tag ref={containerRef} className={className} aria-label={text}>
      {words.map((word, index) => {
        const cleanWord = word.replace(/[.,?!:;]/g, '').toLowerCase();
        const isHighlighted = highlightSet.has(cleanWord);
        return (
          <span
            key={`${word}-${index}`}
            aria-hidden="true"
            className="inline-block overflow-hidden align-bottom pb-[0.06em]"
          >
            <span
              className={`split-word-inner inline-block will-change-transform ${
                isHighlighted ? highlightClassName : ''
              }`}
            >
              {word}
            </span>
            {index < words.length - 1 ? '\u00A0' : ''}
          </span>
        );
      })}
    </Tag>
  );
}
