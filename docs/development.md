# Building and releasing

You need Node.js 22.12 or later.

```sh
npm ci
npm test        # text processing and learning logic
npm run build   # compile src/ into addon/content/
```

Commit the rebuilt `addon/content/` together with your changes in `src/`. To package the plugin, run `./build.ps1` in PowerShell 7, or zip the contents of `addon/` into `Type-Papers.xpi`.

## Releases

GitHub Actions builds, tests and packages every push. Each run on the [Actions tab](https://github.com/Dagwbl/typepapers/actions/workflows/build.yml) has the plugin as a downloadable artifact.

- **Pre-release:** every commit to main, unless it raises the version. Zotero offers it as an update to people who have the plugin. The ten newest are kept, and a full release deletes the ones before it.
- **Full release:** raise the version in `addon/manifest.json`, `package.json` and `package-lock.json`, then merge into main.

## Dictionary

The bundled dictionary is already generated. To rebuild it, download `ecdict.csv` from the ECDICT revision listed in `addon/NOTICE.txt`, then run `node dictionary.mjs path/to/ecdict.csv`.
