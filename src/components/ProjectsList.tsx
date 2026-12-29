import { useEffect, useRef, useState } from 'react';
import { gsap } from '@/lib/gsap';
import type { Project } from '@/data/projects';
import HoverLink from './HoverLink';
import Field from './Field';

interface Props {
  projects: Project[];
}

const CARD_W = 260;

export default function ProjectsList({ projects }: Props) {
  const previewRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<Project | null>(null);
  const [lit, setLit] = useState<string | null>(null); // keyboard focus lights a row too, without the preview
  const quickX = useRef<((v: number) => void) | null>(null);
  const quickY = useRef<((v: number) => void) | null>(null);

  useEffect(() => {
    if (!previewRef.current) return;
    quickX.current = gsap.quickTo(previewRef.current, 'x', {
      duration: 0.5,
      ease: 'power3.out',
    });
    quickY.current = gsap.quickTo(previewRef.current, 'y', {
      duration: 0.5,
      ease: 'power3.out',
    });
  }, []);

  useEffect(() => {
    if (!previewRef.current) return;
    gsap.to(previewRef.current, {
      opacity: active?.cover ? 1 : 0,
      duration: active ? 0.4 : 0.25,
      ease: active ? 'power2.out' : 'power2.in',
    });
  }, [active]);

  // The card keeps to the open end of the row, so it never covers the title
  // it belongs to; only its height follows the pointer.
  const handleMove = (e: React.MouseEvent) => {
    const row = e.target instanceof Element ? e.target.closest('.proj-item') : null;
    const title = row?.querySelector('.proj-item-title')?.getBoundingClientRect();
    if (title) {
      const half = CARD_W / 2 + 28;
      const fromLeft = title.left < window.innerWidth - title.right;
      const x = fromLeft ? title.right + half : title.left - half;
      quickX.current?.(Math.min(window.innerWidth - half, Math.max(half, x)));
    }
    quickY.current?.(e.clientY);
  };

  return (
    <div className="projects-list" onMouseMove={handleMove}>
      {projects.map((p, i) => (
        <a
          key={p.slug}
          href={`/work/${p.slug}`}
          className="proj-item"
          onMouseEnter={() => setActive(p)}
          onMouseLeave={() => setActive(null)}
          onFocus={() => setLit(p.slug)}
          onBlur={() => setLit(null)}
        >
          <span className="proj-wipe">
            <Field mode="ember" seed={i * 2 + 2} scale={0.55} speed={2.2} active={active?.slug === p.slug || lit === p.slug} />
          </span>
          <span className="proj-item-title chr-wraps">
            <HoverLink label={p.title} />
          </span>
          <span className="proj-item-date">({p.date})</span>
        </a>
      ))}

      <div ref={previewRef} className="proj-preview" aria-hidden="true">
        {active?.cover && (
          <div className="proj-card">
            <div className="proj-meta">
              <span>{active.date}</span>
              <span>Preview</span>
            </div>
            <img src={active.cover} alt="" width={480} height={360} loading="lazy" />
          </div>
        )}
      </div>

      <style>{`
        .projects-list {
          position: relative;
        }
        /* An index page: each title sits on its own rule, and the entries
           swing from one margin to the other. */
        .proj-item {
          position: relative;
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 1.5rem;
          padding: clamp(1.1rem, 2.4vw, 2.2rem) 0 0;
          border-bottom: 1px solid var(--line);
          font-family: var(--font-display);
          font-size: clamp(1.9rem, 5.1vw, 5.6rem);
          font-weight: 800;
          line-height: 0.9;
          letter-spacing: -0.055em;
          text-transform: uppercase;
          color: var(--loud);
          transition: color 0.25s;
        }
        .proj-item:nth-of-type(even) {
          flex-direction: row-reverse;
        }
        .proj-item:nth-of-type(even) .proj-item-title {
          text-align: right;
        }
        .proj-item:nth-of-type(even) .chr-chars {
          justify-content: flex-end;
        }
        .proj-item-title,
        .proj-item-date {
          position: relative;
        }
        .proj-item-date {
          flex: none;
          font-size: 1rem;
          line-height: 1;
          letter-spacing: -0.02em;
          font-weight: 700;
        }
        /* By night the titles are bone and the small dates red, as by day, until the
           field comes up behind them. */
        :root[data-theme='dark'] .proj-item:not(:hover, :focus-visible) .proj-item-date {
          color: var(--accent);
        }
        /* The field wipes up behind the row the pointer is on. */
        .proj-wipe {
          position: absolute;
          inset: 0 calc(var(--container-pad) * -1);
          overflow: hidden;
          transform: scaleY(0);
          transform-origin: bottom;
          transition: transform 0.45s var(--ease-out);
        }
        .proj-item:hover,
        .proj-item:focus-visible {
          color: var(--pale);
        }
        .proj-item:hover .proj-wipe,
        .proj-item:focus-visible .proj-wipe {
          transform: scaleY(1);
        }
        .proj-preview {
          position: fixed;
          top: 0;
          left: 0;
          width: ${CARD_W}px;
          pointer-events: none;
          opacity: 0;
          z-index: var(--z-preview);
          transform: translate(-50%, -50%);
        }
        .proj-card {
          background: var(--bg-elevated);
          overflow: hidden;
        }
        .proj-meta {
          display: flex;
          justify-content: space-between;
          padding: 0.4rem 0.6rem;
          font-size: 0.8rem;
          color: var(--fg-dim);
        }
        .proj-card img {
          width: 100%;
          aspect-ratio: 4 / 3;
          object-fit: cover;
        }
        @media (hover: none) {
          .proj-preview { display: none; }
        }
        @media (prefers-reduced-motion: reduce) {
          .proj-wipe { transition: none; }
        }
      `}</style>
    </div>
  );
}
