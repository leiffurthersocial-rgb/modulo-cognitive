# modulo-cognitive

Live at https://modulo-cognitive-three.vercel.app

Short activities for practising attention, memory, speed and focused writing. It needs no account, sends nothing anywhere, and says plainly what each activity trains.

![The home page, with activities grouped by category](docs/screenshot.png)

It has 20 activities, a short daily session, a progress page and works offline once visited. [DECISIONS.md](DECISIONS.md) records the choices made along the way.

## Run it locally

You need Node 22.

```bash
npm install
npm run dev
```

Then open http://localhost:3000. The design page is at `/design`, in development and on previews only.

| Command | What it does |
| --- | --- |
| `npm run typecheck` | TypeScript, strict |
| `npm run lint` | ESLint, no warnings allowed |
| `npm test` | Unit tests |
| `npm run build` then `npm run e2e` | End-to-end tests on the production build |
| `node scripts/measure-js.mjs <url>` | Compressed JavaScript per page |
| `node scripts/make-images.mjs` | Redraws the social image and app icons |

The first end-to-end run needs a browser: `npx playwright install chromium`.

## How it is built

Next.js (App Router) and TypeScript. Every page is static. There is no backend and nothing to configure.

```
src/activities/registry.ts     the list everything reads from
src/activities/<id>/meta.ts    glyph, category, keys, evidence, sources
src/activities/<id>/engine.ts  the task as pure logic: no React, no DOM, seeded
src/activities/<id>/Activity.tsx  the stage and the results
src/shell/ActivityShell.tsx    introduction, practice, countdown, pause, saving
src/shell/ToolShell.tsx        the simpler shell for writing and calm tools
src/lib/                       timing, statistics, storage, settings
src/copy/en.ts                 all interface text
src/copy/sources.ts            every paper cited
```

**Timing.** Stimuli change inside `requestAnimationFrame`, and that frame's timestamp is the onset. Responses use the event's own `timeStamp`. Per-frame state stays in the engine, outside React.

**Storage.** Results are in IndexedDB (`src/lib/sessions.ts`), settings in localStorage (`src/lib/settings.ts`). Both are versioned. To change a shape, append a migration; never edit one that has shipped.

**Offline.** `scripts/build-sw.mjs` runs after every build and writes `public/sw.js` from `scripts/sw-template.js`, listing all pages and files.

## Add an activity

1. Create `src/activities/<id>/`. Copy `simple-reaction` as a starting point.
2. Write `engine.ts` and its tests first. Take the seed and all times as arguments.
3. Add the text to `src/copy/en.ts` and any papers to `src/copy/sources.ts`.
4. Fill in `meta.ts`. The glyph is nine characters, `#` filled and `.` empty, and must be unique.
5. In `Activity.tsx`, export an `ActivityModule`, or a `ToolModule` if it needs no practice or timing. Tasks made of separate trials can use `TrialRunner` and `TrialStage`; see `flanker`. Call `onFinish` once, with the result.
6. Add one line to `src/activities/registry.ts`.

`registry.test.ts` checks the glyph, the sources and the 120-word limit for you.

## Font

[Anybody](https://github.com/Etcetera-Type-Co/Anybody), under the SIL Open Font License. The licence is in `src/app/anybody-LICENSE.txt`.
