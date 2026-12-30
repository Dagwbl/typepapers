# Type Papers guide

Every feature and setting. For installation and a quick tour, see the [README](../README.md).

- [Open a paper](#open-a-paper)
- [Type the paper](#type-the-paper)
- [Type from memory](#type-from-memory)
- [Listen and take dictation](#listen-and-take-dictation)
- [Speak instead of typing](#speak-instead-of-typing)
- [Look up and learn words](#look-up-and-learn-words)
- [Word notebook](#word-notebook)
- [Check your reading](#check-your-reading)
- [Learn writing patterns](#learn-writing-patterns)
- [Track progress across papers](#track-progress-across-papers)
- [Translate](#translate-optional-online)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Your data](#your-data)
- [Known limitations](#known-limitations)

**Mac keyboards** — The examples below use Windows and Linux defaults. On Mac, use Control for Alt-letter commands, ⌘← / ⌘→ for navigation, ⌘↩ for replay and ⌥↩ for Speak. See [Keyboard shortcuts](#keyboard-shortcuts) for both platforms and customization.

## Open a paper

- **Right sidebar:** click the **T** icon, then **Start** or **Continue**. The section also shows your progress, today's minutes, the last seven days, and the paper's words with their meanings. Point at a word to hear it, show it in the PDF, or mark it as known.
- **PDF, EPUB or saved webpage reader:** click the keyboard button next to **Aa** in the toolbar, or right-click the page and choose **Practice This Paper** or **Practice Highlights**.
- **Library:** right-click a paper and choose **Type Papers**. Select several papers to practice them as a queue, or right-click a collection and choose **Practice Collection in Type Papers**.

In the library, Type Papers uses the item's best supported PDF, EPUB, TXT, Markdown or local HTML attachment. If the wrong file opens, select the attachment itself. EPUB practice follows the book’s spine order and uses chapter headings; Markdown and HTML use their semantic headings. TXT and Markdown should be UTF-8. A webpage needs a local HTML snapshot, not just a URL. HTML practice parses local content without loading scripts, images or network resources. Exact reader locations are not currently supported for EPUB, TXT, Markdown or HTML.

## Type the paper

- The whole paper loads at once and is shown under its headings, **one sentence per line**, with a blank line between paragraphs. Sentence numbers sit in the margin, and sentences you have typed turn black with a check. The text still ahead is light gray and readable, without underlines; mistakes stay red. Underlines are used only when words are hidden. The **outline** on the left (Alt + O) uses PDF bookmarks or EPUB, Markdown and HTML chapter headings when available. It shows how many sentences of each section you have typed, and you can click a section to jump there.
- The **More** menu (the three dots) lists the tools you need less often, with their names and shortcuts.
- The buttons in the bottom corners show or hide the outline and the sentence notes. In the middle, **‹ 12 / 386 ›** moves between sentences, and the forward arrow lights up when a finished sentence is waiting for you. Next to it are the buttons to hear the sentence, read every sentence aloud as you start it, retry, translate, hide the text, and speak instead of typing.
- **Sentence notes** on the right (Alt + X) show the progress and time left in the section, the sentence's writing pattern, and its less common words with pronunciation and meaning from the offline dictionary. Click a word for its full entry, or the plus sign to add it to your word notebook. When the page is narrower, for example with Zotero's sidebar open, the outline and the notes take turns, and on a very narrow page they open over the text. The buttons in the bottom corners always switch them.
- Practice the **whole paper**, one **detected section** (Alt + S), or your **PDF highlights**. Highlights can be filtered by color and can expand to the full sentence they sit in.
- Move between sentences with **Alt + ←/→**, click a nearby sentence, or search by clicking the sentence counter. **Alt + R** retries a sentence and **Alt + J** jumps.
- While the passage has focus, **Tab** skips the unfinished word and its punctuation. If the caret is on a space, Tab skips the next word. **Shift + Tab** returns to the nearest earlier word start so you can retype from there. At the start of the sentence, Shift + Tab moves focus out of the passage. Both bindings can be changed in **Settings → Shortcuts**.
- **Settings** has seven pages: Typing, Filter, Speech, Words, Shortcuts, Sync and backup, and About. On the Typing page you can ignore capital letters, accept missing spaces, or press Enter between sentences instead of advancing automatically.
- **Filter** starts with one choice: Everything, Skip data, or Words only. An example sentence shows what is left to type. Below it you can adjust each kind of text, such as numbers, figure references, equations, links, punctuation and brackets. **Rules** take any word, phrase or symbol you never want to type, such as MPa, or a regular expression between slashes, such as `/\d+ days?/`, and show what matches in your paper. Turn on **Skip dialogue speaker labels** under **Filled in for you** to highlight and automatically fill uppercase dialogue roles and names (for example, MAN: or MRS. WILLIAMS:). Sentence playback and Read Aloud skip these labels. Speakers get colors in order of first appearance, following Zotero’s annotation toolbar from left to right (yellow, red, green, blue, purple, magenta, orange, gray). The colors repeat after eight speakers and stay consistent when you change themes. It is off by default because it uses a heuristic. Each rule has its own switch, and one for text in brackets, such as (by volume), is ready to turn on. You can also right-click a word in the paper and choose **Don’t type**.
- **Citation markers** such as [12], [3, 5–7] or (Smith et al., 2020) are hidden by default and skipped while you type, so they do not break your concentration. A citation that is part of the sentence, as in "shown in [12]", stays. Turn **Hide citation markers** off in **Settings → Typing** to see them again. Speech never reads citation markers, whatever this setting.
- **Color theme**: Zotero is the default and matches Zotero’s own window, light or dark. In the **Custom layout** panel (the Aa button) you can also choose [Flexoki](https://stephango.com/flexoki) (ink on warm paper), [Solarized](https://ethanschoonover.com/solarized/) (cream or deep teal), [Everforest](https://github.com/sainnhe/everforest) (soft green), [Nord](https://www.nordtheme.com) (cool blue-gray) or [Rosé Pine](https://rosepinetheme.com) (muted mauve).
- **Main color**: the caret, the current section and the buttons share one color. Keep the theme’s color, pick another one, or choose your own with the hue slider or a color code, such as #3b63bd. Type Papers makes it a little darker or lighter where that is needed to stay readable.
- **Light or dark**: the moon or sun button in the toolbar switches between light and dark. The **Custom layout** panel also has **System**, which is the default.
- **Custom layout**: the Aa button opens a panel beside your paper for text size, typeface, line, paragraph and sentence spacing, alignment, and text width. The paper changes as you adjust it. Start from a preset: **Compact**, **Comfortable** (the default), or **Like the paper**, which is serif and justified with sentences running on as paragraphs.
- **The line you are typing stays at one height**, a little above the middle of the page, and the paper moves up under it like in a typewriter. To let the line move down the page instead, open **Custom layout** (the Aa button) and set **Line you are typing** to **Moves down**.
- **Alt + F** turns on focus mode. Move the pointer to bring back the controls.
- Your place is saved. Reopen the same attachment through Type Papers to continue at the last accepted character. Whole paper, each section, and highlight sets keep separate bookmarks. Typed sentences are remembered by their content, so progress survives when a plugin update changes how the text is extracted.
- **Progress syncs between computers** through one Zotero note per paper, tagged *Type Papers Progress*. It is written when you pause, finish, or close the paper, and merged when you open it. Turn it off in **Settings → Sync and backup**.
- **Edit text** (Alt + E) lets you fix extraction problems or practice a selected range. **Full document text** shows everything, including sections the plugin filtered out. Edits apply only to the current tab.

## Type from memory

Copying text you can see teaches little. Recalling it teaches more. Rest on the eye button in the bottom bar and choose:

- **Type from memory** hides the next words as soon as you start typing. You read ahead, hold them in mind and type them. Each time you finish a word, one more disappears. The slider sets how many are hidden, from one word to the rest of the sentence. Start with 2, and move it up when that feels easy.
- **Dictation** never shows the text. You type what you hear.

A click on the button, or **Alt + D**, switches the way you chose last on and off.

- Forgot a word? Press **Tab**. In Dictation and Memory the skipped part is highlighted and counts as missed. In normal typing, skipping adds no errors. A Space in the wrong place is marked as a mistake and advances when **Stop at a wrong key** is off. To skip the rest of a hidden word with Space instead, enable **Settings → Typing → Space skips unfinished hidden words**. Only want a hint? **Alt + H** shows the current word, and so does pointing at it.
- Mistakes highlight the key you pressed while you type the sentence. After you move on, the highlight stays on the original character. If your word is too long, the extra letters are left out until you press Space.
- Words you forget here are not added to the word notebook, because forgetting is not misspelling.
- With **Speak** on, the text hides once you have said the first word.

## Listen and take dictation

<img src="images/read-aloud.gif" width="860" alt="Read aloud: the sentence being spoken is blue, and the highlight moves down the paper">

- By default, each sentence is read aloud once you start typing. You can turn this off, or have the first sentence play right away, in **Settings → Speech**. **Ctrl + Space** replays it, and **Esc** stops audio. With a natural voice, about the next half minute of speech is prepared while you type, and always at least two sentences, so a short sentence does not leave you waiting for the next one.
- **Dictation**, behind the eye button in the bottom bar, replaces hidden words across the displayed passage with individual underlines and reads the current sentence to you. Sentences completed in this attempt and automatically filled words stay visible without underlines. Hover or press **Alt + H** to reveal the current word.
- **Read aloud** (the headphones button or **Alt + L**) reads the whole paper body aloud in the normal practice view, from the current sentence to the end. The sentence being spoken takes the main color, and sentences already read turn black. If you are practicing a section or highlights, it switches to the whole paper first. Click any sentence to read from there. The player at the bottom has previous, pause, next, speed and stop; **Space** and **←/→** do the same. The page scrolls only when the spoken sentence leaves the comfortable part of the window. Typing, Esc or the headphones button stops it, and your typing position does not move. With a natural voice, about the next half minute of speech is prepared ahead, using a second copy of the voice in memory while reading on computers with at least four processor cores. Speed and voice are in **Settings → Speech** and also apply to words and phrases, unless you choose Youdao for them.
- **Voices.** System voices can sound robotic. The first time one has read to you, a small card offers a natural voice. **Listen** plays a short sample without downloading anything. **Use this voice** downloads the voice while you keep practicing, and it takes over when it is ready. If you close the card, it does not come back. You can choose from all the optional **Kokoro natural voices** and your system voices in **Settings → Speech** at any time. The first Kokoro use downloads about 90 MB from Hugging Face. After that, speech runs offline on your computer. During the download, the system voice keeps reading. It also steps in if the download fails, or if your computer needs more than about 8 seconds to prepare a sentence. On macOS, you can also download a Premium or Enhanced English voice under **System Settings → Accessibility → Spoken Content → System voice → Manage Voices**, then restart Zotero.
- **Hearing words.** A word is read aloud when you look it up, choose it in the word notebook, or open its entry in the Zotero sidebar. Turn this off with **Pronounce words when I open them** in **Settings → Speech**.
- **Voice for words and phrases.** In **Settings → Speech**, you can have words and phrases of up to five words pronounced by Youdao Dictionary, with a US or UK accent. This is off by default and works online: Youdao receives each word or phrase you play and sets a cookie that can recognize repeat visits. Sentences are never sent. Youdao has common phrases such as "in terms of", but not many technical ones. If it has no recording or cannot be reached, your usual voice is used. The choice also applies in the word notebook, the review cards and the Zotero sidebar.
- After finishing a passage, **Dictate this passage** starts a fresh dictation attempt of the same text.

## Speak instead of typing

<img src="images/speak.gif" width="860" alt="Speaking three sentences: the words turn black as they are heard, and one misheard word stays red">

- Press **Alt + Enter** or the microphone button. Then just talk. The microphone button is highlighted while it listens. Press it again to go back to typing.
- Choose what listens with the gear in the Speak bar, or under **Settings → Speech → Listen with**. Mac starts with **System**, and other platforms start with **Moonshine**.
- **Moonshine** and **TinyASR** both recognize English offline after a one-time download. Moonshine (about 80 MB) uses the words on the page to help with technical terms. TinyASR (about 36 MB) is experimental. Only the model you choose downloads, and a finished download is kept when you switch. To share feedback, [open an issue](https://github.com/Dagwbl/typepapers/issues) with the model name, your operating system, and what it missed. No recording is needed.
- With either offline model, no other window appears. The microphone button fills softly as you speak. The microphone turns off when you leave Speak or after three minutes without speech. Press the button to listen again.
- **On Windows:** if Windows blocks the microphone, Type Papers shows a button that opens the right page of Windows settings: turn on **Let desktop apps access your microphone**. If your Windows computer is slow, or you do not want the download, choose **System**. Windows then shows its own window while it listens, and sends your voice to Microsoft.
- **On a Mac:** System starts and stops the Mac's own dictation with the microphone button. The first time, your Mac may ask whether to turn on Dictation. It ends by itself after a silence; press the button to go on. For either offline model, Zotero is not allowed to use the microphone, so Type Papers has macOS make a small helper app, also called **Type Papers**, in your Zotero profile. The first time, your Mac asks whether it may use the microphone: click **Allow**. If you clicked **Don't Allow**, Type Papers shows a button that opens the right page of System Settings.
- Read one sentence after another. Type Papers follows you and never waits for a wrong word: it goes on when you start the next sentence, or when you pause at the end. Words you missed stay highlighted. The red number beside the word count shows how many sentences are saved for review. Click it to say them again.
- Turn on **Repeat** (跟读), or press the sound wave button in the bottom bar, to hear each sentence first and then say it. It does not listen while it reads. When you have said the sentence, it reads the next one. If dictation returns at least three times as many words as the prompt, with a minimum of six words, and still has no match, Repeat moves on after a pause. It saves the sentence as **Not caught** for review without counting it as completed. Press **Ctrl + Space** to hear the sentence again.
- Each sentence earns stars, as in a match-three game: three when every word was heard, two from 90%, one from 70%. Sentences in a row with a star build a combo, and the praise grows with it: Good, Great, Excellent, Amazing, Unbelievable. They stand at the left of the bottom bar; point at them to see your best combo in this passage.
- Words you say are marked as you go. A missed word gets a tinted background when a later word is heard first. You can say it again before you go on, alone or with the whole sentence, or press **Alt + R** to start the sentence again.
- Case, punctuation and hyphens do not count. Numbers, units, abbreviations and anything your skip rules fill in never hold you up.
- Choose dictation behind the eye button as well to hear a sentence without seeing it, and say it from memory.
- Spoken sentences do not change your typing progress, speed or accuracy. The words are checked, not your pronunciation.
- With Moonshine or TinyASR, your voice is recognized on your computer and never sent anywhere. On a Mac, the sound is kept in a private temporary file while Speak listens, and deleted when it stops. The Mac's own dictation follows Apple's privacy terms.

## Look up and learn words

- Click a word or press **Alt + W** for offline English and Chinese definitions, pronunciation, and base forms from a dictionary of about 400,000 entries (ECDICT). The 52,000 most common are built in, and the rest download once in the background (about 14 MB) the first time you practice. Some specialist terms are missing.
- Words you mistype or miss in Speak are counted automatically, and the word notebook (**Alt + P** or **Alt + M**) is the one list of words to learn. Words with fewer mistakes than the threshold wait under **Not added yet** in the notebook's status menu, where you can add one by hand. Today's review and the **Words** tab practice the notebook's words.
- **How words are practiced.** Like Anki and Eudic, you never type a word while it is on screen. The card follows why the word is in your notebook and how well you know it:
  - **New word:** the word in your sentence from the paper, read aloud. Choose **Don't know**, **Not sure** or **Know it** (keys 1, 2, 3), then read the meaning, phonetics and your highlight comment. If you knew it but the meaning surprises you, choose **I was wrong**.
  - **Meaning:** the word in its sentence. Recall what it means, press **Space** to flip, then rate yourself.
  - **Fill the blank:** after two good reviews in a row, the sentence comes with a blank and the Chinese meaning, and you type the word. Without a sentence, you type it from the Chinese meaning.
  - **Hear and spell:** words that are only in the notebook because you mistyped them. You hear the word and type it, with nothing on screen to copy.
  - **Say it:** words Speak kept missing (see below).
- A word you type or say right moves to the next card by itself, rated **Good**. Press **U** to undo.
- In review, rate each card **Again**, **Hard**, **Good** or **Easy** (keys 1 to 4; **Space** takes the highlighted one). Each button shows when the word comes back. A card you miss returns before the session ends, up to twice, and the session ends with how many you remembered and how many to see again.
- Beside the word, the speaker reads it again and the microphone lets you say it: the card tells you whether it heard the word.
- Under each card: the paper's title opens the PDF at the word, **Undo** (U or Ctrl + Z) brings back the last card and its old review date, **Mastered** takes the word out of your reviews, and **Remove** hides it from the notebook (it stays under **Hidden**). Both can be undone.
- **Card options** (the sliders button on a card, or **Settings → Words → Word cards**), as in Anki:
  - **Front of the card:** *Word* (see the word, recall its meaning), *Meaning* (see the meaning and the sentence with a gap, recall the word), or *Both*, alternating.
  - **Once you know a word:** *Type it* into the blank, or *Flip and rate* only.
  - **Sentence on the front:** *Show*, *Tap to show* (click it or press **S**, like an Anki hint), or *Hide*. The back always shows it.
  - **Meaning:** Chinese and English, Chinese only, or English only.
  - **New words a day** (20 by default). Words you have already seen are never held back.
- **Skip until tomorrow** (the calendar button) moves a word to tomorrow without changing its schedule, like Anki's Bury.
- The **Words** tab (Alt + U) practices any notebook words with the same cards, without changing review dates.
- Right-click a word or sentence to add a word to your notebook or ignore it, translate, analyze the sentence, or start a cloze.

## Word notebook

<img src="images/word-notebook.gif" width="860" alt="The word notebook with meanings and source sentences, then a review card that asks you to type a word">

The notebook button in the toolbar (**Alt + P**) opens one list of the words worth learning across your Zotero library. It has two sources.

- **Words you keep mistyping.** A word joins after you mistype it on three different occasions. A slip counts once per attempt at a sentence, however many letters it turns red, and text that arrives several letters at once (dictation, an input method or a paste) never counts. Right-click a word and choose **Vocabulary → Add to word notebook** to add it at once.
- **Words you keep missing in Speak.** A word that Speak does not hear on three different occasions joins as *misspoken*. Speech recognition also mishears words that were said well, so one miss is not enough. When one comes up for review you get a **Say it** card: hear the word, click the microphone and say it. The card passes as soon as the word is heard.
- **Grey highlights.** Every grey highlight or underline of up to eight words becomes an entry, so you can mark collocations such as *at the expense of* as well as single words. Your annotation comment shows as a note.

Each entry shows the pronunciation and meanings from the offline dictionary, the sentence where you met it with the word marked, and a link back to the PDF page. Filter by source, search, sort, and review due words as context cloze cards. Mark words as mastered or hide them. Hiding never changes your Zotero highlights. The settings button opens **Settings → Words**, where you choose the mistake count and the highlight color, and the copy button copies the filtered list as tab-separated text for Anki or a spreadsheet.

## Check your reading

Press **Alt + C**, or choose **Check your reading** in the **More** menu (the three dots), to find out whether you understood a section and not only its words.

1. **Read.** The section you are in is shown as plain paragraphs. A section longer than about 450 words is divided into parts of about 300 words. Choose another part in the list at the top.
2. **Main point.** The text is hidden, also behind the window. Write its main point in one or two sentences. **Read it again** brings the text back.
3. **Compare.** The text returns beside your answer. Correct your answer if you need to, then judge what you remembered: **Got it**, **Partly** or **Missed it** (keys 1, 2, 3).

You are the judge: Type Papers does not check whether your answer is right. It keeps your first answer, the corrected one and your judgement. The next time you check the same part, your earlier answers are shown after you have written the new one. An unfinished answer is kept until you come back.

## Learn writing patterns

Choose **Writing practice** in the **More** menu (the three dots) of the practice tab, or open the **Review** workspace with **Alt + Y**.

### Practice one pattern

Good papers reuse the same sentence frames: *While [A] improves [B], it comes at the cost of [C].* Press **Alt + I** when you like a sentence, also right after you have typed it, and make its frame your own in three short steps.

1. **Pattern.** Type Papers suggests which words belong to the frame and turns the ideas into blanks. Click a word to change that. Below, the pattern is filled with playful ideas, such as *these sleepy penguins often come at the expense of free coffee*, and the dice give you other ones. **Enter** saves the pattern, and **Save for later** saves it and takes you back to the paper.
2. **Rebuild.** Only the playful ideas are left. Fill in the words that connect them, or click **Say it** and say the whole sentence. **First letters** gives you a hint.
3. **Your sentence.** Type your own ideas in the blanks. A blank you leave alone keeps its playful idea. **Edit the whole sentence** lets you change every word, and **Say it** writes down what you say; small labels then show which pattern words you have used. Save the sentence with the pattern or also as a Zotero note tagged *Type Papers Imitation*.

Blanks that do not hold a thing, such as *was measured*, keep the paper's own words. Only the pattern words are checked, not grammar or meaning. Speaking uses the same microphone and speech model as [Speak](#speak-instead-of-typing), and **Alt + Enter** turns it on and off. All saved patterns, with the sentences you wrote, are under **Patterns** in the workspace, where **Practice** starts any of them again.

### Patterns come back

A saved pattern returns two days later. **Review** (Alt + Y) then shows it among the due cards. Rebuild it from memory and use it in a **new** sentence. Your earlier sentences stay hidden until you save, and a sentence you wrote before is not accepted.

Your first try at rebuilding decides the next date, with the same schedule as words. All parts right brings the pattern back after a growing number of days. **First letters** or a missed part shortens the wait, and a pattern you mostly forgot returns the next day. Each pattern in the list shows when it comes back. Practicing it earlier does not change its date.

### Check your grammar

When you save your sentence in step 3 of a pattern, Type Papers can check its grammar. The first time, click **Download** below your sentence (96 MB, once). After that it works offline, and your sentences stay on your computer.

If the check finds something, you see the changes in your sentence. Click a change to leave it out, then choose **Save with changes**, or **Save mine** to keep your own version. It only suggests small words and other forms of your own words, so it never swaps a technical term or a number. It misses some mistakes and sometimes changes a sentence that was already right, so read each change.

### Practice a talk

Choose **Practice a talk** in the **More** menu, or the **Talk** tab of the workspace. It prepares you for a group meeting or a conference in your own words.

1. **Script.** Write what you want to say in short sentences. Each sentence becomes one point. Sentences you wrote, with or without a pattern, can be added with a click.
2. **Cue words.** Two or three words of each point stay as reminders. Type Papers suggests them, and a click on a word changes them.
3. **Talk.** Give the talk three times, in 3, 2 and 1 minutes, or in 6, 4 and 2 for a longer script. You see only the cue words and the clock. Afterwards you see your time, your words a minute, how often you paused for more than two seconds, and which points you mentioned.

A point counts as mentioned when at least one of its cue words was heard, so you are free to use other words around it. Points that were not heard show the sentence from your script. The results of earlier rounds are listed below. Your talks are saved on this computer, and your voice is not recorded. With the dictation of Windows or macOS instead of the plugin's own listening, long pauses are not measured.

### The workspace

The workspace has five tabs.

- **Review** shows unfinished exercises, drafts, due cards, and due patterns. Daily review mixes words, phrases, and sentences. Your daily goals, streak and this week's activity are in the **practice report** (click the time, speed and accuracy in the bottom bar, or press **Alt + B**).
- **Patterns** lists your own patterns with the sentences you wrote for them, and any sentences you wrote without one in version 1.5.0. Below, it finds academic expressions for 12 writing functions, such as research gaps, motivation, methods, and findings. Scan the current passage, selected items, the practice queue, or a whole collection. Filter by function or section, or search by phrase, paper, author, journal, or year. These are suggestions from local rules, so some sentences may be missed or misclassified.
- **Talk** is described above.
- **Notebook** (Alt + N) keeps saved sentences and mistakes, plus your current PDF highlights. Right-click a sentence or press **Alt + Z** to save it, then copy, dictate, or fill gaps on any selection.
- **Words** (Alt + U) is described above.

Other writing tools:

- **Cloze** (**Current sentence** in Writing practice, or right-click a sentence) hides a phrase, expression, or vocabulary word in the current sentence for you to fill in.
- **Collect pattern** (in Patterns) saves a phrase, optional template, and comment as a Zotero note tagged *Type Papers*, linked to the PDF (and its page, when known).
- **Review** (Alt + V) turns tagged notes into spaced-repetition cards. Rate each card **Again** (10 minutes), **Hard**, **Good**, or **Easy** (1, 2, or 4 days the first time, longer after that, up to a year). **Extra practice** does not change the schedule.
- **Learning statistics** (Alt + G) shows seven days of completed sentences, active typing time, accuracy, cloze answers, and reviews.

## Track progress across papers

- Click the time, speed and accuracy in the bottom bar, or press **Alt + B**, to open the practice report. It opens with three numbers from the last seven days, across all your papers, next to the week before:
  - **Patterns used:** different patterns you wrote a new sentence with.
  - **Words remembered:** words you got right in a review, out of all the words you had met before and reviewed.
  - **Caught on first hearing:** words you typed right in dictation before the sentence was played again. A word you revealed or typed wrong is not counted as caught, and a typing slip cannot be told from a word you misheard.
- Below them in the report are today's goals, the words you missed and sentences to revisit. Typing speed, accuracy and their charts come after that (point at a day for its details), compared with your last attempt at the passage or with your previous six days, and then your finished attempts. Finishing a passage records one attempt, and dictation attempts are compared only with earlier dictation attempts.
- **Alt + Q** builds a reading queue from selected items or a collection. You can ask for the same section in every paper. Papers without a matching heading fall back to the whole text. Use **Next paper** in the report to move on.

## Translate (optional, online)

**Alt + T**, or the translation button in the bottom bar, shows the translation under the sentence you are typing. It follows you from sentence to sentence until you press again. Rest the pointer on the button to choose **Current** or **All**, which also switches it on, and the language (Simplified Chinese at first). To translate only a word, a selection or another sentence, right-click it.

This uses the MyMemory service, so Type Papers asks you once before it sends anything. It then sends the current sentence and the next one, or with **All** those on screen and just below. MyMemory may log them, and its free daily limit covers a few pages, not a whole paper. Do not use it for confidential text. Apart from the optional Youdao pronunciation of words and phrases, all other features work offline.

## Keyboard shortcuts

Open **Settings → Shortcuts** or choose **More → Keyboard shortcuts → Customize shortcuts**. Select a command and press the new combination. Delete clears the binding and Esc cancels recording. Use the curved arrow to reset one command or **Reset all** to restore this platform’s defaults. Changes save automatically. If a key is already assigned, clear it first.

On macOS, ⌃ means Control, ⌘ Command, ⌥ Option, ⇧ Shift and ↩ Return. Option alone with a letter remains available for typing accents and symbols. On all platforms, Esc and the Read Aloud transport keys (Space and the left and right arrows) stay fixed.

| Mac | Windows and Linux | Action |
| --- | --- | --- |
| ⌃K | Alt + K | Show all shortcuts |
| ⌘← / ⌘→ | Alt + ← / Alt + → | Previous / next sentence |
| ⌃R | Alt + R | Retry sentence |
| ⌃J | Alt + J | Jump to sentence |
| ⌃E | Alt + E | Edit text |
| ⌃S | Alt + S | Choose what to practice (paper, section, highlights) |
| ⌃O | Alt + O | Outline on/off |
| ⌃X | Alt + X | Sentence notes on/off |
| ⌃F | Alt + F | Focus mode |
| ⌘↩ | Ctrl + Space | Replay sentence |
| ⌃L | Alt + L | Read aloud from here |
| Tab | Tab | Skip a word in Type, Dictation or Memory |
| Shift + Tab | Shift + Tab | Go back to retype a word |
| ⌃D | Alt + D | Hide or show the text |
| Space | Space | Enter a space between words |
| ⌥↩ | Alt + Enter | Speak instead of typing |
| ⌃H | Alt + H | Reveal current word |
| ⌃W | Alt + W | Look up word |
| ⌃T | Alt + T | Translation |
| ⌃M | Alt + M | Word notebook |
| ⌃B | Alt + B | Practice report |
| ⌃Q | Alt + Q | Paper queue |
| ⌃Y | Alt + Y | Review workspace |
| ⌃A | Alt + A | Patterns |
| ⌃N | Alt + N | Notebook |
| ⌃Z | Alt + Z | Save sentence to Notebook |
| ⌃I | Alt + I | Practice the pattern of this sentence |
| ⌃U | Alt + U | Words |
| ⌃C | Alt + C | Check your reading |
| ⌃P | Alt + P | Word notebook |
| ⌃V | Alt + V | Review cards |
| ⌃G | Alt + G | Learning statistics |
| Esc | Esc | Close lookup, stop audio, or leave focus mode |

Your operating system's own shortcuts may take priority.

## Your data

- Type Papers does not upload your practice history. The plugin itself only goes online for the optional MyMemory translation, the optional Youdao pronunciation of words and phrases, and the one-time downloads of the Kokoro voice and the speech model (both from Hugging Face). The optional Enpuz shortcut in the right-click menu copies a sentence and opens enpuz.com in your browser. Pasting it there is up to you.
- Bookmarks, vocabulary, review schedules, and settings are stored in Zotero preferences. Larger learning data is stored in `typepapers-{libraryID}.json` (with a `.bak` copy) in your Zotero profile. These files can contain sentences from your papers and your typed answers. Automatic mistake collection can be turned off in **Settings → Words**.
- Local data does not sync between computers. Notes you save to Zotero do sync, following your library's settings. The *Type Papers Progress* note holds sentence fingerprints (short codes, not the text), the number of sentences typed, and where you stopped.
- **Back up or move your data** in **Settings → Sync and backup**. **Export…** saves everything to one JSON file. **Restore…** replaces all Type Papers data on this computer, after first saving the current data as `typepapers-before-restore-{time}.json`. Progress is matched by Zotero item key and library, so restore into a profile that syncs the same libraries.
- Upgrading over earlier versions keeps your data, because the plugin ID has not changed.

## Known limitations

- PDF text extraction is heuristic. Reading order, headings, equations, tables, captions, and citations can confuse it, and some real text may be dropped. Use **Edit text** to correct a passage.
- Scanned PDFs need OCR first, or you can paste the text into the editor. EPUBs must be DRM-free and contain readable XHTML text; image-only EPUBs are not OCRed.
- Pattern detection and sentence analysis use local rules and can miss or misclassify sentences.
- Tested with Zotero 10.0.11 on Windows and Linux, and with Zotero 11.0 on Linux and Mac.
