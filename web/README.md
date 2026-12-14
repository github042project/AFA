# AFA — Autonomous Fraud Adversary (landing site)

Next.js 16 (App Router) · TypeScript strict · Tailwind CSS v4 · Framer Motion · react-three-fiber.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start   # production
npm run lint       # ESLint (flat config)
npx tsc --noEmit   # type check
```

Everything is bundled from `node_modules` (three.js included) and the site uses
system font stacks, so it builds and runs with no CDN or font-service access.

## Where things live

```
app/
  layout.tsx        metadata, <html>/<body>
  page.tsx          composes the page: app frame, two-column grid, footer
  globals.css       DESIGN TOKENS + shared utilities + keyframes
lib/data.ts         archetypes, field results, nav links, guardrails
components/
  Background.tsx        aurora blobs + canvas glyph fly-through
  ThreatCore.tsx        3D hero core (lazy-loaded, browser-only)
  ThreatCoreFallback.tsx static emblem (loading / no WebGL / errors)
  TiltCard.tsx          3D pointer-tilt wrapper
  IsoIcon.tsx           6 isometric SVG fraud icons
  MotionProvider.tsx    MotionConfig reducedMotion="user"
  Nav.tsx  Hero.tsx  ArchetypeGrid.tsx  FieldResults.tsx  DualFork.tsx  WideFeature.tsx
```

### Design tokens

All tokens are defined once in `app/globals.css`:

- `:root { --bg, --glass, --glass-2, --atk, --def, --safe, --blue, --text, --muted, --line, --mono, --sans }`
  — use them anywhere as `var(--atk)`.
- `@theme inline { --color-atk: var(--atk); ... }` mirrors them into Tailwind, so
  `text-atk`, `bg-glass`, `border-line`, `font-mono` etc. work. Change a value in
  `:root` and both stay in sync.
- Custom breakpoints: `split` (900px — two-column layout) and `feat` (1152px — the
  hero's featured card floats top-right; below it, it sits in normal flow).
- Shared utilities: `glass`, `glass-2`, `text-grad`, `btn-primary`, `btn-ghost`,
  plus the `.blob`, `.glossy`, `.lift`, `.iso` classes from the reference.

(Tailwind v4 is configured in CSS, so there is no `tailwind.config.ts`.)

### Editing archetype data

Open `lib/data.ts` and edit `ARCHETYPES` (name, one-line `desc`, `metric`).
To add a new icon type: add it to the `IconKind` union, then add an accent colour
and an emblem `case` in `components/IsoIcon.tsx` — TypeScript reports anything
missing. Testimonials (`RESULTS`), nav links and footer guardrails live in the
same file.

## Motion, accessibility and performance notes

- `prefers-reduced-motion: reduce` freezes the fly-through (single still frame),
  aurora drift, icon bob, card tilt, 3D auto-rotation, reveals and the counter.
- The canvas loop pauses when the tab is hidden; the 3D core also pauses when
  scrolled offscreen (`frameloop="demand"`). Device pixel ratio is capped at 1.5.
- `ThreatCore` is loaded with `next/dynamic` + `ssr: false`; if WebGL is missing,
  the context is lost, or the scene throws, a static emblem is shown instead.
- Tilt ignores touch input so it never fights scrolling on phones.
- Landmarks (`header/nav`, `main`, `section`s, `footer`), skip link, visible focus
  ring, and aria-labels on all icon-only buttons.
