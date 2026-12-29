# Building and releasing

You need Node.js 22.12 or later.

```sh
npm ci
npm test        # text processing and learning logic
npm run build   # compile src/ into addon/content/
```

For a browser-level regression of hidden-word underlines, install Python Playwright and its Chromium browser, then run `python scripts/test-typing-ui.py` after building. The test opens the actual practice page and checks plain Type, Dictation placeholders, memory mode, progress, navigation and filter changes.

The built files (`practice.js`, `sidebar.js`, `local-text.js` and `speech/`) are not in Git; GitHub Actions builds them for every release. To package the plugin yourself, run `./build.ps1` in PowerShell 7, or build and then zip the contents of `addon/` into `Type-Papers.xpi`.

## Releases

GitHub Actions builds, tests and packages every push. Each run on the [Actions tab](https://github.com/Dagwbl/typepapers/actions/workflows/build.yml) has the plugin as a downloadable artifact.

- **Pre-release:** every commit to main, unless it raises the version. Zotero offers it as an update to people who have the plugin. The ten newest are kept, and a full release deletes the ones before it.
- **Full release:** raise the version in `addon/manifest.json`, `package.json` and `package-lock.json`, then merge into main.

## Dictionary

The plugin ships about 52,000 common words in `addon/content/dict/`. The full dictionary of about 402,000 entries downloads once in the background, one file per letter, from a fixed commit of this repository (`FULL` in `addon/content/dictionary-worker.js`), and stays in the Zotero profile.

To rebuild both, download `ecdict.csv` from the ECDICT revision listed in `addon/NOTICE.txt`, then run `node dictionary.mjs path/to/ecdict.csv full-dictionary`. If the full files change, commit them somewhere in this repository, put that commit into `FULL`, and replace `HASHES` with the printed values.

## Files downloaded once

To keep every update small, these are not in the plugin. Both are checked by their SHA-256 hash, and both links point to a commit in this repository, so never rewrite the history of `main` or make the repository private.

- The full dictionary, see above.
- The ONNX runtime (11 MB), which the natural voices, Speak and the grammar check share. It arrives with the first model. When `onnxruntime-web` changes, commit the new `ort-wasm-simd-threaded.wasm`, then update `RUNTIME` and `RUNTIME_HASH` in `src/worker-cache.js`. A test compares the hash with the installed version.

GitHub Actions stops when the plugin grows past 5.5 MB.
