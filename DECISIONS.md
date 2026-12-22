# Decisions

Small choices made while building, newest milestone last.

## Milestone 1

### Product

- **Devices.** The owner uses an iPad or a desktop, so those come first. The phone layout is kept and tested because the brief asks for 390 px.
- **Start on the home page.** With at least one finished run it goes straight to the countdown. The first time it opens the introduction, because the instructions haven't been read yet.
- **Practice** runs by default the first time only. After that it is a separate button. Practice is never saved.
- **The repository is public**, confirmed by the owner. The brief had said private.
- **Unfinished settings are absent, not disabled.** Sound, the colour-blind-safe palette and export and import arrive with the features that need them.

### Simple reaction time

- False starts are presses before the square fills plus responses under 100 ms. The trial is repeated, so a run always has the chosen number of valid times.
- No response within 2 s counts as a miss, shown only if there were any. Three in a row pause the run.
- Spread is the range of the middle half (interquartile), which suits skewed times better than a standard deviation.
- Waits are drawn evenly between 1.5 and 4 s. The square therefore becomes likelier the longer you wait. That follows the brief and is the same on every run.
- Earlier runs are compared only within the same input (keyboard, touch, mouse, pen), because each adds a different delay.

### Timing

- Onset is the timestamp of the frame that paints the square. The panel shows it a little later, by an amount a page can't measure. The interface says so.
- Hiding the tab during a run stops it and saves nothing. If the run was already paused or counting down, it stays paused, since nothing was being timed.
- Safari rounds event times to whole milliseconds, and iPads in Low Power Mode draw 30 frames a second. Both add noise to single trials.
- **Not tested on real Safari.** The build machine can only run Chromium, so the iPad tests are Chromium with an iPad's screen and touch input.

### Design

- **Colour.** Blue on cool paper in light, amber on graphite in dark. Each is one accent per theme; blue goes dull on graphite and amber can't be read on paper. The pair also stays distinct in common colour blindness.
- **Type.** Anybody, chosen from nine variable fonts set side by side, for its squared curves, tabular figures and 24 KB size.
- **Logo.** A percent sign on the 3×3 grid, since `%` is the modulo operator.
- **Changes after the first look at `/design`:** the logo read as an X, so two cells became rings; the stimulus floated, so it got its grid; the trend label collided with the line; the trial plot was too small; the header wrapped on a phone.

### Technical

- **Plain links instead of `next/link`.** It cost about 10 KB per page and put the home page over its 120 KB limit. A speculation rule has the browser prefetch pages on hover where supported. Safari ignores it and loads the small static page normally.
- **CSP allows inline scripts.** Static pages have no request in which to create a nonce, and Next's bootstrap is inline. All other sources are limited to this site.
- **`/design`** is `page.dev.tsx`, an extension that only counts as a page in development and on Vercel previews. It is not in the production build at all.
- **Site address** comes from `VERCEL_PROJECT_PRODUCTION_URL`, which Vercel sets itself.
- **Activity text** lives in `en.ts` and is referenced from `meta.ts`, so that one file is enough to translate.

### Sources

Checked through PubMed, which lists each DOI. The build machine can't reach doi.org, so the links themselves still need a click.

| Paper | Read |
| --- | --- |
| Woods et al. 2015 | Full text retrieved; abstract and the passages on practice and hardware delay read |
| Simons et al. 2016 | Abstract only; full text is not open access |
| Melby-Lervåg et al. 2016 | Abstract and, before the n-back copy, the passages on n-back in the full text |
| Ando et al. 2004 | Abstract only. 16 participants, called small in the copy |

Gap: no source was checked for the claim that times vary with sleep, caffeine and time of day, so the copy no longer makes it.

## Milestone 2

### N-back

- **First run** is position only at 2-back. Dual is a hard place to start.
- **Eight positions**, the ring around the centre, and eight letters: H, I, K, L, O, Q, R, T. No two rhyme.
- **Six targets and four lures** per stream, both exact. A lure repeats the item one step too early or too late. At 1-back only "too late" exists. The generator draws again if a lure doesn't fit, and avoids accidental lures.
- **Errors** are misses plus false alarms, counted per stream.
- **A pause restarts the block** with a new sequence, because pausing clears what was held in mind.
- **Levels are kept per mode.** Going from 4-back position to dual starts dual at its own level.
- **Letters** are made with Flite's `slt` voice. Its licence allows free use and distribution. They are trimmed to 0.3 to 0.5 s and scheduled on the audio clock. *I couldn't listen to them*, so they need a human ear.

### Keep Writing

- **Hidden tab:** the clock keeps running and the introduction says so. Pausing it would be a way around the limit.
- **Deleting doesn't hold off the limit**, pasting and undo are blocked until the goal, and a held key is ignored.
- **The first quarter of the limit shows no fade.** A pause that short is normal typing.
- **Quitting erases and saves nothing.** The button says so.
- **After the goal** the browser asks before closing the page, until the text has been copied or downloaded.
- **Label:** Wellbeing, since it is done for the habit. It has no source, and the copy says that none was found.

### Meditation timer

- **The end** comes from wall-clock time. The audio clock wakes a slowed-down tab, so it doesn't depend on page timers.
- **The ring is square**, like everything else here.
- **Ending before 30 s** counts as a false start and isn't saved. Later than that, the time actually spent is saved.
- **Interval bells** use the start bell, or the chime if that is off. None falls on the end.

### Technical

- **Home page text.** One client component importing `en.ts` shipped every text to the home page. Client components there now receive text as props.

### Sources added

| Paper | Read |
| --- | --- |
| Soveri et al. 2017 | Abstract |
| Goyal et al. 2014 | Abstract |
