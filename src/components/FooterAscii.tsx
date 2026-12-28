import { useEffect, useRef } from 'react';
import { buildAsciiGridFromImage, createAsciiMosaic } from '@/lib/ascii';

/** Cells across each hand. The images are 3:4, so cells come out square. */
const COLS = 60;

function Hand({ side }: { side: 'left' | 'right' }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mosaic = createAsciiMosaic(canvas, { hiddenHoldMs: 1100, hoverRadius: 10, bold: true, fontRatio: 1.3, churn: still ? 0 : 0.08 });
    const img = new Image();
    img.onload = () => {
      // These are 1-bit stipples, so the ink's density is in the alpha.
      mosaic.setGrid(buildAsciiGridFromImage(img, img.naturalWidth, img.naturalHeight, COLS, side === 'left' ? 11 : 97, 'alpha', { gamma: 0.45, top: 1 }));
    };
    img.src = `/hero/hand-${side}.png`;
    const ro = new ResizeObserver(() => mosaic.resize());
    ro.observe(canvas);
    return () => {
      img.onload = null;
      ro.disconnect();
      mosaic.destroy();
    };
  }, [side]);

  return <canvas ref={ref} className={`footer-hand is-${side}`} />;
}

/**
 * An easter egg: the hero's two hands, in ascii, reaching in from the
 * footer's edges. Nothing shows until the cursor passes over one.
 *
 * Shelved, not in use. To bring it back, put <FooterAscii client:visible />
 * after .footer-shade in Footer.astro.
 */
export default function FooterAscii() {
  return (
    <div className="footer-hands" aria-hidden="true">
      <Hand side="left" />
      <Hand side="right" />
      <style>{`
        /* Differenced against the field like the page titles: honey on the
           dark, dark on the ribbons. */
        .footer-hands {
          position: absolute;
          /* Stops above the links, which sit on the name (see Footer.astro). */
          inset: 0 0 calc((100vw - 2 * var(--container-pad)) / 7.2 * 0.84 + 12rem);
          overflow: hidden;
          pointer-events: none;
          mix-blend-mode: difference;
        }
        .footer-hand {
          position: absolute;
          height: min(96vh, 64vw);
          aspect-ratio: 3 / 4;
          color: #f1bb60;
          --ascii-hit-bg: #f1bb60;
          --ascii-hit-fg: var(--soot);
          pointer-events: auto;
        }
        .footer-hand.is-left {
          left: 0;
          top: -6vh;
        }
        .footer-hand.is-right {
          right: 0;
          top: -16vh;
        }
        /* Nothing to find them with. */
        @media (hover: none) {
          .footer-hands {
            display: none;
          }
        }
      `}</style>
    </div>
  );
}
