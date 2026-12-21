export interface Artwork {
  /** Stable id, also the React key. */
  slug: string;
  /** Full-size image, shown in the viewer. */
  src: string;
  /** Smaller copy for the wall. Falls back to `src`. */
  thumb?: string;
  /** The image's pixel size. Only the RATIO matters: it reserves each
   *  piece's exact space on the wall before the file arrives, so the
   *  masonry never jumps as images load. */
  width: number;
  height: number;
  /** What is actually in the picture, for screen readers. */
  alt: string;
  /** Caption fields, all optional: the viewer shows whichever are set. */
  title?: string;
  year?: string;
  medium?: string; // "Oil on linen"
  dimensions?: string; // "60 × 80 cm"
  /** A stand-in, not a real piece. While any are left, /art and the home
   *  section say so under their headings. */
  placeholder?: boolean;
}

/** True while the wall still has stand-ins on it. */
export const hasPlaceholders = () => artworks.some((a) => a.placeholder);

/* ---- placeholders --------------------------------------------------------
 *
 * Synthetic stand-ins so the wall has something to hang. Replace this whole
 * list with real pieces: put the files in public/art/ (e.g. public/art/
 * devil.jpg and a smaller public/art/devil-thumb.jpg, ~800px on the long
 * side) and add one entry each:
 *
 *   {
 *     slug: 'devil',
 *     src: '/art/devil.jpg',
 *     thumb: '/art/devil-thumb.jpg',
 *     width: 3000, height: 4000,
 *     alt: 'Horned figure in red and umber, holding a mask at his hip',
 *     title: 'The Devil', year: '2024',
 *     medium: 'Oil on linen', dimensions: '60 × 80 cm',
 *   },
 *
 * The order here is the order on the wall (and the first few are what the
 * home page shows), so hang it the way you would in a show.
 */

// Painting-ish proportions: portrait-heavy, a few landscape, a couple square.
const SIZES: [number, number][] = [
  [800, 1000], [1000, 800], [900, 1200], [900, 900], [800, 1100], [1200, 800],
  [700, 1000], [1000, 1300], [1100, 850], [850, 850], [800, 1200], [1200, 900],
  [900, 1150], [750, 1000], [1000, 750], [900, 1250], [1000, 1000], [800, 1050],
];

const ph = (seed: string, w: number, h: number) => `https://picsum.photos/seed/${seed}/${w}/${h}`;

export const artworks: Artwork[] = SIZES.map(([w, h], i) => {
  const n = String(i + 1).padStart(2, '0');
  const seed = `studio-${n}`;
  return {
    slug: `placeholder-${n}`,
    src: ph(seed, w * 2, h * 2),
    thumb: ph(seed, Math.round(w * 0.6), Math.round(h * 0.6)),
    width: w,
    height: h,
    alt: `Placeholder photograph ${i + 1}, standing in for a painting`,
    title: `Placeholder ${n}`,
    medium: 'Stand-in image',
    placeholder: true,
  };
});
