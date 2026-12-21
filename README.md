# Type Papers

Type Papers is a Zotero 10 plugin for learning academic writing by typing out the papers you already read. Open a PDF, and the plugin turns it into a sentence-by-sentence typing exercise. Along the way it collects the words you miss, finds reusable academic phrases, and schedules short reviews so the patterns stick.

The typing workflow is inspired by [TypeWords Articles](https://typewords.cc/articles) and uses adapted TypeWords Vue components. Everything runs locally inside Zotero, except optional online translation and the one-time download of the optional natural voices.

## Contents

- [Install](#install)
- [Quick start](#quick-start)
- [What you can do](#what-you-can-do)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Your data and privacy](#your-data-and-privacy)
- [Known limitations](#known-limitations)
- [Development](#development)
- [Credits and license](#credits-and-license)

## Install

1. Download **Type-Papers.xpi** from the [latest release](https://github.com/Dagwbl/typepapers/releases/latest).
2. In Zotero, open **Tools → Plugins**.
3. Click the gear menu, choose **Install Plugin From File…**, and select the file.

Zotero checks for new versions and offers them under **Tools → Plugins**. Installs of v0.9.0 or earlier have no working update address, so install v0.9.1 or later once by hand. After that, updates arrive automatically.

To try an unreleased build, open the latest run on the [Actions tab](https://github.com/Dagwbl/typepapers/actions/workflows/build.yml), download the **Type-Papers-…** artifact, and unzip it to get the `.xpi`.

## Quick start

1. Start practice from wherever you are in Zotero:
   - **Library:** right-click a paper and choose **Type Papers → Practice Paper** (or **Practice Highlights**). Select several papers to practice them as a queue, or right-click a collection and choose **Practice Collection in Type Papers**.
   - **PDF reader:** click the keyboard button next to **Aa** at the right end of the reader toolbar, or right-click the page and choose **Practice This Paper**.
2. Type over the highlighted sentence. A wrong key stays where you typed it, shown in red, and you keep going. Press Backspace if you want to fix it. To stop at each wrong key instead, turn on **Stop at a wrong key until it is fixed** in Practice settings → Typing. When a sentence is done, the next sentence starts automatically.
3. Press **Alt + K** at any time to see every shortcut.

In the reader, the plugin uses the PDF that is open. In the library, it uses the parent item's best PDF attachment. If the wrong file opens, select the PDF itself.

## What you can do

### Type the paper

- The whole paper loads at once and is shown under its headings, **one sentence per line**, with a blank line between paragraphs. Sentence numbers sit in the margin, and sentences you have typed turn green with a check. The **outline** on the left (Alt + O) uses the PDF's own bookmarks when it has them. It shows how many sentences of each section you have typed, and you can click a section to jump there.
- Practice the **whole paper**, one **detected section** (Alt + S), or your **PDF highlights**. Highlights can be filtered by color and can expand to the full sentence they sit in.
- Move between sentences with **Alt + ←/→**, click a nearby sentence, or search with the sentence counter. **Alt + R** retries a sentence and **Alt + J** jumps.
- **Practice settings** has tabs for Typing, Audio, Auto-fill, Display, and Data. You can fill punctuation automatically, accept missing spaces, ignore case, or press Enter between sentences instead of advancing automatically. The Auto-fill tab can fill numbers, citations, figure references, links, DOIs, simple equations, and abbreviations so you can focus on the prose.
- **Citation markers** such as [12], [3, 5–7] or (Smith et al., 2020) are hidden by default and skipped while you type, so they do not break your concentration. A citation that is part of the sentence, as in "shown in [12]", stays. Turn **Hide citation markers** off in Display settings to see them again. Speech never reads citation markers, whatever this setting.
- **Theme**: the moon or sun button in the toolbar switches between light and dark. Display settings also has **Match system**, which is the default.
- **Alt + F** turns on focus mode. Move the pointer to bring back the controls.
- Your place is saved. Reopen the same PDF through Type Papers to continue at the last accepted character. Whole paper, each section, and highlight sets keep separate bookmarks. Typed sentences are remembered by their content, so progress survives when a plugin update changes how the text is extracted.
- **Progress syncs between computers** through one Zotero note per paper, tagged *Type Papers Progress*. It is written when you pause, finish, or close the paper, and merged when you open it. Turn it off in **Practice settings → Data**.
- **Edit text** (Alt + E) lets you fix extraction problems or practice a selected range. **Full PDF text** shows everything, including sections the plugin filtered out. Edits apply only to the current tab.

### Listen and take dictation

- By default, each sentence is read aloud once you start typing. You can turn this off, or have the first sentence play right away, in Practice settings. **Ctrl + Space** replays it, and **Esc** stops audio.
- **Alt + D** hides the sentence for dictation. Hover or press **Alt + H** to reveal the current word.
- **Read aloud** (the headphones button or **Alt + L**) reads the whole paper body aloud in the normal practice view, from the current sentence to the end. The sentence being spoken turns orange, and sentences already read turn light blue. If you are practicing a section or highlights, it switches to the whole paper first. Click any sentence to read from there. Typing, Esc or the headphones button stops it, and your typing position does not move. Speed and voice are in the Audio settings.
- After finishing a passage, **Dictate this passage** starts a fresh dictation attempt of the same text.
- **Voices.** Choose a system voice, or pick one of the optional **Kokoro natural voices** listed below them. The first Kokoro use downloads about 90 MB from Hugging Face. After that, speech runs offline on your computer. If the download fails, the system voice is used instead. On macOS, you can also download a Premium or Enhanced English voice under **System Settings → Accessibility → Spoken Content → System voice → Manage Voices**, then restart Zotero.

### Look up and learn words

- Click a word or press **Alt + W** for offline English and Chinese definitions, pronunciation, and base forms from a built-in dictionary of about 400,000 entries (ECDICT). Some specialist terms are missing.
- Words you mistype are collected automatically. **Alt + M** opens your vocabulary for the whole library, with one shared review schedule per word. You can filter to the current PDF, review due cards, see source sentences, or copy the list as CSV.
- The **Words** tab (Alt + U) offers copying, spelling from English definitions, dictation, Chinese cues, cloze, self-test, and mixed practice in groups of seven.
- Right-click a word or sentence to add a word to your notebook or ignore it, translate, analyze the sentence, or start a cloze.

### Word notebook (生词本)

The notebook button in the toolbar (**Alt + P**) opens one list of the words worth learning across your Zotero library. It has two sources.

- **Words you keep mistyping.** A word joins after three typing mistakes. Right-click a word and choose **Vocabulary → Add to word notebook** to add it at once.
- **Grey highlights.** Every grey highlight or underline of up to eight words becomes an entry, so you can mark collocations such as *at the expense of* as well as single words. Your annotation comment shows as a note.

Each entry shows the pronunciation and meanings from the offline dictionary, the sentence where you met it with the word marked, and a link back to the PDF page. Filter by source, search, sort, and review due words as context cloze cards. Mark words as mastered or hide them. Hiding never changes your Zotero highlights. The settings button changes the mistake count and the highlight color, and the copy button copies the filtered list as tab-separated text for Anki or a spreadsheet.

### Learn writing patterns

Choose **Writing** (the graduation cap) in the practice tab, or open the **Review** workspace with **Alt + Y**. The workspace has five tabs.

- **Review** shows unfinished exercises, drafts, and due cards. Daily review mixes words, phrases, and sentences. Your daily goals, streak and this week's activity are in the **practice report** (the chart button, **Alt + B**).
- **Patterns** (Alt + A) finds academic expressions for 12 writing functions, such as research gaps, motivation, methods, and findings. Scan the current passage, selected items, the practice queue, or a whole collection. Filter by function or section, or search by phrase, paper, author, journal, or year. These are suggestions from local rules, so some sentences may be missed or misclassified.
- **Notebook** (Alt + N) keeps saved sentences, mistakes, and imitations, plus your current PDF highlights. Right-click a sentence or press **Alt + Z** to save it, then copy, dictate, or fill gaps on any selection.
- **Imitate** (Alt + I) gives you a template from a real sentence. Write your own version and compare the fixed expressions. Text in brackets is a placeholder. The comparison checks wording only, not grammar, meaning, or originality. Save it locally or as a Zotero note tagged *Type Papers Imitation*.
- **Words** (Alt + U) is described above.

Other writing tools:

- **Cloze** (Alt + C) hides a phrase, expression, or vocabulary word in the current sentence for you to fill in.
- **Collect pattern** (in Patterns) saves a phrase, optional template, and comment as a Zotero note tagged *Type Papers*, linked to the PDF (and its page, when known).
- **Review** (Alt + V) turns tagged notes into spaced-repetition cards. Rate each card **Again** (10 minutes), **Hard**, **Good**, or **Easy** (1, 2, or 4 days the first time, longer after that, up to a year). **Extra practice** does not change the schedule.
- **Weekly summary** (Alt + G) shows seven days of completed sentences, active typing time, accuracy, cloze answers, and reviews.

### Track progress across papers

- **Alt + B** opens the practice report: progress, active time, accuracy, speed, frequent errors, and sentences to revisit. Finishing a passage records one attempt, and dictation attempts are compared only with earlier dictation attempts.
- **Alt + Q** builds a reading queue from selected items or a collection. You can ask for the same section in every paper. Papers without a matching heading fall back to the whole text. Use **Next paper** in the report to move on.

### Translate (optional, online)

**Alt + T** translates the current sentence into Simplified Chinese or another language you choose, either once or for every sentence as you practice. This uses the MyMemory service, which receives the sentence and may log it. Do not use it for confidential text. All other features work offline.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| Alt + K | Show all shortcuts |
| Alt + ← / Alt + → | Previous / next sentence |
| Alt + R | Retry sentence |
| Alt + J | Jump to sentence |
| Alt + E | Edit text |
| Alt + S | Choose what to practice (paper, section, highlights) |
| Alt + O | Outline on/off |
| Alt + F | Focus mode |
| Ctrl + Space | Replay sentence |
| Alt + L | Read aloud from here |
| Alt + D | Dictation on/off |
| Alt + H | Reveal current word |
| Alt + W | Look up word |
| Alt + T | Translation |
| Alt + M | Vocabulary |
| Alt + B | Practice report |
| Alt + Q | Paper queue |
| Alt + Y | Review workspace |
| Alt + A | Patterns |
| Alt + N | Notebook |
| Alt + Z | Save sentence to Notebook |
| Alt + I | Imitate |
| Alt + U | Words |
| Alt + C | Cloze |
| Alt + P | Word notebook |
| Alt + V | Review cards |
| Alt + G | Weekly summary |
| Esc | Close lookup, stop audio, or leave focus mode |

Your operating system's own shortcuts may take priority.

## Your data and privacy

- Type Papers does not upload your practice history. The plugin itself only goes online for the optional MyMemory translation and the one-time Kokoro voice download. The optional Enpuz shortcut in the right-click menu copies a sentence and opens enpuz.com in your browser. Pasting it there is up to you.
- Bookmarks, vocabulary, review schedules, and settings are stored in Zotero preferences. Larger learning data is stored in `typepapers-{libraryID}.json` (with a `.bak` copy) in your Zotero profile. These files can contain sentences from your papers and your typed answers. Automatic mistake collection can be turned off in Practice settings.
- Local data does not sync between computers. Notes you save to Zotero do sync, following your library's settings. The *Type Papers Progress* note holds sentence fingerprints (short codes, not the text), the number of sentences typed, and where you stopped.
- **Back up or move your data** in **Practice settings → Data**. **Export backup…** saves everything to one JSON file. **Restore from file…** replaces all Type Papers data on this computer, after first saving the current data as `typepapers-before-restore-{time}.json`. Progress is matched by Zotero item key and library, so restore into a profile that syncs the same libraries.
- Upgrading over earlier versions keeps your data, because the plugin ID has not changed.

## Known limitations

- PDF text extraction is heuristic. Reading order, headings, equations, tables, captions, and citations can confuse it, and some real text may be dropped. Use **Edit text** to correct a passage.
- Scanned PDFs need OCR first, or you can paste the text into the editor.
- Pattern detection and sentence analysis use local rules and can miss or misclassify sentences.
- Tested with Zotero 10.0.11 on Windows.

## Development

You need Node.js 22.12 or later.

```sh
npm ci
npm test        # text processing and learning logic tests
npm run build   # compile src/ into addon/content/
```

The `addon/` folder is the complete plugin. To package it locally, run `./build.ps1` in PowerShell 7, or zip the contents of `addon/` into `Type-Papers.xpi`.

Every push is built, tested, and packaged by GitHub Actions. Every commit to main publishes a pre-release such as `v0.9.3-pre.42`, and installed copies of Zotero offer it as an update under **Tools → Plugins**. To publish a full release, raise the version in addon/manifest.json and merge it into main. Pushing a matching tag such as `v0.9.3` also works. The ten newest pre-releases are kept. Installs of v0.9.0 or earlier have no working update address, so install a newer version once by hand.

The bundled dictionary is already generated. To rebuild it, download `ecdict.csv` from the ECDICT revision listed in `addon/NOTICE.txt`, then run `node dictionary.mjs path/to/ecdict.csv`.

## Credits and license

Type Papers is licensed under GPL-3.0. It adapts components from [TypeWords](https://github.com/zyronon/TypeWords) and includes ECDICT, Kokoro.js, and other open-source work. See `addon/NOTICE.txt` and `addon/licenses/` for details.
