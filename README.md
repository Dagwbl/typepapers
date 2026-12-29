<div align="center">

<img src="docs/images/icon.svg" width="72" height="72" alt="Type Papers icon">

# Type Papers

**Learn academic writing by typing out the papers you already read.**

A free plugin for Zotero 10 and 11 that turns text PDFs, DRM-free EPUBs, TXT, Markdown, and saved HTML/webpage snapshots into sentence-by-sentence typing practice.

**English** · [简体中文](README.zh-CN.md)

[![Latest release](https://img.shields.io/github/v/release/Dagwbl/typepapers?label=release&color=4166de)](https://github.com/Dagwbl/typepapers/releases/latest)
[![Build](https://img.shields.io/github/actions/workflow/status/Dagwbl/typepapers/build.yml?branch=main&label=build)](https://github.com/Dagwbl/typepapers/actions/workflows/build.yml)
[![Zotero 10 and 11](https://img.shields.io/badge/Zotero-10%20%7C%2011-cc2936)](https://www.zotero.org/)
[![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-blue)](LICENSE)

[Features](#features) · [Install](#install) · [Start](#start-typing) · [Guide](docs/guide.md) · [Support](#support-type-papers)

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/typing-dark.webp">
  <img src="docs/images/typing-light.webp" width="860" alt="Typing a paper in Type Papers: typed letters turn from gray to black, a wrong letter stays red, and the next sentence starts when one is finished. The outline is on the left and the sentence's words are on the right">
</picture>

</div>

Reading a good paper shows you what strong academic writing looks like. Typing it out makes you notice how it is built: the verbs, the hedges, the transitions, the way a gap is stated.

## Features

<p align="center">
<a href="docs/guide.md#type-the-paper"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/features/type-dark.webp"><img src="docs/images/features/type-light.webp" width="400" alt="Type real papers. Copy a paper sentence by sentence. What you type fills in like ink, and mistakes stay red without stopping you."></picture></a>
<a href="docs/guide.md#learn-writing-patterns"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/features/patterns-dark.webp"><img src="docs/images/features/patterns-light.webp" width="400" alt="Learn how papers are written. Find the phrases authors use to state a gap, describe a method or report a result, then write your own."></picture></a>
<a href="docs/guide.md#word-notebook"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/features/notebook-dark.webp"><img src="docs/images/features/notebook-light.webp" width="400" alt="Build your own vocabulary. Words you mistype and words you highlight in Zotero become one notebook, with review cards."></picture></a>
<a href="docs/guide.md#listen-and-take-dictation"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/features/listen-dark.webp"><img src="docs/images/features/listen-light.webp" width="400" alt="Hear every sentence. Follow along with natural voices that work offline, or hide the text and type what you hear."></picture></a>
<a href="docs/guide.md#speak-instead-of-typing"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/features/speak-dark.webp"><img src="docs/images/features/speak-light.webp" width="400" alt="Practice speaking. Read a paper aloud and watch your words being heard. Words you miss turn red, so you can say them again."></picture></a>
<a href="docs/guide.md#open-a-paper"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/features/sidebar-dark.webp"><img src="docs/images/features/sidebar-light.webp" width="400" alt="See your progress. Continue any paper from Zotero’s sidebar. Your place syncs between your computers."></picture></a>
</p>

Click a card to read more. Also included:

- 🎯 **Skip what you choose.** Citations, numbers, equations and links are filled in for you. Add your own rules for anything else.
- 📖 **Offline dictionary.** Click any word for its pronunciation and its English and Chinese meanings.
- 🔁 **Spaced review.** Words, phrases and sentences come back when it is time to practice them.
- 🌐 **Translation.** Translate a sentence when you need help with it.
- 🌗 **Light and dark.** Quiet color themes, with text size, spacing and width that you control.

**[Read the full guide](docs/guide.md)** for every feature and setting, or press **⌃K** on Mac or **Alt + K** on Windows and Linux while practicing to see all shortcuts.

## How to practice

<p align="center"><a href="docs/guide.md#type-from-memory"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/features/practice-dark.webp"><img src="docs/images/features/practice-light.webp" width="860" alt="How one paper trains your English. Start with one short section, then: 1 understand, 2 try it yourself without looking, 3 check, 4 come back days later. Reading (Alt + C): hide a section and write its main point. Vocabulary (Alt + U): recall what a word means. Listening (Alt + D): hide the text and type what you hear. Speaking (Alt + D, Alt + Enter): say a sentence from memory. Writing (Alt + I): rebuild a sentence, then write your own. Type Papers checks words. It does not correct grammar, score pronunciation or judge your main point."></picture></a></p>

## Install

1. Download [**Type-Papers.xpi**](https://github.com/Dagwbl/typepapers/releases/latest/download/Type-Papers.xpi). In Firefox, right-click the link and choose **Save Link As…**, because a normal click tries to install it in Firefox.
2. In Zotero, open **Tools → Plugins**.
3. Click the gear, choose **Install Plugin From File…**, and select the file.

Zotero offers later versions as updates.

## Start typing

Select or open a paper, click the **T** icon in Zotero's right sidebar, and press **Start**.

<img src="docs/images/start-in-zotero.webp" width="860" alt="In Zotero, a click on Start in the Type Papers section of the right sidebar opens the paper for practice, and the first words are typed">

You can also click the keyboard button in the PDF, EPUB or saved webpage reader's toolbar, or right-click a supported attachment or its parent in your library and choose **Type Papers**.

Type the highlighted sentence. A wrong letter stays in red and you keep going, or press Backspace to fix it. Your place is saved, so you can stop at any time.

## Privacy

Your papers, words and history stay on your computer. Type Papers goes online only to download its full dictionary once from GitHub, to download the optional natural voice and speech model, for optional translation, which sends the sentence to MyMemory, and for optional Youdao pronunciation, which sends the word or short phrase you play to Youdao. Progress notes sync through your own Zotero account and contain none of the paper's text. When you speak to the plugin's AI model, your voice is recognized on your computer. The system's dictation, which is the default on a Mac, has its own privacy terms. [More about your data](docs/guide.md#your-data)

## Good to know

- Scanned PDFs need OCR first; EPUBs must contain readable text and be DRM-free. TXT and Markdown should be UTF-8. HTML practice reads the local snapshot text, without loading scripts, images, styles or external resources. A bare webpage URL is not supported.
- Complex layouts, tables and equations can confuse the text extraction. Press **⌃E** on Mac or **Alt + E** on Windows and Linux to correct a passage.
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
