import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { gsap } from '@/lib/gsap';
import { Flip } from 'gsap/Flip';
import { getLenis } from '@/lib/lenis';
import HoverLink from './HoverLink';
// Types only: importing a value would ship the whole list to the browser twice.
import type { Artwork, ArtKind } from '@/data/artworks';

interface Props {
  artworks: Artwork[];
  /** Show the row of groups above the wall, which narrows it to one of them. */
  filter?: boolean;
  /** Show the Shuffle control, which re-hangs the wall in a random order. */
  shuffle?: boolean;
}

type Group = ArtKind | 'all';

const GROUPS: [Group, string][] = [
  ['all', 'All'],
  ['painting', 'Paintings'],
  ['drawing', 'Sketches & drawings'],
  ['print', 'Prints & digital'],
  ['object', 'Objects, video & sound'],
];

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function shuffled<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  // Never hand back the order you started with: the press would look broken.
  return out.every((a, i) => a === list[i]) && out.length > 1 ? shuffled(list) : out;
}

/* ---- hanging ---------------------------------------------------------------
 *
 * Row-major masonry: each piece, in the order given, goes to the column that
 * is currently shortest (leftmost on a tie). So the first row is pieces 1..N
 * left to right, reading and tab order follow the artist's sequence, and the
 * columns finish within one piece of each other. CSS `columns` was tried
 * first and hangs the list DOWN each column instead: 1, 4, 7, 9 across the
 * top, with one column ending a whole piece short.
 *
 * Measured in grid rows of 1/100 of a column's width, a piece's height is
 * the same number of rows at every column count (100 x height / width), so
 * only WHERE it hangs changes with the screen. It is worked out here for
 * every column count the CSS uses, from the proportions alone: the server
 * and the browser agree exactly, nothing waits on JS or image loads, and a
 * media query just picks which placement applies. Rounding to whole rows
 * moves an edge by under half a row (~1.5px): the image is not cropped in
 * any way you could see.
 */
const COLS = [2, 3, 4, 5] as const; // must match the media queries in GALLERY_CSS
const SEAM = 2; // rows between pieces; the column gap is the same 2 rows

function hang(items: Artwork[]) {
  const span = items.map((a) => Math.max(1, Math.round((100 * a.height) / a.width)));
  const vars: Record<string, number>[] = items.map((_, i) => ({ '--s': span[i] }));
  for (const n of COLS) {
    const heights = new Array<number>(n).fill(0);
    items.forEach((_, i) => {
      let c = 0;
      for (let k = 1; k < n; k++) if (heights[k] < heights[c]) c = k;
      vars[i][`--c${n}`] = c + 1;
      vars[i][`--r${n}`] = heights[c] + 1;
      heights[c] += span[i] + SEAM;
    });
  }
  return vars as unknown as CSSProperties[];
}

/**
 * The fine-art wall: a masonry of uncropped pieces at their real
 * proportions (see `hang` below: nothing is cropped to a uniform cell), grey at
 * rest and in colour under the cursor, so the wall reads as one surface
 * until you look at a piece. Clicking one flies it from its place on the
 * wall to full screen; closing flies it home. Shuffle re-hangs the wall with
 * every piece travelling to its new spot (GSAP Flip).
 *
 * Ported from the old portfolio's AllImageGrid; rebuilt without HeroUI,
 * Tailwind or lodash, in this site's tokens and controls.
 */
export default function ArtGallery({ artworks, filter = false, shuffle = false }: Props) {
  // Every piece in its current order, whichever group is showing.
  const [order, setOrder] = useState<Artwork[]>(artworks);
  const [group, setGroup] = useState<Group>('all');
  // What is on the wall now.
  const hung = useMemo(() => (group === 'all' ? order : order.filter((a) => a.kind === group)), [order, group]);
  const [open, setOpen] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const wallRef = useRef<HTMLDivElement>(null);
  const iconRef = useRef<SVGSVGElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);
  const busy = useRef(false);
  const originRef = useRef<HTMLElement | null>(null);
  const placement = useMemo(() => hang(hung), [hung]);

  useEffect(() => {
    gsap.registerPlugin(Flip);
    setMounted(true);
  }, []);

  // Touch screens have no hover, so a piece takes its colour while it
  // crosses the screen's middle line instead: one piece per column at a
  // time, so the wall stays grey around it. Whether a piece is on the line
  // decides it; there is no partial colour.
  useEffect(() => {
    const wall = wallRef.current;
    if (!wall || !window.matchMedia('(hover: none)').matches) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.classList.toggle('is-lit', e.isIntersecting)),
      { rootMargin: '-49% 0px -49% 0px' }
    );
    wall.querySelectorAll('.art-piece').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [hung]);

  /** Notes where every piece hangs, just before the wall is re-hung. */
  const remember = () => {
    if (reducedMotion() || !wallRef.current) return;
    const pieces = wallRef.current.querySelectorAll('.art-piece');
    flipState.current = Flip.getState(pieces);
    // Caught mid-flight: finish that flight now, so the next one starts from
    // where the pieces look to be and nothing is left half-sized.
    Flip.killFlipsOf(pieces, true);
  };

  const doShuffle = () => {
    if (busy.current) return;
    busy.current = true;
    setTimeout(() => (busy.current = false), 900);
    remember();
    if (!reducedMotion()) gsap.to(iconRef.current, { rotation: '+=720', duration: 0.9, ease: 'power3.inOut' });
    // Only what is showing changes places; the other groups keep their order.
    const mixed = shuffled(hung);
    const showing = new Set(hung);
    let k = 0;
    setOrder(order.map((a) => (showing.has(a) ? mixed[k++] : a)));
  };

  const show = (g: Group) => {
    if (g === group) return;
    remember();
    setGroup(g);
  };

  // React has already moved the nodes; Flip plays each one in from where it
  // hung a moment ago. Pieces joining the wall have no old place: they fade in.
  useLayoutEffect(() => {
    if (!flipState.current || !wallRef.current) return;
    Flip.from(flipState.current, {
      targets: wallRef.current.querySelectorAll('.art-piece'),
      duration: 0.9,
      ease: 'power3.inOut',
      stagger: 0.012,
      onEnter: (els) =>
        gsap.fromTo(els, { opacity: 0 }, { opacity: 1, duration: 0.6, delay: 0.3, ease: 'power2.out', clearProps: 'opacity' }),
    });
    flipState.current = null;
  }, [hung]);

  const thumbAt = useCallback(
    (i: number) => wallRef.current?.querySelector<HTMLElement>(`.art-piece[data-i="${i}"]`) ?? null,
    []
  );

  return (
    <div className="art-gallery">
      {filter && (
        <div className="art-groups" role="group" aria-label="Show">
          {GROUPS.map(([g, label]) => (
            <button key={g} type="button" className="art-group" aria-pressed={g === group} onClick={() => show(g)}>
              {label}
            </button>
          ))}
          <span className="sr-only" aria-live="polite">
            {hung.length} pieces
          </span>
        </div>
      )}
      <div className="art-frame">
      <div ref={wallRef} className="art-wall">
        {hung.map((a, i) => (
          <button
            key={a.slug}
            type="button"
            className="art-piece"
            data-i={i}
            aria-haspopup="dialog"
            style={placement[i]}
            onClick={(e) => {
              originRef.current = e.currentTarget;
              setOpen(i);
            }}
          >
            <img
              src={a.thumb ?? a.src}
              alt={a.alt}
              width={a.width}
              height={a.height}
              loading="lazy"
              decoding="async"
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
            />
            {(a.video || a.audio) && (
              <span className="art-play" aria-hidden="true">
                <svg viewBox="0 0 16 16"><path d="M5 3.2v9.6L12.8 8z" /></svg>
              </span>
            )}
          </button>
        ))}
      </div>
      </div>

      {shuffle && (
        <div className="art-dock">
          <button type="button" className="art-pill" onClick={doShuffle} aria-label="Shuffle the wall">
            <svg ref={iconRef} className="art-pill-icon" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M13.5 6.5A5.6 5.6 0 0 0 3 5" />
              <path d="M3 2v3h3" />
              <path d="M2.5 9.5A5.6 5.6 0 0 0 13 11" />
              <path d="M13 14v-3h-3" />
            </svg>
            <HoverLink label="Shuffle" />
          </button>
        </div>
      )}

      {mounted &&
        open !== null &&
        createPortal(
          <Viewer
            items={hung}
            start={open}
            origin={originRef.current}
            thumbAt={thumbAt}
            onClosed={() => setOpen(null)}
          />,
          document.body
        )}

      <style>{GALLERY_CSS}</style>
    </div>
  );
}

/* ---- song ---------------------------------------------------------------- */

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Plays a song piece. Never starts by itself; stops when you step or close. */
function Song({ src, title }: { src: string; title: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);

  useEffect(() => {
    const el = audioRef.current;
    // The file's length can arrive before React is listening for it.
    if (el && Number.isFinite(el.duration)) setLength(el.duration);
    return () => el?.pause();
  }, []);

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => setPlaying(false));
    else el.pause();
  };

  return (
    <div className="av-song">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setLength(e.currentTarget.duration)}
      />
      <button type="button" className="art-pill" onClick={toggle} aria-label={`${playing ? 'Pause' : 'Play'} ${title}`}>
        <HoverLink label={playing ? 'Pause' : 'Play'} />
      </button>
      <input
        type="range"
        min={0}
        max={length || 1}
        step={1}
        value={Math.min(time, length || 1)}
        aria-label="Position in the song"
        aria-valuetext={`${clock(time)} of ${clock(length)}`}
        style={{ '--at': `${length ? (time / length) * 100 : 0}%` } as CSSProperties}
        onChange={(e) => {
          const t = Number(e.target.value);
          if (audioRef.current) audioRef.current.currentTime = t;
          setTime(t);
        }}
      />
      <span className="av-time" aria-hidden="true">
        {clock(time)} / {clock(length)}
      </span>
    </div>
  );
}

/* ---- viewer -------------------------------------------------------------- */

interface ViewerProps {
  items: Artwork[];
  start: number;
  origin: HTMLElement | null;
  thumbAt: (i: number) => HTMLElement | null;
  onClosed: () => void;
}

function Viewer({ items, start, origin, thumbAt, onClosed }: ViewerProps) {
  const [index, setIndex] = useState(start);
  const rootRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  // The piece on show: a still, or a video for a moving one.
  const imgRef = useRef<HTMLElement | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dir = useRef(0);
  const closing = useRef(false);
  const first = useRef(true);
  const swipeX = useRef<number | null>(null);

  const item = items[index];
  const ratio = item.width / item.height;
  const meta = [item.year, item.medium, item.dimensions].filter(Boolean).join(' · ');
  const frame: CSSProperties = {
    aspectRatio: `${item.width} / ${item.height}`,
    width: `min(100cqw, calc(100cqh * ${ratio.toFixed(5)}))`,
    // The wall's copy is already in the cache: show it until the full-size
    // file arrives, so the flight never carries a blank.
    backgroundImage: `url("${item.thumb ?? item.src}")`,
  };
  const count = (n: number) => String(n).padStart(2, '0');

  const step = useCallback(
    (d: number) => {
      if (closing.current) return;
      dir.current = d;
      setIndex((i) => (i + d + items.length) % items.length);
    },
    [items.length]
  );

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    const img = imgRef.current;
    const target = thumbAt(index);
    const done = () => {
      if (target) target.style.opacity = '';
      // The piece you opened from, too: if you stepped away and closed
      // before its lift-off finished, the flight never put it back.
      if (origin) origin.style.opacity = '';
      onClosed();
      // Back to the piece you were looking at, without scrolling to it.
      (target ?? origin)?.focus({ preventScroll: true });
    };
    if (reducedMotion() || !img) return done();

    gsap.killTweensOf(img);
    const tl = gsap.timeline({ onComplete: done });
    tl.to(barRef.current, { opacity: 0, duration: 0.2 }, 0);
    tl.to(backdropRef.current, { opacity: 0, duration: 0.55, ease: 'power2.in' }, 0.05);
    const r = target?.getBoundingClientRect();
    if (target && r && r.bottom > 0 && r.top < window.innerHeight) {
      // Fly it home: the wall's copy stays hidden until this one lands on it.
      target.style.opacity = '0';
      gsap.set(img, { x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1 });
      const to = img.getBoundingClientRect();
      tl.to(
        img,
        {
          x: r.left - to.left,
          y: r.top - to.top,
          scaleX: r.width / to.width,
          scaleY: r.height / to.height,
          transformOrigin: '0 0',
          duration: 0.65,
          ease: 'expo.inOut',
        },
        0
      );
    } else {
      tl.to(img, { opacity: 0, scale: 0.96, duration: 0.35, ease: 'power2.in' }, 0);
    }
  }, [index, origin, thumbAt, onClosed]);

  // Lock the page underneath (Lenis drives the scroll, so stop it too).
  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    getLenis()?.stop();
    return () => {
      html.style.overflow = prev;
      getLenis()?.start();
    };
  }, []);

  // Opening: the piece lifts off the wall and settles full screen.
  useLayoutEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const img = imgRef.current;
    if (reducedMotion() || !img) return;
    gsap.fromTo(backdropRef.current, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: 'power2.out' });
    gsap.fromTo(barRef.current, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6, delay: 0.35, ease: 'power3.out' });
    if (!origin) return;
    const from = origin.getBoundingClientRect();
    const to = img.getBoundingClientRect();
    origin.style.opacity = '0';
    gsap.fromTo(
      img,
      {
        x: from.left - to.left,
        y: from.top - to.top,
        scaleX: from.width / to.width,
        scaleY: from.height / to.height,
        transformOrigin: '0 0',
      },
      {
        x: 0,
        y: 0,
        scaleX: 1,
        scaleY: 1,
        duration: 0.8,
        ease: 'expo.out',
        onComplete: () => {
          if (!closing.current) origin.style.opacity = '';
        },
      }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Stepping: the next piece slides in from the side you moved toward.
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reducedMotion() || !imgRef.current) return;
    gsap.fromTo(
      imgRef.current,
      { opacity: 0, x: dir.current * 40 },
      { opacity: 1, x: 0, duration: 0.55, ease: 'power3.out' }
    );
  }, [index]);

  // Warm the neighbours so stepping never shows an empty frame.
  useEffect(() => {
    [-1, 1].forEach((d) => {
      const n = items[(index + d + items.length) % items.length];
      if (n) new Image().src = n.src;
    });
  }, [index, items]);

  // Keys: Esc closes, arrows step, Tab stays inside the viewer.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return close();
      // With the video or a song's line focused, the arrows are its own: they seek.
      if ((e.target instanceof HTMLVideoElement || e.target instanceof HTMLInputElement) && e.key !== 'Tab') return;
      if (e.key === 'ArrowLeft') return step(-1);
      if (e.key === 'ArrowRight') return step(1);
      if (e.key !== 'Tab' || !rootRef.current) return;
      const btns = [...rootRef.current.querySelectorAll<HTMLElement>('video, input, button')];
      const i = btns.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (i <= 0 ? btns.length - 1 : i - 1) : i === btns.length - 1 ? 0 : i + 1;
      e.preventDefault();
      btns[next]?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close, step]);

  return (
    <div ref={rootRef} className="art-viewer" role="dialog" aria-modal="true" aria-label="Artwork viewer">
      <div ref={backdropRef} className="av-backdrop" />
      <div
        className="av-stage"
        onClick={(e) => e.target === e.currentTarget && close()}
        onPointerDown={(e) => {
          // A drag on a video is on its controls, not a swipe.
          if (e.pointerType !== 'mouse' && !(e.target instanceof HTMLVideoElement)) swipeX.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (swipeX.current === null) return;
          const dx = e.clientX - swipeX.current;
          swipeX.current = null;
          if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
        }}
      >
        {item.video ? (
          // Starts silent, since stepping through the wall can land on it;
          // the sound is one press away on its controls.
          <video
            ref={(el) => void (imgRef.current = el)}
            key={item.slug}
            className="av-img"
            src={item.video}
            poster={item.src}
            aria-label={item.alt}
            width={item.width}
            height={item.height}
            controls
            muted
            loop
            playsInline
            autoPlay={!reducedMotion()}
            style={frame}
          />
        ) : (
          <img
            ref={(el) => void (imgRef.current = el)}
            key={item.slug}
            className="av-img"
            src={item.src}
            alt={item.alt}
            width={item.width}
            height={item.height}
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
            style={frame}
          />
        )}
      </div>

      <div ref={barRef} className="av-bar">
        <div className="av-caption">
          <div aria-live="polite">
            {item.title && <p className="av-title">{item.title}</p>}
            {meta && <p className="av-meta">{meta}</p>}
            {item.note && <p className="av-note">{item.note}</p>}
          </div>
          {item.audio && <Song key={item.slug} src={item.audio} title={item.title ?? 'the song'} />}
        </div>
        <div className="av-controls">
          <button type="button" className="art-pill" onClick={() => step(-1)} aria-label="Previous piece">
            <HoverLink label="Prev" />
          </button>
          <button ref={closeRef} type="button" className="art-pill" onClick={close} aria-label="Close viewer">
            <HoverLink label="Close" />
          </button>
          <button type="button" className="art-pill" onClick={() => step(1)} aria-label="Next piece">
            <HoverLink label="Next" />
          </button>
        </div>
        <p className="av-count" aria-hidden="true">
          {count(index + 1)} / {count(items.length)}
        </p>
      </div>
    </div>
  );
}

/* ---- styles ---------------------------------------------------------------
 * Global (not scoped) because the viewer is portalled to <body>. Every class
 * is art-/av- prefixed so nothing leaks. */

const GALLERY_CSS = `
  .art-gallery {
    position: relative;
  }
  /* The groups are the page's opening line, set as text rather than pills.
     The one showing is full ink over a thin rule; the rest sit back. */
  .art-groups {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem clamp(1.1rem, 2.4vw, 2rem);
    margin: 0 0 1.5rem;
  }
  .art-group {
    padding: 0.35em 0;
    border: 0;
    background: linear-gradient(var(--accent), var(--accent)) left calc(100% - 0.2em) / 0% 2px no-repeat;
    color: var(--fg-dim);
    font-size: clamp(1.25rem, 2.2vw, 1.75rem);
    font-weight: 700;
    letter-spacing: -0.04em;
    line-height: 1.2;
    text-align: left;
    transition: color 0.3s var(--ease-out), background-size 0.45s var(--ease-out);
  }
  .art-group:hover {
    color: var(--fg);
  }
  .art-group[aria-pressed='true'] {
    color: var(--loud);
    background-size: 100% 2px;
  }
  /* The wall's width, for the cqw below. A wrapper, because a container
     cannot measure itself. */
  .art-frame {
    container-type: inline-size;
  }
  /* --n columns and n-1 seams of 2 rows fill the width exactly, where a row
     (--u) is 1/100 of a column: the seams scale with the pieces, ~3px on a
     phone and ~6px on a wide screen, the same across as down. */
  .art-wall {
    --n: 2;
    --colw: calc(100cqw / (var(--n) + (var(--n) - 1) * 0.02));
    --u: calc(var(--colw) / 100);
    display: grid;
    grid-template-columns: repeat(var(--n), var(--colw));
    grid-auto-rows: var(--u);
    column-gap: calc(var(--u) * 2);
  }
  .art-piece {
    grid-column: var(--c2);
    grid-row: var(--r2) / span var(--s);
  }
  @media (min-width: 640px) {
    .art-wall { --n: 3; }
    .art-piece { grid-column: var(--c3); grid-row: var(--r3) / span var(--s); }
  }
  @media (min-width: 1024px) {
    .art-wall { --n: 4; }
    .art-piece { grid-column: var(--c4); grid-row: var(--r4) / span var(--s); }
  }
  @media (min-width: 1600px) {
    .art-wall { --n: 5; }
    .art-piece { grid-column: var(--c5); grid-row: var(--r5) / span var(--s); }
  }
  .art-piece {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
    overflow: hidden;
    /* the piece's exact space, held before its file arrives */
    background: var(--bg-elevated);
  }
  .art-piece img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    /* At rest the wall is one tone, printed into the board it hangs on. */
    filter: grayscale(1) contrast(1.08);
    mix-blend-mode: multiply;
    /* colour is the whole bloom: no zoom, which would crop the edges of a
       painting at the moment someone looks at it */
    transition: filter 0.5s var(--ease-out);
    -webkit-user-select: none;
    user-select: none;
  }
  .art-piece:hover img,
  .art-piece:focus-visible img,
  .art-piece.is-lit img {
    filter: none;
    mix-blend-mode: normal;
  }
  :root[data-theme='dark'] .art-piece img {
    mix-blend-mode: normal;
  }

  /* Marks a moving piece. The pill's paper and border, round. */
  .art-play {
    position: absolute;
    left: 0.6rem;
    bottom: 0.6rem;
    display: grid;
    place-items: center;
    width: 1.9rem;
    height: 1.9rem;
    border: 1px solid var(--line);
    border-radius: 50%;
    background: var(--bg);
    color: var(--fg);
  }
  .art-play svg {
    width: 1rem;
    height: 1rem;
    fill: currentColor;
  }

  /* The one piece of control chrome, the theme toggle's pill: same type,
     border and paper, so it sits legibly over the art it floats on. */
  .art-pill {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 0.55em;
    font-size: 0.8rem;
    font-weight: 700;
    padding: 0.5em 0.9em;
    border: 1px solid var(--line);
    border-radius: 50px;
    background: var(--bg);
    color: var(--fg);
  }
  .art-pill::before {
    content: '';
    position: absolute;
    inset: -8px -4px;
  }
  .art-pill:hover .ch-top,
  .art-pill:hover .ch-bot {
    transform: translateY(-100%);
  }
  .art-pill-icon {
    width: 1.15em;
    height: 1.15em;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  /* Rides the bottom of the screen while the wall is on it, then comes to
     rest under the last row. */
  .art-dock {
    position: sticky;
    bottom: 1.5rem;
    z-index: 2;
    display: flex;
    justify-content: center;
    margin-top: 2rem;
    pointer-events: none;
  }
  .art-dock .art-pill {
    pointer-events: auto;
  }

  .art-viewer {
    position: fixed;
    inset: 0;
    z-index: var(--z-viewer);
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
    padding: clamp(1rem, 4vh, 2.5rem) clamp(1rem, 4vw, 3rem) clamp(1rem, 3vh, 1.75rem);
    gap: clamp(0.75rem, 2.5vh, 1.5rem);
  }
  .av-backdrop {
    position: absolute;
    inset: 0;
    background: var(--bg);
  }
  .av-stage {
    position: relative;
    container-type: size;
    display: grid;
    place-items: center;
    min-height: 0;
    touch-action: pan-y;
  }
  .av-img {
    max-width: none;
    height: auto;
    background: var(--bg-elevated) center / cover no-repeat;
    -webkit-user-select: none;
    user-select: none;
    will-change: transform;
  }
  .av-bar {
    position: relative;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: end;
    gap: 1rem;
  }
  .av-caption {
    min-width: 0;
  }
  .av-caption p {
    margin: 0;
  }
  .av-title {
    font-size: clamp(1.15rem, 1.8vw, 1.5rem);
    font-weight: 700;
    letter-spacing: -0.03em;
    line-height: 1.2;
  }
  .av-meta,
  .av-count {
    font-size: 0.9rem;
    color: var(--fg-dim);
    margin-top: 0.3rem;
  }
  .av-caption .av-note {
    max-width: 52ch;
    color: var(--fg-dim);
    font-size: 0.9rem;
    line-height: 1.4;
  }
  .av-song {
    display: flex;
    align-items: center;
    gap: 0.9rem;
    max-width: 24rem;
    margin-top: 0.9rem;
  }
  /* Wide enough for either word, so the line doesn't shift on play. */
  .av-song .art-pill {
    flex: none;
    justify-content: center;
    min-width: 4.6rem;
  }
  .av-song input {
    flex: 1;
    min-width: 0;
    height: 1.75rem;
    margin: 0;
    -webkit-appearance: none;
    appearance: none;
    background: linear-gradient(to right, var(--accent) var(--at), var(--track) var(--at)) center / 100% 2px no-repeat;
    cursor: pointer;
  }
  .av-song input:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .av-song input::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 0.8rem;
    height: 0.8rem;
    border: 0;
    border-radius: 50%;
    background: var(--accent);
  }
  .av-song input::-moz-range-thumb {
    width: 0.8rem;
    height: 0.8rem;
    border: 0;
    border-radius: 50%;
    background: var(--accent);
  }
  .av-time {
    flex: none;
    font-size: 0.8rem;
    color: var(--fg-dim);
    font-variant-numeric: tabular-nums;
  }
  .av-controls {
    display: flex;
    gap: 0.75rem;
  }
  .av-count {
    justify-self: end;
    margin: 0;
    font-variant-numeric: tabular-nums;
  }
  @media (max-width: 640px) {
    .av-bar {
      grid-template-columns: 1fr auto;
      grid-template-areas: 'caption caption' 'controls count';
      align-items: center;
    }
    .av-caption { grid-area: caption; }
    .av-controls { grid-area: controls; }
    .av-count { grid-area: count; }
  }

  @media (prefers-reduced-motion: reduce) {
    .art-piece img { transition: filter 0.2s linear; }
  }
`;
