# ClarityLoom Code Walkthrough

ClarityLoom helps a student read the original passage. It marks demanding sentences, highlights the main clause, explains the clues behind each score, and gives the reader a way to check their understanding. The language analysis uses rules written in TypeScript, and the browser handles storage and speech.

## From the page to the reader

1. `index.html` supplies the HTML shell and the React mount point. `src/main.tsx` imports the stylesheet and mounts `App` using React’s `createRoot`. `vite.config.ts` sets `/clarityloom/` as the base so the static assets resolve under the GitHub Pages project URL.
2. `src/App.tsx` loads the saved store and uses React state to switch between Studio, Active Check, and Library & Progress. It holds the selected passage, routes a check’s source link back to Studio, and saves the store after changes. No router or server is needed for the three views.
3. `src/data/samples.ts` provides four original passages on cellular respiration, thermodynamics, industrialization, and literary analysis. The biology passage is selected on a fresh visit. `src/studio/passageInput.ts` validates pasted text and reads local `.txt` and `.md` files as plain text. It checks emptiness and applies the 20,000-character limit to text and the 80,000-byte limit before reading a file. `PassagePicker` tracks the latest file read so a delayed result cannot replace a newer selection.
4. `src/studio/reading.ts` prepares the reader summary from `scorePassage`. It rounds the mean sentence load, counts sentences at 70 or above, and estimates reading time at 200 words per minute. Load bands start at 0, 40, and 70. Its `segmentSentence` helper returns tokens and all the text between them, including whitespace and punctuation, so the reader can make words clickable and preserve the original sentence.

## The language modules

| Module | What to explain |
| --- | --- |
| `src/nlp/index.ts` | The public entry point gathers the language functions. `scorePassage` splits the text and returns each sentence alongside its score and evidence. |
| `src/nlp/sentences.ts` | Scans punctuation for possible sentence endings. It keeps closing quotes with the sentence, considers what follows titles such as `Dr.`, handles references such as `Fig. 2`, and avoids splitting inside decimals, domains, and abbreviations such as `e.g.`. It recognizes CJK sentence-ending marks and keeps a final fragment even if punctuation is missing. |
| `src/nlp/tokens.ts` | Shares one word-and-number pattern across scoring, quizzes, rendering, and speech timing. Tokens carry character positions from the original text. Normalizing a word lowercases it and treats curly and straight apostrophes alike for comparisons and Word Bank deduplication. |
| `src/nlp/clauses.ts` | Looks for explicit connectors such as *although*, *because*, and *for example*, using nearby punctuation and the position in the sentence to decide whether they start a branch. It masks quoted material without moving offsets and skips connectors inside bracketed groups. The parser returns a **core spine** and any cause/effect, contrast, condition, example, or elaboration segments it finds. Each segment carries source ranges. A main clause interrupted by a side clause can have several ranges that the UI joins for display. |
| `src/nlp/score.ts` | Returns the sum of four bounded signals and keeps evidence for each one. The evidence includes counts, estimated depth, flagged words, and likely passive or nominalized expressions. The UI shows the points and the evidence counts. |
| `src/nlp/commonWords.ts` | Holds a hand-authored set of 2,197 familiar English words and forms. Membership cancels a word’s rarity contribution. The list acts as a rough baseline for general English. |
| `src/nlp/syllables.ts` | Estimates English syllables from vowel groups and plausible consonant starts. It handles some silent endings and a small exception list. `biology`, for example, uses `bi·ol·o·gy`. The returned chunks retain the original spelling and casing. |
| `src/nlp/morphemes.ts` | Looks for the longest matching prefixes and suffix in a 165-entry glossary of Greek, Latin, and general affixes. It returns a possible meaning and origin for each match. Edge matching can miss a root inside a word or suggest a misleading match on a coincidental spelling. |
| `src/nlp/quiz.ts` | Generates up to five questions. Cloze Recall blanks an exact source word, Logic-Link Match blanks a supported connector, and Core-Spine Spotter asks which option is the main clause. The generator skips repeated source text, rotates through formats, favors distinct sentences, and picks distractors with rules. Each answer comes from text ranges inside its source sentence. Short or repetitive input can produce fewer than three checks or none. |

Try explaining the clause rules with “Although it was late, Mara opened the book.” The starting connector *although* opens a contrast branch. The comma closes that initial branch and the remaining words become the core spine, “Mara opened the book.” The app can show the two parts because it keeps their positions in the sentence.

### What goes into the Cognitive Load Index?

| Factor | Maximum | Calculation |
| --- | ---: | --- |
| Length | 30 | Count word and number tokens. Points grow linearly and reach 30 at 42 tokens. |
| Nesting depth | 30 | Read markers such as *which* and *because*, along with brackets and punctuation. The deepest estimated level contributes ten points per level up to 30. |
| Lexical rarity | 25 | Give an unfamiliar word a small, medium, or large contribution based on spelling length and syllable count. Divide the total by 30% of the sentence token count, with a minimum divisor of one. Scale to 25 points and apply the cap. |
| Passive phrasing and nominalization | 15 | Add eight points for each likely passive phrase, such as “was written,” and four for each likely noun formed with an ending such as *-tion*. Apply the cap after adding those points. |

The weights are design choices. A score of 70 marks a sentence worth inspecting. How hard that sentence feels still depends on the reader’s English, subject knowledge, and attention that day.

## Studio, progress, and exports

- **`src/studio/Studio.tsx`** keeps unfolding state, an open word, and Unfold All in React state. The last selected sentence and Focus Tunnel setting are saved. X-Ray shows the passage, Unfold All opens each clause panel, and Focus Tunnel shows the selected sentence alone. A passage switch remounts the passage reader, which clears transient selection and cancels speech. When a check links to its source, Studio opens that sentence’s panel and focuses its toggle. The first-visit unfold hint saves dismissal in the store and moves keyboard focus to a sentence toggle.
- **`src/studio/Sentence.tsx`** renders the sentence control, tokens, core spine, branch disclosures, factor breakdown, and word details. The original tokens stay intact when the optional syllable dots are visible. The word inspector calls `inspectWord` and can save the spelling, syllables, matches, and source location. The reading ruler measures the highlighted or focused word’s position and moves to its line.
- **`src/studio/accessibility.ts` and `ReaderControls.tsx`** define the four presets and validate saved settings. Standard uses the defaults. Dyslexia Comfort adds spacing and a cream theme. ADHD Focus opens Focus Tunnel and enables a ruler and reduced motion. ESL Bridge enables syllable dots and slows speech. Applying a preset keeps the saved voice, pitch, and single-character shortcut preference. The controls use labeled selects, sliders, checkboxes, and disclosure panels. `src/index.css` defines theme colors, focus outlines, load badges, the responsive layout, and motion rules. The font stack uses installed fonts or system fallbacks.
- **`src/studio/store.ts`** restores version-one data from `localStorage` under `clarityloom:v1`. It validates records, restores safe defaults for missing settings, keeps the built-in samples, and deduplicates words. The store includes custom passages, preferences, the hint dismissal flag, the Word Bank, reading positions, and aggregate counts. Page state still works if storage is full or blocked. Old version-one saves without a hint flag show the hint once.
- **`src/studio/ActiveCheck.tsx` and `checks.ts`** display prompts and calculate scores. An answer is locked for the current attempt, and the app explains the answer immediately. In-progress selections live in the app’s session memory. A completed attempt updates the passage’s best percentage and attempt count. The passage counts as completed once, and correct answers from completed attempts add to the global Checks Passed tally.
- **`src/studio/Library.tsx`** lists saved passages, their progress, and the Word Bank, with source text when available. Its JSON backup includes the store. Import validates the backup and asks before replacing data, and reset asks before restoring defaults.
- **`src/studio/studyPack.ts` and `download.ts`** create a separate Markdown download from Studio. It includes the current passage, the extracted core spines in order, words sourced from that passage, and its best completed check score. The Markdown keeps pasted text literal. The download helper uses a browser Blob and object URL for both Markdown and JSON exports, then releases the URL.

## Read-aloud and synchronization

`src/studio/useSpeech.ts` reads the browser’s English voice list and refreshes it when the browser emits `voiceschanged`. Automatic selection looks for an on-device voice first, then an online voice. Within each group it prefers the browser’s default and otherwise uses browser order. An explicit choice is saved and used when available. The same voice selection drives both the Play action and the privacy notice. The picker marks remote voices **(online)** and the toolbar explains that the browser may send the text it reads to the provider. The notice stays visible if an online utterance is still playing as a local voice becomes available.

Each sentence becomes a `SpeechSynthesisUtterance`. X-Ray and Unfold All advance to the next sentence when the previous one ends. Focus Tunnel speaks the current sentence only. `src/studio/speechTiming.ts` maps a word-boundary event’s character offset to a token. It also estimates times from word length, punctuation, and the selected rate. If boundary events are missing or stop arriving, a timer advances the highlight and the next real boundary can resynchronize it. Pausing suspends the timer, resuming shifts the timing reference, and Stop cancels playback and clears the highlight. Late events from canceled utterances are ignored. The app displays a status message if speech is unsupported, no English voice is available, or speech fails.

## Accessibility and verification

- The header has a skip link and a keyboard shortcuts dialog. The app moves focus to a new view’s heading or to the source sentence after a check. The dialog restores focus to its opener. A saved preference can turn off `?` and `U`.
- Sentence controls are native buttons that expose expanded state. Branches use native `details` and `summary`. Readers can tab into a sentence’s word group once and reach each word using the arrow keys, Home, and End. Escape closes word details and returns focus. Focus Tunnel has labeled Previous and Next buttons and a scoped Space shortcut for speech.
- Visible score numbers, text labels, focus outlines, and status announcements support navigation and feedback. Status regions announce events such as passage changes, check feedback, and speech state. The stylesheet honors reduced motion, and the Day 5 audit measured at least 7:1 contrast for the tested text pairs in each theme. [Day 5 audit](AUDIT_DAY5.md)
- `npm test` runs Vitest. `src/nlp/*.test.ts` covers boundary cases, clause ranges, score factors, vocabulary, and source-grounded quiz answers. `src/data/samples.test.ts` checks the sample content against the engine. Studio tests cover persistence, reader helpers, settings, timing, contrast, downloads, and mounted React interactions. The Day 6 DOM tests simulate local, online, mixed, and empty voice lists, voices arriving late, and speech API unavailability. They also verify keyboard dismissal and persistence of the hint. `npm run build` checks TypeScript and bundles the static assets with Vite. Simulated voices establish the app’s decisions. Voice-provider audio, synchronization on real devices, and screen-reader output still need direct checks.

## Likely judge questions and honest answers

**Why use rules instead of an LLM?** The job is to guide students back to the source. Rules let me show exactly which connector or spelling triggered a result, link it to the text, and run the same analysis for the same input without a service or key. The trade-off is that an ambiguous sentence can fool the parser.

**How does the score work, and is 80 twice as hard as 40?** It adds four capped factors for length, nesting, vocabulary, and passive phrasing or nominalizations. I use it to decide where to look first. Its weights are hand-set, and the number has no calibrated relationship to how hard a particular student finds the sentence.

**Can the app tell me what every word means?** The glossary gives possible clues from word parts. It can help a student recognize *thermo-* as a heat-related root. Meaning in context, irregular pronunciations, and words from languages outside the English rules can require a teacher or dictionary.

**Can a generated quiz be wrong or too easy?** Answers are built from exact source slices. A clause rule can still pick the wrong main idea or relationship, and the wrong options can be obvious. Every answered question can take the reader back to the passage to verify it.

**What is stored or sent?** The reader analyzes locally and stores passages, settings, vocabulary, and progress in the browser. The static site is served by GitHub Pages. For read-aloud, the app uses the browser’s selected English voice. With an online voice the browser may send the text it reads to the voice provider. The Studio labels it and warns the reader before starting.

**How did you test it, and what remains uncertain?** I can show the deterministic unit and mounted DOM tests and the production build. Those cover the app’s rules, state transitions, and keyboard handlers. I would still test audio and assistive technology on real devices and ask students whether the interface helps them work through their own reading.

**Which parts used AI?** Neon (`gemini-4-neon-high` through Antigravity) generated the design blueprint. Muse prepared the project specification and verified work. OpenAI Codex CLI (`gpt-6.2-sol`) implemented and self-tested the app. At runtime, ClarityLoom runs the TypeScript language rules and uses browser-provided speech.
