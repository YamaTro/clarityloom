# ClarityLoom Day 5 audit

December 14, 2026. Scope covered accessibility, input handling, and static build preparation for Muse’s GitHub Pages handoff.

## Verification

| Check | Result |
| --- | --- |
| Baseline `npm test` | 106 passed across 12 files |
| Final `npm test` | 153 passed across 15 files, including all 106 baseline tests |
| Final `npm run build` | Passed TypeScript checking and the Vite production build with Node.js 24.22.1 and npm 10.9.4 |
| GitHub Pages base | `/clarityloom/assets/index-C3crB1cS.js` and `/clarityloom/assets/index-8POMjs7A.css` both resolve to files in `dist/assets/` |
| Production bundle smoke test | The built JavaScript mounted the default passage in jsdom at the project-site URL with zero observed fetches, console warnings, or errors |
| Runtime and content review | No secret values, API keys, analytics integrations, remote services, or runtime font downloads found in the project files intended for publication. The source and fixture review and a web phrase spot-check across all four samples found no copied passages. Originality outside the reviewed material and indexed pages could not be independently established. |

## Keyboard and semantics

- Tab follows the visible header order, then reaches the passage picker and the reader. The first Tab lands on **Skip to content**. Activating it focuses `main`, and the next Tab reaches the first passage. Navigating to another app view focuses its heading.
- X-Ray supports Enter or Space to unfold a focused sentence. Tab reaches its word group, branch summaries, and factor breakdown. Each sentence supplies one word tab stop, with Left and Right to move and Home and End to reach the word-group boundaries. Enter or Space opens word details and focuses Close. Escape restores focus to the selected word or folds the current X-Ray sentence and returns focus to its toggle.
- Focus Tunnel puts the keyboard stop for the focused sentence after the reader controls. Arrows change the active sentence in the reading area and keep word navigation within the word group. Space plays or pauses when the sentence list or active mode button has focus. U unfolds the sentence. Escape closes word details or returns to X-Ray and focuses its mode button.
- The header button and `?` open the named modal and focus Close. Tab and Shift+Tab wrap between the dialog controls. Escape and Close restore the opener, with the header shortcut button as a fallback when opened from the page body. The dialog provides a saved preference to disable `?` and `U`. Text fields keep their normal character entry. [WCAG 2.2 character key shortcuts](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html)
- The DOM tests checked the header, main navigation, main, complementary landmark, reader region, and footer. Passage changes update an existing live region with the passage title and load. Active Check announces score and answer feedback, and its source link focuses the unfolded sentence on return. Read-aloud announces playback, pause, completion, stop, and unavailability. Validation errors are announced and invalid paste submissions focus the associated textarea.
- The stylesheet gives focused elements a two-CSS-pixel outline. The navigation and sentence toggles use inset outlines. The speech toolbar now stays in normal document flow to avoid covering a focused control or sentence.

The mounted-app tests used React and jsdom. They modeled native Tab and key activation where jsdom supplies no default action and exercised the app’s actual handlers and focus calls. Dialog open and close were simulated, so native modality, visual focus, and screen-reader announcements still need a browser and assistive technology check.

## Contrast

I used the WCAG relative-luminance calculation on the CSS colors, including the ruler alpha composited over each reader surface. The test applies the **7:1** enhanced threshold to every checked text pair and checks the focus outline against nearby surfaces using **3:1**. This supports the README’s limited text contrast claim for the measured pairs. [WCAG 2.2 enhanced text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html), [WCAG 2.2 focus appearance](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html)

Cream’s secondary text on its settings surface improved from **6.86:1** to **7.65:1** by darkening `#3f5063` to `#39495b` in that theme. I also darkened the default control border from `#7a8ea7` to `#647a95` for clearer control edges. Shared navigation on white measured **14.94:1** for brand ink, **8.27:1** for default text, and **9.40:1** for active or hovered links. The blue hover text on pale blue measured **8.27:1**. The navigation outline on white measured **7.88:1**.

Ratios below are formatted as `n:1`. Lists of values follow the order named in the first column.

| Reader text pair | Paper | Cream | Slate dark | High contrast |
| --- | ---: | ---: | ---: | ---: |
| Canvas, ink / secondary / accent | 14.94 / 8.27 / 9.40 | 13.88 / 8.57 / 8.73 | 13.67 / 10.99 / 10.17 | 20.03 / 17.89 / 17.25 |
| Settings surface, ink / secondary / accent | 13.26 / 7.34 / 8.34 | 12.40 / 7.65 / 7.80 | 15.24 / 12.26 / 11.34 | 17.93 / 16.01 / 15.44 |
| Pale accent surface, ink / secondary / accent | 13.14 / 7.28 / 8.27 | 13.14 / 8.11 / 8.27 | 10.17 / 8.18 / 7.57 | 15.89 / 14.19 / 13.68 |
| Unfolder surface, secondary | 7.91 | 8.13 | 10.13 | 16.01 |
| Core highlight, ink | 12.05 | 12.05 | 8.85 | 13.53 |
| Primary button label, default / hover | 9.40 / 11.93 | 9.40 / 11.93 | 11.31 / 13.27 | 17.25 / 18.22 |
| Spoken-word highlight | 11.53 | 11.53 | 11.53 | 11.53 |
| Reading ruler, ink | 12.74 | 11.92 | 9.66 | 12.49 |
| Low load, badge / row | 9.32 / 8.20 | 8.67 / 8.20 | 12.34 / 10.03 | 15.26 / 12.94 |
| Moderate load, badge / row | 10.47 / 9.24 | 9.73 / 9.24 | 11.64 / 9.63 | 15.17 / 12.76 |
| High load, badge / row | 10.39 / 8.95 | 9.66 / 8.95 | 11.22 / 9.68 | 12.87 / 11.59 |
| Cause / Effect branch, summary / body | 8.20 / 13.14 | 8.20 / 13.14 | 10.03 / 11.11 | 15.89 / 15.89 |
| Contrast branch, summary / body | 8.95 / 12.87 | 8.95 / 12.87 | 9.68 / 11.79 | 15.89 / 15.89 |
| Condition branch, summary / body | 9.24 / 13.18 | 9.24 / 13.18 | 9.63 / 11.31 | 15.89 / 15.89 |
| Example branch, summary / body | 8.73 / 12.73 | 8.73 / 12.73 | 10.67 / 12.65 | 15.89 / 15.89 |
| Elaboration branch, summary / body | 8.27 / 13.14 | 8.27 / 13.14 | 7.57 / 10.17 | 15.89 / 15.89 |
| Lowest checked text ratio | **7.28** | **7.65** | **7.57** | **11.53** |

| Focus outline against | Paper | Cream | Slate dark | High contrast |
| --- | ---: | ---: | ---: | ---: |
| Canvas / settings | 7.88 / 7.00 | 7.33 / 6.54 | 11.38 / 12.69 | 17.25 / 15.44 |
| Pale accent / unfolder | 6.93 / 7.54 | 6.93 / 6.95 | 8.46 / 10.48 | 13.68 / 15.44 |
| Low / moderate / high load rows | 6.93 / 6.95 / 6.79 | 6.93 / 6.95 / 6.79 | 9.25 / 9.42 / 9.82 | 14.63 / 14.51 / 15.52 |
| Cause / Effect, Contrast, Condition | 6.93 / 6.79 / 6.95 | 6.93 / 6.79 / 6.95 | 9.25 / 9.82 / 9.42 | 13.68 / 13.68 / 13.68 |
| Example / Elaboration | 6.72 / 6.93 | 6.72 / 6.93 | 10.53 / 8.46 | 13.68 / 13.68 |

These are computed color ratios. Visual focus area, focus obscuration, native control colors, and forced-colors rendering were outside the measured results.

## Narrow layout

I reviewed the CSS at widths of 320 and 375 CSS pixels. At both widths, the header navigation and toolbars can wrap, the passage picker and reader stack, the unfolder becomes a single column, and the reader column and sentence grid can shrink to their container. With a 16-pixel root size, the 320-pixel layout leaves approximately 233 pixels for sentence text after the page gutters, reader padding, borders, and sentence padding. The desktop reading measure is capped at 65ch of text plus padding. The CSS tests cover the responsive grid, wrapping, and measure rules. The mounted DOM test verified that a 20,000-character URL remains plain text and that its sentence control and core-spine panel are reachable.

The sandbox denied the local Vite listener (`listen EPERM`) and Chromium startup (`shutdown: Operation not permitted`). Horizontal overflow, control reachability at actual mobile zoom levels, and the visual reading measure remain **unverified in a real browser**.

## Input and recovery outcomes

| Case | Verified behavior |
| --- | --- |
| Empty paste and whitespace-only paste | Inline English error, textarea focus, existing passage retained |
| Very long input | A 20,000-character URL is accepted and can be unfolded. Over-limit text is rejected with a split-passage message. The limit uses UTF-16 code units. |
| URLs | Domain and decimal query punctuation remain in the text, and URLs render as plain text |
| Emoji | Preserved, including joined emoji. Emoji-only text produces no micro-check. |
| CJK | CJK terminators and closing quotes are recognized without spaces. Characters remain intact. Load, syllables, and checks still use English heuristics. A previously saved sentence index in a mixed-punctuation passage can point to a different segment after the new boundaries are applied. |
| Numbers and decimals | Decimal and grouped numeric tokens are preserved without splitting a number into sentences |
| Abbreviations and quotes | Titles, reference abbreviations, inline abbreviations, and dialogue attribution remain attached. Closing quotes stay with their sentences. |
| All-caps and missing final punctuation | Input casing is preserved. A trailing fragment becomes a sentence. |
| Single word and repeated sentences | A single word opens without a quiz. Repeated sentences remain in the reader. Identical repeats do not generate checks again. |
| Wrong upload type | File extension and reported type are checked before reading. `.txt` and `.md` files open as plain text. |
| Empty, unreadable, and large uploads | Empty or whitespace-only files and read failures show errors. The app rejects files over 80,000 bytes before reading and applies the passage limit to decoded text. |
| Corrupt JSON or unsupported schema | Startup restores the four default samples and default settings and can save a valid version-one store again |
| Storage quota failure | The default sample loads and a storage notice appears. Session edits remain usable in memory. |
| TTS API absent, voices absent, or only remote voices | The app stays usable and announces the reason read-aloud is unavailable. With a simulated local English voice, Space starts, pauses, and resumes playback, the word highlight advances into the first word, and Stop clears it. |

**Real speech audio and synchronization remain unverified.** The audit verified fallback messages, simulated speech events, and timing tests. Browser and operating-system voice behavior require a device with a local English voice.

## Deployment handoff

The Vite base is `/clarityloom/`, matching the planned `https://yamatro.github.io/clarityloom/` project URL. The build output is `dist/`. The README has a pending live-demo section, local commands, the AI disclosure, and the 100% local data policy. Atkinson Hyperlegible and Lexend are SIL OFL 1.1 with the upstream licence links in the README. Font selections use installed fonts and system fallbacks. There are zero bundled font files. [Vite’s GitHub Pages guide](https://vite.dev/guide/static-deploy.html#github-pages)

`.gitignore` covers dependencies, build output, Codex logs and prompt files, `.DS_Store`, and dotenv files. A filename and content sweep covered the publishable working-directory files. The app’s runtime package dependencies are React and React DOM. `jsdom` is used only for tests. The repository and Pages publication are pending Muse’s handoff.

## Files changed

- Added `AUDIT_DAY5.md`, `src/App.tsx`, `src/studio/passageInput.ts`, and the DOM, passage input, and contrast test files.
- Updated `README.md`, `.gitignore`, the package manifest and lockfile, `vite.config.ts`, `src/main.tsx`, and `src/index.css`.
- Updated `src/nlp/sentences.ts` and `src/studio/reading.test.ts` for input coverage.
- Updated `Studio.tsx`, `ActiveCheck.tsx`, `Library.tsx`, `ReaderControls.tsx`, `accessibility.ts`, and `useSpeech.ts` in `src/studio/`.
- Logged commands and audit measurements in the ignored `codex_day5.log`.
