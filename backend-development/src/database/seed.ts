import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RowDataPacket } from 'mysql2/promise';
import { env } from '../config/env.js';
import { logger } from '../utils/Logger.js';
import { PasswordHasher } from '../utils/PasswordHasher.js';
import { Database } from './Database.js';

interface CountRow extends RowDataPacket {
  total: number;
}

interface IdSlugRow extends RowDataPacket {
  id: number;
  slug: string;
}

export async function seedAdmin(): Promise<void> {
  const db = Database.getInstance();
  const pool = db.getPool();
  const passwordHasher = new PasswordHasher();

  const [rows] = await pool.query<CountRow[]>(
    'SELECT COUNT(*) AS total FROM admins',
  );
  const existingCount = rows[0]?.total ?? 0;

  if (existingCount > 0) {
    logger.info(
      'Admin account already exists. Skipping admin seed to preserve existing credentials.',
    );
  } else {
    const passwordHash = await passwordHasher.hashPassword(env.admin.password);

    await pool.execute(
      'INSERT INTO admins (email, password_hash) VALUES (?, ?)',
      [env.admin.email.toLowerCase().trim(), passwordHash],
    );

    logger.info(
      { email: env.admin.email },
      'Initial Admin account seeded successfully',
    );
  }

  // Requirement 10.5: Do NOT seed demo blog content in production
  if (env.isProduction) {
    return;
  }

  const [postCountRows] = await pool.query<CountRow[]>(
    'SELECT COUNT(*) AS total FROM posts',
  );
  if ((postCountRows[0]?.total ?? 0) >= 6) {
    return;
  }

  logger.info('Seeding complete development taxonomy and dispatches...');

  await db.withTransaction(async (connection) => {
    const categories = [
      {
        name: 'Systems & Architecture',
        slug: 'systems-architecture',
        description:
          'Distributed invariants, storage engines, and resilient software craft.',
      },
      {
        name: 'Design & Typography',
        slug: 'design-typography',
        description:
          'Swiss grid structures, optical rhythm, and editorial interfaces.',
      },
      {
        name: 'Essays & Philosophy',
        slug: 'essays-philosophy',
        description:
          'Long-horizon reflections on technology, agency, and quiet tools.',
      },
      {
        name: 'Software Craft',
        slug: 'software-craft',
        description:
          'Disciplined programming, modular architecture, and building software meant to last.',
      },
    ];

    const categoryMap = new Map<string, number>();
    for (const cat of categories) {
      await connection.execute(
        `INSERT INTO categories (name, slug, description)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description)`,
        [cat.name, cat.slug, cat.description],
      );
    }
    const [catRows] = await connection.query<IdSlugRow[]>(
      'SELECT id, slug FROM categories',
    );
    for (const row of catRows) {
      categoryMap.set(row.slug, row.id);
    }

    const tags = [
      { name: 'Architecture', slug: 'architecture' },
      { name: 'Typography', slug: 'typography' },
      { name: 'TypeScript', slug: 'typescript' },
      { name: 'MySQL', slug: 'mysql' },
      { name: 'Swiss Design', slug: 'swiss-design' },
      { name: 'Simplicity', slug: 'simplicity' },
      { name: 'Frontend', slug: 'frontend' },
      { name: 'Reading Notes', slug: 'reading-notes' },
    ];

    const tagMap = new Map<string, number>();
    for (const tag of tags) {
      await connection.execute(
        `INSERT INTO tags (name, slug)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name)`,
        [tag.name, tag.slug],
      );
    }
    const [tagRows] = await connection.query<IdSlugRow[]>(
      'SELECT id, slug FROM tags',
    );
    for (const row of tagRows) {
      tagMap.set(row.slug, row.id);
    }

    const samplePosts = [
      {
        title:
          'The Geometry of Restraint: Why Swiss Grids Outlast Interface Trends',
        slug: 'the-geometry-of-restraint',
        excerpt:
          'How mathematical proportions, visible hairlines, and typographic hierarchy create digital publications that resist obsolescence.',
        content: `## The Discipline of the Grid

When Josef Müller-Brockmann codified the modular grid system at the Kunstgewerbeschule Zürich in the late 1950s, he was not merely arranging lead type on rag paper. He was conducting a quiet protest against decorative chaos. The objective was clarity—a visual language that stepped aside so that thought itself could occupy the center of the frame.

Fast forward seventy years. Today, generative software produces infinite variations of saturated gradient cards, floaty drop shadows, and visual noise in milliseconds. Our screens are drowning in decorative surplus.

### The Tyranny of the Unearned Card

In contemporary interface design, almost every layout default is an unconsidered inheritance:
1. Every piece of information is trapped in an elevated, rounded rectangle.
2. Every headline demands an accompanying decorative icon, usually in a pastel pill.
3. Every button vibrates with a drop shadow attempting to simulate tactile depth that does not exist.

> "The grid system is an aid, not a guarantee. It permits a number of possible uses and each designer can look for a solution appropriate to his personal style. But one must learn how to use the grid; it is an art that requires practice."
> — Josef Müller-Brockmann, *Grid Systems in Graphic Design*

### The Typographic Measure and Line Length

Reading on a high-density screen is fundamentally an act of cognitive endurance. When line length extends past 75 to 80 characters, the return sweep degrades. By anchoring the reading column to approximately 65 characters and pairing it with a disciplined baseline grid, we restore dignity to the reading experience.

\`\`\`css
.editorial-measure {
  max-width: 68ch;
  font-family: var(--font-serif);
  font-size: 1.1875rem;
  line-height: 1.75;
}
\`\`\`

### Hairlines Over Shadows

Where modern software templates reach for 32px gaussian blurs, Swiss design reaches for the single hairline rule. A 1px divider in a muted bone-grey (\`#E4E4DC\`) creates structural partition without demanding visual attention.`,
        coverImage:
          'https://images.unsplash.com/photo-1507842229451-7f01be7fe80d?auto=format&fit=crop&w=1200&q=80',
        status: 'PUBLISHED' as const,
        categorySlugs: ['design-typography'],
        tagSlugs: ['typography', 'swiss-design', 'simplicity'],
      },
      {
        title:
          'Designing Layered Backend Systems with Clean Architecture and TypeScript',
        slug: 'designing-layered-backend-systems',
        excerpt:
          'Separating domain entities, repositories, and caching layers so business invariants remain testable and resilient.',
        content: `## Separation of Concerns

A production backend should never tangle HTTP transport details with persistence queries. When controllers directly manipulate SQL rows, every schema change cascades into API contract breakage.

### The Four-Layer Boundary

1. **Presentation Layer (Controllers & Middlewares)**: Validates incoming HTTP payloads with Zod and translates domain results into standardized envelopes.
2. **Application Service Layer**: Orchestrates business use cases, cache-aside invalidation, and transactional boundaries.
3. **Domain Layer**: Pure TypeScript entities and repository contracts with zero infrastructure dependencies.
4. **Data Access Layer (Repositories)**: Parameterized MySQL queries and connection pooling.

\`\`\`typescript
export interface IPostRepository {
  findBySlug(slug: string, onlyPublished?: boolean): Promise<Post | null>;
}
\`\`\`

By isolating MySQL transactions and Redis cache invalidation behind clear boundaries, the system scales predictably and remains effortless to test.`,
        coverImage:
          'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
        status: 'PUBLISHED' as const,
        categorySlugs: ['systems-architecture'],
        tagSlugs: ['architecture', 'typescript', 'mysql'],
      },
      {
        title: 'Finite State Machines: Architecture That Defies Entropic Decay',
        slug: 'state-machines-as-source-of-truth',
        excerpt:
          'Boolean flags in UI state are the root cause of every elusive bug you spent last Friday night chasing.',
        content: `## The Explosion of Implicit Boolean Flags

Every non-trivial application starts innocent. You have an entity that is either fetching, loaded, or errored. You create three boolean variables: \`isLoading\`, \`isSuccess\`, and \`isError\`.

Two weeks later, the business requirements evolve:
- What if the user cancels mid-request? You add \`isCancelled\`.
- What if data is stale while revalidating in background? You add \`isRefreshing\`.

Suddenly your component has 5 booleans ($2^5 = 32$ combinations), yet only 4 states are logically valid.

### Explicit State Modeling

A finite state machine turns implicit boolean combinations into an explicit graph. There are no dangling boolean flags; there is only a discrete set of states and valid transitions between them.

\`\`\`typescript
type FetchState<T> =
  | { status: 'idle' }
  | { status: 'loading'; initiatedAt: number }
  | { status: 'success'; data: T; updatedAt: number }
  | { status: 'failure'; error: Error; retryCount: number };
\`\`\`

### Why This Outlives Framework Fads

When you architect your system around explicit state transitions:
1. **Testing is deterministic**: You test transitions, not arbitrary component re-renders.
2. **Visual bugs evaporate**: You can never render an error banner and a loading spinner simultaneously.
3. **Onboarding is painless**: A newly hired engineer can inspect the state transition graph and understand the entire domain workflow in 10 minutes.`,
        coverImage:
          'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
        status: 'PUBLISHED' as const,
        categorySlugs: ['software-craft'],
        tagSlugs: ['architecture', 'typescript', 'simplicity'],
      },
      {
        title: 'The Lost Art of the Digital Garden: Against the Stream',
        slug: 'the-lost-art-of-the-digital-garden',
        excerpt:
          'Why chronologically ordered feeds reward reactionary hot takes, and how topical gardens cultivate enduring thought.',
        content: `## Streams vs. Digital Gardens

The modern internet was organized around the Stream: timelines, real-time feeds, and algorithmic discovery. The Stream treats information like a firehose: what happened 15 minutes ago matters infinitely more than what was written 3 years ago, regardless of intrinsic quality.

In contrast, the metaphor of the **Digital Garden** offers a quiet sanctuary.

> "A garden is never finished. To write in a garden is to accept that ideas evolve as the author does."

### How I Cultivate This Journal

When I sit down to write for *The Margin*, I follow three personal rules:
1. **Never write to optimize an algorithm**: If an essay does not interest me three years from now, I do not publish it.
2. **Prioritize citations over assertions**: Every bold claim should stand on the shoulders of historical precedent or reproducible evidence.
3. **Keep the interface quiet**: No intrusive popups, no neon banners, and no applause counters gaming dopamine.`,
        coverImage:
          'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=80',
        status: 'PUBLISHED' as const,
        categorySlugs: ['essays-philosophy'],
        tagSlugs: ['reading-notes', 'simplicity'],
      },
      {
        title:
          'Notes on The Monochrome Palette: Optical Harmony Without Hue Overload',
        slug: 'the-monochrome-palette-in-modern-interfaces',
        excerpt:
          'How working with values of black, bone, and warm gray sharpens your perception of spatial hierarchy.',
        content: `## The Value Scale as Foundation

When a designer opens Figma and immediately selects four bright saturated colors, they are often using hue to compensate for inadequate value hierarchy. If an interface cannot be understood in pure grayscale, no amount of electric violet will fix its underlying confusion.

### Four Core Values of Editorial Ink

* **Base Ink**: \`#111215\` (dense carbon with microscopic warmth)
* **Secondary Ink**: \`#585960\` (quiet graphite for metadata, timestamps, and secondary captions)
* **Hairline Rule**: \`#E4E4DC\` (bone-grey line that provides structure without distraction)
* **Canvas Paper**: \`#FBFBF9\` (newsprint tone that reduces eye fatigue across hours of sustained reading)

When you restrict yourself to these four values, visual hierarchy becomes a question of scale, weight, and negative space.`,
        coverImage:
          'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80',
        status: 'PUBLISHED' as const,
        categorySlugs: ['design-typography'],
        tagSlugs: ['typography', 'swiss-design', 'frontend'],
      },
      {
        title: 'Draft: The Architecture of Local-First Web Applications',
        slug: 'crafting-offline-first-local-first-data-layers',
        excerpt:
          'Exploring CRDTs, optimistic UI mutations, and offline durability for modern editorial tools.',
        content: `## Local-First Software Principles

Draft essay exploring Conflict-free Replicated Data Types (CRDTs), SQLite compiled to WebAssembly via OPFS, and making web applications feel instantaneous by treating the local device as the primary database rather than an ephemeral cache.`,
        coverImage:
          'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80',
        status: 'DRAFT' as const,
        categorySlugs: ['systems-architecture'],
        tagSlugs: ['architecture', 'frontend', 'typescript'],
      },
    ];

    for (const p of samplePosts) {
      await connection.execute(
        `INSERT INTO posts (title, slug, excerpt, content, cover_image, status, published_at)
         VALUES (?, ?, ?, ?, ?, ?, IF(? = 'PUBLISHED', NOW(), NULL))
         ON DUPLICATE KEY UPDATE
           title = VALUES(title),
           excerpt = VALUES(excerpt),
           content = VALUES(content),
           cover_image = VALUES(cover_image)`,
        [
          p.title,
          p.slug,
          p.excerpt,
          p.content,
          p.coverImage,
          p.status,
          p.status,
        ],
      );

      const [postRows] = await connection.query<IdSlugRow[]>(
        'SELECT id, slug FROM posts WHERE slug = ? LIMIT 1',
        [p.slug],
      );
      const postId = postRows[0]?.id;
      if (!postId) continue;

      for (const cSlug of p.categorySlugs) {
        const cId = categoryMap.get(cSlug);
        if (cId) {
          await connection.execute(
            'INSERT IGNORE INTO post_categories (post_id, category_id) VALUES (?, ?)',
            [postId, cId],
          );
        }
      }

      for (const tSlug of p.tagSlugs) {
        const tId = tagMap.get(tSlug);
        if (tId) {
          await connection.execute(
            'INSERT IGNORE INTO post_tags (post_id, tag_id) VALUES (?, ?)',
            [postId, tId],
          );
        }
      }
    }
  });

  logger.info('Development sample taxonomy and dispatches seeded');
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) ===
    path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  seedAdmin()
    .then(async () => {
      await Database.getInstance().disconnect();
      process.exit(0);
    })
    .catch(async (error: unknown) => {
      logger.error({ err: error }, 'Admin seed failed');
      await Database.getInstance().disconnect();
      process.exit(1);
    });
}
