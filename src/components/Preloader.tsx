import { useEffect, useRef, useState } from 'react';
import { gsap } from '@/lib/gsap';
import { getLenis } from '@/lib/lenis';
import Field from './Field';

/**
 * Full-screen intro: the site name rises letter-by-letter on the page's own
 * wood grain, holds briefly, then the whole board lifts away to expose the
 * page. Every colour is a theme token, so it follows the theme and any
 * palette swap.
 * Replays on every reload for as long as the hero is still on screen
 * (tracked by Hero.tsx's IntersectionObserver into `hero-in-view`) and skips
 * itself once the page has been scrolled past the hero, or for users who
 * prefer reduced motion — see the head script in Layout.astro.
 */
export default function Preloader() {
  const rootRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);
  // Layout.astro's inline head script sets this synchronously, before first
  // paint, so a skipped run never mounts (or paints) the curtain at all —
  // reading it here (instead of only deciding in an effect, which runs
  // after paint) skips the pointless extra render/GSAP setup to match.
  const [skip] = useState(
    () => typeof document !== 'undefined' && document.documentElement.getAttribute('data-intro') === 'skip'
  );

  useEffect(() => {
    if (skip) return;

    document.documentElement.style.overflow = 'hidden';
    // A reload can land mid-flythrough (any part of the hero still in view
    // counts, not just the very top). Snap back to the top while the
    // opaque curtain is covering the screen so the intro always plays
    // against a fresh hero, not one already scrolled partway through.
    window.scrollTo(0, 0);

    const letters = rootRef.current?.querySelectorAll('.pre-letter');
    const tl = gsap.timeline({
      delay: 0.2,
      onComplete: () => {
        if (rootRef.current) rootRef.current.style.display = 'none';
        document.documentElement.style.overflow = '';
        getLenis()?.start();
      },
    });

    tl.set(letters ?? [], { yPercent: 110 })
      .set(nameRef.current, { visibility: 'visible' })
      .to(letters ?? [], {
        yPercent: 0,
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.035,
      })
      .to({}, { duration: 0.5 }) // hold
      .to(rootRef.current, { yPercent: -100, duration: 0.8, ease: 'power3.inOut' });

    return () => {
      tl.kill();
    };
  }, []);

  if (skip) return null;

  const name = 'Blaz Pocrnja.';

  return (
    <div ref={rootRef} className="preloader" aria-hidden="true">
      <Field mode="cerused" />
      <div ref={nameRef} className="preloader-name">
        {name.split('').map((ch, i) => (
          <span className="pre-letter-wrap" key={i}>
            <span className="pre-letter">{ch === ' ' ? '\u00A0' : ch}</span>
          </span>
        ))}
      </div>

      <style>{`
        .preloader {
          position: fixed;
          inset: 0;
          z-index: var(--z-preloader);
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg);
          will-change: transform;
        }
        /* Hidden until the script has the letters in place to rise. */
        .preloader-name {
          position: relative;
          visibility: hidden;
          display: flex;
          font-family: var(--font-display);
          font-size: clamp(2rem, 7vw, 6rem);
          font-weight: 800;
          line-height: 1;
          text-transform: uppercase;
          /* Quieter than a title, so it sits back into the wood. */
          color: var(--fg-dim);
        }
        :root[data-theme='dark'] .preloader-name {
          color: var(--fg);
        }
        .pre-letter-wrap {
          overflow: hidden;
          display: inline-block;
          margin-right: -0.055em;
        }
        .pre-letter {
          display: inline-block;
          will-change: transform;
        }
      `}</style>
    </div>
  );
}
