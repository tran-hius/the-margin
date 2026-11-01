import type { BlogSettings, Category, Comment, MediaItem, Post, Tag, ActivityItem } from '../types/blog';

export const initialSettings: BlogSettings = {
  blogName: 'THE MARGIN',
  blogTagline: 'An independent digital journal on software systems, typographic discipline, and the geometry of restraint.',
  description: 'Notes and long-form essays by Elena Vance on software architecture, interface design, Swiss typography, and digital craft.',
  authorName: 'Elena Vance',
  authorRole: 'Software Architect & Typography Enthusiast',
  authorBio: 'Designing resilient distributed systems by day, obsessing over typographic grids, lead weights, and digital journals by night. Previously Staff Engineer at Monolith Labs.',
  authorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
  authorLocation: 'Zurich & San Francisco',
  newsletterHeadline: 'The Sunday Marginalia',
  newsletterDescription: 'A disciplined bi-weekly letter exploring overlooked architectural patterns, typographic essays, and reflections on craft. Zero sponsor clutter.',
  socialLinks: {
    github: 'https://github.com',
    twitter: 'https://x.com',
    linkedin: 'https://linkedin.com',
    substack: 'https://substack.com',
    rss: '/rss.xml',
  },
  seo: {
    defaultTitle: 'THE MARGIN — Modern Editorial Digital Journal',
    defaultDescription: 'Essays on software architecture, design systems, Swiss typography, and intellectual craft.',
    ogImage: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80',
  },
  about: {
    subtitle: 'Architect, independent researcher, and writer on interface systems.',
    philosophyTitle: 'The Philosophy Behind The Margin',
    philosophyContent:
      'I founded The Margin as a reaction against the accelerated transience of modern digital publishing. Most engineering blogs exist either as corporate lead-generation collateral or as ephemeral social threads that vanish into algorithmic oblivion after forty-eight hours.\n\nHere, I treat writing not as marketing, but as an act of synthesis. When an architectural invariant is documented with rigor, it should remain useful not for weeks, but for decades.',
    backgroundTitle: 'Background & Trajectory',
    backgroundContent:
      'Over the past decade, I have worked as a Principal Systems Architect and Staff Engineer across distributed storage engines and user interface compilers. My work has centered on high-throughput event logs, verifiable data structures, and the ergonomic interfaces that expose these systems to human practitioners.\n\nI split my time between Zurich and San Francisco, spending mornings reviewing code and evenings studying physical letterpress typography and Swiss graphic posters from the 1950s and 60s.',
    convictionsTitle: 'Guiding Convictions',
    convictions: [
      {
        title: 'Simplicity is hard won',
        description:
          'Simple code is not naive; it is the deliberate output of pruning unneeded abstractions.',
      },
      {
        title: 'Typography is interface',
        description:
          '95% of the information on the web is written language. If your typography is undisciplined, your product is broken.',
      },
      {
        title: 'Longevity over hype',
        description:
          'Master the primitives that don’t change—relational algebra, state machines, and optical hierarchy.',
      },
    ],
    skills: [
      {
        category: 'Systems & Architecture',
        items: [
          'Distributed Systems',
          'Event-Driven Architecture',
          'PostgreSQL & MySQL',
          'Finite State Machines',
          'Kafka / RabbitMQ',
        ],
      },
      {
        category: 'Frontend & Ergonomics',
        items: [
          'TypeScript',
          'React & Web Standards',
          'Swiss Design Systems',
          'Web Performance & Web Vitals',
          'Typography & Layout Engines',
        ],
      },
      {
        category: 'Tools & Discipline',
        items: [
          'Docker & Linux',
          'Git & CI/CD',
          'Jest / Vitest',
          'Neovim & Terminal Tooling',
          'Writing & Technical Synthesis',
        ],
      },
    ],
    readingList: [
      {
        title: 'Grid Systems in Graphic Design',
        author: 'Josef Müller-Brockmann',
        year: '1981',
        note: 'The definitive text on typographic discipline and compositional mathematics.',
      },
      {
        title: 'Designing Data-Intensive Applications',
        author: 'Martin Kleppmann',
        year: '2017',
        note: 'Essential foundations of distributed consistency, consensus, and storage engines.',
      },
      {
        title: 'The Elements of Typographic Style',
        author: 'Robert Bringhurst',
        year: '1992',
        note: 'The bible of rhythm, proportion, and visual harmony in prose.',
      },
      {
        title: 'A Philosophy of Software Design',
        author: 'John Ousterhout',
        year: '2018',
        note: 'Deep modules vs shallow modules, and the elimination of incidental complexity.',
      },
    ],
  },
};

export const initialCategories: Category[] = [
  {
    id: 'cat-1',
    name: 'Design & Systems',
    slug: 'design-and-systems',
    description: 'The intersections of Swiss grid systems, digital ergonomics, and durable user interfaces.',
  },
  {
    id: 'cat-2',
    name: 'Software Craft',
    slug: 'software-craft',
    description: 'Disciplined programming, modular architecture, and the philosophy of building software meant to last.',
  },
  {
    id: 'cat-3',
    name: 'Essays & Philosophy',
    slug: 'essays-and-philosophy',
    description: 'Reflections on attention, the modern intellectual workspace, reading habits, and restraint.',
  },
  {
    id: 'cat-4',
    name: 'Architecture',
    slug: 'architecture',
    description: 'Deep dives into state machines, event streams, decoupling, and high-reliability backend primitives.',
  },
];

export const initialTags: Tag[] = [
  { id: 'tag-1', name: 'Typography', slug: 'typography' },
  { id: 'tag-2', name: 'Swiss Design', slug: 'swiss-design' },
  { id: 'tag-3', name: 'Architecture', slug: 'architecture' },
  { id: 'tag-4', name: 'Simplicity', slug: 'simplicity' },
  { id: 'tag-5', name: 'Frontend', slug: 'frontend' },
  { id: 'tag-6', name: 'TypeScript', slug: 'typescript' },
  { id: 'tag-7', name: 'Reading Notes', slug: 'reading-notes' },
];

export const initialPosts: Post[] = [
  {
    id: 'post-1',
    slug: 'geometry-of-restraint-swiss-typography-modern-ui',
    title: 'The Geometry of Restraint: Swiss Typography in the Age of Synthetic Abundance',
    subtitle: 'Why the disciplined grids of Josef Müller-Brockmann matter more now than during the dawn of modern printing.',
    content: `When Josef Müller-Brockmann codified the grid system at the Kunstgewerbeschule Zürich in the late 1950s, he was not merely arranging lead type on rag paper. He was conducting a quiet protest against decorative chaos. The objective was clarity—a visual language that stepped aside so that thought itself could occupy the center of the frame.

Fast forward seventy years. Today, generative software produces infinite variations of saturated gradient cards, floaty drop shadows, and visual noise in milliseconds. Our screens are drowning in decorative surplus.

### The Tyranny of the Unearned Card

In contemporary interface design, almost every layout default is an unconsidered inheritance:
1. Every piece of information is trapped in an elevated, rounded rectangle.
2. Every headline demands an accompanying decorative icon, usually in a pastel pill.
3. Every button vibrates with a drop shadow attempting to simulate tactile depth that does not exist.

What would happen if we stripped those away? What if the hierarchy were established purely by typographic scale, optical weight, and precise column grids?

> "The grid system is an aid, not a guarantee. It permits a number of possible uses and each designer can look for a solution appropriate to his personal style. But one must learn how to use the grid; it is an art that requires practice."
> — Josef Müller-Brockmann, *Grid Systems in Graphic Design*

### The Typographic Measure and Line Length

Reading on a high-density screen is fundamentally an act of cognitive endurance. The eye must travel across a line of text, make an accurate return sweep to the beginning of the subsequent line, and maintain comprehension without cognitive strain.

\`\`\`css
/* The ideal editorial prose container */
.editorial-measure {
  max-width: 68ch;
  font-family: var(--font-serif);
  font-size: 1.1875rem; /* 19px */
  line-height: 1.75;
  letter-spacing: -0.011em;
  text-wrap: pretty;
}
\`\`\`

When line length extends past 75 to 80 characters, the return sweep degrades. Readers unconsciously re-read words or lose their vertical position. By anchoring the reading column to approximately 65 characters and pairing it with a disciplined baseline grid, we restore dignity to the reading experience.

### Hairlines Over Shadows

Where modern software templates reach for 32px gaussian blurs, Swiss design reaches for the single hairline rule. A 1px divider in a muted bone-grey (\`#E4E4DC\`) creates structural partition without demanding visual attention. It is decisive, unpretentious, and structurally sound.

* When designing for long-term comprehension, prefer division by space first.
* If space alone lacks structural distinction, introduce a hairline.
* If a hairline is insufficient, inspect your information architecture before reaching for shadows.

The future of digital publishing does not belong to interfaces that scream for attention. It belongs to quiet spaces that respect the silence required to read.`,
    coverImage: 'https://images.unsplash.com/photo-1507842229451-7f01be7fe80d?auto=format&fit=crop&w=1200&q=80',
    coverCaption: 'Archival print collection, Zurich Museum für Gestaltung.',
    categoryId: 'cat-1',
    tags: ['Typography', 'Swiss Design', 'Simplicity'],
    author: {
      name: 'Elena Vance',
      role: 'Author & Architect',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      bio: 'Writing on systems, typography, and software craft.',
    },
    status: 'published',
    publishedAt: '2026-10-24T09:00:00Z',
    updatedAt: '2026-10-25T14:30:00Z',
    readingTime: '6 min read',
    views: 4820,
    featured: true,
    seo: {
      metaTitle: 'The Geometry of Restraint: Swiss Typography in Modern UI — Elena Vance',
      metaDescription: 'An essay on why Josef Müller-Brockmann’s grid systems and typographic discipline provide the antidote to modern AI-generated visual clutter.',
    },
  },
  {
    id: 'post-2',
    slug: 'state-machines-as-source-of-truth',
    title: 'Finite State Machines: Architecture That Defies Entropic Decay',
    subtitle: 'Boolean flags in UI state are the root cause of every elusive bug you spent last Friday night chasing.',
    content: `Every non-trivial application starts innocent. You have an entity that is either fetching, loaded, or errored. You create three boolean variables: \`isLoading\`, \`isSuccess\`, and \`isError\`.

Two weeks later, the business requirements evolve:
- What if the user cancels mid-request? You add \`isCancelled\`.
- What if data is stale while revalidating in background? You add \`isRefreshing\`.
- What if a mutation is pending while a previous query is retrying?

Suddenly your component has 5 booleans. That means $2^5 = 32$ possible state combinations. Yet in physical reality, only 4 or 5 of these permutations are logically coherent. The other 27 permutations are impossible states—ghosts in the machine waiting to crash your UI.

### Explicit State Modeling

A finite state machine turns implicit boolean combinations into an explicit graph. There are no dangling boolean flags; there is only a discrete set of states and valid transitions between them.

\`\`\`typescript
type FetchState<T> =
  | { status: 'idle' }
  | { status: 'loading'; initiatedAt: number }
  | { status: 'success'; data: T; updatedAt: number }
  | { status: 'failure'; error: Error; retryCount: number };

type FetchAction<T> =
  | { type: 'FETCH' }
  | { type: 'RESOLVE'; payload: T }
  | { type: 'REJECT'; error: Error }
  | { type: 'RESET' };

function fetchReducer<T>(state: FetchState<T>, action: FetchAction<T>): FetchState<T> {
  switch (state.status) {
    case 'idle':
      if (action.type === 'FETCH') {
        return { status: 'loading', initiatedAt: Date.now() };
      }
      return state;
    case 'loading':
      if (action.type === 'RESOLVE') {
        return { status: 'success', data: action.payload, updatedAt: Date.now() };
      }
      if (action.type === 'REJECT') {
        return { status: 'failure', error: action.error, retryCount: 0 };
      }
      return state;
    case 'success':
      if (action.type === 'FETCH') {
        return { status: 'loading', initiatedAt: Date.now() };
      }
      return state;
    case 'failure':
      if (action.type === 'FETCH') {
        return { status: 'loading', initiatedAt: Date.now() };
      }
      return state;
  }
}
\`\`\`

### Why This Outlives Framework Fads

Frameworks come and go with the seasonal winds of GitHub stars. But the mathematics of state machines have been stable since Turing and Moore in the 1950s.

When you architect your system around explicit state transitions:
1. **Testing is deterministic**: You test transitions, not arbitrary component re-renders.
2. **Visual bugs evaporate**: You can never render an error banner and a loading spinner simultaneously.
3. **Onboarding is painless**: A newly hired engineer can inspect the state transition graph and understand the entire domain workflow in 10 minutes.

Simplicity is not the absence of complexity; it is the mastery of constraint.`,
    coverImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
    coverCaption: 'High-density logic board architecture.',
    categoryId: 'cat-2',
    tags: ['Architecture', 'TypeScript', 'Software Craft'],
    author: {
      name: 'Elena Vance',
      role: 'Author & Architect',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      bio: 'Writing on systems, typography, and software craft.',
    },
    status: 'published',
    publishedAt: '2026-10-18T10:15:00Z',
    updatedAt: '2026-10-19T08:00:00Z',
    readingTime: '5 min read',
    views: 3410,
    featured: false,
    seo: {
      metaTitle: 'Finite State Machines: Architecture That Defies Entropic Decay',
      metaDescription: 'Eliminating boolean flag explosions by embracing explicit finite state machines in frontend and backend systems.',
    },
  },
  {
    id: 'post-3',
    slug: 'the-lost-art-of-the-digital-garden',
    title: 'The Lost Art of the Digital Garden: Against the Stream',
    subtitle: 'Why chronologically ordered feeds reward reactionary hot takes, and how topical gardens cultivate enduring thought.',
    content: `The modern internet was organized around the Stream: Twitter timelines, LinkedIn feeds, Slack channels, and algorithmic discovery feeds. The Stream treats information like a firehose: what happened 15 minutes ago matters infinitely more than what was written 3 years ago, regardless of intrinsic quality.

In contrast, the metaphor of the **Digital Garden** offers a quiet sanctuary.

### Streams vs. Gardens

| Attribute | The Stream | The Digital Garden |
| :--- | :--- | :--- |
| **Primary Order** | Reverse-chronological | Topical & Associative |
| **Temporal Stance** | Ephemeral, now-focused | Evergreen, compounding |
| **Tone** | Declarative, performance | Exploratory, reflective |
| **Incentive** | Engagement & outrage | Clarity & slow synthesis |

In a garden, an essay is not discarded the moment it is published. It is pruned, updated, and cross-pollinated with newly acquired insights.

> "A garden is never finished. To write in a garden is to accept that ideas evolve as the author does."

### How I Cultivate This Journal

When I sit down to write for *The Margin*, I follow three personal rules:
1. **Never write to optimize an algorithm**: If an essay does not interest me three years from now, I do not publish it.
2. **Prioritize citations over assertions**: Every bold claim should stand on the shoulders of historical precedent or reproducible evidence.
3. **Keep the interface quiet**: No cookie banners flashing in neon, no intrusive slide-ins urging you to download an ebook, and no applause counters gaming dopamine.

Take your time. Read slowly. Let the thoughts sit in the shade for a while before forming an opinion.`,
    coverImage: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=80',
    coverCaption: 'Morning fog filtering through quiet cedar canopy.',
    categoryId: 'cat-3',
    tags: ['Reading Notes', 'Simplicity', 'Essays & Philosophy'],
    author: {
      name: 'Elena Vance',
      role: 'Author & Architect',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      bio: 'Writing on systems, typography, and software craft.',
    },
    status: 'published',
    publishedAt: '2026-10-10T14:00:00Z',
    updatedAt: '2026-10-12T16:00:00Z',
    readingTime: '4 min read',
    views: 2950,
    featured: false,
    seo: {
      metaTitle: 'The Lost Art of the Digital Garden — Elena Vance',
      metaDescription: 'A philosophical examination of why chronologically ordered streams decay into noise, and why digital gardens cultivate lasting thought.',
    },
  },
  {
    id: 'post-4',
    slug: 'event-driven-invariants-in-distributed-cores',
    title: 'Event-Driven Invariants: Protecting Consistency Across Network Partitions',
    subtitle: 'When distributed transactions are impossible, event choreography requires rigorous mathematical idempotency.',
    content: `In monolithic systems, consistency is bought cheaply through ACID transactions and database locking primitives. But when your workload expands beyond the boundary of a single physical server, the CAP theorem asserts its unforgiving toll.

Network partitions are not anomalies; they are normal operational conditions.

### The Myth of Guaranteed Exactly-Once Delivery

Engineers often attempt to solve distributed ordering through elaborate orchestration layers. Yet in distributed systems, message delivery falls strictly into two categories:
* At-least-once delivery (with potential retries and duplicates)
* At-most-once delivery (with potential message loss)

"Exactly-once delivery" is an illusion fabricated by combining at-least-once delivery with **idempotent consumer processing**.

\`\`\`typescript
interface DomainEvent<T> {
  eventId: string;
  aggregateId: string;
  version: number;
  occurredAt: string;
  payload: T;
}

async function handleOrderPlacedEvent(event: DomainEvent<OrderPlacedPayload>): Promise<void> {
  // 1. Check idempotency key before touching state
  const alreadyProcessed = await idempotencyStore.has(event.eventId);
  if (alreadyProcessed) {
    logger.info({ eventId: event.eventId }, 'Duplicate event bypassed idempotency gate');
    return;
  }

  // 2. Execute business mutation in transactional boundary
  await db.transaction(async (trx) => {
    await inventoryService.reserveStock(event.payload.items, trx);
    await trx('idempotency_keys').insert({
      key: event.eventId,
      processed_at: new Date(),
    });
  });
}
\`\`\`

### Event Sourcing as an Audit Log

When events are the primary record of state rather than mutated table rows:
1. Time travel debugging becomes native to your architecture.
2. Analytics and read projections can be rebuilt retroactively without running data migrations.
3. System evolution requires only adding new event consumers, leaving upstream producers untainted.`,
    coverImage: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80',
    coverCaption: 'High-availability server rack array under minimal maintenance illumination.',
    categoryId: 'cat-4',
    tags: ['Architecture', 'Software Craft'],
    author: {
      name: 'Elena Vance',
      role: 'Author & Architect',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      bio: 'Writing on systems, typography, and software craft.',
    },
    status: 'published',
    publishedAt: '2026-09-28T11:20:00Z',
    updatedAt: '2026-09-29T15:00:00Z',
    readingTime: '7 min read',
    views: 1890,
    featured: false,
    seo: {
      metaTitle: 'Event-Driven Invariants: Protecting Consistency — Elena Vance',
      metaDescription: 'Techniques for maintaining consistency and idempotency in distributed event-driven systems.',
    },
  },
  {
    id: 'post-5',
    slug: 'the-monochrome-palette-in-modern-interfaces',
    title: 'Notes on The Monochrome Palette: Optical Harmony Without Hue Overload',
    subtitle: 'How working with values of black, bone, and warm gray sharpens your perception of spatial hierarchy.',
    content: `When a designer opens Figma and immediately selects four bright saturated colors, they are often using hue to compensate for inadequate value hierarchy.

If an interface cannot be understood in pure grayscale, no amount of electric violet or neon cyan will fix its underlying confusion.

### The Value Scale as Foundation

In traditional printmaking and Swiss poster typography, black is never just \`#000000\`. Ink on newsprint absorbs light unevenly; warm bone-white reflects light softly compared to cold digital blue-whites.

* **Base Ink**: \`#111215\` (dense carbon with microscopic warmth)
* **Secondary Ink**: \`#585960\` (quiet graphite for metadata, timestamps, and secondary captions)
* **Hairline Rule**: \`#E4E4DC\` (bone-grey line that provides structure without distraction)
* **Canvas Paper**: \`#FBFBF9\` (newsprint tone that reduces eye fatigue across hours of sustained reading)

When you restrict yourself to these four values, visual hierarchy becomes a question of scale, weight, and negative space.`,
    coverImage: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80',
    coverCaption: 'Editorial study with vintage typography specimens.',
    categoryId: 'cat-1',
    tags: ['Typography', 'Swiss Design', 'Frontend'],
    author: {
      name: 'Elena Vance',
      role: 'Author & Architect',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      bio: 'Writing on systems, typography, and software craft.',
    },
    status: 'published',
    publishedAt: '2026-09-15T08:45:00Z',
    updatedAt: '2026-09-16T12:00:00Z',
    readingTime: '4 min read',
    views: 2140,
    featured: false,
    seo: {
      metaTitle: 'Notes on The Monochrome Palette — Elena Vance',
      metaDescription: 'Why designing in monochrome forces spatial discipline and superior optical hierarchy.',
    },
  },
  {
    id: 'post-6',
    slug: 'crafting-offline-first-local-first-data-layers',
    title: 'Draft: The Architecture of Local-First Web Applications',
    subtitle: 'Exploring CRDTs, optimistic UI mutations, and offline durability for modern editorial tools.',
    content: `Draft essay exploring Conflict-free Replicated Data Types (CRDTs), SQLite compiled to WebAssembly via OPFS, and making web applications feel instantaneous by treating the local device as the primary database rather than an ephemeral cache.`,
    coverImage: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80',
    coverCaption: 'Binary code stream visualization.',
    categoryId: 'cat-2',
    tags: ['Architecture', 'Frontend', 'TypeScript'],
    author: {
      name: 'Elena Vance',
      role: 'Author & Architect',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      bio: 'Writing on systems, typography, and software craft.',
    },
    status: 'draft',
    publishedAt: '2026-11-01T14:00:00Z',
    updatedAt: '2026-11-01T15:20:00Z',
    readingTime: '6 min read',
    views: 45,
    featured: false,
    seo: {
      metaTitle: 'The Architecture of Local-First Web Applications — Elena Vance',
      metaDescription: 'Draft exploring CRDTs and offline-first web paradigms.',
    },
  },
];

export const initialComments: Comment[] = [
  {
    id: 'com-1',
    postId: 'post-1',
    authorName: 'Marcus Thorne',
    authorEmail: 'marcus.thorne@designcraft.org',
    authorAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80',
    content: 'The critique of the "unearned card" is spot on. We have reached a point where people put text into a rounded box simply because their UI framework has a `<Card>` component, not because the information demands encapsulation.',
    createdAt: '2026-10-25T11:14:00Z',
    status: 'approved',
  },
  {
    id: 'com-2',
    postId: 'post-1',
    authorName: 'Sophia Lin',
    authorEmail: 'sophia.lin@ethz.ch',
    authorAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&q=80',
    content: 'Müller-Brockmann would be thrilled to see his principles articulated in modern web ergonomics. Have you considered doing a follow-up on baseline grid alignment in CSS with the upcoming line-height units?',
    createdAt: '2026-10-26T16:40:00Z',
    status: 'approved',
  },
  {
    id: 'com-3',
    postId: 'post-2',
    authorName: 'Devon Hayes',
    authorEmail: 'devon@systemsarchitect.io',
    authorAvatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=100&q=80',
    content: 'We eliminated over 80% of our production Sentry alerts when we migrated our checkout flow from 7 loose booleans to an XState machine. It cannot be overstated how powerful this is.',
    createdAt: '2026-10-20T09:25:00Z',
    status: 'approved',
  },
  {
    id: 'com-4',
    postId: 'post-3',
    authorName: 'Claire Duprès',
    authorEmail: 'claire@substack-writer.fr',
    content: 'Lovely prose. Subscribed to the Sunday Marginalia immediately. Refreshing to read something that isn’t written to appease an engagement algorithm.',
    createdAt: '2026-10-28T14:10:00Z',
    status: 'pending',
  },
];

export const initialMedia: MediaItem[] = [
  {
    id: 'med-1',
    name: 'swiss-typography-archive-01.jpg',
    url: 'https://images.unsplash.com/photo-1507842229451-7f01be7fe80d?auto=format&fit=crop&w=1200&q=80',
    size: '1.4 MB',
    dimensions: '1920 × 1280',
    mimeType: 'image/jpeg',
    createdAt: '2026-10-24T08:30:00Z',
  },
  {
    id: 'med-2',
    name: 'logic-board-architecture.jpg',
    url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
    size: '2.1 MB',
    dimensions: '2400 × 1600',
    mimeType: 'image/jpeg',
    createdAt: '2026-10-18T09:40:00Z',
  },
  {
    id: 'med-3',
    name: 'cedar-forest-morning-fog.jpg',
    url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=80',
    size: '3.2 MB',
    dimensions: '3000 × 2000',
    mimeType: 'image/jpeg',
    createdAt: '2026-10-10T13:15:00Z',
  },
  {
    id: 'med-4',
    name: 'server-datacenter-racks.jpg',
    url: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80',
    size: '1.8 MB',
    dimensions: '2048 × 1365',
    mimeType: 'image/jpeg',
    createdAt: '2026-09-28T10:00:00Z',
  },
  {
    id: 'med-5',
    name: 'editorial-desk-monochrome.jpg',
    url: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80',
    size: '2.4 MB',
    dimensions: '2560 × 1440',
    mimeType: 'image/jpeg',
    createdAt: '2026-09-15T08:00:00Z',
  },
];

export const initialActivities: ActivityItem[] = [
  {
    id: 'act-1',
    type: 'post_published',
    title: 'Essay published',
    description: 'Published "The Geometry of Restraint: Swiss Typography in Modern UI"',
    timestamp: '2026-10-24T09:00:00Z',
    link: '/blog/geometry-of-restraint-swiss-typography-modern-ui',
  },
  {
    id: 'act-2',
    type: 'comment_added',
    title: 'New comment approved',
    description: 'Sophia Lin commented on "The Geometry of Restraint"',
    timestamp: '2026-10-26T16:40:00Z',
    link: '/admin/comments',
  },
  {
    id: 'act-3',
    type: 'post_created',
    title: 'Draft created',
    description: 'Began drafting "The Architecture of Local-First Web Applications"',
    timestamp: '2026-11-01T14:00:00Z',
    link: '/admin/posts/post-6/edit',
  },
  {
    id: 'act-4',
    type: 'settings_updated',
    title: 'Editorial settings updated',
    description: 'Updated newsletter dispatch schedule and author bio details',
    timestamp: '2026-10-30T10:15:00Z',
    link: '/admin/settings',
  },
];
