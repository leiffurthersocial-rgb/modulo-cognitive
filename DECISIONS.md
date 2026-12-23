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
- **Not tested on real Safari.** The iPad tests used Chromium until milestone 6, which added WebKit.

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

Checked through PubMed, which lists each DOI. The links themselves were checked in milestone 6.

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

## Milestone 3

- **Early responses** (before the stimulus or under 100 ms after it) are counted and the trial is repeated, in every timed choice task. Four trials in a row without a response pause the run.
- **Costs** are the difference of two medians of correct answers. With fewer than five correct answers in either kind, no cost is reported and the run is saved without one.
- **Span tasks:** 10 sequences, one longer after a right answer, one shorter after two wrong in a row. The next run starts one below the average of the last three bests. A pause replaces the sequence you were on.
- **Digit span** never repeats a digit within three places or counts up or down twice in a row, which would make the series easier to hold.
- **Block span** uses the 3×3 grid rather than Corsi's scattered blocks. It is the site's grid, and keys 1 to 9 map onto it.
- **Choice reaction time** has 24 trials, so two and four squares both divide evenly.
- **Go / No-go:** exactly one in five is "hold back", never twice in a row and never among the first three. The two differ in shape as well as colour.
- **Stroop** shows words on the same dark plate in both themes, so the task doesn't change with the theme. The second palette (blue, orange, yellow, white) was checked for all three kinds of colour blindness; its closest pair is ΔE 12. In the standard one red and green are ΔE 4 apart under deuteranopia, hence the option and the note.
- **Flanker arrows** all fill the same box. In the first version a left arrow sat off-centre and gave itself away.

### Sources added

| Paper | Read |
| --- | --- |
| Enge et al. 2014 | Abstract |
| Davidson et al. 2003 | Abstract |

Gaps: nothing suitable was found on practising choice reaction time or the flanker task alone. The copy says so.

## Milestone 4

- **Task switching** uses one digit and two questions written out in words, so the cue needs no learning. Switches and repeats are equally common and contain equally many digits whose two answers agree.
- **Mental rotation** uses flat shapes of five squares, not drawn cubes. They fit the site's square unit and are quicker to learn. A test proves that no shape can be turned into its mirror image. Angles are 0, 60, 120 and 180 degrees.
- **Mental arithmetic** reports the median level of the second half of the run, after the level has had time to settle. The clock stops during corrections, so a mistake costs a level and not also time. Runs are compared only with runs that used the same operations.
- **Schulte grid**: found numbers aren't marked, as in the paper version. Touch, mouse and keyboard times are never put in one chart, since arrow keys take far longer.
- **Object tracking** moves in fixed steps of 1/120 s, so the motion is identical at any frame rate. The canvas is drawn at no more than twice the CSS resolution. Dots can be picked with the number keys, which show on the dots when they stop.
- **Breathing pacer** ends with a finished breath, so a session can run a few seconds over. With reduced motion the square stays still and the words and seconds lead. The square is grey: a large block in the accent colour was the loudest thing on a calm screen.
- Grid sizes are written "5 by 5", because the typeface's multiplication sign is tiny. In arithmetic the signs are enlarged.

### Sources read for milestone 4

All on PubMed, abstracts only.

| Paper | Used for |
|---|---|
| Karbach and Kray 2009, 10.1111/j.1467-7687.2009.00846.x | Task switching |
| Uttal and colleagues 2013, 10.1037/a0028446 | Mental rotation |
| Ischebeck and colleagues 2009, 10.1016/j.neuroimage.2008.10.025 | Mental arithmetic |
| Neider and colleagues 2013, 10.1371/journal.pone.0083885 | Visual search, not Schulte grids |
| Harenberg and colleagues 2022, 10.1080/24733938.2021.1965201 | Object tracking |
| Romeas and colleagues 2025, 10.1016/j.psychsport.2024.102770 | Object tracking |
| Fincham and colleagues 2023, 10.1038/s41598-022-27247-y | Breathing pacer |

**Gap:** no controlled study of Schulte grids was found on PubMed. The panel says so.

## Milestone 5

- **Daily session**: two or three quick tasks from different categories, then writing or a calm tool. It is worked out from the date alone, so no missed day is ever stored. It appears after the first saved result. A flag in localStorage lets the page reserve its height before the first paint.
- **Skipping** just moves on. A skipped activity stays available on the home page for the rest of the day.
- **Progress** charts only runs that can be compared. Where an option changes what a result means (n-back mode, grid size, direction, operations, input device), each combination has its own chart and a menu to choose it.
- **Command menu** stays shut during a run, because leaving one loses it.
- **Export** includes settings and every result. An import is refused as a whole if any part is damaged. Results already on the device are left alone.
- **Offline**: a hand-written service worker stores every page and file on the first visit. Pages come from the network when it answers within 2.5 seconds. `scripts/build-sw.mjs` writes `public/sw.js` after each build, so nothing has to be listed by hand.
- **Header on phones** shows the logo without the name, so that three links fit. The command menu's button appears from 768 px.

## Milestone 6

- **Presses count once.** A run can end on the press itself, with the finger still down. The click that follows when it lifts is discarded, or it would land on a button of the results screen.
- **The meditation timer** is woken by the audio clock when a tab's timers are frozen. If that clock runs fast and wakes it early, it sets another wake-up.
- **First visits** don't read the results database for the home page. That cut the page's blocking time in the local Lighthouse runs from 190 to 580 ms down to 100 to 130 ms.
- **WebKit**, the engine behind Safari, now runs the whole suite with an iPad's settings. Offline use was checked there by stopping the server. It isn't Safari itself: silent mode, real touch and sound still need a real iPad.
- **DOIs**: all 15 were opened through doi.org and compared with Crossref. Each leads to the paper named on the site.
- **Start stays put.** An activity's code is also run when the site is built, so the HTML holds the whole introduction. It used to arrive later and push Start down by up to 464 px.

### Measured on https://modulo-cognitive-three.vercel.app, 22 December 2026

Before the fix above, on the first release:

| | Result | Budget |
|---|---|---|
| Lighthouse mobile performance | home 98, 99, 99; object tracking 99; progress 98; Keep Writing 96 | 95 |
| Accessibility, best practices, SEO | 100 on all four pages | 100 |
| Largest Contentful Paint | 0.9 s; Keep Writing 1.9 s (missed) | 1.5 s |
| Layout shift | 0; Keep Writing 0.051 (missed) | 0.05 |
| JavaScript, home page | 116.7 KB Brotli, 137.3 KB gzip | 120 KB |
| JavaScript, extra per activity | 17.7 to 21.2 KB Brotli | 40 KB |

With the fix, on a local build, Keep Writing has an LCP of 0.8 s and no layout shift.

Interaction delay with the processor slowed 4 times, on a local build: 88 ms at worst, for a change of theme. On the live site, one tap made while the page was still loading took 160 ms. Vercel's bot protection stops repeated automated visits, so this wasn't measured further there.

## Expansion, after milestone 6

- **English only**, as the owner decided. The interface text stays in one typed file.
- **Don't track** is enforced where data is stored (`sessions.ts`, `settings.ts`), not in each activity, so a new activity can't forget it. While it is on, results, notes and Adjust choices are held in memory until the page closes. They aren't written later either, when tracking is turned back on.
  - The switch itself and the other choices on the settings page are still stored. Otherwise the mode would end with the page.
  - Earlier results are left alone and still set the starting difficulty. An import is still saved, since it is a deliberate request to store a file.
  - Importing settings or deleting everything never turns tracking back on.
  - The line under Start says that nothing will be saved, so nobody finds out only after a run.
- **Daily session choice**: any activity can be left out, but not all of them. With few left the session repeats categories, and then gets shorter.
- **Quick glance** records how long the picture was really shown, from frame to frame, and reports the median of the second half of the run. The browser's painting lag isn't included. A pattern covers every place afterwards, so an after-image doesn't help. It is a simplified form of the useful field of view test, and the panel says that this version hasn't been studied.
- **Word pairs** forgives one spelling slip. A test proves that no two words in the list are one slip apart. Pairs come back at least six hours later, so that the review tests memory and not the last few minutes. This needs the words to be saved with the result.
- **Visual search** differs by fill and outline, never by colour. The time per shape is left out if it comes out negative, which can happen by chance.
- **Number series** checks every series against seven simple kinds of rule and rejects it if any of them fits but gives a different next number. There is no time limit.

### Sources read for the expansion

Coe and colleagues was read in full. The others are abstracts on PubMed.

| Paper | Used for |
|---|---|
| Edwards and colleagues 2018, 10.1016/j.neubiorev.2017.11.004 | Quick glance |
| Rebok and colleagues 2014, 10.1111/jgs.12607 | Number series, science page |
| Coe and colleagues 2026, 10.1002/trc2.70197 | Science page |
| Dickens 2026, 10.1002/trc2.70280 | Science page |
| Rowland 2014, 10.1037/a0037559 | Word pairs, science page |
| Karpicke and Roediger 2008, 10.1126/science.1152408 | Word pairs |
| Cepeda and colleagues 2006, 10.1037/0033-2909.132.3.354 | Word pairs, science page |
| Reavis, Frank and Tse 2018, 10.3758/s13414-018-1516-9 | Visual search |

All eight DOIs redirect to a publisher through doi.org, and their titles match Crossref.

**Disputed:** the 2026 report of fewer dementia diagnoses concerned one subgroup of the ACTIVE trial, and a reanalysis the same year found that it didn't survive correction for multiple comparisons. The science page gives both and makes no claim.
