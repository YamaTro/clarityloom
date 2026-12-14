# ClarityLoom

ClarityLoom is a browser-local reading studio for Ryze Hacks 2026. It opens on the cellular respiration sample with a Cognitive Load Index for the passage and an X-Ray of each sentence.

## Live demo

Deployment is pending. The planned GitHub Pages address is `https://yamatro.github.io/clarityloom/`.

## Run locally

Use Node.js 22.12 or newer on the 22 release line, or Node.js 24 LTS. Development was verified with Node.js 24.22.1 and npm 10.9.4.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Vite prints the local development URL. `npm test` runs the Vitest suite, including DOM interaction tests. The build type-checks the project and writes static assets to `dist/`. `npm run preview` serves that build at the `/clarityloom/` path used by GitHub Pages.

The scaffold uses Vite 8, React 19, TypeScript 6, Tailwind CSS 4, and Vitest 5. Tailwind 4 uses the `@tailwindcss/vite` plugin and a single CSS import. This setup built with the available cached packages.

## Reading Studio

Choose one of the four sample passages, paste your own, or open a local UTF-8 `.txt` or `.md` file. The Studio reads Markdown as plain text. Each new passage can hold up to 20,000 characters as counted by JavaScript, and each passage file can be up to 80,000 bytes. The passage summary shows the rounded mean of the sentence scores, estimated reading time at 200 words per minute, and how many sentences score 70 or higher.

- **X-Ray** shows a color-coded load badge for each sentence. Select **Unfold** to highlight its core spine, explore its discourse branches, and see the four factors behind its score.
- **Unfold All** opens every sentence’s clause analysis. **Focus Tunnel** spotlights one sentence at a time.
- Select a word to see its approximate syllables and any matching Greek or Latin roots and affixes. **Save to Word Bank** keeps one entry per normalized spelling. From the keyboard, tab into a sentence’s words, use the arrows to pick a word, and press Enter to inspect it. Press Esc to close word details. Use **Keyboard shortcuts** in the header or press `?` to see the shortcuts and turn off single-character shortcuts.
- Choose **Standard**, **Dyslexia Comfort**, **ADHD Focus**, or **ESL Bridge** to apply a preset immediately. **Reading settings** lets you adjust the font, size, line height, letter and word spacing, theme, syllable dots, reading ruler, and reduced motion. Themes are Paper, Cream, Slate dark, and High contrast. The browser’s reduced-motion preference also applies.
- **Play** starts read-aloud from the current sentence. In Focus Tunnel it reads that sentence. In X-Ray and Unfold All it continues through the passage. Use **Pause**, **Resume**, or **Stop** at any point. **Voice settings** offers rate, pitch, and the English voices your browser reports as on-device. Read-aloud requires one of those voices to keep passage text local. Word boundary events drive the highlight when available. The fallback estimates timing from word length, punctuation, and rate.
- In **Focus Tunnel**, use **Previous** and **Next** or the arrow keys to move between sentences. Space plays or pauses when the canvas or its Focus Tunnel mode button has focus. Press U to unfold the current sentence and Esc to close word details or exit the tunnel.

The Day 5 audit measured at least 7:1 contrast for the checked navigation and reader text pairs across all four themes. See [the contrast measurements and verification limits](AUDIT_DAY5.md).

## Active Check and Library & Progress

**Active Check** uses the selected passage. Pick an answer for immediate feedback and use **Jump back to source sentence** to return to the highlighted, unfolded sentence in Studio. You can return to your answers while the page is open. Each completed attempt saves the score if it beats your previous best and increments the attempt count.

**Library & Progress** shows passage load, check mastery, and the Word Bank with syllables, roots, and source passages. New word saves also include the source sentence. A passage counts as completed when you finish its first attempt. Checks passed counts correct answers across completed attempts, and the average completed load uses passages with at least one completed attempt.

Settings, passages, vocabulary, reading position, and progress are stored in `localStorage` under `clarityloom:v1`. If browser storage is blocked or full, changes stay in memory for the current page. **Export JSON** downloads a backup. **Import JSON** validates a version-one backup and asks before replacing local data. **Reset data** asks before restoring the four samples and default settings and clearing personal data.

## Privacy

Passages, analysis, vocabulary, settings, and progress are 100% local to your browser. GitHub Pages will serve the static site files. ClarityLoom uses no backend, accounts, API keys, paid APIs, analytics, or remote speech voices.

## Reading engine

`src/nlp/index.ts` exposes the pure TypeScript functions. They run locally with zero runtime dependencies and make zero network requests.

| Function | Output |
| --- | --- |
| `splitSentences(passage)` | Original sentence text with punctuation retained. The boundary rules account for abbreviations, figure references, decimals, quotes, ellipses, and CJK sentence-ending punctuation. |
| `decomposeSentence(sentence)` | The core spine and any detected cause/effect, contrast, condition, example, or elaboration branches. Each segment carries source ranges. A segment interrupted by another clause can span multiple ranges. |
| `scoreSentence(sentence)` | A 0–100 index and four additive factors with the evidence that contributed to them. |
| `scorePassage(passage)` | Sentence text and scores in passage order. |
| `splitSyllables(word)` and `lookupMorphemes(word)` | Approximate English syllables and matches from a 165-entry glossary of roots and affixes. |
| `COMMON_WORDS` | A hand-authored set of 2,197 familiar English words and inflected forms. |
| `generateMicroChecks(passage)` | Deterministic Cloze Recall, Logic-Link Match, and Core-Spine Spotter checks. Each includes choices, the correct answer, feedback, a zero-based sentence index, and text ranges within that sentence. |

The four factor caps are 30 points for length, 30 for estimated nesting depth, 25 for lexical rarity, and 15 for passive phrasing and nominalization. Length uses word count and reaches its cap at 42 words. Nesting uses cues such as relative words, subordination markers, and bracketed text. Familiar words contribute zero rarity points. Unlisted words contribute more when their spellings are longer or they have more syllables. The final factor counts likely passive phrases and nominalization suffixes. These English-language rules provide approximate readings and can misclassify ambiguous grammar, irregular pronunciations, and coincidental word endings.

The quiz aims for three to five checks and can return fewer for very short or repetitive input. Cloze checks restore a word, Logic-Link checks identify an explicit connector, and Core-Spine checks pick out the main clause. Joining the text selected by the source ranges with spaces reconstructs the answer. The generator runs entirely in TypeScript with no model calls.

`src/data/samples.ts` exports the four original passages on cellular respiration, thermodynamics, industrialization, and literary analysis. Each passage contains a sentence scoring at least 70 on the Cognitive Load Index and supports all three check formats.

## Authorship and licensing

OpenAI Codex (`gpt-6.2-sol`) implemented and self-tested Days 1 through 5, including the Day 5 accessibility audit. Neon (`gemini-4-neon-high` through Antigravity) produced the design blueprint. Muse prepared the specification and handled project verification, including the independent Day 1 rerun.

No font files are bundled or downloaded at runtime. Atkinson Hyperlegible (Braille Institute of America) and Lexend (the Lexend Project Authors) are published under the SIL Open Font License 1.1. The official licences were available to verify, but the development sandbox could not download the font files. The font choices use installed copies when available and otherwise fall back to system fonts such as Verdana or Trebuchet MS. The OpenDyslexic choice also uses a locally installed copy or a system fallback. [Atkinson Hyperlegible licence](https://github.com/google/fonts/blob/main/ofl/atkinsonhyperlegible/OFL.txt) · [Lexend licence](https://github.com/google/fonts/blob/main/ofl/lexend/OFL.txt)

The sample passages, test sentences, glossary definitions, and word list were written for this project.
