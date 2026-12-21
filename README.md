# Type Papers

Practice the sentences in a PDF inside Zotero 10. The sentence-by-sentence workflow takes inspiration from [TypeWords Articles](https://typewords.cc/articles). Uses adapted TypeWords Vue components locally. See addon/NOTICE.txt and LICENSE.

## Installation

Download [Type-Papers.xpi from the latest GitHub release](https://github.com/Dagwbl/typepapers/releases/latest).

1. In Zotero, open **Tools → Plugins**.
2. Click the gear menu, choose **Install Plugin From File…** and select **Type-Papers.xpi**.
3. Open a PDF and expand the right sidebar. Click the blue **T** icon, then **Practice this paper**. You can also use the same section in the library.

Every commit is also built automatically on GitHub Actions. To try an unreleased version, open the latest run on the [Actions tab](https://github.com/Dagwbl/typepapers/actions/workflows/build.yml), download the **Type-Papers-…** artifact and unzip it to get **Type-Papers.xpi**.

To publish a release, raise the version in addon/manifest.json and merge it into main. The workflow creates the GitHub Release with Type-Papers.xpi and updates.json attached. Pushing a matching tag such as `v0.9.2` also works. Zotero checks updates.json from the latest release and offers the new version under **Tools → Plugins**. Installs of v0.9.0 or earlier have no working update address, so install v0.9.1 once by hand. Later versions then update automatically.

The reader uses the open PDF. A library parent item uses its best attachment. If the wrong file opens, select the PDF directly.

## New in v0.9

Use the sun button or **Alt + Y** to open Today. The workspace has five tabs.

- **Today** shows goals, activity, unfinished exercises, drafts and due cards. Set goals for active typing minutes, exercises and imitations. Daily review interleaves words, phrases and sentences up to the exercise goal per session. Rate due items to schedule them. Extra practice leaves the schedule unchanged. Speech uses your local system voice or an optional natural voice.
- **Patterns** groups matching academic expressions across the active passage, selected Zotero items, the practice queue or a collection. Filter by function and section, or search by phrase, paper, author, journal or year. Open examples to compare, save, practice or imitate them. Scanning reads PDFs locally on demand. Only detected expressions appear. Current-passage metadata can be more limited than collection metadata.
- **Notebook** (Alt + N) holds saved sentences, mistakes and your imitations, plus a view of current PDF highlights. Right-click a sentence or press **Alt + Z** to save it. Select a subset to copy, take dictation or fill gaps. Removing a local entry leaves Zotero notes and annotations untouched.
- **Imitate** (Alt + I) uses the current sentence or an example from Patterns. Edit the suggested template, write a new example and compare fixed expressions in order. Bracketed text is a placeholder. The comparison checks wording, not grammar, meaning or originality. Save a local copy or choose **Save as Zotero note** to create a source-linked note tagged Type Papers Imitation. Zotero notes follow the library's sharing and sync settings.
- **Words** (Alt + U) offers copy, spelling from English definitions, dictation, Chinese cues, cloze, self-test and mixed practice. Mixed practice cycles through groups of seven. Missing definitions or examples can fall back to listening. Use **Alt + M** to manage the list.

### Local data and upgrading

Upgrade over v0.8 using the same plugin ID. Current PDF bookmarks, vocabulary and scheduled phrase records still use Zotero preferences. New reports retain previous local history on first save. Comparisons require the same PDF, passage settings and text. Older reports without a passage identifier remain visible but are excluded from comparisons.

The Zotero profile contains typepapers-{libraryID}.json and a previous-save .bak copy. These local files can include original sentences, typed answers, imitation drafts and review prompts. Automatic mistake sentence collection is enabled by default. Turn it off in Practice settings when handling sensitive papers. Reopening Today lets you resume a saved workspace exercise, including partially typed answers or checked feedback. Each exercise category keeps one unfinished session. Local drafts and learning files do not sync across devices. To back them up or move them to another computer, open **Practice settings → Data** and choose **Export backup…**. The JSON file holds every Type Papers preference (bookmarks, vocabulary, review schedules, settings) and each library's learning file. It can contain sentences from your papers, so store it carefully. **Restore from file…** replaces all Type Papers data on this computer, closes open Type Papers tabs and first saves the current data as typepapers-before-restore-{time}.json in the Zotero profile. Progress is matched by Zotero item key and library ID, so restore into a profile that syncs the same libraries. Zotero notes are not included because Zotero syncs them.

## Paper practice and vocabulary

- **Alt + M** opens vocabulary across the current Zotero library. This combines existing v0.7 mistake lists by lowercased spelling. Each word has one shared review schedule and mastery status. Filter to the current PDF, open definitions and sources, review due cards, or copy a CSV of the filtered list. Source examples are reconstructed on demand from available PDFs. If no context is available, use **Hear word**. Optional common-word filtering affects future mistakes.
- **Alt + B** opens the practice report. The progress bar counts completed sentences. Jumping ahead or typing only the end of a sentence leaves it unfinished. Select **First unfinished** to catch up. Reports show active time, accuracy, speed, frequent errors, and sentences to revisit. Finishing the whole passage records one attempt. After finishing, **Dictate this passage** hides the text and starts a new dictation attempt of the same passage. Dictation attempts are labeled in the history and compared only with earlier dictation attempts. **Start new attempt** (or **Practice again** after finishing) resets the current run. Completions are stored locally. Old v0.7 bookmarks retain their position where possible, but earlier coverage cannot be inferred.
- **Alt + Q** opens a searchable queue from selected Zotero items or a collection in the current library. Choose a paper to save the list. The plugin uses one PDF per regular item and direct members of the chosen collection. Check the section option to request a matching heading across PDFs. Missing headings fall back to whole-paper practice. Use **Next paper** in the report to continue. Queue progress counts whole-paper sentences.
- **Right-click** a word or passage to add or ignore a word, translate a word, selection or sentence, or analyze the sentence. Analysis suggests a local writing pattern and cloze when available. The optional Enpuz shortcut copies the sentence and opens the site. You decide whether to paste it. Online translation still requires consent.
- **Practice settings** has Typing, Audio, Auto-fill and Display tabs. The Auto-fill tab controls automatic filling of numbers, citations, figure references, links, DOIs, simple equations and uppercase abbreviations. All except abbreviations start enabled. Muted content stays in the sentence. Recognition uses text patterns and can miss unfamiliar notation. A wholly automatic sentence still requires input.
- Queue keys, vocabulary records and bookmarks use local Zotero preferences. Shared libraries have separate practice data. Only collected Zotero notes follow Zotero sync. The plugin does not upload practice history.

## Typing and listening

- **Natural voices.** Practice settings → Voice lists Kokoro voices below your system voices. The first use downloads about 90 MB from Hugging Face. After that, speech runs locally and offline. Each new sentence takes a moment to prepare, and Listen prepares the next sentence while the current one plays. If the download fails, the system voice reads instead. For better system voices on macOS, download a Premium or Enhanced English voice under System Settings → Accessibility → Spoken Content → System voice → Manage Voices, then restart Zotero.
- Right-click a word to look it up, hear it, jump to it, collect a phrase, start a cloze, copy text or open the PDF.
- **Alt + M** opens vocabulary for this library. Incorrect letters are grouped by expected word. Practice all or rate due cloze cards. A new mistake reactivates a mastered word. Ignored words stay ignored until restored. Turn off collection in Settings. Words, review schedules and sentence identifiers are local Zotero preferences.
- **Alt + L** starts listening from your current sentence. Seek, repeat or adjust speed, volume and the gap without moving your typing position. Resuming audio starts the sentence over.
- **Alt + F** toggles focus mode. Move the pointer to reveal the controls.
- Reopen the same PDF through Type Papers to continue at the last accepted character. Whole paper, section and highlight sets have independent bookmarks. The plugin checks the saved sentence before restoring typing, counters, dictation and focus. If a passage disappears, it falls back to the paper. Edited passages are temporary and excluded from recovery and mistake collection.

## Writing practice

Choose **Writing** in the practice tab. The four shortcuts below also appear under Alt + K.

- **Alt + A** opens Patterns. Local rules identify common English expressions for 12 writing functions, including research gaps, motivation, methods and findings. Filter by function, practice the matching gaps or use **Collect pattern** to edit the proposed phrase and template before creating a note. These are suggestions. They can miss or misclassify sentences.
- **Alt + C** opens a cloze exercise for the active sentence. It hides a highlighted phrase, recognized expression or vocabulary word. Type the original wording and press Enter. Capitalization, typographic apostrophes, dashes and repeated whitespace are normalized. A revealed answer counts as a miss.
- **Alt + V** opens Review. Tagged Type Papers notes in the current Zotero library become cards, including v0.5 notes with their original heading and PDF link. Whole-sentence notes get a gap automatically. A paraphrase that is absent from the source sentence is practiced within its own wording. Removing the tag excludes the note. **Extra practice** does not reschedule cards.
- **Alt + G** shows seven local calendar days of completed sentences, active typing time, character accuracy, cloze answers and reviews. The due and collected counts are current. Repeated completions count when you retry. Active time sums gaps between keystrokes up to ten seconds each. Partial attempts do not contribute to the weekly typing totals. The top bar still shows live session metrics.

New cards are due immediately. After answering, rate your recall. Again schedules ten minutes. A first Hard, Good or Easy rating schedules one, two or four days respectively. Subsequent successful ratings use increasing intervals based on the previous interval, capped at 365 days. The buttons show the next intervals. Review dates and daily counts are local Zotero preferences per library and do not sync with notes. The plugin does not rewrite notes when you rate cards. In a shared library the review list can include tagged notes from other members.


## Zotero integration in v0.5

- Choose **Practice from** (Alt + S) to select the whole paper or one detected section. Whole-paper progress is saved separately. Short sessions, edited passages and highlights do not move that bookmark. The updated text extraction can change the sentence at an older bookmark.
- Choose **Practice highlights** in the right sidebar or the Highlights tab in **Practice from**. Reopening the picker reads the current PDF annotations again. Filter by color, select a single passage or practice the filtered list. Only text highlights are included. When the selected text matches one sentence on its page, practice can include that sentence. Turn off expansion to practice just the highlighted text. Unmatched and ambiguous excerpts retain their own text.
- Choose **Collect** (Alt + P). Select words in the source sentence or edit the phrase field. Add a reusable pattern or comment if desired. **Save Zotero note** creates a new note tagged “Type Papers” with the sentence and PDF link, including the annotation and page when known. The note is a child of the bibliographic item. Standalone PDFs receive a linked standalone note. Notes follow the library's sync and sharing settings.
- Type Papers uses Zotero's structured PDF text when available, then falls back to plain text. It recognizes common and numbered headings, removes common metadata, repeated running headers and reference sections, and skips many structured tables, footnotes and captions. Heuristics can omit legitimate material. Use **Edit text → Full PDF text** to see the unfiltered extraction. The source PDF and original annotations stay unchanged.
- Changing practice sources stops automatic online translation. Re-enable it only for material you want to send.


## Practice

Type directly over the active sentence. Each sentence starts on a separate line and wraps to fit the tab. A wrong key leaves the cursor in place. Type the correct character to continue. The next sentence becomes active automatically. At the end, press Enter to restart.

- The first keystroke starts local speech. Subsequent sentences play when selected. Use the speaker or **Ctrl + Space** to replay. The square stops speech. Switching tabs also stops it.
- In **Practice settings**, choose a local system voice, playback speed and volume. Turn off automatic speech for manual playback. If no voice is available, install a speech voice for your operating system. Typing works without speech.
- Turn off automatic advancement to use **Enter** between sentences. Optional settings fill punctuation, accept omitted spaces, or ignore case.
- Use **Alt + Left** and **Alt + Right** to navigate, click a nearby sentence, or use the sentence counter to search. The circular arrow retries the sentence. The eye toggles dictation. Hover to reveal a hidden word.
- Zotero saves settings and practice bookmarks locally. Reopen the practice tab from the sidebar after restarting Zotero.


PDF reading order, headings, equations, and citations can confuse extraction. **Edit text** lets you correct a passage or select a range to practice. **Full PDF text** restores omitted sections in the editor. Edits last for the current tab and leave the saved position and source PDF unchanged. Scanned pages need OCR or pasted text.

## Language tools in v0.4

Click an active sentence word or press **Alt + W** for offline English and Chinese definitions, pronunciation and available base forms. The dictionary contains 401,818 entries derived from ECDICT. Some specialist terms have no entry. Click the speaker to hear the word.

**Alt + D** toggles dictation. The active sentence plays aloud even when automatic reading in copy mode is disabled. Listen, then type the hidden words. Hover or press **Alt + H** to reveal the current word. Typing hides the hint. **Ctrl + Space** replays the sentence.

**Alt + T** opens translation or hides it. English is the source language and Simplified Chinese is the default target. Select another target in settings or at the prompt. Choose **This sentence only** or **As I practice**. The latter sends each newly selected sentence until you turn translation off or close the tab. Click the MyMemory label to change mode. Applying edited text ends automatic translation.

Online translation is optional. MyMemory receives the sentence in a URL query and may log it. Do not enable it for confidential text. Requests have a 500-byte limit and provider quotas apply. Translations are cached in memory for the tab. Local word lookup and dictation require no translation service.

Press **Alt + K** for the shortcut list. **Alt + R** retries, **Alt + J** jumps, **Alt + E** edits, and **Esc** closes the lookup or stops audio. Operating system shortcuts may take precedence.

## Dictionary build

The source archive includes the generated dictionary. To regenerate it, download ecdict.csv from the ECDICT revision listed in addon/NOTICE.txt, then run node dictionary.mjs path/to/ecdict.csv after npm ci.


## Development

Use Node.js 22.12+ and PowerShell 7. Run `npm ci` and `npm run build` to compile the Vue files in src into addon/content. Run `node --test` for text processing tests and `./build.ps1` in PowerShell 7 to rebuild the XPI. The addon directory contains the complete runtime. Tested with Zotero 10.0.11 on Windows. Zotero requires an update URL, so this local build uses the reserved .invalid domain. Install newer builds manually.
