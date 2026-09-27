# FreedomResearchTools

PRISMA flow diagrams and research Gantt charts for students and researchers, with guided
wizards, many designs and themes, and 4K image export. Windows (x64 and ARM64) and macOS
(Apple Silicon and Intel).

Copyright © 2026 Shahid Zafar (freedomsoft.uk). All rights reserved. Licensed under the
[PolyForm Strict License 1.0.0](LICENSE).

## What it does

**PRISMA flow diagrams.** A wizard asks for the records found in each database and register,
the records removed and excluded, the reports not retrieved and the reasons for exclusion,
and works out every total that follows. Templates: PRISMA 2020 (databases and registers; with
other sources; updated review) and PRISMA 2009.

**Research Gantt charts.** A wizard lays out the usual stages of an undergraduate project, a
taught master's, a master's by research or a PhD over the chosen months, ready to adjust:
phases, tasks, milestones and progress.

**Designs and themes.** 15 PRISMA designs, 16 Gantt designs and 20 colour themes. Pointing at
a thumbnail previews it on the diagram; clicking applies it.

**Export.** PNG or JPEG at 4K (3840 pixels on the long side, or exactly 3840 × 2160 or
2160 × 3840), 8K, or SVG. The picture is drawn at full size, not enlarged. Copy as Picture puts
a 4K PNG on the clipboard.

The window has three menus, File, Tools and Help, and a ribbon with the most used commands.
Documents are saved as `.frt` files.

## Development

```
npm install
node node_modules/electron/install.js   # when npm skips install scripts
npm run dev        # the app in a browser at http://localhost:5174
npm run app:dev    # the same in Electron, against the dev server
npm run app        # build, then run the built app in Electron
npm run icon       # redraw build/icon.png, frt.ico and frt.icns from public/favicon.svg
```

```
src/
  lib/prisma/      PRISMA model (totals, checks), designs and SVG renderer
  lib/gantt/       Programme templates, designs and SVG renderer
  lib/themes.ts    The colour themes shared by both
  lib/export.ts    4K and 8K rasterising
  components/      Menu bar, ribbon, preview, galleries, wizards and dialogs
electron/          Main process and preload bridge
scripts/smoke.mjs  Smoke test for a packaged build
```

## Building the installers

Windows, on a Windows PC (x64 builds both; ARM64 is cross-built):

```
npm run build
npx electron-builder --win nsis --x64 --publish never
npx electron-builder --win nsis --arm64 --publish never -c.nsis.artifactName='${productName}-Setup-${version}-arm64.${ext}'
```

macOS needs a Mac. The **Build macOS** workflow in `.github/workflows/build.yml` builds the
Apple Silicon and Intel `.dmg` files on GitHub's macOS runners, runs the smoke test, and keeps
the files as workflow artifacts.

Check a packaged build with:

```
SMOKE_EXE=release/win-unpacked/FreedomResearchTools.exe node scripts/smoke.mjs
```

## Releases

Installers are published on the public downloads repository,
[freedomresearchtools-releases](https://github.com/shahidzafarsg/freedomresearchtools-releases/releases),
and linked from [freedomsoft.uk/freedomresearchtools](https://freedomsoft.uk/freedomresearchtools).
