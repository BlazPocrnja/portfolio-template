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

/**
 * To add a piece, put two files in public/art/ (about 1800px and 800px on the
 * long side) and add an entry. The order here is the order on the wall, and
 * the first ten are what the home page shows, so hang it the way you would in
 * a show.
 */
export const artworks: Artwork[] = [
  {
    slug: 'night-market',
    src: '/art/night-market.webp',
    thumb: '/art/night-market-thumb.webp',
    width: 1800,
    height: 1449,
    alt: 'Two older women seen from behind, facing each other across a crowd drawn in black ink, with a wall of bright painted strokes behind them',
    title: 'Night Market',
    year: '2022',
    medium: 'Acrylic, charcoal, and ink on canvas',
  },
  {
    slug: 'dis-integration',
    src: '/art/dis-integration.webp',
    thumb: '/art/dis-integration-thumb.webp',
    width: 1643,
    height: 1800,
    alt: 'A red and orange face with one eye open, breaking into blue splashes on one side and green waves below',
    title: '[dis] integration',
    year: '2022',
    medium: 'Silkscreen print',
  },
  {
    slug: 'muse-2',
    src: '/art/muse-2.webp',
    thumb: '/art/muse-2-thumb.webp',
    width: 1337,
    height: 1800,
    alt: 'A woman with yellow-green skin and a yellow headband looking back over the shoulder of her turquoise blouse',
    title: 'Muse',
    year: '2021',
    medium: 'Chalk pastel',
  },
  {
    slug: 'slow-dancing-in-the-dark',
    src: '/art/slow-dancing-in-the-dark.webp',
    thumb: '/art/slow-dancing-in-the-dark-thumb.webp',
    width: 1800,
    height: 1324,
    alt: 'A face in reds and pinks lying sideways, half sunk in its own reflection',
    title: 'Slow Dancing in the Dark',
    year: '2021',
    medium: 'Digital',
  },
  {
    slug: 'morning-brown',
    src: '/art/morning-brown.webp',
    thumb: '/art/morning-brown-thumb.webp',
    width: 1332,
    height: 1800,
    alt: 'Coffee pouring from a chrome pot toward a green cup with a wide, toothy red mouth',
    title: 'Morning Brown',
    year: '2022',
    medium: 'Acrylic on canvas',
  },
  {
    slug: 'devour-3',
    src: '/art/devour-3.webp',
    thumb: '/art/devour-3-thumb.webp',
    width: 1254,
    height: 1800,
    alt: 'A self-portrait with eyes screwed shut and mouth wide open, teeth full of fried chicken',
    title: 'Devour',
    year: '2022',
    medium: 'Chalk pastel',
  },
  {
    slug: 'pow',
    src: '/art/pow.webp',
    thumb: '/art/pow-thumb.webp',
    width: 1440,
    height: 1800,
    alt: 'A tattooed boxer in black ink, recoiling from a punch, with the word POW behind him',
    title: 'POW!',
    year: '2022',
    medium: 'Acrylic ink on watercolour paper',
  },
  {
    slug: 'muse-1',
    src: '/art/muse-1.webp',
    thumb: '/art/muse-1-thumb.webp',
    width: 1349,
    height: 1800,
    alt: 'A person with cropped hair and yellow skin tilting their head back, in an orange shirt and black suspenders',
    title: 'Muse',
    year: '2021',
    medium: 'Chalk pastel',
  },
  {
    slug: 'running-yellow',
    src: '/art/running-yellow.webp',
    thumb: '/art/running-yellow-thumb.webp',
    width: 1739,
    height: 1800,
    alt: 'A bearded runner in a yellow jacket and black shorts on a curving bridge at night',
    title: 'What I Think About When I Think About Running',
    year: '2022',
    medium: 'Silkscreen print',
  },
  {
    slug: 'year-of-the-tiger',
    src: '/art/year-of-the-tiger.webp',
    thumb: '/art/year-of-the-tiger-thumb.webp',
    width: 1800,
    height: 1344,
    alt: 'A tiger looming over three figures lounging in a patterned orange room',
    title: 'Year of the Tiger',
    year: '2022',
    medium: 'Chalk pastel on paper',
  },
  {
    slug: 'brainstorm',
    src: '/art/brainstorm.webp',
    thumb: '/art/brainstorm-thumb.webp',
    width: 1800,
    height: 1731,
    alt: 'A figure in black ink whose head has become a tall red flame, over a collage of sketched eyes',
    title: 'Brainstorm',
    year: '2022',
    medium: 'Acrylic ink on paper collage',
  },
  {
    slug: 'muse-3',
    src: '/art/muse-3.webp',
    thumb: '/art/muse-3-thumb.webp',
    width: 1351,
    height: 1800,
    alt: 'A woman with long dark hair resting her face on one hand, wearing a purple sweater and zebra print',
    title: 'Muse',
    year: '2021',
    medium: 'Chalk pastel',
  },
  {
    slug: 'impermanence',
    src: '/art/impermanence.webp',
    thumb: '/art/impermanence-thumb.webp',
    width: 1800,
    height: 1800,
    alt: 'A winged figure in black line, crying out with hands on its head, beside a skull',
    title: 'Impermanence',
    year: '2022',
    medium: 'Digital',
  },
  {
    slug: 'devour-1',
    src: '/art/devour-1.webp',
    thumb: '/art/devour-1-thumb.webp',
    width: 1339,
    height: 1800,
    alt: 'A self-portrait in a purple shirt, staring wide-eyed into a box of fried chicken',
    title: 'Devour',
    year: '2022',
    medium: 'Chalk pastel',
  },
  {
    slug: 'running-red',
    src: '/art/running-red.webp',
    thumb: '/art/running-red-thumb.webp',
    width: 1701,
    height: 1800,
    alt: 'The same bearded runner on the bridge, printed in reds and pinks',
    title: 'What I Think About When I Think About Running',
    year: '2022',
    medium: 'Silkscreen print',
  },
  {
    slug: 'devour-2',
    src: '/art/devour-2.webp',
    thumb: '/art/devour-2-thumb.webp',
    width: 1327,
    height: 1800,
    alt: 'A self-portrait in profile, about to bite a piece of fried chicken',
    title: 'Devour',
    year: '2022',
    medium: 'Chalk pastel',
  },
  {
    slug: 'model-study',
    src: '/art/model-study.webp',
    thumb: '/art/model-study-thumb.webp',
    width: 1440,
    height: 1800,
    alt: 'A seated nude in profile, in cool greys and browns, against a dark red ground',
    title: 'Model Study, November 3',
    year: '2022',
    medium: 'Acrylic on canvas',
  },
  {
    slug: 'burst',
    src: '/art/burst.webp',
    thumb: '/art/burst-thumb.webp',
    width: 1800,
    height: 1800,
    alt: 'A moustached face in greys, with small white skeletons climbing out of its cheek',
    title: 'Burst',
    year: '2022',
    medium: 'Digital',
  },
];
