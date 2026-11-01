# THE MARGIN — Personal Editorial Blog Platform
> Modern Editorial + Swiss Design + Minimalist Digital Journal

An independent personal digital journal and publishing studio built with React 19, TypeScript, Tailwind CSS, and Vite. Designed to cultivate enduring thought through disciplined typography, hairline grid layouts, and zero algorithmic clutter.

---

## Visual Design Identity
- **Design Philosophy**: Swiss School Graphic Design + Contemporary Editorial Typography.
- **Display & Prose Face**: `Newsreader` (optical size 16-72pt, variable weights, italics, drop caps).
- **Interface & Meta Face**: `Plus Jakarta Sans` (clean geometric grotesk).
- **Technical Face**: `JetBrains Mono` (timestamps, telemetry, code blocks).
- **Color Palette**:
  - Warm Canvas Paper: `#FBFBF9`
  - Deep Carbon Ink: `#111215`
  - Muted Lead: `#585960`
  - Hairline Rule: `#E4E4DC`
  - Editorial Vermilion: `#C93B2B`
  - Admin Studio Canvas: `#0D0F12`

---

## Architecture & Routes

### 1. Public Journal
- **`/` — Home Page**: Manifesto hero, featured lead dispatch with archival visual, recent dispatches, curated taxonomy topic cards, author colophon, and newsletter dispatch form.
- **`/blog` — Journal Index**: Complete publication archive with live keyword search, category pills, tag badges filter, sort by newest/oldest/views, and pagination.
- **`/blog/:slug` — Article Detail**: Breadcrumb, reading time, view count, table of contents with smooth section jumping, long-form typography, code blocks with syntax copy, blockquotes with citations, social permalink sharing, previous/next dispatches, and moderated reader commentary.
- **`/about` — Biographical Monograph**: Author portrait, trajectory & philosophy, technical competencies matrix, and foundational bibliography.
- **`/search` — Search Corpus**: Instant search across titles, excerpts, body content, and tags with query suggestions.

### 2. Admin Studio
- **`/admin` — Dashboard Overview**: Real-time aggregated statistics (Total Essays, Published Archive, Drafts, Lifetime Impressions, Reader Remarks), interactive SVG readership trajectory chart (7d / 30d), recent articles table, and audit log.
- **`/admin/posts` — Article Index**: Post management with status filters (All, Published, Draft, Archived), category filters, sorting, quick status toggling, individual actions, and bulk actions (Publish All, Set Draft, Delete).
- **`/admin/posts/create` — Compose Dispatch**: Distraction-free writing environment, auto-slug generator with manual override, rich text / markdown formatting toolbar, visual vault picker, category selector, tag chip manager, reading time estimator, Google SERP live snippet preview, and live simulation preview modal.
- **`/admin/posts/:id/edit` — Edit Dispatch**: Reuses editor architecture with existing post pre-loading.
- **`/admin/categories` — Category Taxonomy**: Manage categories with live article counts, creation and editing modals, and delete protection for active categories.
- **`/admin/tags` — Tag Taxonomy**: Manage tags with associated article counts and deletion confirmation.
- **`/admin/media` — Media Library Vault**: Image grid with dimensions, size, and ingestion dates; asset inspection modal; copy URL button with toast feedback; media ingestion simulator; delete asset confirmation.
- **`/admin/comments` — Reader Commentary**: Moderation table with status filters (Pending, Approved, Rejected), one-click approve/reject actions, and deletion confirmation.
- **`/admin/settings` — Journal Parameters**: Publication name, masthead tagline, manifesto, author monograph, newsletter settings, social channels, SEO & Open Graph defaults, and one-click demo data reset.

---

## Development & Execution

```bash
# Install dependencies
npm install

# Run Vite dev server
npm run dev

# Run production build
npm run build

# Preview production build
npm run preview
```
