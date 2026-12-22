export interface Figure {
  src: string;
  width: number;
  height: number;
  // Describe what's actually in the shot, not a generic label.
  alt: string;
  caption?: string;
}

export interface Section {
  heading: string;
  body: string[];
  figure?: Figure;
}

export interface Project {
  slug: string;
  title: string;
  date: string; // shown in the list, the preview card and beside the title
  cover?: string; // 4:3-ish crop for the hover preview; leave out if there's no image
  description: string;
  facts: { label: string; value: string }[];
  link?: { label: string; href: string };
  sections: Section[];
}

// The Ethos screens are drawn from art-src/work/*.html with invented projects,
// people and companies, because the real ones show other people's data.
const RECREATED = 'Recreated for this page with sample data.';

export const projects: Project[] = [
  {
    slug: 'ethos',
    title: 'Ethos',
    date: '2019–2026',
    cover: '/work/ethos-ncr.webp',
    description:
      'A quality platform for construction teams at EllisDon. I started its front end and was its top contributor for six years.',
    facts: [
      { label: 'Role', value: 'Full stack developer, UI/UX design' },
      { label: 'Team', value: 'About six developers' },
      { label: 'Built with', value: 'React, Redux, Node.js, Socket.IO, Redis, MySQL' },
    ],
    sections: [
      {
        heading: 'What it does',
        body: [
          'Large construction projects produce a steady stream of questions and defects. Ethos is where site teams raised them as requests for information (RFIs) and non-conformance reports (NCRs), sent them to the right reviewers, ran audits, and tracked equipment.',
          'By early 2024 it held more than 280 projects and 4,300 user accounts.',
        ],
      },
      {
        heading: 'What I built',
        body: [
          'I set up the React front end in 2019 and designed the interface for the features I built: most of the RFI and NCR screens, drag-and-drop dashboards, live notifications, an equipment map, QR codes, and PDF and Excel exports.',
          'A report passes through a set order of people and decisions, so its page opens with that order. You can see where the report is, who has it, and what happens next.',
        ],
        figure: {
          src: '/work/ethos-ncr.webp',
          width: 2160,
          height: 1020,
          alt: 'A non-conformance report in Ethos: a six-step progress line across the top, project details and a recommended fix below, and the coordinators and approvers down the right side.',
          caption: `A non-conformance report, waiting on its fourth step. ${RECREATED}`,
        },
      },
      {
        heading: 'Who can do what',
        body: [
          'A foreman, a quality manager, and an outside designer need different things from the same report. I started the permission system in 2020. Administrators choose what each role can do, one permission at a time.',
        ],
        figure: {
          src: '/work/ethos-roles.webp',
          width: 2160,
          height: 1125,
          alt: 'The roles and permissions page: a list of thirteen job roles on the left with Quality Manager selected, and a table of permissions with checkboxes on the right.',
          caption: `Permissions for one role. ${RECREATED}`,
        },
      },
      {
        heading: 'My share of it',
        body: [
          'I wrote close to half of the commits across the platform’s seven repositories, and helped newer developers find their way around them.',
        ],
      },
    ],
  },
  {
    slug: 'ethos-services',
    title: 'Ethos Services',
    date: '2023–2025',
    cover: '/work/ethos-services.webp',
    description:
      'Moving a growing platform from one server to services that deploy and scale on their own.',
    facts: [
      { label: 'Role', value: 'Architecture, back end, DevOps' },
      { label: 'Company', value: 'EllisDon' },
      { label: 'Built with', value: 'TypeScript, Node.js, Moleculer, Redis, Docker, Kubernetes, Helm, Azure' },
    ],
    sections: [
      {
        heading: 'Why split it',
        body: [
          'Ethos began as a single Express server. As it grew, email, notifications, and scheduled reports needed room of their own. In January 2023 I started moving that work into separate services.',
        ],
      },
      {
        heading: 'The services',
        body: [
          'One service sends every email, text message, and in-app notification. Another runs scheduled tasks such as equipment reports and reminders. A third controls which outside systems can reach Ethos data. They pass messages through Redis, so each can be changed and deployed without touching the others.',
        ],
        figure: {
          src: '/work/ethos-services.webp',
          width: 2160,
          height: 1350,
          alt: 'Architecture diagram: the Ethos web app talks to the core API, the admin console talks to the access service, and both connect through a Redis message bus to the notification service and the scheduler.',
          caption: 'Outlined in red: the services I created.',
        },
      },
      {
        heading: 'Keys for other systems',
        body: [
          'I designed an API key system where every key has its own scopes and expiry date. Keys can be replaced, revoked, or archived from an admin console I also built. The work supported the company’s SOC 2 certification.',
        ],
        figure: {
          src: '/work/ethos-keys.webp',
          width: 2160,
          height: 1005,
          alt: 'The admin console’s API key table, listing each key’s name, client, scopes and days until it expires, with actions to roll, revoke or archive it.',
          caption: `Keys nearing expiry change colour. ${RECREATED}`,
        },
      },
      {
        heading: 'Getting it live',
        body: [
          'I wrote nearly all of the deployment code across six repositories: the Docker images, a Helm chart for running on Kubernetes, and the GitHub Actions that build and deploy to Azure. I also looked after DNS and certificates, and helped our data scientist deploy AI models to Azure.',
        ],
      },
    ],
  },
  {
    slug: 'surviving-the-present-tense',
    title: 'Surviving the Present Tense',
    date: '2026',
    cover: '/work/surviving.webp',
    description:
      'An online exhibition about imagining new futures, made with three classmates at Emily Carr.',
    facts: [
      { label: 'Role', value: 'Development and design' },
      { label: 'With', value: 'Jade Fair, Kobe Ko, Belin Canbulat (Humus Collective)' },
      { label: 'Built with', value: 'Astro, TypeScript, GSAP, Sanity' },
    ],
    link: { label: 'Visit the exhibition', href: 'https://ahis-325-exhibition-frontend.vercel.app' },
    sections: [
      {
        heading: 'The exhibition',
        body: [
          'For an art history course on art and the social imaginary, the four of us brought together eleven artists, from H. R. Giger and Wangechi Mutu to Shuvinai Ashoona, who picture life outside the present order.',
        ],
        figure: {
          src: '/work/surviving.webp',
          width: 2160,
          height: 1350,
          alt: 'The exhibition’s opening page: its title and introduction on white, with small grey dots forming Game of Life patterns behind them.',
        },
      },
      {
        heading: 'Building it',
        body: [
          'I started from an open-source Astro and Sanity template and reworked it into an exhibition. I added a gallery that takes images and video, touch swiping, an essay section, and an opening page that runs Conway’s Game of Life behind the text.',
          'The works and essay live in a content system, so they can be edited without touching the code.',
        ],
      },
    ],
  },
  {
    slug: 'this-site',
    title: 'This Site',
    date: '2026',
    cover: '/work/site-hero.webp',
    description: 'A portfolio that gives software and painting the same amount of room.',
    facts: [
      { label: 'Role', value: 'Design and development' },
      { label: 'Built with', value: 'Astro, React, TypeScript, GSAP' },
    ],
    sections: [
      {
        heading: 'A paper lightbox',
        body: [
          'The opening scene is modelled on a laser-cut lightbox. Engravings stand at different depths, and scrolling moves the camera through the frame and past each one.',
          'Every figure is a single-colour cut-out, so the same artwork is a shadow play in the dark theme and a paper theatre in the light one.',
        ],
        figure: {
          src: '/work/site-hero.webp',
          width: 2160,
          height: 1350,
          alt: 'The home page’s opening scene in the dark theme: engraved figures and clouds layered inside a decorated frame, with the name Blaz Pocrnja in large type.',
        },
      },
      {
        heading: 'A wall for the paintings',
        body: [
          'The art page hangs work at its true proportions, uncropped. Opening a piece lifts it off the wall to full screen, and closing it puts it back.',
        ],
      },
      {
        heading: 'Paper, too',
        body: [
          'My resume and art CV are web pages as well. A small Node script prints them to the PDFs linked on this site.',
        ],
      },
    ],
  },
  {
    slug: 'construction-research',
    title: 'Construction Research',
    date: '2017–2019',
    description:
      'Tools for researchers and industry partners at the University of Alberta’s Hole School of Construction Engineering.',
    facts: [
      { label: 'Role', value: 'Junior programmer' },
      { label: 'Built with', value: 'React, Django, Python, C#, .NET' },
    ],
    sections: [
      {
        heading: 'Safer job sites',
        body: ['I created a React and Django app for hazard assessments at Ledcor, a construction company.'],
      },
      {
        heading: 'Simulation and measurement',
        body: [
          'I built charts for Simphony.NET, the school’s construction simulation software, and a tool that takes material quantities from 3D building models in Navisworks.',
        ],
      },
    ],
  },
];
