<div align="center">

<img src="docs/images/icon.svg" width="72" height="72" alt="Type Papers icon">

# Type Papers

**Learn academic writing by typing out the papers you already read.**

A plugin for Zotero 10 and 11 that turns any PDF into a sentence-by-sentence typing exercise,<br>
then helps you keep the words, phrases, and sentence patterns you meet along the way.

[![Latest release](https://img.shields.io/github/v/release/Dagwbl/typepapers?label=release&color=4166de)](https://github.com/Dagwbl/typepapers/releases/latest)
[![Build](https://img.shields.io/github/actions/workflow/status/Dagwbl/typepapers/build.yml?branch=main&label=build)](https://github.com/Dagwbl/typepapers/actions/workflows/build.yml)
[![Zotero 10 and 11](https://img.shields.io/badge/Zotero-10%20%7C%2011-cc2936)](https://www.zotero.org/)
[![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-blue)](LICENSE)

[Install](#install) · [Quick start](#quick-start) · [Features](#features) · [Shortcuts](#keyboard-shortcuts) · [Privacy](#your-data-and-privacy)

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/typing-dark.gif">
  <img src="docs/images/typing-light.gif" width="860" alt="Typing a paper in Type Papers: letters turn green as they are typed, one wrong letter stays red, and the next sentence starts when the first is finished. The outline is on the left and notes on the sentence's words are on the right">
</picture>

</div>

## Why Type Papers

Reading a good paper shows you what strong academic writing looks like. Typing it out makes you notice how it is built: the verbs, the hedges, the transitions, the way a gap is stated. Type Papers makes that habit easy inside Zotero, where your papers already live.

| | |
| --- | --- |
| ⌨️ **Type the real paper** | The whole PDF loads under its own headings, one sentence per line, with live green and red feedback as you type. The line you are typing stays at one height, like in a typewriter. |
| 🧭 **Never lose your place** | An outline shows progress per section, and your position syncs between computers through a Zotero note. |
| 🎧 **Listen as you go** | Hear each sentence, take dictation, or have the whole paper read aloud with offline Kokoro natural voices. |
| 🎙️ **Say it, too** | Speak a sentence instead of typing it, using the dictation built into macOS or Windows. Missed words turn red. |
| 📒 **Keep the words that matter** | Words you mistype and phrases you highlight in grey collect in one word notebook with context and review. |
| ✍️ **Learn the patterns** | Find reusable academic phrases, imitate real sentences, and review them with spaced repetition. |
| 🎨 **Comfortable for long sessions** | Five quiet color themes in light and dark, with full control of text size, spacing and width. |
| 🔒 **Stays on your computer** | Everything runs locally. Only optional translation and the one-time voice download go online. |

The typing workflow is inspired by [TypeWords Articles](https://typewords.cc/articles) and uses adapted TypeWords Vue components.

## Install

1. Download **Type-Papers.xpi** from the [latest release](https://github.com/Dagwbl/typepapers/releases/latest).
2. In Zotero, open **Tools → Plugins**.
3. Click the gear menu, choose **Install Plugin From File…**, and select the file.

That is the only manual step. Zotero checks for new versions on its own and offers them under **Tools → Plugins**, so you get every improvement as soon as it lands on main.

> [!NOTE]
> Installs of v0.9.0 or earlier have no working update address. Install v0.9.1 or later once by hand, and updates arrive automatically after that.

To try an unreleased build, open the latest run on the [Actions tab](https://github.com/Dagwbl/typepapers/actions/workflows/build.yml), download the **Type-Papers-…** artifact, and unzip it to get the `.xpi`.

## Quick start

1. **Open a paper for practice**, from wherever you are in Zotero:
   - **PDF reader:** click the keyboard button next to **Aa** at the right end of the reader toolbar, or right-click the page and choose **Practice This Paper**.
   - **Library:** right-click a paper and choose **Type Papers → Practice Paper** (or **Practice Highlights**). Select several papers to practice them as a queue, or right-click a collection and choose **Practice Collection in Type Papers**.
   - **Right sidebar:** click the **T** icon, then **Start** or **Continue**.

   <img src="docs/images/start-in-zotero.gif" width="760" alt="In Zotero, a PDF is open with the Type Papers section in the right sidebar. A click on Start opens the paper for practice, and the first words are typed">

2. **Type over the highlighted sentence.** Correct letters turn green. The solid block marks the next letter. A wrong key stays where you typed it, in red, and you keep going. Press Backspace if you want to fix it. When a sentence is done, the next one starts automatically and the paper moves up, so your eyes stay in one place.
3. **Press Alt + K** at any time to see every shortcut.

In the reader, the plugin uses the PDF that is open. In the library, it uses the parent item's best PDF attachment. If the wrong file opens, select the PDF itself.

## Features

### Your paper at a glance in Zotero's sidebar

<img src="docs/images/sidebar.png" width="308" align="right" alt="The Type Papers section in Zotero's right sidebar with typing progress and today's practice on top, then the paper's words with their meanings, one of them open with its full entry">

The **T** icon in Zotero's right sidebar opens a section for the selected or open paper.

- **Progress and today**: how much of the paper you have typed, a button to continue where you stopped, today's minutes, the last seven days, and the practice report. Progress synced from another computer appears as soon as Zotero receives it. The minutes and days are counted on each computer.
- **Words in this paper**: highlight a word in grey while you read, and it appears here with its meaning from the offline dictionary. For a phrase, add a comment to the highlight and the comment is shown. Words you often mistype are listed below them. Click a word to open its full entry.
- **Icons on a word**: point at it to listen to it, show it in the PDF, or mark it as known. **Review** practices the due words, and the notebook icon opens the word notebook.

<br clear="right">

### Typing practice with an outline

<img src="docs/images/practice-dark.png" width="100%" alt="Practice view in the dark theme with the outline, typed sentences in green, wrong letters in red, and a block cursor on the next letter">

Every sentence of the paper sits on its own line under the paper's headings. Typed sentences turn green with a check. A wrong key shows in red without stopping you, and stays red after you finish the sentence, so you can look back at your slips. The outline on the left shows how much of each section you have finished. Click a section to jump there. The notes on the right explain the less common words of the current sentence, name its writing pattern when it has one, and list the words you mistyped. Citation markers such as [12] are hidden and skipped, so they do not break your rhythm.

The page works like a typewriter: the line you are typing stays a little above the middle, and the paper glides up under it. The text ahead is softer than the sentence you are typing, so your place is easy to see. The moon or sun button switches between light and dark, and by default the theme matches your system.

### Five quiet color themes

<img src="docs/images/themes.png" width="100%" alt="The same passage in the five color themes, Slate, Graphite, Ivory, Sage and Plum, each in light and dark">

Each theme has a light and a dark version, and an automatic test checks that the text stays readable in all of them.

- **Slate**, the default, is a calm blue-gray.
- **Graphite** is neutral gray, with color mostly for the text you have typed.
- **Ivory** looks like warm paper and suits long reading.
- **Sage** is a soft gray-green.
- **Plum** is a muted purple.

Click **Aa** in the toolbar to choose one. The same panel sets the text size, spacing, alignment and width while you watch the paper change.

### Read aloud with natural voices

<img src="docs/images/read-aloud.gif" width="100%" alt="Read aloud in progress: the sentence being spoken is orange, and it moves down the paper as each sentence is read">

Press the headphones button or **Alt + L** to hear the paper from the current sentence. The sentence being spoken turns orange, and sentences already read turn light blue. Click any sentence to read from there, or use the player at the bottom to pause, skip and change speed. Pick a system voice or one of the optional **Kokoro natural voices**, which run offline after a one-time download.

### Word notebook (生词本)

<img src="docs/images/word-notebook.gif" width="100%" alt="The word notebook opens with highlighted and mistyped words, their meanings and source sentences. Then a review card asks for a missing word, and the typed answer is marked correct">

Words you keep mistyping and words or phrases you highlight in grey collect in one notebook for your whole library. Each entry has its pronunciation, offline Chinese and English meanings, the sentence where you met it, and a link back to the PDF page.

Review due words as context cloze cards built from your own papers.

## Full guide

<details>
<summary><b>Everything Type Papers can do</b> (click to expand)</summary>

#### Type the paper

- The whole paper loads at once and is shown under its headings, **one sentence per line**, with a blank line between paragraphs. Sentence numbers sit in the margin, and sentences you have typed turn green with a check. The **outline** on the left (Alt + O) uses the PDF's own bookmarks when it has them. It shows how many sentences of each section you have typed, and you can click a section to jump there.
- The **More** menu (the three dots) lists the tools you need less often, with their names and shortcuts.
- The buttons in the bottom corners show or hide the outline and the sentence notes. In the middle, **‹ 12 / 386 ›** moves between sentences, and the forward arrow lights up when a finished sentence is waiting for you. Next to it are the buttons to hear the sentence, read every sentence aloud as you start it, retry, translate, take dictation, and speak instead of typing.
- **Sentence notes** on the right (Alt + X) show the progress and time left in the section, the sentence's writing pattern, and its less common words with pronunciation and meaning from the offline dictionary. Click a word for its full entry, or the plus sign to add it to your word notebook. When the page is narrower, for example with Zotero's sidebar open, the outline and the notes take turns, and on a very narrow page they open over the text. The buttons in the bottom corners always switch them.
- Practice the **whole paper**, one **detected section** (Alt + S), or your **PDF highlights**. Highlights can be filtered by color and can expand to the full sentence they sit in.
- Move between sentences with **Alt + ←/→**, click a nearby sentence, or search by clicking the sentence counter. **Alt + R** retries a sentence and **Alt + J** jumps.
- **Settings** has five pages: Typing, What you type, Speech, Words, and Sync and backup. On the Typing page you can ignore capital letters, accept missing spaces, or press Enter between sentences instead of advancing automatically.
- **What you type** starts with one choice: Everything, Skip data, or Words only. An example sentence shows what is left to type. Below it you can adjust each kind of text, such as numbers, figure references, equations, links, punctuation and brackets. **Rules** take any word, phrase or symbol you never want to type, such as MPa, or a regular expression between slashes, such as `/\d+ days?/`, and show what matches in your paper. Each rule has its own switch, and one for text in brackets, such as (by volume), is ready to turn on. You can also right-click a word in the paper and choose **Don’t type**.
- **Citation markers** such as [12], [3, 5–7] or (Smith et al., 2020) are hidden by default and skipped while you type, so they do not break your concentration. A citation that is part of the sentence, as in "shown in [12]", stays. Turn **Hide citation markers** off in **Settings → Typing** to see them again. Speech never reads citation markers, whatever this setting.
- **Color theme**: choose Slate, Graphite, Ivory, Sage or Plum in the **Reading layout** panel (the Aa button).
- **Light or dark**: the moon or sun button in the toolbar switches between light and dark. The **Reading layout** panel also has **System**, which is the default.
- **Reading layout**: the Aa button opens a panel beside your paper for text size, typeface, line, paragraph and sentence spacing, alignment, and text width. The paper changes as you adjust it. Start from a preset: **Compact**, **Comfortable** (the default), or **Like the paper**, which is serif and justified with sentences running on as paragraphs.
- **The line you are typing stays at one height**, a little above the middle of the page, and the paper moves up under it like in a typewriter. To let the line move down the page instead, open **Reading layout** (the Aa button) and set **Line you are typing** to **Moves down**.
- **Alt + F** turns on focus mode. Move the pointer to bring back the controls.
- Your place is saved. Reopen the same PDF through Type Papers to continue at the last accepted character. Whole paper, each section, and highlight sets keep separate bookmarks. Typed sentences are remembered by their content, so progress survives when a plugin update changes how the text is extracted.
- **Progress syncs between computers** through one Zotero note per paper, tagged *Type Papers Progress*. It is written when you pause, finish, or close the paper, and merged when you open it. Turn it off in **Settings → Sync and backup**.
- **Edit text** (Alt + E) lets you fix extraction problems or practice a selected range. **Full PDF text** shows everything, including sections the plugin filtered out. Edits apply only to the current tab.

#### Listen and take dictation

- By default, each sentence is read aloud once you start typing. You can turn this off, or have the first sentence play right away, in **Settings → Speech**. **Ctrl + Space** replays it, and **Esc** stops audio. With a natural voice, about the next half minute of speech is prepared while you type, and always at least two sentences, so a short sentence does not leave you waiting for the next one.
- **Alt + D** hides the sentence and the text ahead for dictation. Sentences you have typed in this attempt stay visible. Hover or press **Alt + H** to reveal the current word.
- **Read aloud** (the headphones button or **Alt + L**) reads the whole paper body aloud in the normal practice view, from the current sentence to the end. The sentence being spoken turns orange, and sentences already read turn light blue. If you are practicing a section or highlights, it switches to the whole paper first. Click any sentence to read from there. The player at the bottom has previous, pause, next, speed and stop; **Space** and **←/→** do the same. The page scrolls only when the spoken sentence leaves the comfortable part of the window. Typing, Esc or the headphones button stops it, and your typing position does not move. With a natural voice, about the next half minute of speech is prepared ahead, using a second copy of the voice in memory while reading on computers with at least four processor cores. Speed and voice are in **Settings → Speech** and also apply to single words.
- After finishing a passage, **Dictate this passage** starts a fresh dictation attempt of the same text.

#### Speak instead of typing

- Press **Alt + Enter** or the microphone button. Then start your computer's dictation (the microphone key on a Mac, **Win + H** on Windows).
- **One sentence** waits until you have said every word. **Keep going** follows you through the paper as you read, and never waits. Words you missed stay red, and the **missed** button takes you back to them.
- Words you say are marked as you go. A word turns red when a later word was heard first. In **One sentence**, say it again, alone or with the whole sentence, or type it into the field.
- Case, punctuation and hyphens do not count. Numbers, units, abbreviations and anything your skip rules fill in never hold you up.
- Turn on dictation (**Alt + D**) as well to hear a sentence and say it from memory.
- Spoken sentences do not change your typing progress, speed or accuracy. The words are checked, not your pronunciation.
- Type Papers never uses the microphone itself. Your system's dictation does, under its own privacy terms: Win + H sends your voice to Microsoft, and Mac settings show whether dictation runs on your device.
- **Voices.** Choose a system voice, or pick one of the optional **Kokoro natural voices** listed below them. The first Kokoro use downloads about 90 MB from Hugging Face. After that, speech runs offline on your computer. If the download fails, the system voice is used instead. On macOS, you can also download a Premium or Enhanced English voice under **System Settings → Accessibility → Spoken Content → System voice → Manage Voices**, then restart Zotero.

#### Look up and learn words

- Click a word or press **Alt + W** for offline English and Chinese definitions, pronunciation, and base forms from a built-in dictionary of about 400,000 entries (ECDICT). Some specialist terms are missing.
- Words you mistype are collected automatically. **Alt + M** opens your vocabulary for the whole library, with one shared review schedule per word. You can filter to the current PDF, review due cards, see source sentences, or copy the list as CSV.
- The **Words** tab (Alt + U) offers copying, spelling from English definitions, dictation, Chinese cues, cloze, self-test, and mixed practice in groups of seven.
- Right-click a word or sentence to add a word to your notebook or ignore it, translate, analyze the sentence, or start a cloze.

#### Word notebook (生词本)

The notebook button in the toolbar (**Alt + P**) opens one list of the words worth learning across your Zotero library. It has two sources.

- **Words you keep mistyping.** A word joins after three typing mistakes. Right-click a word and choose **Vocabulary → Add to word notebook** to add it at once.
- **Grey highlights.** Every grey highlight or underline of up to eight words becomes an entry, so you can mark collocations such as *at the expense of* as well as single words. Your annotation comment shows as a note.

Each entry shows the pronunciation and meanings from the offline dictionary, the sentence where you met it with the word marked, and a link back to the PDF page. Filter by source, search, sort, and review due words as context cloze cards. Mark words as mastered or hide them. Hiding never changes your Zotero highlights. The settings button opens **Settings → Words**, where you choose the mistake count and the highlight color, and the copy button copies the filtered list as tab-separated text for Anki or a spreadsheet.

#### Learn writing patterns

Choose **Writing practice** in the **More** menu (the three dots) of the practice tab, or open the **Review** workspace with **Alt + Y**. The workspace has five tabs.

- **Review** shows unfinished exercises, drafts, and due cards. Daily review mixes words, phrases, and sentences. Your daily goals, streak and this week's activity are in the **practice report** (click the time, speed and accuracy in the bottom bar, or press **Alt + B**).
- **Patterns** (Alt + A) finds academic expressions for 12 writing functions, such as research gaps, motivation, methods, and findings. Scan the current passage, selected items, the practice queue, or a whole collection. Filter by function or section, or search by phrase, paper, author, journal, or year. These are suggestions from local rules, so some sentences may be missed or misclassified.
- **Notebook** (Alt + N) keeps saved sentences, mistakes, and imitations, plus your current PDF highlights. Right-click a sentence or press **Alt + Z** to save it, then copy, dictate, or fill gaps on any selection.
- **Imitate** (Alt + I) gives you a template from a real sentence. Write your own version and compare the fixed expressions. Text in brackets is a placeholder. The comparison checks wording only, not grammar, meaning, or originality. Save it locally or as a Zotero note tagged *Type Papers Imitation*.
- **Words** (Alt + U) is described above.

Other writing tools:

- **Cloze** (Alt + C) hides a phrase, expression, or vocabulary word in the current sentence for you to fill in.
- **Collect pattern** (in Patterns) saves a phrase, optional template, and comment as a Zotero note tagged *Type Papers*, linked to the PDF (and its page, when known).
- **Review** (Alt + V) turns tagged notes into spaced-repetition cards. Rate each card **Again** (10 minutes), **Hard**, **Good**, or **Easy** (1, 2, or 4 days the first time, longer after that, up to a year). **Extra practice** does not change the schedule.
- **Weekly summary** (Alt + G) shows seven days of completed sentences, active typing time, accuracy, cloze answers, and reviews.

#### Track progress across papers

- Click the time, speed and accuracy in the bottom bar, or press **Alt + B**, to open the practice report. It compares your speed and accuracy with your last attempt at the passage, or with your previous six days. Below are today's goals, charts of the last seven days (point at a day for its details), the words you missed, sentences to revisit, and your finished attempts. Finishing a passage records one attempt, and dictation attempts are compared only with earlier dictation attempts.
- **Alt + Q** builds a reading queue from selected items or a collection. You can ask for the same section in every paper. Papers without a matching heading fall back to the whole text. Use **Next paper** in the report to move on.

#### Translate (optional, online)

**Alt + T** translates the current sentence into Simplified Chinese or another language you choose, either once or for every sentence as you practice. This uses the MyMemory service, which receives the sentence and may log it. Do not use it for confidential text. All other features work offline.

</details>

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
| Alt + X | Sentence notes on/off |
| Alt + F | Focus mode |
| Ctrl + Space | Replay sentence |
| Alt + L | Read aloud from here |
| Alt + D | Dictation on/off |
| Alt + Enter | Speak instead of typing |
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
- Bookmarks, vocabulary, review schedules, and settings are stored in Zotero preferences. Larger learning data is stored in `typepapers-{libraryID}.json` (with a `.bak` copy) in your Zotero profile. These files can contain sentences from your papers and your typed answers. Automatic mistake collection can be turned off in **Settings → Words**.
- Local data does not sync between computers. Notes you save to Zotero do sync, following your library's settings. The *Type Papers Progress* note holds sentence fingerprints (short codes, not the text), the number of sentences typed, and where you stopped.
- **Back up or move your data** in **Settings → Sync and backup**. **Export…** saves everything to one JSON file. **Restore…** replaces all Type Papers data on this computer, after first saving the current data as `typepapers-before-restore-{time}.json`. Progress is matched by Zotero item key and library, so restore into a profile that syncs the same libraries.
- Upgrading over earlier versions keeps your data, because the plugin ID has not changed.

## Known limitations

- PDF text extraction is heuristic. Reading order, headings, equations, tables, captions, and citations can confuse it, and some real text may be dropped. Use **Edit text** to correct a passage.
- Scanned PDFs need OCR first, or you can paste the text into the editor.
- Pattern detection and sentence analysis use local rules and can miss or misclassify sentences.
- Tested with Zotero 10.0.11 on Windows and Linux, and with Zotero 11.0 on Linux.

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

## Support Type Papers

<div align="center">

Type Papers is free and open source. If it helps your writing, you can buy me a coffee.<br>
如果 Type Papers 对你的写作有帮助，欢迎请我喝杯咖啡 ☕

<a href="https://ko-fi.com/jpzhu"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/support/kofi-dark.png"><img src="docs/images/support/kofi-light.png" width="250" alt="Buy me a coffee on Ko-fi"></picture></a>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/support/wechat-dark.png"><img src="docs/images/support/wechat-light.png" width="250" alt="WeChat Pay QR code (微信支付)"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/support/alipay-dark.png"><img src="docs/images/support/alipay-light.png" width="250" alt="Alipay QR code (支付宝)"></picture>

No money needed to help: [star the project](https://github.com/Dagwbl/typepapers), [report a bug or share an idea](https://github.com/Dagwbl/typepapers/issues), or tell a labmate.

</div>

## Credits and license

Type Papers is licensed under GPL-3.0. It adapts components from [TypeWords](https://github.com/zyronon/TypeWords) and includes ECDICT, Kokoro.js, and other open-source work. See `addon/NOTICE.txt` and `addon/licenses/` for details.
