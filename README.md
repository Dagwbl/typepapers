<div align="center">

<img src="docs/images/icon.svg" width="72" height="72" alt="Type Papers icon">

# Type Papers

**Learn academic writing by typing out the papers you already read.**

A free plugin for Zotero 10 and 11 that turns any PDF into sentence-by-sentence typing practice.

[![Latest release](https://img.shields.io/github/v/release/Dagwbl/typepapers?label=release&color=4166de)](https://github.com/Dagwbl/typepapers/releases/latest)
[![Build](https://img.shields.io/github/actions/workflow/status/Dagwbl/typepapers/build.yml?branch=main&label=build)](https://github.com/Dagwbl/typepapers/actions/workflows/build.yml)
[![Zotero 10 and 11](https://img.shields.io/badge/Zotero-10%20%7C%2011-cc2936)](https://www.zotero.org/)
[![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-blue)](LICENSE)

[Install](#install) · [Start](#start-typing) · [Features](#features) · [Guide](docs/guide.md) · [Support](#support-type-papers)

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/typing-dark.gif">
  <img src="docs/images/typing-light.gif" width="860" alt="Typing a paper in Type Papers: typed letters turn green, a wrong letter stays red, and the next sentence starts when one is finished. The outline is on the left and the sentence's words are on the right">
</picture>

</div>

Reading a good paper shows you what strong academic writing looks like. Typing it out makes you notice how it is built: the verbs, the hedges, the transitions, the way a gap is stated.

## Install

1. Download **Type-Papers.xpi** from the [latest release](https://github.com/Dagwbl/typepapers/releases/latest). In Firefox, right-click the link and choose **Save Link As…**.
2. In Zotero, open **Tools → Plugins**.
3. Click the gear, choose **Install Plugin From File…**, and select the file.

Zotero offers later versions as updates.

## Start typing

Select or open a paper, click the **T** icon in Zotero's right sidebar, and press **Start**.

<img src="docs/images/start-in-zotero.gif" width="860" alt="In Zotero, a click on Start in the Type Papers section of the right sidebar opens the paper for practice, and the first words are typed">

You can also click the keyboard button in the PDF reader's toolbar, or right-click a paper in your library and choose **Type Papers**.

Type the highlighted sentence. A wrong letter stays in red and you keep going, or press Backspace to fix it. Your place is saved, so you can stop at any time.

## Features

- **The whole paper, in order.** Text appears under the paper's own headings, with progress for each section. You can also practice one section or only your highlights.
- **Type only what matters.** Citations, numbers, equations and links are filled in for you. You choose what to skip, and can add your own rules.
- **Words explained as you type.** An offline dictionary shows pronunciation with English and Chinese meanings.
- **Writing patterns.** Find common academic phrases by purpose, such as stating a gap or reporting a result, then imitate and review them.
- **Dictation and translation.** Hide the text and type what you hear, or translate a sentence.
- **Progress on every computer.** Your place in each paper syncs through Zotero.
- **Easy on the eyes.** Five quiet color themes, light and dark, with adjustable text and spacing.

### Listen to the paper

Press **Alt + L** to hear the paper from the current sentence, with a system voice or a natural voice that runs offline after one download.

<img src="docs/images/read-aloud.gif" width="860" alt="Read aloud: the sentence being spoken is orange, and the highlight moves down the paper">

### Say it instead of typing

Press **Alt + Enter**, start the dictation built into macOS or Windows, and read aloud. Words you missed turn red.

<img src="docs/images/speak.gif" width="860" alt="Speaking three sentences: the words turn green as they are heard, and one misheard word stays red">

### Keep the words you meet (生词本)

Words you often mistype and words you highlight in grey collect in one notebook, with their meanings and the sentences they came from. Review them with cards made from your own papers.

<img src="docs/images/word-notebook.gif" width="860" alt="The word notebook with meanings and source sentences, then a review card that asks for a missing word">

**[Read the full guide](docs/guide.md)** for every feature and setting, or press **Alt + K** while practicing to see all shortcuts.

## Privacy

Your papers, words and history stay on your computer. Type Papers goes online only to download the optional natural voice and for optional translation, which sends the sentence to MyMemory. Progress notes sync through your own Zotero account and contain none of the paper's text. Speaking uses your system's dictation, under its own privacy terms. [More about your data](docs/guide.md#your-data)

## Good to know

- Scanned PDFs need OCR first.
- Complex layouts, tables and equations can confuse the text extraction. Press **Alt + E** to correct a passage.
- Tested in Zotero 10 on Windows and Linux, and in Zotero 11 on Linux.

Found a problem? [Open an issue](https://github.com/Dagwbl/typepapers/issues).

## Support Type Papers

<div align="center">

Type Papers is free and open source. If it helps your writing, you can buy me a coffee.<br>
如果 Type Papers 对你的写作有帮助，欢迎请我喝杯咖啡 ☕

<a href="https://ko-fi.com/jpzhu"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/support/kofi-dark.png"><img src="docs/images/support/kofi-light.png" width="250" alt="Buy me a coffee on Ko-fi"></picture></a>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/support/wechat-dark.png"><img src="docs/images/support/wechat-light.png" width="250" alt="WeChat Pay QR code (微信支付)"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/support/alipay-dark.png"><img src="docs/images/support/alipay-light.png" width="250" alt="Alipay QR code (支付宝)"></picture>

No money needed to help: [star the project](https://github.com/Dagwbl/typepapers), [report a bug or share an idea](https://github.com/Dagwbl/typepapers/issues), or tell a labmate.

</div>

## Development

With Node.js 22.12 or later, run `npm ci`, `npm test` and `npm run build`. The `addon/` folder is the complete plugin. See [building and releasing](docs/development.md).

## Credits and license

[GPL-3.0](LICENSE). Type Papers is inspired by [TypeWords](https://github.com/zyronon/TypeWords) and adapts some of its components. It also includes the ECDICT dictionary, Kokoro voices and other open-source work, listed in [NOTICE](addon/NOTICE.txt).
