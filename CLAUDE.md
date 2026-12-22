# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AutoOpen Steam is a Chromium extension (Manifest V3) that opens Steam Workshop items in the Steam desktop app. It runs on `steamcommunity.com/sharedfiles/filedetails/` and `steamcommunity.com/workshop/filedetails/` pages.

## Commands

```bash
bun install           # Install dependencies (Bun 1.5+)
bun run build         # Dev build (sourcemaps, no minification)
bun run build:prod    # Production build (minified, no sourcemaps, drops console/debugger)
bun run watch         # Dev build that rebuilds on change, static files included
bun run lint          # Run oxlint on src/, scripts/ and build.ts
bun run typecheck     # Run tsc --noEmit (esbuild does not type-check)
bun run format        # Format src/ (TS, HTML, CSS), scripts/ and build.ts with Prettier
bun run format:check  # Check formatting without writing
bun run clean         # Remove dist/
bun run package       # Zip dist/ into releases/ (run build:prod first)
bun run version:patch # Bump package.json and sync src/manifest.json (also version:minor, version:major)
```

There are no automated tests; test by loading `dist/` as an unpacked extension.

## Architecture

**Build pipeline** (`build.ts`): Custom esbuild script, run by Bun, that bundles `content.ts` and `popup.ts` into IIFEs targeting Chrome 120. Reads version from `package.json` and injects it into the output `manifest.json`. Static files (HTML, CSS, icons) are copied to `dist/`. Production builds strip console statements and debugger calls.

**Content script** (`src/content.ts`): Runs on Steam Workshop item pages. Reads the preference, then either auto-opens the Steam protocol URL (`steam://url/CommunityFilePage/{ID}`), shows a button, or does nothing. The button is the first child of `.workshopItemDetailsHeader`, and the workshop ID is read from the URL at click time. A `MutationObserver` re-inserts the button if it or the header is removed or replaced. Initialization guard on `window.__autoOpenSteamInitialized` prevents duplicate execution.

**Popup** (`src/popup.ts`): Settings UI that reads and saves the preference, reports whether the save worked, and displays the extension version from the manifest.

**Preferences** (`src/preferences.ts`): `getPreference`/`setPreference`, the only code that touches `chrome.storage.sync`. Missing or invalid values and read errors fall back to `'ask'`.

**Shared types** (`src/types.ts`): `PreferenceOption` (`'always' | 'disabled' | 'ask'`) and `StorageSchema`. Global type augmentation for the window init flag lives in `src/global.d.ts`.

**Pre-commit hook** (`scripts/pre-commit.ts` via Husky): If anything other than `package.json`, `src/manifest.json` or `bun.lock` is staged, runs lint, format check and type check, then bumps the patch version and stages `package.json` and `src/manifest.json`. Deletions and pure renames do not count as staged changes. `scripts/version-bump.ts` copies the version from `package.json` to `src/manifest.json`.

## Code Conventions

- **Constants pattern**: Files define a top-level `CONSTANTS` object with `as const` (plus `MESSAGES` in `build.ts` and the scripts, and `COMMANDS` in `scripts/pre-commit.ts`). Use these instead of inline literals.
- **No `any`**: Use proper types. The `window` init flag is typed via `src/global.d.ts` instead of `(window as any)`.
- **Type-only imports**: Use `import type` for types (enforced by `verbatimModuleSyntax` in tsconfig).
- **Storage access**: Go through `src/preferences.ts`; do not call `chrome.storage` elsewhere. Use nullish coalescing (`??`) for defaults, not logical OR (`||`).
- **Formatting**: Prettier with single quotes, trailing commas (es5), 100 char width, 2-space indent, LF endings. JSON files are excluded from the format scripts and format-on-save to prevent manifest conflicts.
- **Linting**: oxlint with the typescript, unicorn and oxc plugins, and the correctness, suspicious and perf categories set to error.

## CI/CD

`quality.yml` runs lint, format check, type check and production build. `ci.yml` calls it on pushes/PRs to `main`/`develop`; `release.yml` calls it before releasing. The release workflow creates a GitHub release with a packaged ZIP on a push to `main`, a `v*` tag, or a manual run. The release tag always comes from the `package.json` version.
